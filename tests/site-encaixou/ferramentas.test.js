'use strict';
// Página "Ferramentas". Gabarito: fixtures/ferramentas-54.md (portfólio fechado do Caio, 16/12/2026).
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

describe('Ferramentas', () => {
  it('as 54 ferramentas batem campo a campo com o portfólio do Caio', () => {
    const g = gabarito(), d = dados();
    assert.equal(g.length, 54); assert.equal(d.length, 54);
    g.forEach((x, i) => assert.deepEqual({ nome: d[i].nome, categoria: d[i].categoria, selo: d[i].selo, descricao: d[i].descricao, preco: d[i].preco, link: d[i].link }, x, 'ferramenta ' + (i + 1)));
  });

  it('página mostra as 54 ferramentas em 15 categorias recolhíveis com preço no modal', () => abrir(async (p, ctx, server) => {
    await p.goto(server.url + URL_FB);
    const g = gabarito();
    assert.equal(await p.locator('.pag-tit').innerText(), 'Ferramentas');
    assert.equal(await p.locator('.cat-grupo').count(), 15);
    assert.equal(await p.locator('.ferr-ecard').count(), 54);
    const links = await p.locator('a.ferr-link-mini').evaluateAll(as => as.map(a => [a.getAttribute('href'), a.target, a.rel]));
    assert.deepEqual(links.map(l => l[0]).sort(), g.map(x => x.link).sort());
    links.forEach(l => { assert.equal(l[1], '_blank'); assert.match(l[2], /noopener/); assert.match(l[2], /noreferrer/); });
    const selos = await p.locator('.ferr-ecard .ferr-selo').evaluateAll(es => es.map(e => e.textContent.trim()));
    assert.equal(selos.length, 54); selos.forEach(s => assert.ok(['Grátis', 'Freemium', 'Pago'].includes(s), s));
    assert.equal(await p.locator('.ferr-aviso').innerText(), 'Preços e limites verificados em 16/12/2026 e podem mudar; confira na página oficial.');
    // abrir detalhe mostra a nota completa de preço
    await p.locator('.ferr-ecard .ecard-corpo').first().click();
    await p.locator('.card-modal').waitFor();
    assert.ok((await p.locator('.card-modal .ferr-preco-box').innerText()).includes(g[0].preco));
  }));

  it('filtro em lista oculta: abre ao clicar, fecha no Esc/fora, limpa e filtra Só gratuitas, Pago e categoria', () => abrir(async (p, ctx, server) => {
    await p.goto(server.url + URL_FB);
    const g = gabarito();
    const btn = p.locator('.filtro-btn');
    const painel = p.locator('.filtro-painel');
    assert.equal(await btn.getAttribute('aria-expanded'), 'false');
    assert.equal(await painel.isVisible(), false, 'painel comeca oculto');
    await btn.click();
    assert.equal(await btn.getAttribute('aria-expanded'), 'true');
    assert.equal(await painel.isVisible(), true);
    await p.locator('.pilulas-preco .pilula[data-val="Grátis"]').click();
    assert.equal(await p.locator('.ferr-ecard').count(), g.filter(x => x.selo === 'Grátis').length);
    assert.match(await btn.innerText(), /Só gratuitas/);
    await p.locator('.pilulas-preco .pilula[data-val="Pago"]').click();
    assert.equal(await p.locator('.ferr-ecard').count(), g.filter(x => x.selo === 'Pago').length);
    await p.locator('.pilulas-preco .pilula[data-val=""]').click();
    await p.locator('.pilulas-cat .pilula[data-val="Voz, TTS e transcrição"]').click();
    assert.equal(await p.locator('.ferr-ecard').count(), g.filter(x => x.categoria === 'Voz, TTS e transcrição').length);
    assert.deepEqual(await p.locator('.cat-grupo .cat-tit').allInnerTexts(), ['Voz, TTS e transcrição']);
    await p.keyboard.press('Escape');
    assert.equal(await painel.isVisible(), false, 'Esc fecha painel');
    assert.equal(await btn.evaluate(el => document.activeElement === el), true, 'foco volta para botao');
    await btn.click();
    await p.locator('.filtro-limpar').click();
    assert.equal(await p.locator('.ferr-ecard').count(), 54);
    await p.locator('.pag-tit').click();
    assert.equal(await painel.isVisible(), false, 'clicar fora fecha painel');
  }));

  it('compartilhar no detalhe: 3 botoes grandes >= 44px, WhatsApp real e Esc fecha so o menu', () => abrir(async (p, ctx, server) => {
    await p.goto(server.url + URL_FB);
    await p.locator('.ferr-ecard .ecard-corpo').first().click();
    await p.locator('.card-modal').waitFor();
    await p.locator('encaixada-share').click();
    await p.waitForTimeout(250);
    const info = await p.locator('encaixada-share').evaluate(el => {
      const btns = [...el.shadowRoot.querySelectorAll('.ce-sh-btn')].map(b => {
        const r = b.getBoundingClientRect();
        return {
          txt: b.textContent.trim(),
          h: r.height,
          w: r.width,
          fontSize: parseFloat(getComputedStyle(b).fontSize),
          hasWaLogo: !!b.querySelector('svg.ce-sh-wa circle[fill="#25D366"]')
        };
      });
      return btns;
    });
    assert.equal(info.length, 3);
    assert.deepEqual(info.map(b => b.txt), ['Copiar', 'WhatsApp', 'Fonte']);
    info.forEach(b => {
      assert.ok(b.h >= 44, b.txt + ' altura >= 44px: ' + b.h);
      assert.ok(b.fontSize >= 13.5, b.txt + ' fonte legivel: ' + b.fontSize);
    });
    assert.equal(info[1].hasWaLogo, true, 'WhatsApp tem logo real');
    await p.keyboard.press('Escape');
    assert.equal(await p.locator('encaixada-share').getAttribute('aria-expanded'), 'false');
    assert.equal(await p.locator('.card-modal').count(), 1, 'Esc fecha compartilhar sem fechar modal');
  }));

  it('celular: sem rolagem lateral', () => abrir(async (p, ctx, server) => {
    await p.goto(server.url + URL_FB);
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }));

  it('nenhum travessão nos arquivos da página', () => {
    for (const f of ['comunidade/ferramentas.js', 'comunidade/app.js', 'comunidade/dados.js'])
      assert.ok(!/[\u2013\u2014]/.test(fs.readFileSync(path.join(ROOT_DIR, f), 'utf8')), f);
  });
});
