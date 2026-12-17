'use strict';
// Login com Google no Worker (cloudflare/worker-encaixou.js), pedido de 17/12/2026.
// O Worker confere o ID token do Google (assinatura, emissor, audiência, validade, e-mail verificado e nonce),
// identifica a pessoa pelo "sub" e guarda a sessão num cookie assinado (HttpOnly, Secure, SameSite=Lax).
// Ações que mudam estado exigem Origin do próprio site e, no sair, o token CSRF da sessão.
// Aqui o Google é simulado: uma chave RSA gerada no teste assina os tokens e o JWKS é servido por um fetch falso.
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');

const RAIZ = path.join(__dirname, '..', '..');
const CLIENT = '123-teste.apps.googleusercontent.com';
const ENV = { GOOGLE_CLIENT_ID: CLIENT, SESSION_SECRET: 'segredo-de-teste-com-mais-de-32-caracteres-ok' };
const SITE = 'https://encaixou.ia.br';
const b64u = b => Buffer.from(b).toString('base64url');

let worker, chave, jwk, fetchOriginal, pedidos;
before(async () => {
  const tmp = path.join(os.tmpdir(), 'worker-encaixou-' + process.pid + '.mjs');
  fs.copyFileSync(path.join(RAIZ, 'cloudflare', 'worker-encaixou.js'), tmp);
  worker = (await import(tmp)).default;
  chave = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
  jwk = Object.assign(await crypto.subtle.exportKey('jwk', chave.publicKey), { kid: 'k1', alg: 'RS256', use: 'sig' });
  fetchOriginal = globalThis.fetch; pedidos = [];
  globalThis.fetch = async (u) => {
    u = String(u); pedidos.push(u);
    if (u === 'https://www.googleapis.com/oauth2/v3/certs') return new Response(JSON.stringify({ keys: [jwk] }), { headers: { 'content-type': 'application/json' } });
    if (u.startsWith('https://raw.githubusercontent.com/')) return new Response('<p>ok</p>', { status: 200 });
    return new Response('nao', { status: 404 });
  };
});
after(() => { globalThis.fetch = fetchOriginal; });

async function token(claims = {}, opts = {}) {
  const agora = Math.floor(Date.now() / 1000);
  const corpo = Object.assign({ iss: 'https://accounts.google.com', aud: CLIENT, sub: '1098765', email: 'pessoa@exemplo.com', email_verified: true, name: 'Pessoa Teste', picture: 'https://lh3.googleusercontent.com/a/foto', iat: agora, exp: agora + 3600, nonce: 'n-ok' }, claims);
  const cab = b64u(JSON.stringify({ alg: 'RS256', kid: opts.kid || 'k1', typ: 'JWT' })), pay = b64u(JSON.stringify(corpo));
  const ass = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', opts.outraChave || chave.privateKey, new TextEncoder().encode(cab + '.' + pay));
  return cab + '.' + pay + '.' + b64u(new Uint8Array(ass));
}
function req(caminho, init = {}) { return new Request(SITE + caminho, init); }
function entrar(credential, extra = {}) {
  return worker.fetch(req('/api/auth/google', {
    method: 'POST', body: JSON.stringify({ credential }),
    headers: Object.assign({ origin: SITE, 'content-type': 'application/json', cookie: '__Host-enc_nonce=n-ok' }, extra)
  }), ENV);
}

