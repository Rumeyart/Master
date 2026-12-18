'use strict';
// Contraste medido no navegador: cada texto visível contra o fundo real atrás dele
// (4.5:1, ou 3:1 em texto grande), o texto dos botões contra o preenchimento e o anel de foco (3:1).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { openPage } = require('./_harness');

// roda na página: converte qualquer cor CSS (oklch incluso) em sRGB pelo canvas
function medir() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  const pix = (cor, base) => {
    ctx.clearRect(0, 0, 1, 1);
    if (base) { ctx.fillStyle = `rgb(${base.join(',')})`; ctx.fillRect(0, 0, 1, 1); }
    ctx.fillStyle = cor; ctx.fillRect(0, 0, 1, 1);
    return [...ctx.getImageData(0, 0, 1, 1).data.slice(0, 3)];
  };
  const lum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const razao = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const fundo = el => {
    const cadeia = [];
    for (let e = el; e; e = e.parentElement) cadeia.unshift(getComputedStyle(e).backgroundColor);
    let c = [0, 0, 0];
    c = pix(getComputedStyle(document.documentElement).backgroundColor, c);
    for (const bg of cadeia) c = pix(bg, c);
    return c;
  };
  const ruins = [];
  for (const el of document.querySelectorAll('body *')) {
    const temTexto = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    if (!temTexto || el.closest('svg')) continue;
    const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
    if (!r.width || !r.height || cs.visibility === 'hidden' || el.closest('.sr-only, .visually-hidden, .skip')) continue;
    const bg = fundo(el), fg = pix(cs.color, bg);
    const tam = parseFloat(cs.fontSize), grande = tam >= 24 || (tam >= 18.66 && Number(cs.fontWeight) >= 700);
    const k = razao(fg, bg);
    if (k < (grande ? 3 : 4.5)) ruins.push(`${el.tagName.toLowerCase()}.${el.className} "${el.textContent.trim().slice(0, 30)}" ${k.toFixed(2)}`);
  }
  const foco = getComputedStyle(document.documentElement).getPropertyValue('--color-focus');
  const anel = razao(pix(foco, fundo(document.body)), fundo(document.body));
  return { ruins, anel };
}

const casos = [
  ['computador com JS', { viewport: { width: 1280, height: 800 } }],
  ['celular com JS', { viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true }],
  ['computador sem JS (todos os cards abertos)', { viewport: { width: 1280, height: 800 }, js: false }],
  ['celular sem JS', { viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true, js: false }]
];

describe('contraste', () => {
  for (const [nome, opts] of casos) {
    it(`${nome}: todo texto visível passa, e o anel de foco tem 3:1`, async () => {
      const s = await openPage({ ...opts, reducedMotion: 'reduce' });
      try {
        if (opts.js !== false) {
          // abre cada card e mede de novo, para cobrir o texto que só aparece com a trilha
          const ruins = [];
          ruins.push(...(await s.page.evaluate(medir)).ruins);
          for (let i = 0; i < 5; i++) {
            await s.page.click(`.no-btn[data-i="${i}"]`);
            ruins.push(...(await s.page.evaluate(medir)).ruins);
          }
          assert.deepEqual([...new Set(ruins)], []);
        } else {
          assert.deepEqual((await s.page.evaluate(medir)).ruins, []);
        }
        assert.ok((await s.page.evaluate(medir)).anel >= 3);
      } finally { await s.close(); }
    });
  }
});
