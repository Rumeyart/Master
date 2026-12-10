'use strict';
// O texto do topo precisa ser legível sobre o vídeo em qualquer momento do vai e volta
// (pior pixel, glifos escondidos, véu aplicado), e sobre a imagem calma do movimento reduzido.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('child_process');
const os = require('os');
const path = require('path');
const { openPage, REPO, PY, PY_FLAGS } = require('./_harness');

const CONTRAST = path.join(REPO, 'tests/site-tdah/audit/contrast.py');
const TEMPOS = [0, 3, 6, 9, 12, 14.8];
const casos = [
  ['computador', { viewport: { width: 1280, height: 800 } }, TEMPOS],
  ['tela larga', { viewport: { width: 1920, height: 1080 } }, TEMPOS],
  ['celular baixo', { viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true }, TEMPOS],
  ['computador com movimento reduzido', { viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' }, [null]]
];

async function medirTela(s, nome) {
  const info = await s.page.evaluate(() => {
    const rr = r => [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)];
    const rgb = el => getComputedStyle(el).color.match(/\d+/g).slice(0, 3).map(Number);
    const linhas = el => { const r = document.createRange(); r.selectNodeContents(el); return [...r.getClientRects()].map(rr); };
    const l = document.querySelector('.hero-txt .hs-l'), t = document.querySelector('.hero-txt .hs-t');
    return { l: linhas(l), t: linhas(t), cl: rgb(l), ct: rgb(t) };
  });
  await s.page.evaluate(() => document.documentElement.classList.add('audit-hide'));
  const arq = path.join(os.tmpdir(), `topo-${nome}.png`);
  await s.page.screenshot({ path: arq });
  await s.page.evaluate(() => document.documentElement.classList.remove('audit-hide'));
  const medir = (caixa, cor) => Number(execFileSync(PY, [...PY_FLAGS, CONTRAST, '--one', arq, ...caixa.map(String), ...cor.map(String)], { encoding: 'utf8' }));
  return { l: Math.min(...info.l.map(c => medir(c, info.cl))), t: Math.min(...info.t.map(c => medir(c, info.ct))) };
}

describe('contraste do texto do topo', () => {
  for (const [nome, opts, tempos] of casos) {
    it(`${nome}: subtítulo 4.5:1 e título 3:1 no pior pixel em todo o vai e volta`, async () => {
      const s = await openPage(opts);
      try {
        await s.page.addStyleTag({ content: '.audit-hide .hs-in > *{visibility:hidden!important}' });
        if (tempos[0] !== null) {
          await s.page.waitForFunction(() => document.querySelector('#hero-video').readyState >= 2, null, { timeout: 15000 });
          // o servidor de teste não aceita Range de propósito; com o vídeo inteiro na memória dá para pular entre momentos
          await s.page.evaluate(async () => {
            const v = document.querySelector('#hero-video');
            const blob = await (await fetch(v.currentSrc)).blob();
            v.pause();
            await new Promise(r => { v.addEventListener('loadeddata', r, { once: true }); v.src = URL.createObjectURL(blob); });
          });
        } else {
          await s.page.waitForTimeout(800);
        }
        const piores = [];
        for (const t of tempos) {
          if (t !== null) {
            await s.page.evaluate(async tt => {
              const v = document.querySelector('#hero-video');
              v.pause();
              await new Promise(r => { v.addEventListener('seeked', r, { once: true }); v.currentTime = tt; });
            }, t);
            await s.page.waitForTimeout(150);
          }
          const m = await medirTela(s, `${opts.viewport.width}-${t}`);
          piores.push([t, m.l, m.t]);
        }
        const piorL = Math.min(...piores.map(p => p[1])), piorT = Math.min(...piores.map(p => p[2]));
        assert.ok(piorL >= 4.5 && piorT >= 3, `pior subtítulo ${piorL.toFixed(2)}, pior título ${piorT.toFixed(2)} | ` + JSON.stringify(piores.map(p => p.map(x => x === null ? x : +x.toFixed(2)))));
      } finally { await s.close(); }
    });
  }
});
