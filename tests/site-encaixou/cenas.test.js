'use strict';
// As cenas animadas no topo dos 4 cards de oferta (pedido do Caio, 17/12/2026):
// peças que se encaixam, duas pessoas conversando, um robozinho trabalhando e dois documentos
// passando informação de um para o outro. Interativas pelo card e paradas com movimento reduzido.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { openPage, errosDaPagina } = require('./_harness');

const ORDEM = ['montagem', 'conversa', 'robo', 'documentos'];
const abrir = async opts => { const s = await openPage(opts); await s.page.goto(s.server.url + '/', { waitUntil: 'load' }); return s; };
const estado = (page, c) => page.$eval(`[data-cena="${c}"]`, el => el.dataset.estado || '');

describe('cenas dos cards de oferta', () => {
  it('cada card de oferta tem a sua cena, decorativa, no topo', async () => {
    const s = await abrir();
    try {
      const cenas = await s.page.$$eval('#ofertas .oferta', as => as.map(a => {
        const c = a.firstElementChild;
        return { cena: c && c.dataset.cena, oculta: c && c.getAttribute('aria-hidden'), svg: !!(c && c.querySelector('svg')), formas: c ? c.querySelectorAll('svg *').length : 0 };
      }));
      assert.deepEqual(cenas.map(c => c.cena), ORDEM);
      for (const c of cenas) {
        assert.equal(c.oculta, 'true', c.cena + ' é decorativa');
        assert.ok(c.svg && c.formas > 8, c.cena + ' desenhou a cena');
      }
      assert.deepEqual(errosDaPagina(s.consoleErrors), []);
    } finally { await s.close(); }
  });

  it('as peças se encaixam com o mouse no card e se soltam quando ele sai', async () => {
    const s = await abrir();
    try {
      const p = s.page;
      await p.$eval('[data-cena="montagem"]', el => el.scrollIntoView({ block: 'center' }));
      await p.mouse.move(2, 2);
      await p.waitForFunction(() => document.querySelector('[data-cena="montagem"]').dataset.estado === 'solto', null, { timeout: 6000 });
      const b = await p.$eval('#ofertas .oferta', el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
      await p.mouse.move(b[0], b[1]);
      await p.waitForFunction(() => document.querySelector('[data-cena="montagem"]').dataset.estado === 'montado', null, { timeout: 4000 });
      await p.mouse.move(2, 2);
      await p.waitForFunction(() => document.querySelector('[data-cena="montagem"]').dataset.estado === 'solto', null, { timeout: 4000 });
    } finally { await s.close(); }
  });

  it('na conversa, o lado do mouse escolhe quem fala', async () => {
    const s = await abrir();
    try {
      const p = s.page;
      await p.$eval('[data-cena="conversa"]', el => el.scrollIntoView({ block: 'center' }));
      const r = await p.$eval('[data-cena="conversa"]', el => { const b = el.getBoundingClientRect(); return [b.left, b.top, b.width, b.height]; });
      await p.mouse.move(r[0] + r[2] * 0.1, r[1] + r[3] / 2);
      await p.waitForFunction(() => document.querySelector('[data-cena="conversa"]').dataset.estado.startsWith('esquerda'), null, { timeout: 4000 });
      await p.mouse.move(r[0] + r[2] * 0.9, r[1] + r[3] / 2);
      await p.waitForFunction(() => document.querySelector('[data-cena="conversa"]').dataset.estado.startsWith('direita'), null, { timeout: 4000 });
    } finally { await s.close(); }
  });

  it('o robô e os documentos trabalham enquanto estão na tela', async () => {
    const s = await abrir();
    try {
      const p = s.page;
      for (const c of ['robo', 'documentos']) {
        await p.$eval(`[data-cena="${c}"]`, el => el.scrollIntoView({ block: 'center' }));
        const vistos = new Set();
        for (let i = 0; i < 14; i++) { vistos.add(await estado(p, c)); await p.waitForTimeout(400); }
        const esperado = c === 'robo' ? ['levando', 'voltando'] : ['passando', 'pronto'];
        for (const e of esperado) assert.ok(vistos.has(e), `${c} passou por ${e} (viu ${[...vistos]})`);
      }
    } finally { await s.close(); }
  });

  it('com movimento reduzido, cada cena fica parada num quadro que conta a história', async () => {
    const s = await abrir({ reducedMotion: 'reduce' });
    try {
      const p = s.page;
      await p.$eval('#ofertas', el => el.scrollIntoView());
      await p.waitForTimeout(300);
      const antes = await Promise.all(ORDEM.map(c => estado(p, c)));
      const desenho = () => p.$$eval('[data-cena] svg', ss => ss.map(s => s.innerHTML));
      const d1 = await desenho();
      await p.waitForTimeout(900);
      assert.deepEqual(await desenho(), d1, 'nada se mexe');
      assert.deepEqual(antes, ['montado', 'esquerda-falando', 'levando', 'passando']);
      assert.deepEqual(errosDaPagina(s.consoleErrors), []);
    } finally { await s.close(); }
  });
});
