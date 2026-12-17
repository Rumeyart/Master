'use strict';
// Comunidade Encaixada: nome, tela de entrada e login com Google (pedido de 17/12/2026).
// O botão do Google (accounts.google.com/gsi/client) e as rotas /api/auth/* do Worker são simulados aqui;
// a verificação de verdade do token está em worker-auth.test.js.
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { startServer } = require('./_harness');

const APP = '/comunidade/app.html';
const USUARIO = { nome: 'Pessoa Teste', email: 'pessoa@exemplo.com', foto: 'https://lh3.googleusercontent.com/a/foto' };
// GIS falso: guarda o que o app pediu e desenha um botão que devolve uma credencial
const GIS = `window.__gis = { init: [], botoes: [] };
window.google = { accounts: { id: {
  initialize: function (o) { window.__gis.init.push({ client_id: o.client_id, nonce: o.nonce, ux_mode: o.ux_mode }); window.__gis.cb = o.callback; },
  renderButton: function (el, o) { window.__gis.botoes.push(o); var b = document.createElement('button'); b.type = 'button'; b.className = 'gis-falso'; b.textContent = 'Fazer login com o Google'; b.onclick = function () { window.__gis.cb({ credential: 'credencial-falsa' }); }; el.appendChild(b); },
  disableAutoSelect: function () { window.__gis.saiu = true; }
} } };`;

