'use strict';
// A figura de linhas finas do topo (Hairline): módulos numa base e a peça que faltava,
// que desce e encaixa quando o cursor chega perto da vaga.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { openPage, errosDaPagina, ROOT_DIR } = require('./_harness');

// sha256 do kernel.js oficial (github.com/lucasmarkes/hairline, skills/hairline-create/kernel.js, commit 034f4bf)
const KERNEL_SHA = '47ebec7647174e04e4f59c0305277c2a1dab83a763676946b17fa1694e7952fe';

// um ponto da figura (unidades do viewBox 400 x 320) em coordenadas da página
async function ponto(page, [x, y]) {
  const r = await page.$eval('[data-hairline="encaixe"]', el => { const b = el.getBoundingClientRect(); return [b.left, b.top, b.width, b.height]; });
  return [r[0] + (x / 400) * r[2], r[1] + (y / 320) * r[3]];
}
const estado = page => page.$eval('[data-hairline="encaixe"]', el => el.dataset.estado);
const vaga = page => page.evaluate(() => window.hairline.figure.tour[window.hairline.figure.tour.length - 2]);

describe('figura do encaixe', () => {
  it('o kernel é o oficial, sem nenhuma alteração', () => {
    const buf = fs.readFileSync(path.join(ROOT_DIR, 'assets/js/hairline-kernel.js'));
    assert.equal(crypto.createHash('sha256').update(buf).digest('hex'), KERNEL_SHA);
  });

  it('monta como imagem descrita, com o desenho em 400 x 320', async () => {
    const s = await openPage({ reducedMotion: 'reduce' });
    try {
      const r = await s.page.evaluate(() => {
        const st = document.querySelector('[data-hairline="encaixe"]');
        const svg = st.querySelector('svg');
        return { role: st.getAttribute('role'), label: st.getAttribute('aria-label'), vb: svg && svg.getAttribute('viewBox'), paths: st.querySelectorAll('path').length, estado: st.dataset.estado };
      });
      assert.equal(r.role, 'img');
      assert.match(r.label, /peça/);
      assert.equal(r.vb, '0 0 400 320');
      assert.ok(r.paths > 20, `poucos traços: ${r.paths}`);
      assert.equal(r.estado, 'rest');
      assert.deepEqual(errosDaPagina(s.consoleErrors), []);
    } finally { await s.close(); }
  });

  it('em repouso só existe uma marca clara: o ponto da vaga', async () => {
    const s = await openPage({ reducedMotion: 'reduce' });
    try {
      const r = await s.page.evaluate(() => {
        const st = document.querySelector('[data-hairline="encaixe"]');
        return { hi: st.querySelectorAll('.hi').length, pontos: st.querySelectorAll('.dot:not(.m):not(.off)').length };
      });
      assert.deepEqual(r, { hi: 0, pontos: 1 });
    } finally { await s.close(); }
  });

  it('o cursor na vaga encaixa a peça, e longe dela a peça volta a flutuar', async () => {
    const s = await openPage({ reducedMotion: 'reduce' });
    try {
      const [x, y] = await ponto(s.page, await vaga(s.page));
      await s.page.mouse.move(x, y);
      await s.page.waitForFunction(() => document.querySelector('[data-hairline="encaixe"]').dataset.estado === 'encaixou', null, { timeout: 3000 });
      assert.ok(await s.page.$eval('[data-hairline="encaixe"]', el => el.querySelectorAll('.hi').length >= 1), 'a peça encaixada ganha o traço claro');
      const [fx, fy] = await ponto(s.page, [8, 8]);
      await s.page.mouse.move(fx, fy);
      await s.page.waitForFunction(() => document.querySelector('[data-hairline="encaixe"]').dataset.estado === 'rest', null, { timeout: 3000 });
    } finally { await s.close(); }
  });

  it('no celular, um toque na vaga encaixa a peça', async () => {
    const s = await openPage({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
    try {
      await s.page.$eval('[data-hairline="encaixe"]', el => el.scrollIntoView({ block: 'center' }));
      const [x, y] = await ponto(s.page, await vaga(s.page));
      await s.page.touchscreen.tap(x, y);
      await s.page.waitForFunction(() => document.querySelector('[data-hairline="encaixe"]').dataset.estado === 'encaixou', null, { timeout: 3000 });
    } finally { await s.close(); }
  });

  it('sozinha, mostra o encaixe uma vez e para em repouso', async () => {
    const s = await openPage();
    try {
      await s.page.waitForFunction(() => document.querySelector('[data-hairline="encaixe"]').dataset.estado === 'encaixou', null, { timeout: 10000 });
      await s.page.waitForFunction(() => document.querySelector('[data-hairline="encaixe"]').dataset.demo === 'fim', null, { timeout: 10000 });
      await s.page.waitForTimeout(3500);
      assert.equal(await estado(s.page), 'rest');
    } finally { await s.close(); }
  });

  it('sem JavaScript, a figura some e o texto do topo continua inteiro', async () => {
    const s = await openPage({ js: false });
    try {
      const r = await s.page.evaluate(() => ({
        figura: getComputedStyle(document.querySelector('.hero-figura')).display,
        h1: document.querySelector('.hero h1').getBoundingClientRect().height > 0
      }));
      assert.deepEqual(r, { figura: 'none', h1: true });
    } finally { await s.close(); }
  });
});
