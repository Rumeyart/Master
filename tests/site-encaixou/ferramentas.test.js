'use strict';
// Página "Ferramentas de bastidores". Gabarito: fixtures/ferramentas-54.md (portfólio fechado do Caio, 16/12/2026).
// Única mudança permitida nos dados: " — " vira "; " (regra do projeto: sem travessão). Nada mais pode divergir.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { chromium } = require('playwright');
const { ROOT_DIR, startServer } = require('./_harness');

const semTravessao = t => t.replace(/ \u2014 /g, '; ');
function gabarito() {
  return fs.readFileSync(path.join(__dirname, 'fixtures/ferramentas-54.md'), 'utf8').split('\n')
    .filter(l => /^\d+\. /.test(l)).map(l => {
      const [nome, categoria, selo, descricao, preco, link] = semTravessao(l.replace(/^\d+\. /, '')).split(' | ');
      return { nome, categoria, selo, descricao, preco, link };
    });
}
function dados() {
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT_DIR, 'comunidade/ferramentas.js'), 'utf8'), ctx);
  return ctx.window.FERRAMENTAS;
}
const URL_FB = '/comunidade/app.html?secao=skills&menu=fb';
async function abrir(fn, opts = {}) {
  const server = await startServer(); const b = await chromium.launch();
  try {
    const ctx = await b.newContext(Object.assign({ viewport: { width: 1280, height: 800 } }, opts));
    await ctx.route(/fonts\.|^https:\/\/(?!127\.0\.0\.1)/, r => r.fulfill({ status: 200, body: 'ok' }));
    const p = await ctx.newPage(); const erros = []; p.on('pageerror', e => erros.push(String(e)));
    await fn(p, ctx, server);
    assert.deepEqual(erros, []);
  } finally { await b.close(); await server.close(); }
}

describe('Ferramentas de bastidores', () => {
  it('as 54 ferramentas batem campo a campo com o portfólio do Caio', () => {
    const g = gabarito(), d = dados();
    assert.equal(g.length, 54); assert.equal(d.length, 54);
    g.forEach((x, i) => assert.deepEqual({ nome: d[i].nome, categoria: d[i].categoria, selo: d[i].selo, descricao: d[i].descricao, preco: d[i].preco, link: d[i].link }, x, 'ferramenta ' + (i + 1)));
  });

  it('página mostra os 54 cards certos', () => abrir(async (p, ctx, server) => {
    await p.goto(server.url + URL_FB);
    const g = gabarito();
    assert.equal(await p.locator('.lista-tit h1').innerText(), 'Ferramentas de bastidores');
    assert.equal(await p.locator('.item.ferr').count(), 54);
    const links = await p.locator('a.ferr-link').evaluateAll(as => as.map(a => [a.getAttribute('href'), a.target, a.rel]));
    assert.deepEqual(links.map(l => l[0]).sort(), g.map(x => x.link).sort());
    links.forEach(l => { assert.equal(l[1], '_blank'); assert.match(l[2], /noopener/); assert.match(l[2], /noreferrer/); });
    const selos = await p.locator('.ferr-selo').allInnerTexts();
    assert.equal(selos.length, 54); selos.forEach(s => assert.ok(['Grátis', 'Freemium', 'Pago'].includes(s.trim()), s));
    assert.equal(await p.locator('.ferr-aviso').innerText(), 'Preços e limites verificados em 16/12/2026 e podem mudar; confira na página oficial.');
    const precos = await p.locator('.ferr-preco').allInnerTexts();
    g.forEach(x => assert.ok(precos.some(t => t.includes(x.preco)), 'nota de preço de ' + x.nome));
  }));

  it('filtros por categoria e por preço', () => abrir(async (p, ctx, server) => {
    await p.goto(server.url + URL_FB);
    const g = gabarito();
    await p.locator('select.filtro-selo').selectOption('Pago');
    assert.equal(await p.locator('.item.ferr:visible').count(), g.filter(x => x.selo === 'Pago').length);
    await p.locator('select.filtro-selo').selectOption('');
    await p.locator('select.filtro-tema').selectOption('Voz, TTS e transcrição');
    assert.equal(await p.locator('.item.ferr:visible').count(), g.filter(x => x.categoria === 'Voz, TTS e transcrição').length);
    assert.deepEqual(await p.locator('.skill-cat:visible').allInnerTexts(), ['Voz, TTS e transcrição']);
  }));

  it('link oficial abre nova aba sem mexer na rolagem; recarregar mantém a página', () => abrir(async (p, ctx, server) => {
    await p.goto(server.url + URL_FB);
    const alvo = p.locator('a.ferr-link').nth(30);
    await alvo.scrollIntoViewIfNeeded();
    const antes = await p.evaluate(() => scrollY);
    assert.ok(antes > 200);
    const [nova] = await Promise.all([ctx.waitForEvent('page'), alvo.click()]);
    assert.ok(nova);
    assert.equal(await p.evaluate(() => scrollY), antes);
    await p.evaluate(() => scrollTo(0, 1200)); await p.waitForTimeout(400);
    const y = await p.evaluate(() => scrollY);
    await p.reload();
    await p.waitForFunction(v => Math.abs(scrollY - v) < 5, y, { timeout: 3000 });
    assert.equal(await p.locator('.lista-tit h1').innerText(), 'Ferramentas de bastidores');
    assert.equal(await p.evaluate(() => getComputedStyle(document.documentElement).overscrollBehaviorY), 'none');
  }));

  it('celular: sem rolagem lateral', () => abrir(async (p, ctx, server) => {
    await p.goto(server.url + URL_FB);
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }));

  it('Gratuito para membros: as 3 ideias, sem data prometida', () => abrir(async (p, ctx, server) => {
    await p.goto(server.url + '/comunidade/app.html?secao=skills&menu=gm');
    const tit = await p.locator('.breve-card h2').allInnerTexts();
    assert.equal(tit.length, 3);
    assert.match(tit[0], /Biblioteca viva/); assert.match(tit[1], /Desafio de 7 dias/); assert.match(tit[2], /Raio-X da rotina/);
    const txt = await p.locator('.lista').innerText();
    assert.match(txt, /em breve/i);
    assert.ok(!/\b(janeiro|fevereiro|março|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro|20\d\d)\b/i.test(txt), 'sem data');
  }));

  it('nenhum travessão nos arquivos da página', () => {
    for (const f of ['comunidade/ferramentas.js', 'comunidade/app.js', 'comunidade/dados.js'])
      assert.ok(!/[\u2013\u2014]/.test(fs.readFileSync(path.join(ROOT_DIR, f), 'utf8')), f);
  });
});
