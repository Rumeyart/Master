'use strict';
// Card "Para quem": cada afirmação é um cartão retangular, no estilo dos quadradinhos do fundo.
// Os cartões rolam um por vez: arrastando com o mouse, tocando e deslizando, ou pelas setas
// (só ícone, quase transparentes até o mouse chegar perto).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const parado = t => t === 'none' || t === 'matrix(1, 0, 0, 1, 0, 0)';
const { openPage, rolagemLateral, errosDaPagina } = require('./_harness');

async function abre(opts = {}) {
  const s = await openPage({ reducedMotion: 'reduce', ...opts });
  await s.page.click('.no-btn[data-i="2"]');
  await s.page.$eval('#p3 .afirma-caixa', el => el.scrollIntoView({ block: 'center' }));
  await s.page.waitForTimeout(150); // o tamanho único é medido quando o card aparece
  return s;
}
const estado = page => page.evaluate(() => {
  const u = document.querySelector('#p3 .afirma'), lis = [...u.children];
  const passo = lis[1].offsetTop - lis[0].offsetTop;
  return { idx: Math.round(u.scrollTop / passo), passo, top: u.scrollTop, n: lis.length,
    atual: lis.findIndex(l => l.getAttribute('aria-current') === 'true'),
    cima: document.querySelector('#p3 .seta-cima').dataset.fim === 'true', baixo: document.querySelector('#p3 .seta-baixo').dataset.fim === 'true' };
});

