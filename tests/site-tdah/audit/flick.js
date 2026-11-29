'use strict';
// Teste de flick da skill Site de 10K (pipeline-scrub.md): rodadas de 120, 240 e 360 px,
// sempre do topo, uma batida de 400 ms entre flicks. Uso: node tests/site-tdah/audit/flick.js
const { openPage } = require('../_harness');

(async () => {
  const s = await openPage({ viewport: { width: 1280, height: 800 } });
  await s.page.waitForSelector('.stage.video-ready', { timeout: 15000 });
  const range = await s.page.evaluate(() => document.querySelector('#hero').offsetHeight - innerHeight);
  const resultado = {};
  let ok = true;
  for (const step of [120, 240, 360]) {
    await s.page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await s.page.waitForTimeout(800);
    const passos = Math.ceil(range / step) + 1;
    const cheio = [0, 0, 0, 0], seguidos = [0, 0, 0, 0], melhor = [0, 0, 0, 0];
    for (let i = 0; i < passos; i++) {
      await s.page.evaluate(v => window.scrollBy({ top: v, behavior: 'instant' }), i === 0 ? 0 : step);
      await s.page.waitForTimeout(400);
      const ops = await s.page.evaluate(() => [...document.querySelectorAll('.band')].map(b => parseFloat(getComputedStyle(b).opacity)));
      ops.forEach((o, n) => {
        if (o >= 0.99) { cheio[n]++; seguidos[n]++; melhor[n] = Math.max(melhor[n], seguidos[n]); } else seguidos[n] = 0;
      });
    }
    resultado[step] = { passos, cheio, melhorSequencia: melhor };
    if (step === 120 && melhor.some(m => m < 5)) ok = false;
    if (step === 360 && cheio.some(c => c < 1)) ok = false;
  }
  console.log(JSON.stringify(resultado));
  console.log(ok ? 'FLICK: PASSOU' : 'FLICK: FALHOU');
  await s.close();
  process.exit(ok ? 0 : 1);
})();
