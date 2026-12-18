'use strict';
// Trilha de 5 etapas: cada botão abre um card abaixo dele, uma etapa por vez,
// e a seguinte fica marcada como "próximo". Sem JS, os 5 cards aparecem em sequência.
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { openPage } = require('./_harness');

const visiveis = page => page.evaluate(() => [...document.querySelectorAll('.card-p')]
  .filter(p => p.offsetParent !== null).map(p => p.id));

for (const vp of [{ width: 1280, height: 800 }, { width: 375, height: 812 }]) {
  describe(`trilha em ${vp.width}x${vp.height}`, () => {
    let s;
    before(async () => { s = await openPage({ viewport: vp, isMobile: vp.width < 500, hasTouch: vp.width < 500 }); });
    after(async () => { await s.close(); });

    it('começa fechada, com a etapa 1 marcada como próxima', async () => {
      assert.deepEqual(await visiveis(s.page), []);
      assert.equal(await s.page.evaluate(() => document.querySelector('.no-btn[data-i="0"]').classList.contains('proximo')), true);
    });

    it('clicar na etapa 2 abre só o card dela e marca a 3 como próxima', async () => {
      await s.page.click('.no-btn[data-i="1"]');
      assert.deepEqual(await visiveis(s.page), ['p2']);
      const r = await s.page.evaluate(() => ({
        aberto: document.querySelector('.no-btn[data-i="1"]').getAttribute('aria-expanded'),
        prox: document.querySelector('.no-btn[data-i="2"]').classList.contains('proximo')
      }));
      assert.deepEqual(r, { aberto: 'true', prox: true });
    });

    it('o botão "Como funciona →" do card 3 abre o card 4', async () => {
      await s.page.click('.no-btn[data-i="2"]');
      await s.page.click('#p3 [data-ir="3"]');
      assert.deepEqual(await visiveis(s.page), ['p4']);
    });

    it('cada pergunta do card 5 mostra só a sua resposta', async () => {
      await s.page.click('#p4 [data-ir="4"]');
      for (const [q, r] of [['r2', 'r2'], ['r4', 'r4'], ['r1', 'r1']]) {
        await s.page.click(`.q-btn[aria-controls="${q}"]`);
        const vis = await s.page.evaluate(() => [...document.querySelectorAll('.q-resp')].filter(p => p.offsetParent !== null).map(p => p.id));
        assert.deepEqual(vis, [r]);
      }
    });
  });
}

describe('trilha sem JavaScript', () => {
  it('mostra os 5 cards em sequência', async () => {
    const s = await openPage({ js: false });
    try {
      assert.deepEqual(await visiveis(s.page), ['p1', 'p2', 'p3', 'p4', 'p5']);
    } finally { await s.close(); }
  });
});
