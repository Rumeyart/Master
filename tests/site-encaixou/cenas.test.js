'use strict';
// As cenas animadas no topo dos 4 cards de oferta. Versão de 17/12/2026: os desenhos e as animações
// do HTML que o Caio mandou (máquina modular, app com cartão flutuando, núcleo de IA com fluxos,
// documento sendo lido e conferido). Andam só enquanto estão na tela e ficam paradas com movimento reduzido.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { openPage, errosDaPagina } = require('./_harness');

const ORDEM = ['maquina', 'app', 'ia', 'documentos'];
const PECAS = {
  maquina: ['.mech-left', '.mech-top', '.mech-right', '.mech-core-piece', '.gear-big', '.mech-led'],
  app: ['.app-card-float', '.app-ping', '.app-bar'],
  ia: ['.flow-line', '.ai-core', '.ai-orbit'],
  documentos: ['.doc-scan', '.doc-line', '.doc-check']
};
const abrir = async opts => { const s = await openPage(opts); await s.page.goto(s.server.url + '/', { waitUntil: 'load' }); return s; };
const estadoAnim = (page, sel) => page.$eval(sel, el => { const c = getComputedStyle(el); return { nome: c.animationName, estado: c.animationPlayState }; });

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

  it('os desenhos são os do HTML do Caio, com todas as peças de cada um', async () => {
    const s = await abrir();
    try {
      for (const c of ORDEM) {
        for (const sel of PECAS[c]) {
          const n = await s.page.$$eval(`[data-cena="${c}"] ${sel}`, l => l.length);
          assert.ok(n > 0, `${c} tem ${sel}`);
        }
      }
      // os degradês de cada desenho não se confundem entre si: ids únicos na página
      const ids = await s.page.$$eval('[data-cena] [id]', l => l.map(e => e.id));
      assert.equal(new Set(ids).size, ids.length, 'ids repetidos: ' + ids);
    } finally { await s.close(); }
  });

  it('as cenas andam enquanto estão na tela e param quando saem dela', async () => {
    const s = await abrir();
    try {
      const p = s.page;
      await p.evaluate(() => window.scrollTo(0, 0));
      await p.waitForTimeout(400);
      assert.equal((await estadoAnim(p, '[data-cena="maquina"] .mech-left')).estado, 'paused', 'parada fora da tela');
      await p.$eval('#ofertas', el => el.scrollIntoView({ block: 'center' }));
      await p.waitForFunction(() => document.querySelector('[data-cena="maquina"]').dataset.visivel === 'sim', null, { timeout: 4000 });
      for (const c of ORDEM) {
        const a = await estadoAnim(p, `[data-cena="${c}"] ${PECAS[c][0]}`);
        assert.notEqual(a.nome, 'none', c + ' tem animação');
        assert.equal(a.estado, 'running', c + ' anda na tela');
      }
    } finally { await s.close(); }
  });

  it('com movimento reduzido, cada cena fica parada com a máquina montada', async () => {
    const s = await abrir({ reducedMotion: 'reduce' });
    try {
      const p = s.page;
      await p.$eval('#ofertas', el => el.scrollIntoView());
      await p.waitForTimeout(300);
      for (const c of ORDEM) {
        for (const sel of PECAS[c]) {
          const a = await estadoAnim(p, `[data-cena="${c}"] ${sel}`);
          assert.equal(a.nome, 'none', `${c} ${sel} parado`);
        }
      }
      const t = await p.$eval('[data-cena="maquina"] .mech-left', el => getComputedStyle(el).transform);
      assert.ok(t === 'none' || t === 'matrix(1, 0, 0, 1, 0, 0)', 'peça encaixada: ' + t);
      assert.deepEqual(errosDaPagina(s.consoleErrors), []);
    } finally { await s.close(); }
  });
});
