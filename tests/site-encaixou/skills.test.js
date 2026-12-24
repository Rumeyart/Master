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

  it('guia fechado no topo, faixa Da casa com 7 skills e grade com 50 skills abertas', async () => {
    const server = await startServer(); const b = await chromium.launch();
    try {
      const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
      await p.route(/fonts\.|^https:\/\/(?!127\.0\.0\.1)/, r => r.fulfill({ status: 200, body: 'ok' }));
      const erros = []; p.on('pageerror', e => erros.push(String(e)));
      await p.goto(server.url + '/comunidade/app.html?secao=skills');
      await p.locator('.pag-tit').waitFor();
      assert.equal(await p.locator('.pag-tit').innerText(), 'Skills');
      assert.equal(await p.evaluate(() => document.querySelector('details.guia-card').open), false, 'guia fechado por padrão');
      await p.locator('details.guia-card summary').click();
      assert.equal(await p.locator('details.guia-card ol li').count(), 6);
      assert.equal(await p.locator('.skills-faixa-casa .skill-ecard').count(), 7);
      assert.equal(await p.locator('.skills-faixa-abertas .skill-ecard').count(), 50);
      const g = gabarito();
      const hrefs = await p.locator('.skills-faixa-abertas a.skill-gh-mini').evaluateAll(as => as.map(a => a.getAttribute('href')));
      assert.deepEqual(hrefs.sort(), g.map(x => x.link).sort());
      // abrir card mostra descrição completa, criador e links em nova aba
      await p.locator('.skills-faixa-abertas .skill-ecard .ecard-corpo').first().click();
      await p.locator('.card-modal').waitFor();
      const ghModal = p.locator('.card-modal .modal-rod a.bt.p');
      assert.equal(await ghModal.getAttribute('target'), '_blank');
      assert.match(await ghModal.getAttribute('rel'), /noopener noreferrer/);
      assert.deepEqual(erros, []);
    } finally { await b.close(); await server.close(); }
  });

  it('filtro em lista oculta: categoria, Da casa, ordem por estrelas e busca', async () => {
    const server = await startServer(); const b = await chromium.launch();
    try {
      const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
      await p.route(/fonts\.|^https:\/\/(?!127\.0\.0\.1)/, r => r.fulfill({ status: 200, body: 'ok' }));
      await p.goto(server.url + '/comunidade/app.html?secao=skills');
      await p.locator('.pag-tit').waitFor();
      const g = gabarito();
      const num = s => Number(s.replace(/[^0-9]/g, ''));
      let est = (await p.locator('.skills-faixa-abertas .skill-estrelas').allInnerTexts()).map(num);
      for (let i = 1; i < est.length; i++) assert.ok(est[i - 1] >= est[i], 'ordem decrescente');
      assert.equal(await p.locator('.filtro-painel').isVisible(), false);
      await p.locator('.filtro-btn').click();
      await p.locator('.pilulas-ord .pilula[data-val="menos"]').click();
      est = (await p.locator('.skills-faixa-abertas .skill-estrelas').allInnerTexts()).map(num);
      for (let i = 1; i < est.length; i++) assert.ok(est[i - 1] <= est[i], 'ordem crescente');
      await p.locator('.pilulas-cat .pilula[data-val="Feitas pela encaixou"]').click();
      assert.equal(await p.locator('.skills-faixa-casa .skill-ecard').count(), 7);
      assert.equal(await p.locator('.skills-faixa-abertas').isVisible(), false);
      await p.locator('.pilulas-cat .pilula[data-val="Marketing e vendas"]').click();
      assert.equal(await p.locator('.skills-faixa-abertas .skill-ecard').count(), g.filter(x => x.categoria === 'Marketing e vendas').length);
      await p.locator('.pilulas-cat .pilula[data-val=""]').click();
      await p.keyboard.press('Escape');
      await p.locator('.busca-inline input').fill('anthropic');
      assert.equal(await p.locator('.skills-faixa-abertas .skill-ecard').count(), g.filter(x => x.criador === 'Anthropic').length);
    } finally { await b.close(); await server.close(); }
  });

  it('celular: sem rolagem lateral', async () => {
    const server = await startServer(); const b = await chromium.launch();
    try {
      const p = await b.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
      await p.route(/fonts\.|^https:\/\/(?!127\.0\.0\.1)/, r => r.fulfill({ status: 200, body: 'ok' }));
      await p.goto(server.url + '/comunidade/app.html?secao=skills');
      await p.locator('.pag-tit').waitFor();
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'sem rolagem lateral');
    } finally { await b.close(); await server.close(); }
  });

  it('nenhum travessão nos textos das skills', () => {
    const s = fs.readFileSync(path.join(ROOT_DIR, 'comunidade/skills.js'), 'utf8') + fs.readFileSync(path.join(ROOT_DIR, 'comunidade/app.js'), 'utf8');
    assert.ok(!/[\u2013\u2014]/.test(s));
  });
});