describe('Worker: login com Google', () => {
  it('sem client ID configurado, avisa "não configurado" (sem fingir que funciona)', async () => {
    const r = await worker.fetch(req('/api/auth/config'), {});
    assert.equal(r.status, 200);
    assert.deepEqual(await r.json(), { configurado: false });
    assert.match(r.headers.get('cache-control'), /no-store/);
    const g = await worker.fetch(req('/api/auth/google', { method: 'POST', headers: { origin: SITE, 'content-type': 'application/json' }, body: '{}' }), {});
    assert.equal(g.status, 503);
  });

  it('config devolve o client ID público e um nonce em cookie HttpOnly', async () => {
    const r = await worker.fetch(req('/api/auth/config'), ENV);
    const j = await r.json();
    assert.equal(j.configurado, true); assert.equal(j.clientId, CLIENT);
    assert.match(j.nonce, /^[A-Za-z0-9_-]{20,}$/);
    const c = r.headers.get('set-cookie');
    assert.match(c, /^__Host-enc_nonce=/); assert.match(c, /HttpOnly/); assert.match(c, /Secure/); assert.match(c, /SameSite=Lax/); assert.match(c, /Path=\//);
    assert.ok(c.includes(j.nonce));
    assert.ok(!JSON.stringify(j).includes(ENV.SESSION_SECRET));
  });

  it('token válido abre sessão em cookie seguro; /eu devolve a pessoa e o CSRF', async () => {
    const r = await entrar(await token());
    assert.equal(r.status, 200);
    const j = await r.json();
    assert.deepEqual(j.usuario, { nome: 'Pessoa Teste', email: 'pessoa@exemplo.com', foto: 'https://lh3.googleusercontent.com/a/foto' });
    assert.match(j.csrf, /^[A-Za-z0-9_-]{20,}$/);
    const cookies = r.headers.getSetCookie();
    const sessao = cookies.find(c => c.startsWith('__Host-enc_sessao='));
    for (const a of [/HttpOnly/, /Secure/, /SameSite=Lax/, /Path=\//, /Max-Age=\d+/]) assert.match(sessao, a);
    assert.ok(cookies.some(c => /^__Host-enc_nonce=;/.test(c) && /Max-Age=0/.test(c)), 'nonce usado é apagado');
    const eu = await worker.fetch(req('/api/auth/eu', { headers: { cookie: sessao.split(';')[0] } }), ENV);
    const je = await eu.json();
    assert.equal(eu.status, 200);
    assert.equal(je.usuario.nome, 'Pessoa Teste'); assert.equal(je.csrf, j.csrf);
    assert.match(eu.headers.get('cache-control'), /no-store/);
  });

  it('a pessoa é identificada pelo sub, não pelo e-mail', async () => {
    const a = await (await entrar(await token())).headers.getSetCookie().find(c => c.startsWith('__Host-enc_sessao='));
    const corpo = JSON.parse(Buffer.from(a.split('=')[1].split(';')[0].split('.')[0], 'base64url').toString());
    assert.equal(corpo.sub, '1098765');
  });

  for (const [caso, claims, opts] of [
    ['audiência de outro app', { aud: 'outro.apps.googleusercontent.com' }],
    ['emissor estranho', { iss: 'https://evil.example.com' }],
    ['token vencido', { exp: Math.floor(Date.now() / 1000) - 10 }],
    ['e-mail não verificado', { email_verified: false }],
    ['sem sub', { sub: '' }],
    ['nonce diferente do cookie', { nonce: 'outro' }],
    ['assinatura de outra chave', {}, 'outraChave'],
    ['chave desconhecida', {}, 'kid']
  ]) {
    it('recusa: ' + caso, async () => {
      let o = {};
      if (opts === 'outraChave') o.outraChave = (await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify'])).privateKey;
      if (opts === 'kid') o.kid = 'nao-existe';
      const r = await entrar(await token(claims, o));
      assert.equal(r.status, 401, caso);
      assert.ok(!(r.headers.get('set-cookie') || '').includes('__Host-enc_sessao=e'), 'sem sessão');
    });
  }

  it('recusa token com alg "none" e lixo', async () => {
    const pay = b64u(JSON.stringify({ iss: 'accounts.google.com', aud: CLIENT, sub: '1', email_verified: true, exp: 9999999999, nonce: 'n-ok' }));
    assert.equal((await entrar(b64u('{"alg":"none"}') + '.' + pay + '.')).status, 401);
    assert.equal((await entrar('lixo')).status, 401);
  });

  it('CSRF: login de outra origem, sem JSON ou sem cookie de nonce é recusado', async () => {
    const t = await token();
    assert.equal((await entrar(t, { origin: 'https://evil.example.com' })).status, 403);
    assert.equal((await entrar(t, { origin: '' })).status, 403);
    assert.equal((await entrar(t, { 'content-type': 'text/plain' })).status, 415);
    assert.equal((await entrar(t, { cookie: '' })).status, 401);
  });

  it('sessão adulterada ou vencida não vale; vencida avisa para entrar de novo', async () => {
    const r = await entrar(await token());
    const c = r.headers.getSetCookie().find(x => x.startsWith('__Host-enc_sessao=')).split(';')[0];
    const [nome, valor] = c.split('=');
    const [corpo, ass] = valor.split('.');
    const alterado = JSON.parse(Buffer.from(corpo, 'base64url').toString()); alterado.sub = 'outra-pessoa';
    const falso = nome + '=' + b64u(JSON.stringify(alterado)) + '.' + ass;
    const r1 = await worker.fetch(req('/api/auth/eu', { headers: { cookie: falso } }), ENV);
    assert.equal(r1.status, 401); assert.equal((await r1.json()).usuario, null);
    // vencida: mesma assinatura do Worker, com exp no passado
    const velho = Object.assign(JSON.parse(Buffer.from(corpo, 'base64url').toString()), { exp: Math.floor(Date.now() / 1000) - 5 });
    const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(ENV.SESSION_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const cv = b64u(JSON.stringify(velho));
    const av = b64u(new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(cv))));
    const r2 = await worker.fetch(req('/api/auth/eu', { headers: { cookie: nome + '=' + cv + '.' + av } }), ENV);
    assert.equal(r2.status, 401);
    assert.deepEqual(await r2.json(), { usuario: null, expirada: true });
  });

  it('sair exige o token CSRF da sessão e apaga o cookie', async () => {
    const r = await entrar(await token());
    const { csrf } = await r.json();
    const c = r.headers.getSetCookie().find(x => x.startsWith('__Host-enc_sessao=')).split(';')[0];
    const sem = await worker.fetch(req('/api/auth/sair', { method: 'POST', headers: { origin: SITE, cookie: c } }), ENV);
    assert.equal(sem.status, 403);
    const fora = await worker.fetch(req('/api/auth/sair', { method: 'POST', headers: { origin: 'https://evil.example.com', cookie: c, 'x-csrf': csrf } }), ENV);
    assert.equal(fora.status, 403);
    const ok = await worker.fetch(req('/api/auth/sair', { method: 'POST', headers: { origin: SITE, cookie: c, 'x-csrf': csrf } }), ENV);
    assert.equal(ok.status, 200);
    assert.match(ok.headers.get('set-cookie'), /^__Host-enc_sessao=;.*Max-Age=0/);
  });

  it('o resto do site continua vindo do GitHub', async () => {
    const r = await worker.fetch(req('/comunidade/app.html'), ENV);
    assert.equal(r.status, 200);
    assert.ok(pedidos.some(u => u.endsWith('/site-encaixou/comunidade/app.html')));
  });

  it('o client ID público do projeto Encaixou já vem no Worker; falta só o segredo da sessão', async () => {
    const PUBLICO = '138976604361-lnk0gjt3r30p3ir7spju5061sk7pd1q5.apps.googleusercontent.com';
    const sem = await worker.fetch(req('/api/auth/config'), {});
    assert.deepEqual(await sem.json(), { configurado: false }, 'sem SESSION_SECRET não finge que funciona');
    const r = await worker.fetch(req('/api/auth/config'), { SESSION_SECRET: ENV.SESSION_SECRET });
    const j = await r.json();
    assert.equal(j.configurado, true); assert.equal(j.clientId, PUBLICO);
    // a variável do Cloudflare, se existir, manda
    assert.equal((await (await worker.fetch(req('/api/auth/config'), ENV)).json()).clientId, CLIENT);
  });

  it('nenhum segredo no repositório: só o nome das configurações', () => {
    const w = fs.readFileSync(path.join(RAIZ, 'cloudflare', 'worker-encaixou.js'), 'utf8');
    assert.ok(w.includes('env.GOOGLE_CLIENT_ID') && w.includes('env.SESSION_SECRET'));
    for (const f of ['cloudflare/worker-encaixou.js', 'site-encaixou/comunidade/app.js', 'site-encaixou/comunidade/app.html', 'HANDOFF.md']) {
      const s = fs.readFileSync(path.join(RAIZ, f), 'utf8');
      assert.ok(!/GOCSPX-/.test(s), f + ': client secret do Google');
      // o client ID é público e só pode aparecer no Worker, e só o do projeto Encaixou
      const ids = s.match(/\d{6,}-[a-z0-9]{20,}\.apps\.googleusercontent\.com/g) || [];
      if (f === 'cloudflare/worker-encaixou.js') assert.deepEqual([...new Set(ids)], ['138976604361-lnk0gjt3r30p3ir7spju5061sk7pd1q5.apps.googleusercontent.com']);
      else if (f !== 'HANDOFF.md') assert.deepEqual(ids, [], f + ': client ID fora do Worker');
    }
  });
});
