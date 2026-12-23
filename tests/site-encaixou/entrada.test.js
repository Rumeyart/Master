'use strict';
// Comunidade Encaixada: entrada com e-mail e senha ou Google, contas no Supabase (pedido de 17/12/2026).
// O Supabase (sizpkvkmihgcwdjkkhsd.supabase.co) e o botão do Google são simulados aqui, com a biblioteca
// supabase-js de verdade falando com o simulador. Nenhuma senha ou chave real aparece nos testes.
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { startServer } = require('./_harness');

const APP = '/comunidade/app.html';
const SB = /sizpkvkmihgcwdjkkhsd\.supabase\.co/;
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt = sub => b64({ alg: 'HS256', typ: 'JWT' }) + '.' + b64({ sub, role: 'authenticated', aud: 'authenticated', exp: Math.floor(Date.now() / 1000) + 3600 }) + '.assinatura';

// GIS falso: guarda o que o app pediu e desenha um botão que devolve uma credencial
const GIS = `window.__gis = { init: [], botoes: [] };
window.google = { accounts: { id: {
  initialize: function (o) { window.__gis.init.push({ client_id: o.client_id, nonce: o.nonce, ux_mode: o.ux_mode }); window.__gis.cb = o.callback; },
  renderButton: function (el, o) { window.__gis.botoes.push(o); var moldura = document.createElement('div'); moldura.style.cssText = 'width:' + (o.width + 20) + 'px;margin:0 -10px;padding:0 10px;box-sizing:border-box'; el.appendChild(moldura); var b = document.createElement('button'); b.type = 'button'; b.className = 'gis-falso'; b.style.width = '100%'; b.textContent = 'Continuar com o Google'; b.onclick = function () { window.__gis.cb({ credential: 'credencial-google-falsa' }); }; moldura.appendChild(b); },
  disableAutoSelect: function () { window.__gis.saiu = true; }
} } };`;

// simulador do Supabase: contas, sessões, Salvos por pessoa e o que foi "enviado" por e-mail
function supabaseFalso(op = {}) {
  const sb = { google: !!op.google, usuarios: {}, salvos: {}, pedidos: [], emails: [], tokens: {}, semTabela: !!op.semTabela };
  let n = 0;
  sb.criar = (email, senha, conf, nome) => { const id = 'u' + (++n); sb.usuarios[email] = { id, email, senha, conf, nome }; sb.salvos[id] = []; return id; };
  const userJson = u => ({ id: u.id, aud: 'authenticated', role: 'authenticated', email: u.email, email_confirmed_at: u.conf ? '2026-12-17T00:00:00Z' : null, app_metadata: { provider: u.prov || 'email', providers: [u.prov || 'email'] }, user_metadata: u.nome ? { full_name: u.nome, avatar_url: u.foto } : {}, identities: [{ id: u.id }], created_at: '2026-12-17T00:00:00Z' });
  sb.sessao = u => { const t = jwt(u.id); sb.tokens[t] = u.email; return { access_token: t, token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: 'r-' + u.id, user: userJson(u) }; };
  const quem = req => { const a = (req.headers()['authorization'] || '').replace(/^Bearer /, ''); const e = sb.tokens[a]; return e && sb.usuarios[e]; };
  const json = (r, status, corpo) => r.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: corpo === undefined ? '' : JSON.stringify(corpo) });
  const erro = (r, status, code, msg) => json(r, status, { code: status, error_code: code, msg });
  sb.rota = async r => {
    const req = r.request(), u = new URL(req.url()), m = req.method(), cam = u.pathname;
    if (m === 'OPTIONS') return r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });
    let corpo = {}; try { corpo = JSON.parse(req.postData() || '{}'); } catch (e) { corpo = {}; }
    sb.pedidos.push({ m, cam, q: u.search, corpo, apikey: req.headers()['apikey'] });
    if (cam === '/auth/v1/settings') return json(r, 200, { external: { email: true, google: sb.google }, disable_signup: false, mailer_autoconfirm: false });
    if (cam === '/auth/v1/signup') {
      if (op.limite) return erro(r, 429, 'over_email_send_rate_limit', 'email rate limit exceeded');
      const ja = sb.usuarios[corpo.email];
      if (!ja) { sb.criar(corpo.email, corpo.password, false, corpo.data && corpo.data.full_name); sb.emails.push({ tipo: 'confirmar', para: corpo.email, volta: u.searchParams.get('redirect_to') }); }
      const usr = sb.usuarios[corpo.email];
      return json(r, 200, Object.assign(userJson(usr), ja ? { identities: [] } : {}));
    }
    if (cam === '/auth/v1/token' && u.searchParams.get('grant_type') === 'password') {
      const usr = sb.usuarios[corpo.email];
      if (!usr || usr.senha !== corpo.password) return erro(r, 400, 'invalid_credentials', 'Invalid login credentials');
      if (!usr.conf) return erro(r, 400, 'email_not_confirmed', 'Email not confirmed');
      return json(r, 200, sb.sessao(usr));
    }
    if (cam === '/auth/v1/token' && u.searchParams.get('grant_type') === 'id_token') {
      sb.idToken = corpo;
      if (!sb.google) return erro(r, 400, 'provider_disabled', 'Provider is not enabled');
      const email = 'pessoa@gmail.com';
      if (!sb.usuarios[email]) sb.criar(email, null, true, 'Pessoa Google');
      Object.assign(sb.usuarios[email], { prov: 'google', foto: 'https://lh3.googleusercontent.com/a/foto' });
      return json(r, 200, sb.sessao(sb.usuarios[email]));
    }
    if (cam === '/auth/v1/token' && u.searchParams.get('grant_type') === 'refresh_token') return erro(r, 400, 'refresh_token_not_found', 'Invalid Refresh Token');
    if (cam === '/auth/v1/recover') { sb.emails.push({ tipo: 'recuperar', para: corpo.email, volta: u.searchParams.get('redirect_to') }); return json(r, 200, {}); }
    if (cam === '/auth/v1/resend') { sb.emails.push({ tipo: 'reenviar', para: corpo.email }); return json(r, 200, {}); }
    if (cam === '/auth/v1/user') {
      const usr = quem(req); if (!usr) return erro(r, 401, 'bad_jwt', 'invalid JWT');
      if (m === 'PUT') { if (corpo.password === usr.senha) return erro(r, 422, 'same_password', 'same'); usr.senha = corpo.password; }
      return json(r, 200, userJson(usr));
    }
    if (cam === '/auth/v1/logout') { sb.saiu = (sb.saiu || 0) + 1; return r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*' } }); }
    if (cam === '/rest/v1/salvos') {
      if (sb.semTabela) return json(r, 404, { code: 'PGRST205', message: 'Could not find the table' });
      const usr = quem(req); if (!usr) return json(r, 401, { message: 'sem sessão' });
      const l = sb.salvos[usr.id];
      if (m === 'GET') return json(r, 200, l.map(k => ({ chave: k, criado_em: '2026-12-17' })));
      if (m === 'POST') { (Array.isArray(corpo) ? corpo : [corpo]).forEach(x => { if (l.indexOf(x.chave) < 0) l.push(x.chave); }); return r.fulfill({ status: 201, headers: { 'access-control-allow-origin': '*' }, body: '' }); }
      if (m === 'DELETE') { const k = decodeURIComponent((u.searchParams.get('chave') || '').replace(/^eq\./, '')); const i = l.indexOf(k); if (i >= 0) l.splice(i, 1); return r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*' }, body: '' }); }
    }
    if (cam === '/rest/v1/rpc/apagar_minha_conta') {
      const usr = quem(req); if (!usr) return json(r, 401, { message: 'sem sessão' });
      delete sb.usuarios[usr.email]; delete sb.salvos[usr.id]; sb.apagou = usr.email;
      return r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*' }, body: '' });
    }
    return json(r, 404, { message: 'rota não simulada: ' + cam });
  };
  return sb;
}

