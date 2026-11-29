'use strict';
// Task 6: ícones dos princípios, desenhos dos itens, logo em contorno e ícone da aba.
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { openPage } = require('./_harness');

describe('desenhos em SVG', () => {
  let s;
  before(async () => { s = await openPage(); });
  after(async () => { await s.close(); });

  it('#jeito tem 5 ícones e #cria tem 3 desenhos, decorativos e prontos para se desenhar', async () => {
    const r = await s.page.evaluate(() => {
      const ico = [...document.querySelectorAll('#jeito svg.ico')];
      const draw = [...document.querySelectorAll('#cria svg.draw')];
      const all = ico.concat(draw);
      return {
        ico: ico.length, draw: draw.length,
        hidden: all.every(svg => svg.getAttribute('aria-hidden') === 'true'),
        semPathLength: all.flatMap(svg => [...svg.querySelectorAll('path')]).filter(p => p.getAttribute('pathLength') !== '1').length,
        vazios: all.filter(svg => svg.querySelectorAll('path').length === 0).length
      };
    });
    assert.deepEqual(r, { ico: 5, draw: 3, hidden: true, semPathLength: 0, vazios: 0 });
  });

  it('tem ícone da aba em SVG', async () => {
    assert.equal(await s.page.locator('link[rel="icon"][type="image/svg+xml"]').count(), 1);
  });

  it('o rodapé mostra a marca em contorno, carregada', async () => {
    const r = await s.page.evaluate(async () => {
      const img = document.querySelector('.marca-grande img[src$="marca-contorno.svg"]');
      if (!img) return { existe: false };
      img.loading = 'eager';
      await img.decode().catch(() => {});
      return { existe: true, largura: img.naturalWidth };
    });
    assert.equal(r.existe, true);
    assert.ok(r.largura > 0);
    const txt = await (await fetch(s.server.url + '/assets/img/marca-contorno.svg')).text();
    assert.match(txt, /viewBox="0 0 2800 892"/);
  });
});