describe('afirmações em cartões que rolam', () => {
  it('quatro cartões do mesmo tamanho, num trilho que rola na vertical', async () => {
    const s = await abre();
    try {
      const r = await s.page.evaluate(() => {
        const u = document.querySelector('#p3 .afirma'), cs = getComputedStyle(u);
        const lis = [...u.children].map(l => { const c = getComputedStyle(l); return { h: Math.round(l.offsetHeight), raio: parseFloat(c.borderTopLeftRadius), fundo: c.backgroundColor, borda: c.borderTopWidth }; });
        return { oy: cs.overflowY, snap: cs.scrollSnapType, vis: u.clientHeight, lis };
      });
      assert.equal(r.oy, 'auto');
      assert.equal(r.lis.length, 4);
      assert.equal(new Set(r.lis.map(l => l.h)).size, 1, 'cartões do mesmo tamanho');
      assert.ok(r.vis >= r.lis[0].h && r.vis <= r.lis[0].h * 1.16 + 24, `um cartão visível por vez (janela ${r.vis}, cartão ${r.lis[0].h})`);
      for (const l of r.lis) { assert.ok(l.raio >= 8, 'cantos arredondados como os quadradinhos'); assert.notEqual(l.fundo, 'rgba(0, 0, 0, 0)'); assert.equal(l.borda, '1px'); }
    } finally { await s.close(); }
  });

  it('setas só com ícone: sem texto, com nome para leitor de tela, quase transparentes longe do mouse', async () => {
    const s = await abre();
    try {
      await s.page.mouse.move(2, 2); await s.page.waitForTimeout(200);
      const r = await s.page.evaluate(() => ['.seta-cima', '.seta-baixo'].map(q => { const b = document.querySelector('#p3 ' + q); return { txt: b.textContent.trim(), nome: b.getAttribute('aria-label'), svg: !!b.querySelector('svg'), op: parseFloat(getComputedStyle(b).opacity), tipo: b.tagName }; }));
      for (const b of r) { assert.equal(b.tipo, 'BUTTON'); assert.equal(b.txt, ''); assert.ok(b.nome && b.nome.length > 5); assert.ok(b.svg); }
      assert.ok(r[1].op > 0 && r[1].op < 0.3, `seta de baixo longe do mouse: ${r[1].op}`);
    } finally { await s.close(); }
  });

  it('a seta acende quando o mouse chega perto e fica inteira ao pousar nela', async () => {
    const s = await abre();
    try {
      const op = async () => { await s.page.waitForTimeout(400); return s.page.$eval('#p3 .seta-baixo', b => parseFloat(getComputedStyle(b).opacity)); };
      await s.page.mouse.move(2, 2);
      const longe = await op();
      const c = await s.page.$eval('#p3 .afirma-caixa', el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
      await s.page.mouse.move(c[0], c[1]);
      const perto = await op();
      await s.page.hover('#p3 .seta-baixo');
      const em = await op();
      assert.ok(perto > longe, `perto ${perto} > longe ${longe}`);
      assert.equal(em, 1);
    } finally { await s.close(); }
  });

  it('as setas passam de cartão em cartão e a de cima some no primeiro, a de baixo no último', async () => {
    const s = await abre();
    try {
      let e = await estado(s.page);
      assert.deepEqual([e.idx, e.atual, e.cima, e.baixo], [0, 0, true, false]);
      for (let i = 1; i <= 3; i++) { await s.page.click('#p3 .seta-baixo'); await s.page.waitForFunction(n => document.querySelector('#p3 .afirma').children[n].getAttribute('aria-current') === 'true', i); }
      e = await estado(s.page);
      assert.deepEqual([e.idx, e.cima, e.baixo], [3, false, true]);
      await s.page.click('#p3 .seta-cima');
      await s.page.waitForFunction(() => document.querySelector('#p3 .afirma').children[2].getAttribute('aria-current') === 'true');
      assert.equal((await estado(s.page)).idx, 2);
    } finally { await s.close(); }
  });

  it('clicar, segurar e arrastar para cima passa para o próximo cartão; para baixo, volta', async () => {
    const s = await abre();
    try {
      const c = await s.page.$eval('#p3 .afirma', el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2 - 40, r.top + r.height / 2]; });
      const p = (await estado(s.page)).passo;
      await s.page.mouse.move(c[0], c[1]); await s.page.mouse.down();
      await s.page.mouse.move(c[0], c[1] - p * 0.7, { steps: 6 }); await s.page.mouse.up();
      await s.page.waitForFunction(() => document.querySelector('#p3 .afirma').children[1].getAttribute('aria-current') === 'true');
      assert.equal((await estado(s.page)).idx, 1);
      await s.page.mouse.move(c[0], c[1]); await s.page.mouse.down();
      await s.page.mouse.move(c[0], c[1] + p * 0.7, { steps: 6 }); await s.page.mouse.up();
      await s.page.waitForFunction(() => document.querySelector('#p3 .afirma').children[0].getAttribute('aria-current') === 'true');
      assert.equal((await estado(s.page)).idx, 0);
    } finally { await s.close(); }
  });

  it('o teclado também passa: foco no trilho e seta para baixo', async () => {
    const s = await abre();
    try {
      await s.page.focus('#p3 .afirma');
      await s.page.keyboard.press('ArrowDown');
      await s.page.waitForFunction(() => document.querySelector('#p3 .afirma').children[1].getAttribute('aria-current') === 'true');
    } finally { await s.close(); }
  });

  it('no celular as setas ficam visíveis (não há mouse para chegar perto) e nada vaza da tela', async () => {
    for (const w of [320, 375]) {
      const s = await abre({ viewport: { width: w, height: 812 }, isMobile: true, hasTouch: true });
      try {
        const op = await s.page.$eval('#p3 .seta-baixo', b => parseFloat(getComputedStyle(b).opacity));
        assert.ok(op >= 0.5, `seta no toque: ${op}`);
        assert.ok(await rolagemLateral(s.page) <= 0, `rolagem lateral a ${w}px`);
        const h = await s.page.evaluate(() => { const u = document.querySelector('#p3 .afirma'); return [u.scrollHeight > u.clientHeight, [...u.children].every(l => l.scrollHeight <= l.clientHeight + 1)]; });
        assert.deepEqual(h, [true, true], 'texto inteiro dentro de cada cartão');
        assert.deepEqual(errosDaPagina(s.consoleErrors), []);
      } finally { await s.close(); }
    }
  });

  it('o tamanho único é o da maior frase: sem sobra de borda em cima e embaixo', async () => {
    for (const vp of [{ width: 1280, height: 800 }, { width: 375, height: 812 }, { width: 320, height: 700 }]) {
      const s = await abre({ viewport: vp });
      try {
        await s.page.waitForTimeout(300);
        const r = await s.page.evaluate(() => {
          const u = document.querySelector('#p3 .afirma');
          const lis = [...u.children];
          const h = lis[0].offsetHeight;
          const mede = lis.map(l => { const c = getComputedStyle(l); const rg = document.createRange(); rg.selectNodeContents(l); return rg.getBoundingClientRect().height + parseFloat(c.paddingTop) + parseFloat(c.paddingBottom) + 2; });
          return { h, minimo: parseFloat(getComputedStyle(lis[0]).minHeight) || 0, maior: Math.max(...mede), iguais: new Set(lis.map(l => l.offsetHeight)).size, sobra: lis.every(l => l.scrollHeight <= l.clientHeight + 1) };
        });
        assert.equal(r.iguais, 1);
        assert.ok(r.sobra, 'texto cabe inteiro');
        assert.ok(r.h <= Math.max(r.maior + 12, r.minimo + 1), `cartão ${r.h}: o maior entre a maior frase (${r.maior}) e o mínimo (${r.minimo}) a ${vp.width}px`);
      } finally { await s.close(); }
    }
  });

  it('cartão em 3D: inclina para o mouse ao passar por cima, volta ao sair e e acende a linha', async () => {
    const s = await abre({ reducedMotion: 'no-preference' });
    try {
      const li = '#p3 .afirma li:first-child';
      const tr = () => s.page.$eval(li, l => getComputedStyle(l).transform);
      await s.page.mouse.move(2, 2); await s.page.waitForTimeout(400);
      assert.ok(parado(await tr()), 'parado');
      const b = await s.page.$eval(li, l => { const r = l.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; });
      await s.page.mouse.move(b[0] + b[2] * 0.85, b[1] + b[3] * 0.2, { steps: 4 }); await s.page.waitForTimeout(400);
      const dentro = await tr();
      assert.match(dentro, /^matrix3d\(/, 'transformação 3D ao passar o mouse');
      await s.page.mouse.move(b[0] + b[2] * 0.15, b[1] + b[3] * 0.8, { steps: 4 }); await s.page.waitForTimeout(400);
      assert.notEqual(await tr(), dentro, 'a inclinação acompanha o mouse');
      await s.page.mouse.move(2, 2); await s.page.waitForTimeout(500);
      assert.ok(parado(await tr()), 'parado');
    } finally { await s.close(); }
  });

  it('com movimento reduzido o cartão não inclina', async () => {
    const s = await abre({ reducedMotion: 'reduce' });
    try {
      const b = await s.page.$eval('#p3 .afirma li', l => { const r = l.getBoundingClientRect(); return [r.left + r.width * 0.8, r.top + r.height * 0.2]; });
      await s.page.mouse.move(b[0], b[1], { steps: 3 }); await s.page.waitForTimeout(300);
      assert.ok(parado(await s.page.$eval('#p3 .afirma li', l => getComputedStyle(l).transform)));
    } finally { await s.close(); }
  });

  it('pilha em profundidade: o cartão de trás aparece menor e mais apagado, o que passa sai inclinando e some', async () => {
    const s = await abre({ reducedMotion: 'no-preference' });
    try {
      await s.page.mouse.move(2, 2); await s.page.waitForTimeout(300);
      const f = () => s.page.evaluate(() => [...document.querySelectorAll('#p3 .afirma li')].map(l => { const c = getComputedStyle(l); return { t: c.transform, o: parseFloat(c.opacity) }; }));
      let e = await f();
      assert.ok(parado(e[0].t)); assert.equal(e[0].o, 1);
      assert.ok(!parado(e[1].t), 'o de trás fica recuado e menor');
      assert.ok(e[1].o > 0.2 && e[1].o < 0.9, `o de trás é mais apagado: ${e[1].o}`);
      assert.equal(e[3].o, 0, 'o terceiro fica escondido');
      await s.page.evaluate(() => { const u = document.querySelector('#p3 .afirma'); u.scrollTop = (u.children[1].offsetTop - u.children[0].offsetTop) * 0.5; });
      await s.page.waitForTimeout(150);
      e = await f();
      assert.ok(e[0].o < 1 && e[0].o > 0, `o que sai vai sumindo: ${e[0].o}`);
      assert.match(e[0].t, /^matrix3d\(/, 'o que sai inclina em 3D');
      assert.ok(e[1].o > 0.6, 'o que chega ganha força');
    } finally { await s.close(); }
  });

  it('nada de aresta empilhada de botão: sem sombra dura embaixo do cartão', async () => {
    const s = await abre();
    try {
      const sh = await s.page.$eval('#p3 .afirma li', l => getComputedStyle(l).boxShadow);
      const duras = sh.split(/\)\s*,\s*(?=rgb)/).filter(x => !/inset/.test(x)).filter(x => /\s0px\s+[1-9]\d*px\s+0px\s/.test(x.replace(/rgba?\([^)]*\)?/g, '')));
      assert.deepEqual(duras, [], `sombra dura: ${sh}`);
    } finally { await s.close(); }
  });

  it('sem desenho em cima: o card Para quem é só os cartões das frases', async () => {
    const s = await abre();
    try {
      const r = await s.page.evaluate(() => { const p = document.querySelector('#p3'); return { fig: !!p.querySelector('.card-figura, [data-figura], [data-hairline]'), svgs: [...p.querySelectorAll('svg')].filter(v => !v.closest('.seta')).length }; });
      assert.deepEqual(r, { fig: false, svgs: 0 });
    } finally { await s.close(); }
  });

  it('cartões delicados: azul mais escuro que o card, textura dos módulos do fundo, cantos bem arredondados e a página ocupada', async () => {
    const s = await abre();
    try {
      const r = await s.page.evaluate(() => {
        const p = document.querySelector('#p3'), u = p.querySelector('.afirma'), li = u.children[0], c = getComputedStyle(li);
        const pw = p.getBoundingClientRect().width, uw = u.getBoundingClientRect().width;
        return { fundo: c.backgroundColor, img: c.backgroundImage, raio: parseFloat(c.borderTopLeftRadius), razao: uw / pw, borda: c.borderTopColor,
          mais: getComputedStyle(p.closest('.card') || p).backgroundColor };
      });
      assert.equal(r.fundo, 'rgb(4, 10, 28)', 'azul mais escuro que o card');
      assert.match(r.img, /url\(.*textura-modulos\.svg/, 'textura dos módulos');
      assert.ok(!/gradient/.test(r.img));
      assert.ok(r.raio >= 20, `cantos: ${r.raio}`);
      assert.equal(r.borda, 'rgb(23, 55, 128)', 'linha azul suave');
      assert.ok(r.razao >= 0.95, `largura ocupada: ${r.razao}`);
    } finally { await s.close(); }
  });

  it('composição: frase centralizada no cartão, com respiro igual dos dois lados e sem quadrado vazio', async () => {
    for (const vp of [{ width: 1280, height: 800 }, { width: 375, height: 812 }]) {
      const s = await abre({ viewport: vp });
      try {
        const r = await s.page.evaluate(() => {
          const li = document.querySelector('#p3 .afirma li'), c = getComputedStyle(li);
          const rg = document.createRange(); rg.selectNodeContents(li);
          const t = rg.getBoundingClientRect(), b = li.getBoundingClientRect();
          return { alinha: c.alignItems, texto: c.textAlign, h: t.height, caixa: b.height, esq: t.left - b.left, dir: b.right - t.right };
        });
        assert.equal(r.alinha, 'center');
        assert.equal(r.texto, 'center');
        assert.ok(Math.abs(r.esq - r.dir) <= 8, `respiro esquerdo ${r.esq} e direito ${r.dir}`);
        assert.ok(r.caixa - r.h <= 150, `sobra de ${Math.round(r.caixa - r.h)}px no cartão (${vp.width}px)`);
      } finally { await s.close(); }
    }
  });

  it('sem JS as quatro afirmações aparecem empilhadas, em cartões, sem setas', async () => {
    const s = await openPage({ js: false });
    try {
      const r = await s.page.evaluate(() => ({ n: document.querySelectorAll('#p3 .afirma li').length, visiveis: [...document.querySelectorAll('#p3 .afirma li')].every(l => l.offsetParent !== null), setas: [...document.querySelectorAll('#p3 .seta')].some(b => b.offsetParent !== null) }));
      assert.deepEqual(r, { n: 4, visiveis: true, setas: false });
    } finally { await s.close(); }
  });
});

