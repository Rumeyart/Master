'use strict';
// A página inicial (encaixou.ia.br/) é a estrutura nova: portfólio, comunidade e pedido.
// A página antiga continua guardada em /gestao/ e /comunidade/ leva de volta para a inicial.
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { ROOT_DIR, startServer } = require('./_harness');

describe('página inicial nova', () => {
  let server, browser, page;
  const falhas = [];
  const erros = [];
  before(async () => {
    server = await startServer();
    browser = await chromium.launch();
    page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort('failed'));
    page.on('response', r => { if (r.url().startsWith(server.url) && r.status() >= 400) falhas.push(r.url()); });
    page.on('pageerror', e => erros.push(String(e)));
    await page.goto(server.url + '/', { waitUntil: 'load' });
  });
  after(async () => { await browser.close(); await server.close(); });

  it('abre a estrutura nova, não a página antiga', async () => {
    assert.match(await page.locator('h1').innerText(), /peça\s+que falta no seu negócio/);
    assert.equal(await page.locator('#portfolio .app-card').count(), 4);
    assert.equal(await page.locator('#espacos .nivel').count(), 2);
  });

  it('todos os arquivos da página carregam e nenhum erro de script', async () => {
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(300);
    assert.deepEqual(falhas, []);
    assert.deepEqual(erros, []);
  });

  it('o card da comunidade leva ao espaço de membros', async () => {
    const href = await page.locator('#espacos .nivel').first().locator('a').getAttribute('href');
    assert.equal(href, 'comunidade/app.html');
  });

  it('cada card do portfólio abre o app direto, em nova aba', async () => {
    const cards = page.locator('#portfolio a.app-card');
    assert.equal(await cards.count(), 4);
    assert.deepEqual(await cards.evaluateAll(l => l.map(a => [a.getAttribute('href'), a.target, a.rel])), [
      ['https://rumeyarezo.github.io/acervo-dos-rezos/', '_blank', 'noopener'],
      ['https://grana-a-dois-beta.netlify.app/', '_blank', 'noopener'],
      ['https://simbiosys.carpintaria.workers.dev/', '_blank', 'noopener'],
      ['https://sandevistan.appgestao.workers.dev/', '_blank', 'noopener']]);
    for (const t of await page.locator('#portfolio .app-ver').allInnerTexts()) assert.match(t, /^Visitar o app/);
    assert.equal(await page.locator('#tela, #portfolio button').count(), 0, 'sem a janela intermediária');
  });

  it('o rodapé aponta para a página de gestão guardada', async () => {
    assert.equal(await page.locator('footer a[href="gestao/index.html"]').count(), 1);
    const r = await page.request.get(server.url + '/gestao/index.html');
    assert.equal(r.status(), 200);
    assert.match(await r.text(), /que faltava, finalmente entra/);
  });

  it('/comunidade/ leva para a inicial', async () => {
    const p = await browser.newPage();
    await p.goto(server.url + '/comunidade/', { waitUntil: 'load' });
    await p.waitForURL(u => ['/', '/index.html'].includes(new URL(u).pathname), { timeout: 5000 });
    await p.close();
  });

  it('nenhum travessão nem meia-risca nos arquivos da inicial e da comunidade', () => {
    const lista = ['index.html', 'comunidade/index.html', 'comunidade/app.html', 'comunidade/app.js',
      'comunidade/app.css', 'comunidade/comunidade.css', 'comunidade/publica.js', 'comunidade/dados.js'];
    for (const f of lista) assert.ok(!/[–—]/.test(fs.readFileSync(path.join(ROOT_DIR, f), 'utf8')), f);
  });

  it('endereço de compartilhamento é o domínio principal', () => {
    const html = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
    assert.match(html, /og:url" content="https:\/\/encaixou\.ia\.br\/"/);
  });
});
