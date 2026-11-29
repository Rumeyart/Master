'use strict';
// Task 9: motor do vídeo controlado pelo scroll, faixas de legenda e os cinco portões vivos.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { openPage } = require('./_harness');

const DESK = { width: 1280, height: 800 };
const pedidos = (s, nome) => s.requests.filter(u => u.includes(nome)).length;
const irPara = (page, q) => page.evaluate(v => {
  const h = document.querySelector('#hero');
  const top = h.getBoundingClientRect().top + scrollY;
  scrollTo({ top: top + v * (h.offsetHeight - innerHeight), behavior: 'instant' });
}, q);
const faixa = (page, n) => page.evaluate(i => {
  const b = document.querySelector('.band.b' + i);
  return { op: parseFloat(getComputedStyle(b).opacity), k: parseFloat(b.style.getPropertyValue('--k') || '0') };
}, n);
const scrubOn = page => page.evaluate(() => window.RY.hero.scrubOn());
const pronto = page => page.waitForSelector('.stage.video-ready', { timeout: 15000 });

describe('vídeo do topo', () => {
  it('no computador liga o scrub, baixa vídeo e pôster uma vez e toca pelo Blob', async () => {
    const s = await openPage({ viewport: DESK });
    try {
      await pronto(s.page);
      assert.equal(await scrubOn(s.page), true);
      assert.equal(pedidos(s, 'hero-scrub.mp4'), 1);
      assert.equal(pedidos(s, 'hero-poster.jpg') >= 1, true);
      assert.match(await s.page.evaluate(() => document.querySelector('#hero-video').src), /^blob:/);
    } finally { await s.close(); }
  });

  it('no celular não baixa vídeo nem pôster e mostra o topo parado', async () => {
    const s = await openPage({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });
    try {
      await s.page.waitForTimeout(800);
      assert.equal(await scrubOn(s.page), false);
      assert.equal(pedidos(s, 'hero-scrub.mp4'), 0);
      assert.equal(pedidos(s, 'hero-poster.jpg'), 0);
      assert.equal(await s.page.isVisible('.hero-static'), true);
    } finally { await s.close(); }
  });

  for (const [nome, vp] of [['tablet de pé', { width: 820, height: 1180 }], ['celular deitado', { width: 844, height: 390 }]]) {
    it(`${nome} recebe o topo parado`, async () => {
      const s = await openPage({ viewport: vp, isMobile: true, hasTouch: true });
      try {
        await s.page.waitForTimeout(500);
        assert.equal(await scrubOn(s.page), false);
        assert.equal(pedidos(s, 'hero-scrub.mp4'), 0);
      } finally { await s.close(); }
    });
  }

  it('com movimento reduzido não baixa o vídeo', async () => {
    const s = await openPage({ viewport: DESK, reducedMotion: 'reduce' });
    try {
      await s.page.waitForTimeout(800);
      assert.equal(await scrubOn(s.page), false);
      assert.equal(pedidos(s, 'hero-scrub.mp4'), 0);
    } finally { await s.close(); }
  });

  it('atravessar o portão de 720px no meio da visita nunca deixa o topo em branco', async () => {
    const s = await openPage({ viewport: DESK });
    try {
      await pronto(s.page);
      await s.page.setViewportSize({ width: 375, height: 812 });
      await s.page.waitForTimeout(300);
      assert.equal(await scrubOn(s.page), false);
      assert.equal(await s.page.isVisible('.hero-static'), true);
      await s.page.setViewportSize(DESK);
      await s.page.waitForTimeout(600);
      assert.equal(await scrubOn(s.page), true);
      assert.ok((await faixa(s.page, 1)).op > 0);
    } finally { await s.close(); }
  });

  it('a faixa 1 abre montada no carregamento', async () => {
    const s = await openPage({ viewport: DESK });
    try {
      await s.page.waitForTimeout(1500);
      const f = await faixa(s.page, 1);
      assert.deepEqual(f, { op: 1, k: 1 });
    } finally { await s.close(); }
  });

  it('cada faixa aparece no seu trecho e a última desmonta ao voltar', async () => {
    const s = await openPage({ viewport: DESK });
    try {
      await pronto(s.page);
      for (const [q, n] of [[0.11, 1], [0.37, 2], [0.63, 3], [1, 4]]) {
        await irPara(s.page, q);
        await s.page.waitForTimeout(900);
        assert.equal((await faixa(s.page, n)).op, 1, `faixa ${n} em ${q}`);
      }
      const cta = await s.page.evaluate(() => getComputedStyle(document.querySelector('.b4 .band-cta')).opacity);
      assert.equal(cta, '1');
      await irPara(s.page, 0.37);
      await s.page.waitForTimeout(900);
      assert.equal((await faixa(s.page, 4)).k, 0);
    } finally { await s.close(); }
  });

  it('o vídeo acompanha o scroll mesmo num servidor sem Range', async () => {
    const s = await openPage({ viewport: DESK });
    try {
      await pronto(s.page);
      await irPara(s.page, 0.5);
      await s.page.waitForTimeout(1500);
      const r = await s.page.evaluate(() => { const v = document.querySelector('#hero-video'); return v.currentTime / v.duration; });
      assert.ok(r > 0.4 && r < 0.6, `tempo relativo ${r}`);
    } finally { await s.close(); }
  });

  it('sem o vídeo a página continua completa', async () => {
    const s = await openPage({ viewport: DESK, blockVideo: true });
    try {
      await s.page.waitForSelector('.stage.video-failed', { timeout: 8000 });
      await irPara(s.page, 0.11);
      await s.page.waitForTimeout(600);
      assert.equal((await faixa(s.page, 1)).op, 1);
      const outros = s.consoleErrors.filter(m => !/ERR_FAILED|Failed to load resource|Failed to fetch/i.test(m));
      assert.deepEqual(outros, []);
    } finally { await s.close(); }
  });

  it('deixa o vídeo pronto para o Safari: preload auto antes do src', async () => {
    const s = await openPage({ viewport: DESK });
    try {
      await pronto(s.page);
      assert.equal(await s.page.evaluate(() => document.querySelector('#hero-video').preload), 'auto');
      assert.equal(await s.page.evaluate(() => document.querySelector('#hero-video').paused), true);
    } finally { await s.close(); }
  });
});
