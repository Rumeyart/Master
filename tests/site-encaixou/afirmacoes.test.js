'use strict';
// Card "Para quem": cada afirmação é um cartão retangular, no estilo dos quadradinhos do fundo.
// Os cartões rolam um por vez: arrastando com o mouse, tocando e deslizando, ou pelas setas
// (só ícone, quase transparentes até o mouse chegar perto).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { openPage, rolagemLateral, errosDaPagina } = require('./_harness');

async function abre(opts = {}) {
  const s = await openPage({ reducedMotion: 'reduce', ...opts });
  await s.page.click('.no-btn[data-i="2"]');
  await s.page.$eval('#p3 .afirma-caixa', el => el.scrollIntoView({ block: 'center' }));
  return s;
}
const estado = page => page.evaluate(() => {
  const u = document.querySelector('#p3 .afirma'), lis = [...u.children];
  const passo = lis[1].offsetTop - lis[0].offsetTop;
  return { idx: Math.round(u.scrollTop / passo), passo, top: u.scrollTop, n: lis.length,
    atual: lis.findIndex(l => l.getAttribute('aria-current') === 'true'),
    cima: document.querySelector('#p3 .seta-cima').dataset.fim === 'true', baixo: document.querySelector('#p3 .seta-baixo').dataset.fim === 'true' };
});