describe('Comunidade Encaixada: entrada e login', () => {
  let server, browser;
  before(async () => { server = await startServer(); browser = await chromium.launch(); });
  after(async () => { await browser.close(); await server.close(); });

  // modo: 'sem-config' (Worker antigo, 404), ou objeto com as respostas simuladas
  async function abrir(caminho, sim, opts = {}) {
    const ctx = await browser.newContext(Object.assign({ viewport: { width: 1180, height: 820 } }, opts));
    await ctx.route(/fonts\./, r => r.fulfill({ status: 200, body: '' }));
    const log = { pedidos: [], gis: 0 };
    await ctx.route(/accounts\.google\.com\/gsi\/client/, r => { log.gis++; return sim && sim.gisFalha ? r.abort() : r.fulfill({ status: 200, contentType: 'text/javascript', body: GIS }); });
    await ctx.route(/googleusercontent\.com/, r => r.fulfill({ status: 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"/>' }));
    if (sim) {
      await ctx.route(/\/api\/auth\//, async r => {
        const u = new URL(r.request().url()), rota = u.pathname.split('/').pop();
        log.pedidos.push({ rota, metodo: r.request().method(), corpo: r.request().postData(), csrf: r.request().headers()['x-csrf'] });
        const [status, corpo] = typeof sim[rota] === 'function' ? sim[rota](log) : sim[rota] || [404, {}];
        return r.fulfill({ status, contentType: 'application/json', body: JSON.stringify(corpo) });
      });
    }
    const p = await ctx.newPage(); const erros = []; p.on('pageerror', e => erros.push(String(e)));
    await p.goto(server.url + caminho);
    return { ctx, p, erros, log };
  }
  const CONFIG = { config: [200, { configurado: true, clientId: 'id-publico-de-teste', nonce: 'nonce-1' }] };
  const SEM_SESSAO = Object.assign({ eu: [401, { usuario: null }], google: [200, { usuario: USUARIO, csrf: 'csrf-1' }], sair: [200, { ok: true }] }, CONFIG);

  it('nome Comunidade Encaixada no título, nos metadados, na barra lateral e no topo do Explorar', async () => {
    const { ctx, p, erros } = await abrir(APP);
    assert.match(await p.title(), /^Comunidade Encaixada/);
    for (const m of ['meta[property="og:title"]', 'meta[name="twitter:title"]']) assert.match(await p.locator(m).getAttribute('content'), /Comunidade Encaixada/);
    assert.match(await p.locator('meta[name="description"]').getAttribute('content'), /Comunidade Encaixada/);
    assert.match(await p.locator('nav.menus .menus-marca').innerText(), /Comunidade Encaixada/);
    assert.equal((await p.locator('.lista-tit h1').innerText()).replace(/\s+/g, ' ').trim(), 'Comunidade Encaixada');
    assert.deepEqual(erros, []);
    await ctx.close();
  });

  it('login ainda não configurado: comunidade aberta, aviso honesto e nenhum botão morto', async () => {
    const { ctx, p, log } = await abrir(APP + '?secao=skills&menu=nv');
    assert.equal(await p.locator('.lista-tit h1').innerText(), 'Novidades descomplicadas');
    assert.match(await p.locator('nav.menus .login-aviso').innerText(), /ainda não configurado/i);
    assert.equal(await p.locator('.entrada, .gis-falso').count(), 0);
    assert.equal(log.gis, 0, 'não carrega o script do Google');
    await ctx.close();
  });

  it('entrada: apresentação grande com a letra do início, o que tem dentro, LGPD e botão oficial em português', async () => {
    const { ctx, p, log, erros } = await abrir(APP + '?secao=skills&menu=nv', SEM_SESSAO);
    const h1 = p.locator('.entrada h1');
    await h1.waitFor();
    assert.equal((await h1.innerText()).replace(/\s+/g, ' ').trim(), 'Comunidade Encaixada');
    const est = await h1.evaluate(e => { const s = getComputedStyle(e); return [s.fontFamily, s.fontWeight, parseFloat(s.fontSize)]; });
    assert.match(est[0], /Geologica/); assert.equal(est[1], '300'); assert.ok(est[2] >= 44, 'título grande: ' + est[2]);
    assert.equal(await p.locator('.lista, nav.menus').count(), 0, 'nada da área de dentro antes de entrar');
    const itens = (await p.locator('.entrada-lista strong').allInnerTexts()).map(x => x.trim());
    assert.deepEqual(itens, ['Novidades descomplicadas', 'Skills', 'Ferramentas de bastidores', 'Salvos']);
    const lgpd = p.locator('.entrada-lgpd');
    assert.match(await lgpd.innerText(), /nome, e-mail e foto/);
    assert.equal(await lgpd.locator('a').getAttribute('href'), '../privacidade/#comunidade');
    await p.locator('.gis-falso').waitFor();
    const gis = await p.evaluate(() => window.__gis);
    assert.deepEqual(gis.init[0], { client_id: 'id-publico-de-teste', nonce: 'nonce-1', ux_mode: 'popup' });
    assert.equal(gis.botoes[0].locale, 'pt-BR'); assert.equal(gis.botoes[0].text, 'signin_with');
    assert.equal(log.gis, 1);
    assert.deepEqual(erros, []);
    await ctx.close();
  });

  it('entrar volta para a seção pretendida, com nome e foto no menu', async () => {
    const { ctx, p, log } = await abrir(APP + '?secao=skills&menu=nv&categoria=' + encodeURIComponent('Edição de 16/12/2026'), SEM_SESSAO);
    await p.locator('.gis-falso').click();
    await p.locator('.lista-tit h1', { hasText: 'Novidades descomplicadas' }).waitFor();
    assert.equal(await p.locator('select.filtro-tema').inputValue(), 'Edição de 16/12/2026');
    const login = log.pedidos.find(x => x.rota === 'google');
    assert.equal(login.metodo, 'POST'); assert.deepEqual(JSON.parse(login.corpo), { credential: 'credencial-falsa' });
    const perfil = p.locator('nav.menus .perfil');
    assert.match(await perfil.innerText(), /Pessoa Teste/);
    assert.equal(await perfil.locator('img').getAttribute('src'), USUARIO.foto);
    assert.equal(await perfil.locator('img').getAttribute('referrerpolicy'), 'no-referrer');
    assert.match(p.url(), /secao=skills&menu=nv/);
    await ctx.close();
  });

  it('sessão persiste ao recarregar; sair manda o CSRF e volta para a entrada', async () => {
    let dentro = true;
    const sim = Object.assign({}, CONFIG, { eu: () => dentro ? [200, { usuario: USUARIO, csrf: 'csrf-9' }] : [401, { usuario: null }], sair: () => { dentro = false; return [200, { ok: true }]; } });
    const { ctx, p, log } = await abrir(APP + '?secao=skills&menu=fb', sim);
    await p.locator('.lista-tit h1', { hasText: 'Ferramentas de bastidores' }).waitFor();
    await p.reload();
    await p.locator('.lista-tit h1', { hasText: 'Ferramentas de bastidores' }).waitFor();
    assert.match(await p.locator('nav.menus .perfil').innerText(), /Pessoa Teste/);
    assert.equal(await p.locator('nav.menus .perfil a[href*="privacidade"]').count(), 1, 'caminho para pedir apagamento');
    await p.locator('nav.menus .perfil button', { hasText: 'Sair da conta' }).click();
    await p.locator('.entrada h1').waitFor();
    const s = log.pedidos.find(x => x.rota === 'sair');
    assert.equal(s.metodo, 'POST'); assert.equal(s.csrf, 'csrf-9');
    await ctx.close();
  });

  it('sessão vencida: pede para entrar de novo sem perder a tela', async () => {
    const sim = Object.assign({}, SEM_SESSAO, { eu: [401, { usuario: null, expirada: true }] });
    const { ctx, p } = await abrir(APP + '?secao=skills', sim);
    await p.locator('.entrada-msg').waitFor();
    assert.match(await p.locator('.entrada-msg').innerText(), /sessão expirou/i);
    assert.match(p.url(), /secao=skills/);
    await p.locator('.gis-falso').click();
    await p.locator('.lista-tit h1', { hasText: 'Todas as skills' }).waitFor();
    await ctx.close();
  });

  it('erro no login: mensagem clara e nova tentativa com nonce novo', async () => {
    let n = 0;
    const sim = Object.assign({}, SEM_SESSAO, { config: () => [200, { configurado: true, clientId: 'id-publico-de-teste', nonce: 'nonce-' + (++n) }], google: [401, { erro: 'Não foi possível confirmar a sua conta Google. Tente de novo.' }] });
    const { ctx, p, log } = await abrir(APP, sim);
    await p.locator('.gis-falso').click();
    const msg = p.locator('.entrada-msg.erro');
    await msg.waitFor();
    assert.match(await msg.innerText(), /Não foi possível confirmar/);
    await p.locator('button.entrada-tentar').click();
    await p.waitForFunction(() => window.__gis.init.length === 2);
    assert.equal((await p.evaluate(() => window.__gis.init[1].nonce)), 'nonce-2');
    assert.equal(log.pedidos.filter(x => x.rota === 'config').length, 2);
    await ctx.close();
  });

  it('botão do Google não carregou: avisa e oferece tentar de novo', async () => {
    const { ctx, p } = await abrir(APP, Object.assign({ gisFalha: true }, SEM_SESSAO));
    await p.locator('.entrada-msg').waitFor();
    assert.match(await p.locator('.entrada-msg').innerText(), /botão do Google/i);
    assert.equal(await p.locator('button.entrada-tentar').count(), 1);
    await ctx.close();
  });

  it('celular: entrada sem rolagem lateral e botão à vista', async () => {
    const { ctx, p } = await abrir(APP, SEM_SESSAO, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await p.locator('.gis-falso').waitFor();
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await ctx.close();
  });
});