describe('letra dos cartões', () => {
  it('letra reta e simples do site, bem fina, e o destaque das palavras-chave é só a cor laranja', async () => {
    const s = await abre();
    try {
      const r = await s.page.$eval('#p3 .afirma li', l => {
        const c = getComputedStyle(l), k = l.querySelector('.chave'), ck = getComputedStyle(k);
        return { fam: c.fontFamily, peso: c.fontWeight, estilo: c.fontStyle, sombra: c.textShadow, tam: parseFloat(c.fontSize), kPeso: ck.fontWeight, kEstilo: ck.fontStyle, kCor: ck.color, kSombra: ck.textShadow };
      });
      assert.match(r.fam, /Geologica/);
      assert.ok(Number(r.peso) <= 200, `peso: ${r.peso}`);
      assert.equal(r.estilo, 'normal');
      assert.equal(r.sombra, 'none');
      assert.ok(r.tam >= 20, `tamanho: ${r.tam}`);
      assert.equal(r.kPeso, r.peso, 'sem negrito nas palavras destacadas');
      assert.equal(r.kEstilo, 'normal');
      assert.equal(r.kSombra, 'none');
      assert.equal(r.kCor, 'rgb(255, 90, 10)', 'laranja sinal');
    } finally { await s.close(); }
  });

  it('cada frase tem palavras-chave em laranja e o texto continua igual', async () => {
    const s = await abre();
    try {
      const r = await s.page.$$eval('#p3 .afirma li', ls => ls.map(l => ({ n: l.querySelectorAll('.chave').length, txt: l.textContent.replace(/\s+/g, ' ').trim() })));
      assert.ok(r.every(x => x.n >= 1), 'toda frase tem destaque');
      assert.ok(r[0].txt.includes('otimizar o seu negócio e a sua rotina'));
      const chaves = await s.page.$$eval('#p3 .afirma .chave', es => es.map(e => e.textContent));
      assert.ok(chaves.includes('otimizar o seu negócio e a sua rotina'), 'negócio e rotina em laranja');
    } finally { await s.close(); }
  });
});
