'use strict';
// Task 7: entradas, letras que assentam, trilhas, pausa em aba escondida e movimento reduzido ao vivo.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { openPage } = require('./_harness');

const scrollTo = (page, y) => page.evaluate(v => window.scrollTo({ top: v, behavior: 'instant' }), y);
const kDe = (page, sel) => page.evaluate(s => parseFloat(document.querySelector(s).style.getPropertyValue('--k') || 'NaN'), sel);
const posTitulo = (page, sel, frac) => page.evaluate(([s, f]) => {
  const el = document.querySelector(s);
  return el.getBoundingClientRect().top + scrollY - innerHeight * f;
}, [sel, frac]);

describe('movimento da página', () => {
  it('entradas acontecem ao rolar e aposentam o escalonamento', async () => {
    const s = await openPage();
    try {
      await s.page.evaluate(() => document.querySelector('#como').scrollIntoView({ behavior: 'instant' }));
      await s.page.waitForTimeout(2200);
      const r = await s.page.evaluate(() => {
        const rv = document.querySelector('#como .reveal');
        const parts = [...rv.querySelectorAll('.part')];
        return { in: rv.classList.contains('in'), idle: rv.classList.contains('idle'),
          op: parts.map(p => getComputedStyle(p).opacity), d: parts.slice(1, 3).map(p => getComputedStyle(p).transitionDelay) };
      });
      assert.deepEqual(r, { in: true, idle: true, op: ['1', '1', '1', '1'], d: ['0s', '0s'] });
    } finally { await s.close(); }
  });

  it('as letras do título assentam com o scroll e desmontam ao voltar', async () => {
    const s = await openPage();
    try {
      const sel = '#t-familiar';
      await s.page.waitForTimeout(900);
      assert.equal(await kDe(s.page, sel), 0);
      await scrollTo(s.page, await posTitulo(s.page, sel, 0.38));
      await s.page.waitForFunction(q => document.querySelector(q).style.getPropertyValue('--k') === '1.000', sel, { timeout: 3000 }).catch(() => {});
      assert.equal(await kDe(s.page, sel), 1);
      await scrollTo(s.page, 0);
      await s.page.waitForTimeout(900);
      assert.equal(await kDe(s.page, sel), 0);
      assert.equal(await s.page.locator(`${sel} .sr-only`).textContent(), 'Não é falta de força de vontade.');
    } finally { await s.close(); }
  });

  it('as trilhas se desenham conforme o scroll avança', async () => {
    const s = await openPage();
    try {
      const off = () => s.page.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.trilha path')).strokeDashoffset));
      await scrollTo(s.page, await posTitulo(s.page, '.trilha', 0.85));
      await s.page.waitForTimeout(250);
      const a = await off();
      await s.page.evaluate(() => window.scrollBy({ top: innerHeight * 0.35, behavior: 'instant' }));
      await s.page.waitForTimeout(250);
      const b = await off();
      assert.ok(a > 0.8 && b < a - 0.2, `offset ${a} -> ${b}`);
    } finally { await s.close(); }
  });

  it('aba escondida pausa as animações', async () => {
    const s = await openPage();
    try {
      const pausada = (hidden) => s.page.evaluate(h => {
        Object.defineProperty(document, 'hidden', { configurable: true, get: () => h });
        document.dispatchEvent(new Event('visibilitychange'));
        return document.body.classList.contains('paused');
      }, hidden);
      assert.equal(await pausada(true), true);
      assert.equal(await pausada(false), false);
    } finally { await s.close(); }
  });

  it('movimento reduzido ligado no meio da visita fixa o estado final, e desligado devolve ao scroll', async () => {
    const s = await openPage();
    try {
      await s.page.waitForTimeout(300);
      await s.page.emulateMedia({ reducedMotion: 'reduce' });
      await s.page.waitForTimeout(300);
      const fixo = await s.page.evaluate(() => ({
        k: parseFloat(document.querySelector('#t-familiar').style.getPropertyValue('--k')),
        trilha: parseFloat(getComputedStyle(document.querySelector('.trilha path')).strokeDashoffset),
        cria: getComputedStyle(document.querySelector('#cria .part')).opacity
      }));
      assert.deepEqual(fixo, { k: 1, trilha: 0, cria: '1' });
      await s.page.emulateMedia({ reducedMotion: 'no-preference' });
      await s.page.waitForTimeout(900);
      assert.equal(await kDe(s.page, '#t-familiar'), 0);
    } finally { await s.close(); }
  });

  it('as frases de Parece familiar ganham tinta letra por letra com o scroll', async () => {
    const s = await openPage();
    try {
      const sel = '.frases li:nth-child(3)';
      await s.page.waitForTimeout(900);
      assert.equal(await kDe(s.page, sel), 0);
      await scrollTo(s.page, await posTitulo(s.page, sel, 0.38));
      await s.page.waitForFunction(q => document.querySelector(q).style.getPropertyValue('--k') === '1.000', sel, { timeout: 3000 }).catch(() => {});
      assert.equal(await kDe(s.page, sel), 1);
      assert.equal(await s.page.locator(`${sel} .sr-only`).textContent(), 'Cinco apps. Cinco jeitos de pensar.');
      assert.ok(await s.page.locator(`${sel} .c`).count() > 20);
    } finally { await s.close(); }
  });

  it('o destaque das letras desliza até o lugar, sem pular junto com a roda do mouse', async () => {
    const s = await openPage();
    try {
      const sel = '#t-familiar';
      await s.page.waitForTimeout(400);
      assert.equal(await kDe(s.page, sel), 0);
      const y = await posTitulo(s.page, sel, 0.4);
      // pula a rolagem de uma vez e registra o --k a cada quadro por 1,5 s
      const valores = await s.page.evaluate(([alvoY, q]) => new Promise(ok => {
        const el = document.querySelector(q), vals = [], t0 = performance.now();
        window.scrollTo({ top: alvoY, behavior: 'instant' });
        (function amostra() {
          vals.push(parseFloat(el.style.getPropertyValue('--k') || '0'));
          if (performance.now() - t0 < 1500) requestAnimationFrame(amostra); else ok(vals);
        })();
      }), [y, sel]);
      const intermediarios = valores.filter(v => v > 0.02 && v < 0.98);
      assert.ok(intermediarios.length >= 3, `valores no caminho: ${intermediarios.length} (${valores.slice(0, 12).join(', ')})`);
      assert.equal(valores[valores.length - 1], 1);
    } finally { await s.close(); }
  });
});
