'use strict';
// Topo com o vídeo em câmera lenta tocando sozinho (vai e volta), pedido do Caio em 08/12/2026.
// Substitui o vídeo controlado pela rolagem.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { openPage } = require('./_harness');

const DESK = { width: 1280, height: 800 };
const PHONE = { viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true };
const pedidos = (s, nome) => s.requests.filter(u => u.includes(nome)).length;
const video = page => page.evaluate(() => {
  const v = document.querySelector('#hero-video');
  const st = document.querySelector('.stage');
  return { src: v.currentSrc || v.getAttribute('src') || '', paused: v.paused, t: v.currentTime, loop: v.loop,
    muted: v.muted, ready: st.classList.contains('video-ready'), failed: st.classList.contains('video-failed'),
    visivel: getComputedStyle(v).display !== 'none' && parseFloat(getComputedStyle(v).opacity) > 0 };
});
const tocando = page => page.waitForFunction(() => {
  const v = document.querySelector('#hero-video');
  return !v.paused && v.currentTime > 0.3;
}, null, { timeout: 15000 });

describe('vídeo do topo em câmera lenta', () => {
  it('no computador toca sozinho, sem som e em repetição, a versão grande', async () => {
    const s = await openPage({ viewport: DESK });
    try {
      await tocando(s.page);
      const v = await video(s.page);
      assert.match(v.src, /hero-loop\.mp4$/);
      assert.deepEqual({ loop: v.loop, muted: v.muted, ready: v.ready, visivel: v.visivel }, { loop: true, muted: true, ready: true, visivel: true });
      assert.equal(pedidos(s, 'hero-scrub.mp4'), 0);
    } finally { await s.close(); }
  });

  it('o topo tem uma tela só e a rolagem não mexe no vídeo', async () => {
    const s = await openPage({ viewport: DESK });
    try {
      await tocando(s.page);
      const altura = await s.page.evaluate(() => document.querySelector('#hero').offsetHeight);
      assert.ok(altura <= DESK.height * 1.05, `altura do topo ${altura}`);
      assert.equal(await s.page.evaluate(() => document.querySelectorAll('.band').length), 0);
    } finally { await s.close(); }
  });

  it('no celular toca a versão leve', async () => {
    const s = await openPage(PHONE);
    try {
      await tocando(s.page);
      assert.match((await video(s.page)).src, /hero-loop-m\.mp4$/);
      assert.equal(pedidos(s, 'hero-loop.mp4'), 0);
    } finally { await s.close(); }
  });

  it('com movimento reduzido não baixa vídeo e mostra a imagem calma', async () => {
    const s = await openPage({ viewport: DESK, reducedMotion: 'reduce' });
    try {
      await s.page.waitForTimeout(800);
      assert.equal(s.requests.filter(u => /hero-loop/.test(u)).length, 0);
      assert.equal((await video(s.page)).visivel, false);
      const bg = await s.page.evaluate(() => getComputedStyle(document.querySelector('.stage')).backgroundImage);
      assert.match(bg, /hero-ending\.jpg/);
    } finally { await s.close(); }
  });

  it('movimento reduzido ligado no meio da visita para o vídeo, e desligado volta a tocar', async () => {
    const s = await openPage({ viewport: DESK });
    try {
      await tocando(s.page);
      await s.page.emulateMedia({ reducedMotion: 'reduce' });
      await s.page.waitForTimeout(300);
      const parado = await video(s.page);
      assert.deepEqual({ paused: parado.paused, visivel: parado.visivel }, { paused: true, visivel: false });
      await s.page.emulateMedia({ reducedMotion: 'no-preference' });
      await tocando(s.page);
    } finally { await s.close(); }
  });

  it('pausa quando sai da tela e volta a tocar quando reaparece', async () => {
    const s = await openPage({ viewport: DESK });
    try {
      await tocando(s.page);
      await s.page.evaluate(() => document.querySelector('#como').scrollIntoView({ behavior: 'instant' }));
      await s.page.waitForTimeout(400);
      assert.equal((await video(s.page)).paused, true);
      await s.page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
      await tocando(s.page);
    } finally { await s.close(); }
  });

  it('sem o vídeo o topo continua completo, com a imagem calma', async () => {
    const s = await openPage({ viewport: DESK, blockVideo: true });
    try {
      await s.page.waitForSelector('.stage.video-failed', { timeout: 8000 });
      assert.equal(await s.page.isVisible('.hero-txt .hs-t'), true);
      assert.equal(await s.page.isVisible('.hero-txt .btn-acc'), true);
      const outros = s.consoleErrors.filter(m => !/ERR_FAILED|Failed to load resource|Failed to fetch|play\(\)/i.test(m));
      assert.deepEqual(outros, []);
    } finally { await s.close(); }
  });

  it('as frases que saíram do topo abrem a seção Parece familiar', async () => {
    const s = await openPage({ viewport: DESK });
    try {
      const txt = await s.page.evaluate(() => document.querySelector('#familiar .abertura').textContent.replace(/\s+/g, ' '));
      for (const f of ['Mil abas abertas na cabeça.', 'E cada app pede que você mude.', 'E se o app se adaptasse a você?'])
        assert.ok(txt.includes(f), f);
    } finally { await s.close(); }
  });
});
