'use strict';
// Correção da revisão final: o texto do topo parado precisa ser legível sobre a imagem
// em qualquer aparelho que cai nos portões (pior pixel, glifos escondidos, véu aplicado).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('child_process');
const os = require('os');
const path = require('path');
const { openPage, REPO } = require('./_harness');

const CONTRAST = path.join(REPO, 'tests/site-tdah/audit/contrast.py');
const casos = [
  ['computador com movimento reduzido', { viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' }],
  ['tela larga com movimento reduzido', { viewport: { width: 1920, height: 1080 }, reducedMotion: 'reduce' }],
  ['celular baixo', { viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true }]
];

describe('contraste do topo parado', () => {
  for (const [nome, opts] of casos) {
    it(`${nome}: subtítulo 4.5:1 e título 3:1 no pior pixel`, async () => {
      const s = await openPage(opts);
      try {
        await s.page.waitForTimeout(800);
        const info = await s.page.evaluate(() => {
          const rr = r => [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)];
          const rgb = el => getComputedStyle(el).color.match(/\d+/g).slice(0, 3).map(Number);
          const linhas = el => { const r = document.createRange(); r.selectNodeContents(el); return [...r.getClientRects()].map(rr); };
          const l = document.querySelector('.hs-l'), t = document.querySelector('.hs-t');
          return { l: linhas(l), t: linhas(t), cl: rgb(l), ct: rgb(t) };
        });
        await s.page.addStyleTag({ content: '.hero-static .hs-in *{visibility:hidden!important}' });
        await s.page.waitForTimeout(100);
        const arq = path.join(os.tmpdir(), `estatico-${opts.viewport.width}x${opts.viewport.height}.png`);
        await s.page.screenshot({ path: arq });
        const medir = (caixa, cor) => Number(execFileSync('python3', ['-I', CONTRAST, '--one', arq, ...caixa.map(String), ...cor.map(String)], { encoding: 'utf8' }));
        const piorL = Math.min(...info.l.map(c => medir(c, info.cl)));
        const piorT = Math.min(...info.t.map(c => medir(c, info.ct)));
        assert.ok(piorL >= 4.5, `subtítulo ${piorL.toFixed(2)}`);
        assert.ok(piorT >= 3, `título ${piorT.toFixed(2)}`);
      } finally { await s.close(); }
    });
  }
});
