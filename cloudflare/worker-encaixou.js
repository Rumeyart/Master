// Worker do site encaixou.ia.br
// Busca os arquivos direto do GitHub (cache de 5 minutos), sem jsDelivr e sem precisar limpar cache.
// Também cuida do login com Google da Comunidade Encaixada (rotas /api/auth/*), sem banco:
//   - Configurações no Cloudflare (Worker > Settings > Variables and Secrets):
//       SESSION_SECRET    segredo (Secret), texto aleatório com 32+ caracteres, só para assinar o cookie de sessão.
//                         Obrigatório. Nunca vai para este arquivo nem para o chat. Sem ele: { configurado: false }.
//       GOOGLE_CLIENT_ID  opcional (texto). Se existir, substitui o client ID público abaixo.
//   - O client ID é público (aparece no navegador de qualquer jeito); o client secret do Google NÃO é usado.
//   - O ID token do Google é conferido aqui: assinatura (chaves públicas do Google), emissor, audiência,
//     validade, e-mail verificado e nonce. A pessoa é identificada pelo "sub".
//   - A sessão é um cookie assinado (HMAC), HttpOnly, Secure, SameSite=Lax, 30 dias. Sair exige o token CSRF.
const ORIGEM = 'https://raw.githubusercontent.com/Rumeyart/Master/claude/rumeyarte-criacao-site-q2qe4c/site-encaixou';

const TIPOS = {
  html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8',
  json: 'application/json; charset=utf-8', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg',
  jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', ico: 'image/x-icon', woff2: 'font/woff2',
  mp4: 'video/mp4', webm: 'video/webm', txt: 'text/plain; charset=utf-8', xml: 'application/xml'
};
const PASTAS = ['/gestao', '/comunidade'];

// ---------- login com Google ----------
const JWKS_URL = 'https://www.googleapis.com/oauth2/v3/certs';
const EMISSORES = ['accounts.google.com', 'https://accounts.google.com'];
const SESSAO = '__Host-enc_sessao', NONCE = '__Host-enc_nonce';
const DURACAO = 30 * 24 * 3600; // 30 dias
// ID do cliente OAuth "Aplicativo da Web" do projeto Encaixou (encaixou-518013), configurado pelo Muse em 17/12/2026.
const CLIENT_ID_PUBLICO = '138976604361-lnk0gjt3r30p3ir7spju5061sk7pd1q5.apps.googleusercontent.com';
const enc = new TextEncoder();

