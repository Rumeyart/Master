'use strict';
// Inicial comercial (reestruturação de 17/12/2026, brief + adendo do Caio).
// Trilha: topo → confiança → ofertas → comparativo → projetos → contexto → como funciona → modelo → perguntas → contato → porta da comunidade.
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { ROOT_DIR, startServer } = require('./_harness');

const ORDEM = ['topo', 'confianca', 'ofertas', 'comparar', 'portfolio', 'contexto', 'como', 'modelo', 'perguntas', 'contato', 'espacos'];

describe('Inicial comercial', () => {
  let server, browser;
  before(async () => { server = await startServer(); browser = await chromium.launch(); });
  after(async () => { await browser.close(); await server.close(); });

  async function abrir(caminho = '/', opts = {}) {
    const ctx = await browser.newContext(Object.assign({ viewport: { width: 1280, height: 800 } }, opts));
    await ctx.route(/fonts\.|^https:\/\/(?!127\.0\.0\.1)/, r => r.fulfill({ status: 200, body: 'ok' }));
    const p = await ctx.newPage(); const erros = []; p.on('pageerror', e => erros.push(String(e)));
    await p.goto(server.url + caminho, { waitUntil: 'load' });
    return { ctx, p, erros };
  }

  it('seções na ordem da trilha comercial', async () => {
    const { ctx, p, erros } = await abrir();
    const ids = await p.locator('main > section').evaluateAll(ss => ss.map(s => s.id));
    assert.deepEqual(ids, ORDEM);
    assert.deepEqual(erros, []);
    await ctx.close();
  });

  it('topo passa no teste dos 5 segundos: público, resultado, um CTA dominante, microcopy honesta e a comunidade como segundo caminho', async () => {
    const { ctx, p } = await abrir();
    const topo = p.locator('#topo');
    assert.match(await topo.locator('h1').innerText(), /peça\s+que falta no seu negócio/);
    assert.match(await topo.locator('.lede').innerText(), /sob medida/);
    assert.match(await topo.locator('.lede').innerText(), /módulo/);
    assert.equal(await topo.locator('.btn-primario').count(), 1, 'um CTA primário só');
    assert.equal(await topo.locator('.btn-primario').getAttribute('href'), '#contato');
    const micro = await topo.locator('.hero-micro').innerText();
    assert.match(micro, /WhatsApp/); assert.match(micro, /sem compromisso/); assert.match(micro, /proposta/);
    assert.equal(await topo.locator('a[href="comunidade/app.html"]').count(), 1);
    // sem rolar, no computador: o botão inteiro e o começo da microcopy (desde 17/12/2026 o nome da marca
    // ocupa o alto da página em destaque, pedido do Caio; aqui a fonte da marca é bloqueada e a reserva quebra
    // a microcopy em uma linha a mais, mas com a Geologica ela cabe inteira em 1280 x 800)
    const cta = await topo.locator('.btn-primario').boundingBox();
    assert.ok(cta.y + cta.height <= 800, 'botão principal acima da dobra');
    const b = await topo.locator('.hero-micro').boundingBox();
    assert.ok(b.y + 20 <= 800, 'microcopy começa acima da dobra');
    await ctx.close();
  });

  it('porta entre os ambientes no cabeçalho', async () => {
    const { ctx, p } = await abrir();
    const porta = p.locator('header .porta');
    assert.equal(await porta.locator('a[aria-current="page"]').innerText(), 'Para meu negócio');
    assert.equal(await porta.locator('a', { hasText: 'Comunidade' }).getAttribute('href'), 'comunidade/app.html');
    await ctx.close();
  });

  it('confiança, comparativo, 4 ofertas, 3 cenários e 5 passos com o que cada lado faz', async () => {
    const { ctx, p } = await abrir();
    assert.equal(await p.locator('#confianca li').count(), 3);
    assert.ok(await p.locator('#comparar tbody tr').count() >= 4);
    assert.equal(await p.locator('#ofertas .oferta').count(), 4);
    assert.equal(await p.locator('#contexto .cenario').count(), 3);
    assert.match(await p.locator('#contexto').innerText(), /não são clientes/);
    const passos = p.locator('#como .passo');
    assert.equal(await passos.count(), 5);
    for (let i = 0; i < 5; i++) {
      const t = await passos.nth(i).locator('.passo-txt').innerText();
      assert.ok(t.length > 60 && t.length < 200, 'passo ' + (i + 1) + ' com um resumo curto: ' + t.length);
      assert.doesNotMatch(await passos.nth(i).innerText(), /Você faz|Nós fazemos|Eu faço|Você recebe/);
    }
    assert.match(await p.locator('#modelo').innerText(), /implantação/i);
    assert.match(await p.locator('#modelo').innerText(), /mensalidade/i);
    assert.match(await p.locator('#portfolio').innerText(), /projetos próprios/i);
    await ctx.close();
  });

  it('perguntas tratam as objeções e batem com os dados estruturados', async () => {
    const { ctx, p } = await abrir();
    const qs = (await p.locator('#perguntas details summary').allInnerTexts()).map(s => s.trim());
    assert.ok(qs.length >= 8);
    for (const tema of [/custa/i, /tempo/i, /integra/i, /trocar/i, /suporte/i, /dados/i, /parar/i]) assert.ok(qs.some(q => tema.test(q)), String(tema));
    const ld = await p.locator('script[type="application/ld+json"]').allTextContents();
    const faq = ld.map(t => JSON.parse(t)).find(j => j['@type'] === 'FAQPage');
    assert.ok(faq);
    assert.deepEqual(faq.mainEntity.map(q => q.name), qs);
    await ctx.close();
  });

  it('diagnóstico: respostas viram recomendação e WhatsApp preenchido com a origem', async () => {
    const { ctx, p, erros } = await abrir('/?origem=instagram');
    const d = p.locator('#contato');
    // sem nome: avisa e foca o campo
    await d.locator('button[type="submit"]').click();
    assert.match(await d.locator('#pedido-nota').innerText(), /nome/i);
    assert.equal(await p.evaluate(() => document.activeElement && document.activeElement.name), 'nome');
    await d.locator('label', { hasText: 'Pedidos e estoque' }).click();
    await d.locator('label', { hasText: 'Planilha' }).click();
    await d.locator('label', { hasText: '2 a 5 pessoas' }).click();
    const rec = d.locator('.diag-rec');
    await rec.waitFor({ state: 'visible' });
    assert.match(await rec.innerText(), /pedidos/i);
    await d.locator('input[name="nome"]').fill('Ana');
    const [nova] = await Promise.all([ctx.waitForEvent('page'), d.locator('button[type="submit"]').click()]);
    const url = decodeURIComponent(nova.url());
    assert.match(url, /^https:\/\/wa\.me\/5511990234473\?text=/);
    for (const t of ['Ana', 'Pedidos e estoque', 'Planilha', '2 a 5 pessoas', 'origem: instagram']) assert.ok(url.includes(t), t);
    assert.match(await d.locator('#pedido-nota').innerText(), /WhatsApp/);
    assert.equal(await d.locator('.diag-reserva').isVisible(), true, 'link de reserva caso o WhatsApp não abra');
    // eventos medidos sem dado pessoal
    const ev = await p.evaluate(() => window.dataLayer);
    const nomes = ev.map(e => e.event);
    for (const n of ['diagnostico_resposta', 'diagnostico_concluido', 'whatsapp_clique']) assert.ok(nomes.includes(n), n);
    assert.ok(!JSON.stringify(ev).includes('Ana'), 'evento sem nome da pessoa');
    assert.ok(ev.every(e => e.origem === 'instagram'));
    assert.deepEqual(erros, []);
    await ctx.close();
  });

  it('nenhum número, cliente ou depoimento inventado', async () => {
    const { ctx, p } = await abrir();
    const t = await p.locator('body').innerText();
    assert.ok(!/\+\s?\d+\s*(clientes|empresas|projetos)|depoimento|R\$\s?\d/i.test(t));
    await ctx.close();
  });

  it('privacidade, robots, sitemap e llms.txt publicados', async () => {
    for (const [c, re] of [['/privacidade/', /WhatsApp/], ['/robots.txt', /Sitemap: https:\/\/encaixou\.ia\.br\/sitemap\.xml/], ['/sitemap.xml', /<loc>https:\/\/encaixou\.ia\.br\/<\/loc>/], ['/llms.txt', /# encaixou\.ia/]]) {
      const r = await fetch(server.url + c);
      assert.equal(r.status, 200, c);
      assert.match(await r.text(), re, c);
    }
    const { ctx, p } = await abrir();
    assert.equal(await p.locator('footer a[href="privacidade/"]').count(), 1);
    assert.equal(await p.locator('#contato a[href="privacidade/"]').count(), 1);
    await ctx.close();
  });

  for (const [nome, vp] of [['celular', { width: 390, height: 844 }], ['tablet deitado', { width: 1180, height: 820 }]]) {
    it('sem rolagem lateral no ' + nome, async () => {
      const { ctx, p } = await abrir('/', { viewport: vp, hasTouch: true });
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await ctx.close();
    });
  }

  it('nenhum travessão nos arquivos novos', () => {
    for (const f of ['index.html', 'comunidade/publica.js', 'comunidade/comunidade.css', 'privacidade/index.html', 'llms.txt'])
      assert.ok(!/[\u2013\u2014]/.test(fs.readFileSync(path.join(ROOT_DIR, f), 'utf8')), f);
  });
});
