'use strict';
// Página de skills da comunidade. Gabarito: fixtures/skills-50.md (lista vetada pelo Caio em 16/12/2026).
// Nenhum dado de skill pode divergir do gabarito: nome, descrição, link, criador, estrelas e categoria.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { chromium } = require('playwright');
const { ROOT_DIR, startServer } = require('./_harness');

function gabarito() {
  const linhas = fs.readFileSync(path.join(__dirname, 'fixtures/skills-50.md'), 'utf8').split('\n');
  return linhas.filter(l => /^\d+\. /.test(l)).map(l => {
    const [nome, descricao, link, criador, estrelas, categoria] = l.replace(/^\d+\. /, '').split(' | ');
    const m = criador.match(/^criador: (.+) \((https:\/\/github\.com\/[^)]+)\)$/);
    return { nome, descricao, link, criador: m[1], perfil: m[2], estrelas: estrelas.replace(/^★ /, ''), categoria };
  });
}
function dados() {
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT_DIR, 'comunidade/skills.js'), 'utf8'), ctx);
  return ctx.window.SKILLS_ABERTAS;
}

describe('Skills da comunidade', () => {
  it('as 50 skills batem campo a campo com a lista do Caio', () => {
    const g = gabarito(), d = dados();
    assert.equal(g.length, 50);
    assert.equal(d.length, 50);
    g.forEach((x, i) => assert.deepEqual(
      { nome: d[i].nome, descricao: d[i].descricao, link: d[i].link, criador: d[i].criador, perfil: d[i].perfil, estrelas: d[i].estrelas, categoria: d[i].categoria }, x, 'skill ' + (i + 1)));
  });

  it('página mostra cards, guia de uso, aviso das estrelas e links certos', async () => {
    const server = await startServer(); const b = await chromium.launch();
    try {
      const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
      await p.route(/fonts\./, r => r.abort());
      const erros = []; p.on('pageerror', e => erros.push(String(e)));
      await p.goto(server.url + '/comunidade/app.html?secao=skills');
      assert.equal(await p.locator('h2', { hasText: 'Como usar uma skill?' }).count(), 1);
      assert.equal(await p.locator('.skill-guia li').count(), 6);
      assert.equal(await p.locator('.skill-aviso').count(), 0, 'o aviso solto saiu da página');
      // aviso das estrelas mora num ícone de informação ao lado das estrelas, junto do nome
      assert.equal(await p.locator('.skill-topo .skill-estrelas + .skill-info').count(), 50);
      const info = p.locator('.skill-info').first();
      assert.match(await info.getAttribute('aria-label'), /16\/12\/2026/);
      const dica = p.locator('.skill-dica').first();
      assert.equal(await dica.isVisible(), false, 'texto escondido até repousar o mouse');
      const caixa = await info.boundingBox();
      assert.ok(caixa.width <= 16 && caixa.height <= 16, 'ícone pequeno');
      await info.hover();
      await dica.waitFor({ state: 'visible', timeout: 2000 });
      assert.match(await dica.innerText(), /repositório inteiro/);
      assert.equal(await dica.evaluate(e => getComputedStyle(e).position), 'absolute', 'balão por cima, sem abrir campo');
      await p.mouse.move(5, 5);
      await dica.waitFor({ state: 'hidden', timeout: 2000 });
      const gh = p.locator('a.skill-gh');
      assert.equal(await gh.count(), 50);
      const g = gabarito();
      const hrefs = await gh.evaluateAll(as => as.map(a => [a.getAttribute('href'), a.target, a.querySelector('svg') !== null]));
      assert.deepEqual(hrefs.map(h => h[0]).sort(), g.map(x => x.link).sort());
      hrefs.forEach(h => { assert.equal(h[1], '_blank'); assert.ok(h[2]); });
      const cri = await p.locator('a.skill-criador').evaluateAll(as => as.map(a => [a.getAttribute('href'), a.target, a.rel]));
      assert.equal(cri.length, 50);
      cri.forEach(c => { assert.match(c[0], /^https:\/\/github\.com\//); assert.equal(c[1], '_blank'); assert.match(c[2], /noopener/); assert.match(c[2], /noreferrer/); });
      assert.deepEqual(erros, []);
    } finally { await b.close(); await server.close(); }
  });

  it('clicar no criador abre nova aba e a página fica no mesmo lugar', async () => {
    const server = await startServer(); const b = await chromium.launch();
    try {
      const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } });
      await ctx.route(/github\.com|fonts\./, r => r.fulfill({ status: 200, body: 'ok' }));
      const p = await ctx.newPage();
      await p.goto(server.url + '/comunidade/app.html?secao=skills');
      const alvo = p.locator('a.skill-criador').nth(30);
      await alvo.scrollIntoViewIfNeeded();
      const antes = await p.evaluate(() => scrollY);
      assert.ok(antes > 200, 'rolou a página');
      const [nova] = await Promise.all([ctx.waitForEvent('page'), alvo.click()]);
      assert.ok(nova);
      assert.equal(await p.evaluate(() => scrollY), antes);
      assert.match(p.url(), /secao=skills/);
    } finally { await b.close(); await server.close(); }
  });

  it('recarregar mantém a seção e a rolagem, e o puxar para atualizar fica desligado', async () => {
    const server = await startServer(); const b = await chromium.launch();
    try {
      const p = await b.newPage({ viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true });
      await p.route(/fonts\./, r => r.abort());
      await p.goto(server.url + '/comunidade/app.html');
      await p.locator('button[aria-label="Ferramentas"]').click();
      assert.match(p.url(), /secao=skills/);
      await p.evaluate(() => scrollTo(0, 1500)); await p.waitForTimeout(400);
      const antes = await p.evaluate(() => scrollY);
      await p.reload();
      await p.waitForFunction(y => Math.abs(scrollY - y) < 5, antes, { timeout: 3000 });
      assert.equal(await p.locator('h2', { hasText: 'Como usar uma skill?' }).count(), 1);
      const ob = await p.evaluate(() => [getComputedStyle(document.documentElement).overscrollBehaviorY, getComputedStyle(document.body).overscrollBehaviorY]);
      assert.deepEqual(ob, ['none', 'none']);
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'sem rolagem lateral');
    } finally { await b.close(); await server.close(); }
  });

  it('barra de filtros: tema e ordem por estrelas', async () => {
    const server = await startServer(); const b = await chromium.launch();
    try {
      const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
      await p.route(/fonts\./, r => r.abort());
      await p.goto(server.url + '/comunidade/app.html?secao=skills');
      const g = gabarito();
      const mk = g.filter(x => x.categoria === 'Marketing e vendas').length;
      await p.locator('select.filtro-tema').selectOption('Marketing e vendas');
      assert.equal(await p.locator('.item.skill:visible').count(), mk);
      assert.deepEqual(await p.locator('.skill-cat:visible').allInnerTexts(), ['Marketing e vendas']);
      await p.locator('select.filtro-tema').selectOption('');
      await p.locator('select.filtro-ordem').selectOption('mais');
      const n = s => Number(s.replace(/[^0-9]/g, ''));
      const est = (await p.locator('.item.skill:visible .skill-estrelas').allInnerTexts()).map(n);
      assert.equal(est.length, 50);
      for (let i = 1; i < est.length; i++) assert.ok(est[i - 1] >= est[i], 'ordem decrescente');
      assert.equal(est[0], Math.max(...g.map(x => n(x.estrelas))));
      await p.locator('select.filtro-ordem').selectOption('menos');
      const est2 = (await p.locator('.item.skill:visible .skill-estrelas').allInnerTexts()).map(n);
      for (let i = 1; i < est2.length; i++) assert.ok(est2[i - 1] <= est2[i], 'ordem crescente');
      // busca continua valendo junto com o filtro
      await p.locator('select.filtro-ordem').selectOption('categoria');
      await p.locator('.busca input').fill('anthropic');
      assert.equal(await p.locator('.item.skill:visible').count(), g.filter(x => x.criador === 'Anthropic').length);
    } finally { await b.close(); await server.close(); }
  });

  it('nenhum travessão nos textos das skills', () => {
    const s = fs.readFileSync(path.join(ROOT_DIR, 'comunidade/skills.js'), 'utf8') + fs.readFileSync(path.join(ROOT_DIR, 'comunidade/app.js'), 'utf8');
    assert.ok(!/[\u2013\u2014]/.test(s));
  });
});