describe('afirmações em cartões que rolam', () => {
  it('quatro cartões do mesmo tamanho, num trilho que rola na vertical e trava em cada um', async () => {
    const s = await abre();
    try {
      const r = await s.page.evaluate(() => {
        const u = document.querySelector('#p3 .afirma'), cs = getComputedStyle(u);
        const lis = [...u.children].map(l => { const c = getComputedStyle(l); return { h: Math.round(l.offsetHeight), raio: parseFloat(c.borderTopLeftRadius), fundo: c.backgroundColor, borda: c.borderTopWidth }; });
        return { oy: cs.overflowY, snap: cs.scrollSnapType, vis: u.clientHeight, lis };
      });
      assert.equal(r.oy, 'auto');
      assert.match(r.snap, /y/);
      assert.equal(r.lis.length, 4);
      assert.equal(new Set(r.lis.map(l => l.h)).size, 1, 'cartões do mesmo tamanho');
      assert.equal(r.vis, r.lis[0].h, 'um cartão visível por vez');
      for (const l of r.lis) { assert.ok(l.raio >= 8, 'cantos arredondados como os quadradinhos'); assert.notEqual(l.fundo, 'rgba(0, 0, 0, 0)'); assert.equal(l.borda, '1px'); }
    } finally { await s.close(); }
  });

  it('setas só com ícone: sem texto, com nome para leitor de tela, quase transparentes longe do mouse', async () => {
    const s = await abre();
    try {
      await s.page.mouse.move(2, 2);
      const r = await s.page.evaluate(() => ['.seta-cima', '.seta-baixo'].map(q => { const b = document.querySelector('#p3 ' + q); return { txt: b.textContent.trim(), nome: b.getAttribute('aria-label'), svg: !!b.querySelector('svg'), op: parseFloat(getComputedStyle(b).opacity), tipo: b.tagName }; }));
      for (const b of r) { assert.equal(b.tipo, 'BUTTON'); assert.equal(b.txt, ''); assert.ok(b.nome && b.nome.length > 5); assert.ok(b.svg); }
      assert.ok(r[1].op > 0 && r[1].op < 0.3, `seta de baixo longe do mouse: ${r[1].op}`);
    } finally { await s.close(); }
  });

  it('a seta acende quando o mouse chega perto e fica inteira ao pousar nela', async () => {
    const s = await abre();
    try {
      const op = async () => { await s.page.waitForTimeout(400); return s.page.$eval('#p3 .seta-baixo', b => parseFloat(getComputedStyle(b).opacity)); };
      await s.page.mouse.move(2, 2);
      const longe = await op();
      const c = await s.page.$eval('#p3 .afirma-caixa', el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
      await s.page.mouse.move(c[0], c[1]);
      const perto = await op();
      await s.page.hover('#p3 .seta-baixo');
      const em = await op();
      assert.ok(perto > longe, `perto ${perto} > longe ${longe}`);
      assert.equal(em, 1);
    } finally { await s.close(); }
  });

  it('as setas passam de cartão em cartão e a de cima some no primeiro, a de baixo no último', async () => {
    const s = await abre();
    try {
      let e = await estado(s.page);
      assert.deepEqual([e.idx, e.atual, e.cima, e.baixo], [0, 0, true, false]);
      for (let i = 1; i <= 3; i++) { await s.page.click('#p3 .seta-baixo'); await s.page.waitForFunction(n => document.querySelector('#p3 .afirma').children[n].getAttribute('aria-current') === 'true', i); }
      e = await estado(s.page);
      assert.deepEqual([e.idx, e.cima, e.baixo], [3, false, true]);
      await s.page.click('#p3 .seta-cima');
      await s.page.waitForFunction(() => document.querySelector('#p3 .afirma').children[2].getAttribute('aria-current') === 'true');
      assert.equal((await estado(s.page)).idx, 2);
    } finally { await s.close(); }
  });

  it('clicar, segurar e arrastar para cima passa para o próximo cartão; para baixo, volta', async () => {
    const s = await abre();
    try {
      const c = await s.page.$eval('#p3 .afirma', el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2 - 40, r.top + r.height / 2]; });
      const p = (await estado(s.page)).passo;
      await s.page.mouse.move(c[0], c[1]); await s.page.mouse.down();
      await s.page.mouse.move(c[0], c[1] - p * 0.7, { steps: 6 }); await s.page.mouse.up();
      await s.page.waitForFunction(() => document.querySelector('#p3 .afirma').children[1].getAttribute('aria-current') === 'true');
      assert.equal((await estado(s.page)).idx, 1);
      await s.page.mouse.move(c[0], c[1]); await s.page.mouse.down();
      await s.page.mouse.move(c[0], c[1] + p * 0.7, { steps: 6 }); await s.page.mouse.up();
      await s.page.waitForFunction(() => document.querySelector('#p3 .afirma').children[0].getAttribute('aria-current') === 'true');
      assert.equal((await estado(s.page)).idx, 0);
    } finally { await s.close(); }
  });

  it('o teclado também passa: foco no trilho e seta para baixo', async () => {
    const s = await abre();
    try {
      await s.page.focus('#p3 .afirma');
      await s.page.keyboard.press('ArrowDown');
      await s.page.waitForFunction(() => document.querySelector('#p3 .afirma').children[1].getAttribute('aria-current') === 'true');
    } finally { await s.close(); }
  });

  it('no celular as setas ficam visíveis (não há mouse para chegar perto) e nada vaza da tela', async () => {
    for (const w of [320, 375]) {
      const s = await abre({ viewport: { width: w, height: 812 }, isMobile: true, hasTouch: true });
      try {
        const op = await s.page.$eval('#p3 .seta-baixo', b => parseFloat(getComputedStyle(b).opacity));
        assert.ok(op >= 0.5, `seta no toque: ${op}`);
        assert.ok(await rolagemLateral(s.page) <= 0, `rolagem lateral a ${w}px`);
        const h = await s.page.evaluate(() => { const u = document.querySelector('#p3 .afirma'); return [u.scrollHeight > u.clientHeight, [...u.children].every(l => l.scrollHeight <= l.clientHeight + 1)]; });
        assert.deepEqual(h, [true, true], 'texto inteiro dentro de cada cartão');
        assert.deepEqual(errosDaPagina(s.consoleErrors), []);
      } finally { await s.close(); }
    }
  });

  it('sem JS as quatro afirmações aparecem empilhadas, em cartões, sem setas', async () => {
    const s = await openPage({ js: false });
    try {
      const r = await s.page.evaluate(() => ({ n: document.querySelectorAll('#p3 .afirma li').length, visiveis: [...document.querySelectorAll('#p3 .afirma li')].every(l => l.offsetParent !== null), setas: [...document.querySelectorAll('#p3 .seta')].some(b => b.offsetParent !== null) }));
      assert.deepEqual(r, { n: 4, visiveis: true, setas: false });
    } finally { await s.close(); }
  });
});