describe('Comunidade Encaixada: entrada com e-mail e senha ou Google', () => {
  let server, browser;
  before(async () => { server = await startServer(); browser = await chromium.launch(); });
  after(async () => { await browser.close(); await server.close(); });

  // exigir: troca exigirLogin no conta.js servido para true (o arquivo real vai com 'google': obrigatório quando o Google ligar)
  async function abrir(caminho, sb, opts = {}) {
    const ctx = await browser.newContext(Object.assign({ viewport: { width: 1180, height: 820 } }, opts.ctx || {}));
    await ctx.route(/fonts\./, r => r.fulfill({ status: 200, body: '' }));
    const log = { gis: 0 };
    await ctx.route(/accounts\.google\.com\/gsi\/client/, r => { log.gis++; return r.fulfill({ status: 200, contentType: 'text/javascript', body: GIS }); });
    await ctx.route(/googleusercontent\.com/, r => r.fulfill({ status: 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"/>' }));
    await ctx.route(SB, sb.rota);
    if (opts.exigir) await ctx.route(/\/comunidade\/conta\.js/, async r => { const res = await r.fetch(); const tx = (await res.text()).replace("exigirLogin: 'google'", 'exigirLogin: true'); return r.fulfill({ response: res, body: tx }); });
    if (opts.antes) await ctx.addInitScript(opts.antes);
    const p = await ctx.newPage(); const erros = [];
    p.on('pageerror', e => erros.push(String(e)));
    p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) erros.push(m.text()); });
    p.on('dialog', d => d.accept());
    await p.goto(server.url + caminho);
    return { ctx, p, erros, log };
  }
  const esperarPasso = (p, campo) => p.locator('input[data-campo="' + campo + '"]').waitFor();
  const esperarAnimacaoCampo = (p) => p.waitForTimeout(320);
  const avancar = async (p, campoEsperado) => {
    await p.locator('.entrada-enviar').click();
    if (campoEsperado) {
      await esperarAnimacaoCampo(p);
      await esperarPasso(p, campoEsperado);
    }
  };
  const entrarPeloForm = async (p, email, senha) => {
    const atual = await p.locator('#ent-input').getAttribute('data-campo');
    if (atual !== 'password') {
      await p.locator('#ent-input').fill(email);
      await avancar(p, 'password');
    }
    await p.locator('#ent-input').fill(senha);
    await p.locator('.entrada-enviar').click();
  };
  const criarPeloForm = async (p, nome, email, senha) => {
    await esperarPasso(p, 'name');
    await p.locator('#ent-input').fill(nome);
    await avancar(p, 'email');
    await p.locator('#ent-input').fill(email);
    await avancar(p, 'password');
    await p.locator('#ent-input').fill(senha);
    await p.locator('.entrada-enviar').click();
  };

  it('nome Comunidade Encaixada nos metadados; com o login ainda opcional, a comunidade abre e oferece entrar', async () => {
    const sb = supabaseFalso();
    const { ctx, p, erros } = await abrir(APP, sb);
    assert.match(await p.title(), /^Comunidade Encaixada/);
    assert.match(await p.locator('meta[name="description"]').getAttribute('content'), /e-mail e senha ou com a conta Google/);
    await p.locator('.exp-titulo').waitFor();
    assert.equal((await p.locator('.exp-titulo').innerText()).replace(/\s+/g, ' ').trim(), 'Comunidade Encaixada');
    assert.match(await p.locator('nav.menus button.entrar-gatilho').innerText(), /Entrar/);
    assert.deepEqual(sb.pedidos.map(x => x.cam), ['/auth/v1/settings'], 'só pergunta se o Google está ligado');
    assert.deepEqual(erros, []);
    await ctx.close();
  });

  it('regra do Caio: o login vira obrigatório sozinho quando o Google é ligado no Supabase', async () => {
    const sb = supabaseFalso({ google: true });
    const { ctx, p, erros } = await abrir(APP + '?secao=skills&menu=nv', sb);
    await p.locator('.entrada h1').waitFor();
    assert.equal(await p.locator('.lista, nav.menus').count(), 0, 'nada da área de dentro antes de entrar');
    assert.equal(await p.locator('.entrada-sem-conta').count(), 0);
    await p.locator('.gis-falso').click();
    await p.locator('.pag-tit', { hasText: 'Atualizações' }).waitFor();
    assert.deepEqual(erros, []);
    await ctx.close();
  });

  const caixa = async (p, sel) => { const b = await p.locator(sel).first().boundingBox(); return { x: Math.round(b.x), w: Math.round(b.width), y: Math.round(b.y), h: Math.round(b.height) }; };
  async function conferirCard(p, vp) {
    const card = await caixa(p, '.entrada-cartao');
    assert.ok(Math.abs(card.x + card.w / 2 - vp.width / 2) <= 2, 'card centralizado na horizontal');
    assert.ok(card.x >= 0 && card.x + card.w <= vp.width, 'card inteiro na tela: ' + JSON.stringify(card));
    const sub = await caixa(p, '#entrada-sub');
    const google = await caixa(p, '.neu-google-shell');
    const ou = await caixa(p, '.entrada-ou');
    const campo = await caixa(p, '.neu-field');
    const adv = await caixa(p, '.entrada-enviar');
    assert.ok(google.x >= card.x + 12 && google.x + google.w <= card.x + card.w - 12, 'pílula Google dentro do card');
    assert.ok(campo.x >= card.x + 12 && campo.x + campo.w <= card.x + card.w - 12, 'campo dentro do card');
    assert.ok(google.h >= 44, 'pílula Google com alvo >= 44px');
    assert.ok(sub.y < google.y && google.y < ou.y && ou.y < campo.y && campo.y < adv.y, 'ordem: subtítulo, Google, ou com e-mail, campo, botão circular');
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'sem rolagem lateral');
  }

  it('login neumórfico obrigatório: Google em cavidade como opção principal, logo oficial, sem manchete, claro e escuro', async () => {
    const sb = supabaseFalso({ google: true });
    const { ctx, p, erros, log } = await abrir(APP + '?secao=skills&menu=nv', sb, { exigir: true });
    const h1 = p.locator('.entrada-cartao h1'); await h1.waitFor();
    assert.equal((await h1.innerText()).replace(/\s+/g, ' ').trim(), 'Comunidade Encaixada');
    assert.match(await h1.evaluate(e => getComputedStyle(e).fontFamily), /Geologica/);
    assert.equal(await p.locator('.lista, nav.menus').count(), 0, 'nada da área de dentro antes de entrar');
    assert.doesNotMatch(await p.locator('#app').innerText(), /O login mais suave|que você vai ver hoje/i, 'sem manchete do protótipo');
    await p.locator('.gis-falso').waitFor();

    // logo oficial de 64 px no disco central
    const logo = p.locator('.neu-crater-disc img.neu-logo');
    assert.match(await logo.getAttribute('src'), /img\/logo-encaixou-simbolo\.png/);
    const lBox = await caixa(p, '.neu-crater-disc img.neu-logo');
    assert.equal(lBox.w, 64);
    assert.equal(lBox.h, 64);

    // alternância Entrar / Criar conta, divisor "ou com e-mail", 3 indicadores de passo
    assert.equal(await p.locator('#tabSignin').getAttribute('aria-selected'), 'true');
    assert.equal(await p.locator('#tabSignup').getAttribute('aria-selected'), 'false');
    assert.equal(await p.locator('.entrada-ou').innerText(), 'ou com e-mail');
    assert.equal(await p.locator('.neu-dot').count(), 3);
    assert.equal(await p.locator('.neu-progress-arc circle').count(), 1);
    assert.equal(await p.locator('.entrada-links .entrada-link').innerText(), 'Esqueci minha senha');
    const pv = p.locator('.entrada-cartao a.entrada-privacidade');
    assert.equal(await pv.innerText(), 'Privacidade');
    assert.equal(await pv.getAttribute('href'), '../privacidade/#comunidade');
    assert.equal(await p.locator('.entrada-sem-conta').count(), 0, 'com login obrigatório não há "continuar sem conta"');

    // pílula do Google: transparente na mesma matéria do cartão, com sombra inset, G colorido e texto visível
    const gEst = await p.evaluate(() => {
      const pill = document.querySelector('.neu-google-pill');
      const gis = document.querySelector('.neu-google-gis');
      const cs = getComputedStyle(pill);
      return { bg: cs.backgroundColor, shadow: cs.boxShadow, txt: pill.innerText.trim(), svg: pill.querySelectorAll('svg path').length, gisOp: Number(getComputedStyle(gis).opacity) };
    });
    assert.equal(gEst.bg, 'rgba(0, 0, 0, 0)', 'fundo transparente na matéria do cartão');
    assert.match(gEst.shadow, /inset/, 'cavidade neumórfica inset');
    assert.equal(gEst.txt, 'Continuar com o Google');
    assert.equal(gEst.svg, 4, 'G colorido oficial com 4 paths');
    assert.ok(gEst.gisOp < 0.01, 'iframe do Google transparente sem caixa branca ou preta');

    // cores do tema escuro (padrão) e alternância para o claro
    await p.waitForTimeout(700);
    const coresEscuro = await p.evaluate(() => ({
      tema: document.documentElement.getAttribute('data-tema'),
      bg: getComputedStyle(document.querySelector('.app-entrada')).backgroundColor,
      card: getComputedStyle(document.querySelector('.entrada-cartao')).backgroundColor,
      gCor: getComputedStyle(document.querySelector('.neu-google-pill')).color
    }));
    assert.equal(coresEscuro.tema, 'escuro');
    assert.equal(coresEscuro.bg, 'rgb(11, 23, 48)');
    assert.equal(coresEscuro.card, 'rgb(18, 36, 74)');
    assert.equal(coresEscuro.gCor, 'rgb(237, 243, 255)');

    await p.locator('#themeToggle').click();
    await p.waitForTimeout(700);
    const coresClaro = await p.evaluate(() => ({
      tema: document.documentElement.getAttribute('data-tema'),
      bg: getComputedStyle(document.querySelector('.app-entrada')).backgroundColor,
      card: getComputedStyle(document.querySelector('.entrada-cartao')).backgroundColor,
      gCor: getComputedStyle(document.querySelector('.neu-google-pill')).color
    }));
    assert.equal(coresClaro.tema, 'claro');
    assert.equal(coresClaro.bg, 'rgb(217, 230, 248)');
    assert.equal(coresClaro.card, 'rgb(222, 234, 251)');
    assert.equal(coresClaro.gCor, 'rgb(14, 30, 62)');

    // Google configurado corretamente e visível no passo 0 e passo 1 sem recarregar ao trocar tema ou avançar
    const gis = await p.evaluate(() => window.__gis);
    assert.equal(gis.init[0].client_id, '138976604361-lnk0gjt3r30p3ir7spju5061sk7pd1q5.apps.googleusercontent.com');
    assert.match(gis.init[0].nonce, /^[0-9a-f]{64}$/, 'o Google recebe o hash do nonce');
    assert.equal(gis.botoes[0].locale, 'pt-BR');
    assert.equal(gis.botoes[0].shape, 'pill');
    assert.equal(gis.botoes.length, 1, 'não recarrega iframe do Google ao alternar tema');
    assert.equal(log.gis, 1);

    await p.locator('#ent-input').fill('ana@exemplo.com.br');
    await avancar(p, 'password');
    assert.equal(await p.locator('.neu-google-shell').isVisible(), true, 'Google continua visível no passo da senha');
    assert.equal(await p.evaluate(() => window.__gis.botoes.length), 1, 'não recarrega iframe do Google ao avançar passo');

    await conferirCard(p, { width: 1180, height: 820 });
    assert.deepEqual(erros, []);
    await ctx.close();
  });

  it('tela neumórfica mantém o fundo de linhas oculto na entrada e dentro da comunidade', async () => {
    const sb = supabaseFalso({ google: true });
    sb.criar('ana@exemplo.com.br', 'Senha1234', true, 'Ana Souza');
    const { ctx, p, erros } = await abrir(APP, sb, { exigir: true });
    await p.locator('.gis-falso').waitFor();
    assert.equal(await p.locator('.fundo').evaluate(e => getComputedStyle(e).visibility), 'hidden', 'fundo de linhas oculto no login neumórfico');
    await entrarPeloForm(p, 'ana@exemplo.com.br', 'Senha1234');
    await p.locator('nav.menus .perfil-gatilho').waitFor();
    assert.equal(await p.locator('.fundo').evaluate(e => getComputedStyle(e).visibility), 'hidden', 'dentro da comunidade, sem o fundo');
    assert.deepEqual(erros, []);
    await ctx.close();
  });

  it('criar conta em 3 passos e esqueci minha senha usam o mesmo card, com Google visível em criar conta', async () => {
    const sb = supabaseFalso({ google: true });
    const { ctx, p } = await abrir(APP, sb, { exigir: true });
    await p.locator('.gis-falso').waitFor();
    const antes = await caixa(p, '.entrada-cartao');
    await p.locator('#tabSignup').click();
    await esperarAnimacaoCampo(p);
    await esperarPasso(p, 'name');
    assert.equal(await p.locator('#tabSignup').getAttribute('aria-selected'), 'true');
    assert.equal(await p.locator('.gis-falso').isVisible(), true, 'Google visível no passo nome');
    const depois = await caixa(p, '.entrada-cartao');
    assert.deepEqual([depois.x, depois.w], [antes.x, antes.w], 'o card não muda de largura');
    assert.deepEqual(await p.locator('.entrada-links .entrada-link').allInnerTexts(), ['Reenviar confirmação']);

    // avança nome -> e-mail -> senha, conferindo que o botão voltar aparece e Google segue visível
    await p.locator('#ent-input').fill('Pessoa Nova');
    await avancar(p, 'email');
    assert.equal(await p.locator('.neu-back-btn').isVisible(), true);
    assert.equal(await p.locator('.gis-falso').isVisible(), true, 'Google visível no passo e-mail');
    await p.locator('#ent-input').fill('nova@exemplo.com.br');
    await avancar(p, 'password');
    assert.equal(await p.locator('.gis-falso').isVisible(), true, 'Google visível no passo senha');

    // volta para Entrar e abre Esqueci minha senha
    await p.locator('#tabSignin').click();
    await esperarAnimacaoCampo(p);
    await p.locator('.entrada-link', { hasText: 'Esqueci minha senha' }).click();
    await p.locator('.entrada-modo-esqueci').waitFor();
    await esperarAnimacaoCampo(p);
    assert.equal(await p.locator('.entrada-google').isVisible(), false);
    assert.equal(await p.locator('.neu-segmented').isVisible(), false);
    assert.equal(await p.locator('.entrada-links .entrada-link').innerText(), 'Voltar para entrar');
    await p.locator('.entrada-links .entrada-link', { hasText: 'Voltar para entrar' }).click();
    await p.locator('.entrada-modo-entrar').waitFor();
    await ctx.close();
  });

  it('olho mostra e oculta a senha; a regra de senha aparece ao criar conta e é conferida antes de enviar', async () => {
    const sb = supabaseFalso();
    const { ctx, p } = await abrir(APP, sb, { exigir: true });
    await p.locator('#tabSignup').click();
    await esperarAnimacaoCampo(p);
    await p.locator('#ent-input').fill('Pessoa Nova');
    await avancar(p, 'email');
    await p.locator('#ent-input').fill('nova@exemplo.com.br');
    await avancar(p, 'password');

    const senha = p.locator('#ent-input'), olho = p.locator('.entrada-olho');
    assert.equal(await senha.getAttribute('type'), 'password');
    assert.equal(await olho.getAttribute('aria-label'), 'Mostrar senha');
    await olho.click();
    assert.equal(await senha.getAttribute('type'), 'text');
    assert.equal(await olho.getAttribute('aria-pressed'), 'true');
    await olho.click();
    assert.equal(await senha.getAttribute('type'), 'password');
    assert.match(await p.locator('.entrada-regra').innerText(), /8, letras e números/);
    for (const fraca of ['curta1', 'semnumeroaqui', '1234567890']) {
      await senha.fill(fraca);
      await p.locator('.entrada-enviar').click();
      assert.match(await p.locator('.entrada-msg.erro').innerText(), /pelo menos 8 caracteres/);
    }
    assert.equal(sb.pedidos.filter(x => x.cam === '/auth/v1/signup').length, 0, 'senha fraca nem sai do aparelho');
    await ctx.close();
  });

  it('criar conta: pede confirmação por e-mail, com volta para a seção onde a pessoa estava, sem dizer se o e-mail já existia', async () => {
    const sb = supabaseFalso();
    sb.criar('ja@exemplo.com.br', 'Antiga123', true);
    const { ctx, p } = await abrir(APP + '?secao=skills&menu=fb', sb, { exigir: true });
    const textos = [];
    for (const email of ['nova@exemplo.com.br', 'ja@exemplo.com.br']) {
      await p.locator('#tabSignup').click();
      await esperarAnimacaoCampo(p);
      const antes = sb.pedidos.filter(x => x.cam === '/auth/v1/signup').length;
      await criarPeloForm(p, 'Pessoa Nova', email, 'Senha1234');
      while (sb.pedidos.filter(x => x.cam === '/auth/v1/signup').length === antes) await p.waitForTimeout(20);
      await p.locator('.entrada-msg:not(.erro):not([hidden])').waitFor();
      textos.push(await p.locator('.entrada-msg').innerText());
      assert.equal(await p.locator('#ent-input').inputValue(), '', 'a senha some da tela depois de enviada');
      await p.locator('#tabSignin').click();
      await esperarAnimacaoCampo(p);
    }
    assert.equal(textos[0], textos[1], 'mesma resposta exista ou não a conta');
    assert.match(textos[0], /link de confirmação/);
    const env = sb.pedidos.find(x => x.cam === '/auth/v1/signup');
    assert.equal(env.corpo.data.full_name, 'Pessoa Nova');
    assert.equal(env.apikey, 'sb_publishable_Qc0JylSscvsArLsyue6cPQ_Kpviausp');
    assert.equal(sb.emails[0].volta, server.url + '/comunidade/app.html', 'o link volta para a página liberada no Supabase');
    assert.equal(await p.evaluate(() => localStorage.getItem('encaixou-voltar')), '?secao=skills&menu=fb');
    // sem confirmar, entrar avisa que falta confirmar
    await entrarPeloForm(p, 'nova@exemplo.com.br', 'Senha1234');
    await p.locator('.entrada-msg.erro', { hasText: 'Falta confirmar' }).waitFor();
    await ctx.close();
  });

  it('link de confirmação do e-mail: entra e volta para a seção guardada', async () => {
    const sb = supabaseFalso();
    sb.criar('ok@exemplo.com.br', 'Senha1234', true, 'Ana Souza');
    const s = sb.sessao(sb.usuarios['ok@exemplo.com.br']);
    const hash = '#access_token=' + s.access_token + '&refresh_token=' + s.refresh_token + '&expires_in=3600&expires_at=' + s.expires_at + '&token_type=bearer&type=signup';
    const { ctx, p, erros } = await abrir(APP + hash, sb, { exigir: true, antes: "try { if (!sessionStorage.getItem('v')) { sessionStorage.setItem('v', '1'); localStorage.setItem('encaixou-voltar', '?secao=skills&menu=fb'); } } catch (e) {}" });
    await p.locator('.pag-tit', { hasText: 'Ferramentas' }).waitFor();
    assert.match(p.url(), /\?secao=skills&menu=fb$/, 'endereço sem o token');
    assert.match(await p.locator('nav.menus .perfil-gatilho').innerText(), /Ana/);
    assert.deepEqual(erros, []);
    await ctx.close();
  });

  it('entrar com e-mail e senha: erro genérico, limite de tentativas na tela, depois entra e a sessão persiste ao recarregar', async () => {
    const sb = supabaseFalso();
    sb.criar('ana@exemplo.com.br', 'Senha1234', true, 'Ana Souza');
    const { ctx, p } = await abrir(APP + '?secao=skills&menu=sk', sb, { exigir: true });
    await esperarPasso(p, 'email');
    const msgs = [];
    for (const email of ['ana@exemplo.com.br', 'naoexiste@exemplo.com.br']) {
      await entrarPeloForm(p, email, 'Errada999');
      const m = p.locator('.entrada-msg.erro'); await m.waitFor();
      msgs.push(await m.innerText());
      await p.locator('.entrada-enviar:not([disabled])').waitFor();
      // volta para trocar o e-mail
      await p.locator('.neu-back-btn').click();
      await esperarAnimacaoCampo(p);
      await esperarPasso(p, 'email');
    }
    assert.equal(msgs[0], msgs[1], 'senha errada e e-mail sem conta dão a mesma mensagem');
    assert.match(msgs[0], /E-mail ou senha não conferem/);
    await entrarPeloForm(p, 'ana@exemplo.com.br', 'Errada999');
    await p.locator('.entrada-enviar:not([disabled])').waitFor();
    const antes = sb.pedidos.length;
    await p.locator('#ent-input').fill('Senha1234');
    await p.locator('.entrada-enviar').click();
    await p.locator('.entrada-msg.erro', { hasText: /Espere \d+ segundos/ }).waitFor();
    assert.equal(sb.pedidos.length, antes, 'durante a espera nem tenta');
    await p.evaluate(() => { const r = Date.now; Date.now = () => r() + 120000; });
    await p.locator('#ent-input').fill('Senha1234');
    await p.locator('.entrada-enviar').click();
    await p.locator('.pag-tit', { hasText: 'Skills' }).waitFor();
    assert.match(p.url(), /\?secao=skills$/, 'volta para a seção pretendida (Skills é o padrão da seção)');
    assert.match(await p.locator('nav.menus .perfil-gatilho').innerText(), /Ana/);
    const guardado = await p.evaluate(() => JSON.stringify(Object.assign({}, localStorage)));
    assert.doesNotMatch(guardado, /Senha1234/, 'a senha não fica guardada no navegador');
    await p.reload();
    await p.locator('.pag-tit', { hasText: 'Skills' }).waitFor();
    assert.match(await p.locator('nav.menus .perfil-gatilho').innerText(), /Ana/);
    await ctx.close();
  });

  it('esqueci minha senha: mensagem que não revela a conta; o link de uso único abre a tela de senha nova', async () => {
    const sb = supabaseFalso();
    sb.criar('ana@exemplo.com.br', 'Senha1234', true, 'Ana Souza');
    let r = await abrir(APP, sb, { exigir: true });
    await r.p.locator('.entrada-link', { hasText: 'Esqueci minha senha' }).click();
    await r.p.locator('.entrada-modo-esqueci').waitFor();
    await esperarAnimacaoCampo(r.p);
    await r.p.locator('#ent-input').fill('ana@exemplo.com.br');
    await r.p.locator('.entrada-enviar').click();
    const m = r.p.locator('.entrada-msg:not(.erro):not([hidden])'); await m.waitFor();
    assert.match(await m.innerText(), /Se houver uma conta com esse e-mail/);
    assert.match(await m.innerText(), /uma vez só/);
    assert.equal(sb.emails[0].tipo, 'recuperar');
    await r.ctx.close();

    const s = sb.sessao(sb.usuarios['ana@exemplo.com.br']);
    r = await abrir(APP + '#access_token=' + s.access_token + '&refresh_token=x&expires_in=3600&expires_at=' + s.expires_at + '&token_type=bearer&type=recovery', sb, { exigir: true });
    await r.p.locator('.entrada-modo-nova-senha').waitFor();
    assert.equal(await r.p.locator('.gis-falso, .entrada-google:visible').count(), 0);
    await r.p.locator('#ent-input').fill('NovaSenha42');
    await r.p.locator('.entrada-enviar').click();
    await r.p.locator('.exp-titulo').waitFor();
    assert.equal(sb.usuarios['ana@exemplo.com.br'].senha, 'NovaSenha42');
    await r.ctx.close();
  });

  it('convite do painel: o link que cai no início leva para a comunidade e pede para criar a senha', async () => {
    const sb = supabaseFalso();
    sb.criar('convidada@exemplo.com.br', null, true, '');
    const s = sb.sessao(sb.usuarios['convidada@exemplo.com.br']);
    const { ctx, p, erros } = await abrir('/#access_token=' + s.access_token + '&refresh_token=x&expires_in=3600&expires_at=' + s.expires_at + '&token_type=bearer&type=invite', sb, { exigir: true });
    await p.locator('.entrada-modo-nova-senha').waitFor();
    assert.match(p.url(), /\/comunidade\/app\.html/);
    assert.match(await p.locator('.entrada-msg').innerText(), /Convite aceito/);
    await p.locator('#ent-input').fill('Convite2026');
    await p.locator('.entrada-enviar').click();
    await p.locator('.exp-titulo').waitFor();
    assert.equal(sb.usuarios['convidada@exemplo.com.br'].senha, 'Convite2026');
    assert.deepEqual(erros, []);
    await ctx.close();
  });

  it('link vencido ou já usado: avisa e oferece pedir outro', async () => {
    const sb = supabaseFalso();
    const { ctx, p } = await abrir(APP + '#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired', sb, { exigir: true });
    await p.locator('.entrada-msg.erro').waitFor();
    assert.match(await p.locator('.entrada-msg.erro').innerText(), /expirou ou já foi usado/);
    assert.equal(await p.locator('.entrada-modo-esqueci').count(), 1);
    assert.doesNotMatch(p.url(), /#/);
    await ctx.close();
  });

  it('Google: manda o token e o nonce original ao Supabase; Salvos do aparelho vão para a conta e voltam em outro aparelho', async () => {
    const sb = supabaseFalso({ google: true });
    const { ctx, p } = await abrir(APP + '?secao=skills&menu=nv', sb, { exigir: true, antes: "try { if (!sessionStorage.getItem('x')) { sessionStorage.setItem('x', '1'); localStorage.setItem('encaixou-salvos', JSON.stringify(['chave-do-aparelho'])); } } catch (e) {}" });
    await p.locator('.gis-falso').click();
    await p.locator('.pag-tit', { hasText: 'Atualizações' }).waitFor();
    const nonceHash = await p.evaluate(() => window.__gis.init[0].nonce);
    assert.equal(sb.idToken.id_token, 'credencial-google-falsa');
    assert.equal(require('crypto').createHash('sha256').update(sb.idToken.nonce).digest('hex'), nonceHash, 'Supabase recebe o nonce cru, o Google o hash');
    const id = sb.usuarios['pessoa@gmail.com'].id;
    assert.deepEqual(sb.salvos[id], ['chave-do-aparelho']);
    await p.locator('.salvar').first().click();
    await p.waitForFunction(() => JSON.parse(localStorage.getItem('encaixou-salvos')).length === 2);
    await p.waitForTimeout(200);
    assert.equal(sb.salvos[id].length, 2);
    assert.equal(await p.locator('nav.menus .perfil-gatilho img').getAttribute('referrerpolicy'), 'no-referrer');
    await ctx.close();
    const r2 = await abrir(APP + '?secao=inicio&menu=sv', sb, { exigir: true });
    await r2.p.locator('.gis-falso').click();
    await r2.p.locator('.pag-tit', { hasText: 'Salvos' }).waitFor();
    assert.match(await r2.p.locator('.pag-sub').innerText(), /2 itens/);
    await r2.ctx.close();
  });

  it('cadastro por e-mail travado no Supabase (limite ou endereço fora da equipe): manda usar o Google, sem fingir que o e-mail saiu', async () => {
    const sb = supabaseFalso({ google: true, limite: true });
    const { ctx, p } = await abrir(APP, sb, { exigir: true });
    await p.locator('#tabSignup').click();
    await esperarAnimacaoCampo(p);
    await criarPeloForm(p, 'Pessoa Nova', 'nova@exemplo.com.br', 'Senha1234');
    const m = p.locator('.entrada-msg.erro'); await m.waitFor();
    assert.match(await m.innerText(), /Continuar com o Google/);
    assert.doesNotMatch(await m.innerText(), /link de confirmação/);
    await ctx.close();
  });

  it('Google ainda não ligado no Supabase: diz isso com honestidade e deixa e-mail e senha funcionando', async () => {
    const sb = supabaseFalso({ google: false });
    const { ctx, p, log } = await abrir(APP, sb, { exigir: true });
    await p.locator('.entrada-google', { hasText: 'em configuração' }).waitFor();
    assert.equal(log.gis, 0, 'não carrega o script do Google à toa');
    assert.equal(await p.locator('.entrada-enviar').isEnabled(), true);
    await ctx.close();
  });

  it('sair: apaga a sessão e os Salvos deste aparelho; apagar a conta remove a conta no servidor', async () => {
    const sb = supabaseFalso();
    sb.criar('ana@exemplo.com.br', 'Senha1234', true, 'Ana Souza');
    const { ctx, p } = await abrir(APP, sb, { exigir: true });
    await entrarPeloForm(p, 'ana@exemplo.com.br', 'Senha1234');
    await p.locator('nav.menus .perfil-gatilho').click();
    await p.locator('.conta-painel button', { hasText: 'Sair da conta' }).click();
    await p.locator('.entrada h1').waitFor();
    assert.equal(sb.saiu, 1);
    assert.equal(await p.evaluate(() => Object.keys(localStorage).filter(k => /encaixada-sessao|encaixou-salvos/.test(k)).length), 0);
    await entrarPeloForm(p, 'ana@exemplo.com.br', 'Senha1234');
    await p.locator('nav.menus .perfil-gatilho').click();
    await p.locator('.conta-painel button', { hasText: 'Apagar minha conta' }).click();
    await p.locator('.entrada-msg', { hasText: 'Conta apagada' }).waitFor();
    assert.equal(sb.apagou, 'ana@exemplo.com.br');
    await ctx.close();
  });

  it('login opcional: "Continuar sem conta" volta para onde estava; tabela de Salvos ausente não quebra nada', async () => {
    const sb = supabaseFalso({ semTabela: true });
    sb.criar('ana@exemplo.com.br', 'Senha1234', true, 'Ana Souza');
    const { ctx, p, erros } = await abrir(APP + '?secao=skills&menu=fb', sb);
    await p.locator('nav.menus button.entrar-gatilho').click();
    await p.locator('.entrada-sem-conta').click();
    await p.locator('.pag-tit', { hasText: 'Ferramentas' }).waitFor();
    await p.locator('nav.menus button.entrar-gatilho').click();
    await entrarPeloForm(p, 'ana@exemplo.com.br', 'Senha1234');
    await p.locator('nav.menus .perfil-gatilho').waitFor();
    await p.locator('.salvar').first().click();
    assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('encaixou-salvos')).length), 1, 'sem tabela, salva no aparelho');
    assert.deepEqual(erros, []);
    await ctx.close();
  });

  it('responsivo e acessível: desktop, tablet horizontal, tablet em pé e celular, claro e escuro, alvos >= 44px e 16px nos campos', async () => {
    const vps = [
      { width: 1280, height: 800, isMobile: false, hasTouch: false },
      { width: 1024, height: 768, isMobile: false, hasTouch: true },
      { width: 820, height: 1180, isMobile: true, hasTouch: true },
      { width: 390, height: 844, isMobile: true, hasTouch: true },
      { width: 360, height: 640, isMobile: true, hasTouch: true }
    ];
    for (const vp of vps) {
      for (const tema of ['escuro', 'claro']) {
        const sb = supabaseFalso({ google: true });
        const { ctx, p } = await abrir(APP + (tema === 'claro' ? '?tema=claro' : ''), sb, { exigir: true, ctx: { viewport: { width: vp.width, height: vp.height }, isMobile: vp.isMobile, hasTouch: vp.hasTouch } });
        await p.locator('.gis-falso').waitFor();
        await conferirCard(p, vp);
        assert.equal(await p.locator('#ent-input').evaluate(e => getComputedStyle(e).fontSize), '16px');
        assert.equal(await p.locator('#ent-input').evaluate(e => document.querySelector('label[for="ent-input"]') !== null), true, 'label associado');
        for (const s of ['#themeToggle', '#tabSignin', '#tabSignup', '.entrada-enviar', '.entrada-link', '.entrada-privacidade']) {
          const b = await caixa(p, s);
          assert.ok(b.h >= 44, 'alvo de toque >= 44px em ' + s + ' (' + vp.width + 'x' + vp.height + '): ' + b.h);
        }
        await ctx.close();
      }
    }
  });
});