function b64u(bytes) { let s = ''; bytes = new Uint8Array(bytes); for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function deB64u(t) { const s = atob(t.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((t.length + 3) % 4)); const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; }
function jsonDe(t) { return JSON.parse(new TextDecoder().decode(deB64u(t))); }
function aleatorio(n = 24) { return b64u(crypto.getRandomValues(new Uint8Array(n))); }
function agora() { return Math.floor(Date.now() / 1000); }

function json(dados, status = 200, cookies = []) {
  const h = new Headers({ 'content-type': TIPOS.json, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' });
  cookies.forEach(c => h.append('set-cookie', c));
  return new Response(JSON.stringify(dados), { status, headers: h });
}
function cookie(nome, valor, maxAge) { return nome + '=' + valor + '; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=' + maxAge; }
function lerCookie(request, nome) {
  const c = request.headers.get('cookie') || '';
  for (const parte of c.split(';')) { const i = parte.indexOf('='); if (i > 0 && parte.slice(0, i).trim() === nome) return parte.slice(i + 1).trim(); }
  return '';
}
// ação que muda estado: só aceita pedido vindo do próprio site
function mesmaOrigem(request, url) { return request.headers.get('origin') === url.origin; }

let jwksCache = null, jwksAte = 0;
async function chavesGoogle(forcar) {
  if (!forcar && jwksCache && Date.now() < jwksAte) return jwksCache;
  const r = await fetch(JWKS_URL, { cf: { cacheTtl: 3600, cacheEverything: true } });
  if (!r.ok) throw new Error('jwks');
  jwksCache = (await r.json()).keys || []; jwksAte = Date.now() + 3600 * 1000;
  return jwksCache;
}

// confere o ID token; devolve as claims ou null
async function conferirToken(token, clientId, nonce) {
  try {
    const partes = String(token || '').split('.');
    if (partes.length !== 3) return null;
    const cab = jsonDe(partes[0]), c = jsonDe(partes[1]);
    if (cab.alg !== 'RS256' || !cab.kid) return null;
    let k = (await chavesGoogle()).find(x => x.kid === cab.kid);
    if (!k) k = (await chavesGoogle(true)).find(x => x.kid === cab.kid); // o Google troca as chaves de tempos em tempos
    if (!k) return null;
    const pub = await crypto.subtle.importKey('jwk', { kty: k.kty, n: k.n, e: k.e, alg: 'RS256', ext: true }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', pub, deB64u(partes[2]), enc.encode(partes[0] + '.' + partes[1]));
    if (!ok) return null;
    const t = agora();
    if (!EMISSORES.includes(c.iss)) return null;
    if (c.aud !== clientId) return null;
    if (typeof c.exp !== 'number' || c.exp <= t) return null;
    if (typeof c.iat === 'number' && c.iat > t + 300) return null;
    if (c.email_verified !== true && c.email_verified !== 'true') return null;
    if (!c.sub || typeof c.sub !== 'string') return null;
    if (!nonce || c.nonce !== nonce) return null;
    return c;
  } catch (e) { return null; }
}

async function chaveSessao(segredo) { return crypto.subtle.importKey('raw', enc.encode(segredo), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']); }
async function assinarSessao(dados, segredo) {
  const corpo = b64u(enc.encode(JSON.stringify(dados)));
  const ass = await crypto.subtle.sign('HMAC', await chaveSessao(segredo), enc.encode(corpo));
  return corpo + '.' + b64u(ass);
}
// devolve { sessao } válida, { expirada: true } ou {}
async function lerSessao(request, segredo) {
  const v = lerCookie(request, SESSAO);
  if (!v) return {};
  try {
    const [corpo, ass] = v.split('.');
    if (!corpo || !ass) return {};
    const ok = await crypto.subtle.verify('HMAC', await chaveSessao(segredo), deB64u(ass), enc.encode(corpo));
    if (!ok) return {};
    const s = jsonDe(corpo);
    if (!s.exp || s.exp <= agora()) return { expirada: true };
    return { sessao: s };
  } catch (e) { return {}; }
}
function publico(s) { return { nome: s.nome, email: s.email, foto: s.foto }; }

async function auth(request, env, url) {
  const clientId = (env && env.GOOGLE_CLIENT_ID) || CLIENT_ID_PUBLICO;
  const configurado = !!(env && env.SESSION_SECRET && env.SESSION_SECRET.length >= 32);
  const rota = url.pathname.slice('/api/auth/'.length);

  if (rota === 'config' && request.method === 'GET') {
    if (!configurado) return json({ configurado: false });
    const nonce = aleatorio();
    return json({ configurado: true, clientId, nonce }, 200, [cookie(NONCE, nonce, 600)]);
  }
  if (!configurado) return json({ erro: 'Login ainda não configurado.' }, 503);

  if (rota === 'eu' && request.method === 'GET') {
    const l = await lerSessao(request, env.SESSION_SECRET);
    if (l.sessao) return json({ usuario: publico(l.sessao), csrf: l.sessao.csrf });
    return json(l.expirada ? { usuario: null, expirada: true } : { usuario: null }, 401);
  }

  if (rota === 'google' && request.method === 'POST') {
    if (!mesmaOrigem(request, url)) return json({ erro: 'Origem não permitida.' }, 403);
    if (!/^application\/json\b/i.test(request.headers.get('content-type') || '')) return json({ erro: 'Formato inválido.' }, 415);
    let corpo; try { corpo = await request.json(); } catch (e) { return json({ erro: 'Formato inválido.' }, 400); }
    const nonce = lerCookie(request, NONCE);
    const c = await conferirToken(corpo && corpo.credential, clientId, nonce);
    if (!c) return json({ erro: 'Não foi possível confirmar a sua conta Google. Tente de novo.' }, 401, [cookie(NONCE, '', 0)]);
    const s = { sub: c.sub, nome: String(c.name || c.given_name || c.email || '').slice(0, 120), email: String(c.email || '').slice(0, 200), foto: /^https:\/\//.test(c.picture || '') ? String(c.picture).slice(0, 500) : '', csrf: aleatorio(), exp: agora() + DURACAO };
    const valor = await assinarSessao(s, env.SESSION_SECRET);
    return json({ usuario: publico(s), csrf: s.csrf }, 200, [cookie(SESSAO, valor, DURACAO), cookie(NONCE, '', 0)]);
  }

  if (rota === 'sair' && request.method === 'POST') {
    if (!mesmaOrigem(request, url)) return json({ erro: 'Origem não permitida.' }, 403);
    const l = await lerSessao(request, env.SESSION_SECRET);
    if (l.sessao && request.headers.get('x-csrf') !== l.sessao.csrf) return json({ erro: 'Pedido inválido.' }, 403);
    if (!l.sessao && !l.expirada) return json({ erro: 'Pedido inválido.' }, 403);
    return json({ ok: true }, 200, [cookie(SESSAO, '', 0)]);
  }
  return json({ erro: 'Não encontrado.' }, 404);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/auth/')) return auth(request, env || {}, url);
    let caminho = decodeURIComponent(url.pathname);

    // /gestao e /comunidade sem barra no fim: manda para a versão com barra
    if (PASTAS.includes(caminho)) return Response.redirect(url.origin + caminho + '/' + url.search, 301);
    if (caminho.endsWith('/')) caminho += 'index.html';
    if (caminho.includes('..')) return new Response('Não encontrado', { status: 404 });

    const resp = await fetch(ORIGEM + caminho, { cf: { cacheTtl: 300, cacheEverything: true } });
    if (!resp.ok) {
      return new Response('<!doctype html><meta charset="utf-8"><title>Página não encontrada</title><p>Página não encontrada. <a href="/">Voltar para a encaixou.ia</a></p>',
        { status: 404, headers: { 'content-type': TIPOS.html } });
    }
    const ext = (caminho.split('.').pop() || '').toLowerCase();
    const headers = new Headers();
    headers.set('content-type', TIPOS[ext] || 'application/octet-stream');
    headers.set('cache-control', ext === 'html' ? 'public, max-age=60' : 'public, max-age=300');
    headers.set('x-content-type-options', 'nosniff');
    return new Response(resp.body, { status: 200, headers });
  }
};
