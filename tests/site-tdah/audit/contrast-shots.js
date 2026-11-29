'use strict';
// Auditoria do pior quadro, método preferido da skill: captura a página real naquela posição
// com os glifos escondidos (o véu continua) e salva as caixas do texto. contrast.py mede.
// Uso: node tests/site-tdah/audit/contrast-shots.js <pasta-de-saida>
const fs = require('fs');
const path = require('path');
const { openPage } = require('../_harness');
const OUT = process.argv[2];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const s = await openPage({ viewport: { width: 1280, height: 800 } });
  await s.page.waitForSelector('.stage.video-ready', { timeout: 15000 });
  await s.page.addStyleTag({ content: '.audit-hide .band .sv,.audit-hide .band .band-l,.audit-hide .band .chip,.audit-hide .band .band-k{visibility:hidden!important}' });
  const faixas = await s.page.evaluate(() => [...document.querySelectorAll('.band')].map(b => [Number(b.dataset.a), Number(b.dataset.b)]));
  const manifesto = [];
  for (let n = 0; n < faixas.length; n++) {
    const [a, b] = faixas[n];
    const f = Math.min(0.02, (b - a) / 3);
    const ini = n === 0 ? a + 0.002 : a + f + 0.01, fim = n === faixas.length - 1 ? b : b - f - 0.01;
    for (let i = 0; i < 4; i++) {
      const q = ini + (fim - ini) * (i / 3);
      await s.page.evaluate(v => { const h = document.querySelector('#hero'); scrollTo({ top: v * (h.offsetHeight - innerHeight), behavior: 'instant' }); }, q);
      await s.page.waitForTimeout(1400);
      const caixas = await s.page.evaluate(i => {
        const b = document.querySelectorAll('.band')[i];
        // caixas justas no texto: cada palavra do título e cada linha do subtítulo
        const rr = r => [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)];
        const palavras = [...b.querySelectorAll('.band-t .sv:not(.sv-blur) .w')].map(w => rr(w.getBoundingClientRect()));
        const l = b.querySelector('.band-l');
        let linhas = [];
        if (l) { const range = document.createRange(); range.selectNodeContents(l); linhas = [...range.getClientRects()].map(rr); }
        return { titulo: palavras, linha: linhas };
      }, n);
      await s.page.evaluate(() => document.documentElement.classList.add('audit-hide'));
      const arq = path.join(OUT, `faixa${n + 1}-${i}.png`);
      await s.page.screenshot({ path: arq });
      await s.page.evaluate(() => document.documentElement.classList.remove('audit-hide'));
      manifesto.push({ faixa: n + 1, q: Number(q.toFixed(3)), arq, ...caixas });
    }
  }
  fs.writeFileSync(path.join(OUT, 'manifesto.json'), JSON.stringify(manifesto, null, 1));
  await s.close();
})();
