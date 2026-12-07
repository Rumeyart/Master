'use strict';
// Task 6, refeita pelo comentário do Caio (07/12/2026): ilustrações detalhadas e bem acabadas,
// com camadas preenchidas (não só traço) nos 3 desenhos de #cria e nos 5 ícones de #jeito.
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { openPage } = require('./_harness');

describe('ilustrações em SVG', () => {
  let s;
  before(async () => { s = await openPage(); });
  after(async () => { await s.close(); });

  it('#jeito tem 5 ícones e #cria tem 3 ilustrações, todos decorativos', async () => {
    const r = await s.page.evaluate(() => {
      const ico = [...document.querySelectorAll('#jeito svg.ico')];
      const draw = [...document.querySelectorAll('#cria svg.draw')];
      return { ico: ico.length, draw: draw.length, hidden: ico.concat(draw).every(svg => svg.getAttribute('aria-hidden') === 'true') };
    });
    assert.deepEqual(r, { ico: 5, draw: 3, hidden: true });
  });

  it('cada ilustração é detalhada: muitas formas, várias preenchidas e com sombra suave', async () => {
    const r = await s.page.evaluate(() => [...document.querySelectorAll('#cria svg.draw')].map(svg => {
      const formas = [...svg.querySelectorAll('path, rect, circle, ellipse, polyline, line')];
      const cheias = formas.filter(f => { const c = getComputedStyle(f).fill; return c && c !== 'none'; });
      return { formas: formas.length, cheias: cheias.length, sombra: !!svg.querySelector('filter feDropShadow') };
    }));
    r.forEach((d, i) => {
      assert.ok(d.formas >= 30, `ilustração ${i + 1}: ${d.formas} formas`);
      assert.ok(d.cheias >= 18, `ilustração ${i + 1}: ${d.cheias} formas preenchidas`);
      assert.equal(d.sombra, true, `ilustração ${i + 1}: sombra`);
    });
  });

  it('cada ícone tem duas camadas: preenchimento claro e traço', async () => {
    const r = await s.page.evaluate(() => [...document.querySelectorAll('#jeito svg.ico')].map(svg => {
      const formas = [...svg.querySelectorAll('path, rect, circle, ellipse, line')];
      return { formas: formas.length, cheias: formas.filter(f => getComputedStyle(f).fill !== 'none').length };
    }));
    r.forEach((d, i) => {
      assert.ok(d.formas >= 5, `ícone ${i + 1}: ${d.formas} formas`);
      assert.ok(d.cheias >= 2, `ícone ${i + 1}: ${d.cheias} preenchidas`);
    });
  });

  it('ids internos das ilustrações não se repetem na página', async () => {
    const dup = await s.page.evaluate(() => {
      const ids = [...document.querySelectorAll('svg [id]')].map(e => e.id);
      return ids.filter((id, i) => ids.indexOf(id) !== i);
    });
    assert.deepEqual(dup, []);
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
