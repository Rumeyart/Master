'use strict';
// A figura de linhas finas do topo (Hairline): módulos numa base e a peça que faltava,
// que desce e encaixa quando o cursor chega perto da vaga.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { openPage, errosDaPagina, ROOT_DIR } = require('./_harness');

// sha256 do kernel.js oficial (github.com/lucasmarkes/hairline, skills/hairline-create/kernel.js, commit 034f4bf)
const KERNEL_SHA = '47ebec7647174e04e4f59c0305277c2a1dab83a763676946b17fa1694e7952fe';

// um ponto da figura (unidades do viewBox 400 x 320) em coordenadas da página
async function ponto(page, [x, y]) {
  const r = await page.$eval('[data-hairline="encaixe"]', el => { const b = el.getBoundingClientRect(); return [b.left, b.top, b.width, b.height]; });
  return [r[0] + (x / 400) * r[2], r[1] + (y / 320) * r[3]];
}
const estado = page => page.$eval('[data-hairline="encaixe"]', el => el.dataset.estado);
const vaga = page => page.evaluate(() => window.hairline.figure.tour[window.hairline.figure.tour.length - 2]);

describe('figura do encaixe', () => {
  it('o kernel é o oficial, sem nenhuma alteração', () => {
    const buf = fs.readFileSync(path.join(ROOT_DIR, 'assets/js/hairline-kernel.js'));
    assert.equal(crypto.createHash('sha256').update(buf).digest('hex'), KERNEL_SHA);
  });

  it('monta como imagem descrita, com o desenho em 400 x 320', async () => {
    const s = await openPage({ reducedMotion: 'reduce' });
    try {
      const r = await s.page.evaluate(() => {
        const st = document.querySelector('[data-hairline="encaixe"]');
        const svg = st.querySelector('svg');
        return { role: st.getAttribute('role'), label: st.getAttribute('aria-label'), vb: svg && svg.getAttribute('viewBox'), paths: st.querySelectorAll('path').length, estado: st.dataset.estado };
      });
      assert.equal(r.role, 'img');
      assert.match(r.label, /peça/);
      assert.equal(r.vb, '0 0 400 320');
      assert.ok(r.paths > 20, `poucos traços: ${r.paths}`);
      assert.equal(r.estado, 'rest');
      assert.deepEqual(errosDaPagina(s.consoleErrors), []);
    } finally { await s.close(); }
  });

  // A peça é a marca clara da figura, em laranja como a palavra "peça" do título: já em repouso,
  // flutuando, e depois encaixada. O ponto da vaga fica em tom médio, só indicando o lugar.
  it('em repouso só existe uma marca clara: a peça que flutua', async () => {
    const s = await openPage({ reducedMotion: 'reduce' });
    try {
      const r = await s.page.evaluate(() => {
        const st = document.querySelector('[data-hairline="encaixe"]');
        return { hi: st.querySelectorAll('.hi').length, pontos: st.querySelectorAll('.dot:not(.m):not(.off)').length, vaga: st.querySelectorAll('.dot.m').length };
      });
      assert.deepEqual(r, { hi: 1, pontos: 0, vaga: 1 });
    } finally { await s.close(); }
  });

  it('o cursor na vaga encaixa a peça, e longe dela a peça volta a flutuar', async () => {
    const s = await openPage({ reducedMotion: 'reduce' });
    try {
      const [x, y] = await ponto(s.page, await vaga(s.page));
      await s.page.mouse.move(x, y);
      await s.page.waitForFunction(() => document.querySelector('[data-hairline="encaixe"]').dataset.estado === 'encaixou', null, { timeout: 3000 });
      assert.ok(await s.page.$eval('[data-hairline="encaixe"]', el => el.querySelectorAll('.hi').length >= 1), 'a peça encaixada ganha o traço claro');
      const [fx, fy] = await ponto(s.page, [8, 8]);
      await s.page.mouse.move(fx, fy);
      await s.page.waitForFunction(() => document.querySelector('[data-hairline="encaixe"]').dataset.estado === 'rest', null, { timeout: 3000 });
    } finally { await s.close(); }
  });

  it('no celular, um toque na vaga encaixa a peça', async () => {
    const s = await openPage({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
    try {
      await s.page.$eval('[data-hairline="encaixe"]', el => el.scrollIntoView({ block: 'center' }));
      const [x, y] = await ponto(s.page, await vaga(s.page));
      await s.page.touchscreen.tap(x, y);
      await s.page.waitForFunction(() => document.querySelector('[data-hairline="encaixe"]').dataset.estado === 'encaixou', null, { timeout: 3000 });
    } finally { await s.close(); }
  });

  it('sozinha, mostra o encaixe uma vez e para em repouso', async () => {
    const s = await openPage();
    try {
      await s.page.waitForFunction(() => document.querySelector('[data-hairline="encaixe"]').dataset.estado === 'encaixou', null, { timeout: 10000 });
      await s.page.waitForFunction(() => document.querySelector('[data-hairline="encaixe"]').dataset.demo === 'fim', null, { timeout: 10000 });
      await s.page.waitForTimeout(3500);
      assert.equal(await estado(s.page), 'rest');
    } finally { await s.close(); }
  });

  it('sem JavaScript, a figura some e o texto do topo continua inteiro', async () => {
    const s = await openPage({ js: false });
    try {
      const r = await s.page.evaluate(() => ({
        figura: getComputedStyle(document.querySelector('.hero-figura')).display,
        h1: document.querySelector('.hero h1').getBoundingClientRect().height > 0
      }));
      assert.deepEqual(r, { figura: 'none', h1: true });
    } finally { await s.close(); }
  });
});

// Uma figura interativa em cada card, no mesmo traço da figura do topo.
describe('figuras dos cards', () => {
  for (let i = 1; i <= 5; i++) {
    if (i === 3) continue; // o card 3 (Para quem) é só os cartões das frases, sem desenho
    it(`card ${i}: a figura monta em repouso e responde ao cursor`, async () => {
      const s = await openPage({ reducedMotion: 'reduce' });
      try {
        await s.page.click(`.no-btn[data-i="${i - 1}"]`);
        await s.page.$eval(`#p${i} [data-hairline]`, el => el.scrollIntoView({ block: 'center' }));
        const info = await s.page.evaluate(n => {
          const st = document.querySelector(`#p${n} [data-hairline]`);
          if (!st) return null;
          const fig = window.hairline.figuras[st.dataset.hairline];
          return { nome: st.dataset.hairline, role: st.getAttribute('role'), label: st.getAttribute('aria-label'),
            paths: st.querySelectorAll('path').length, estado: st.dataset.estado, alvo: fig.tour[fig.tour.length - 2] };
        }, i);
        assert.ok(info, 'o card tem uma figura');
        assert.equal(info.role, 'img');
        assert.ok(info.label && info.label.length > 20, 'descrição da figura');
        assert.ok(info.paths > 6, `poucos traços: ${info.paths}`);
        assert.equal(info.estado, 'rest');
        const r = await s.page.$eval(`#p${i} [data-hairline]`, el => { const b = el.getBoundingClientRect(); return [b.left, b.top, b.width, b.height]; });
        await s.page.mouse.move(r[0] + (info.alvo[0] / 400) * r[2], r[1] + (info.alvo[1] / 320) * r[3]);
        await s.page.waitForFunction(n => document.querySelector(`#p${n} [data-hairline]`).dataset.estado !== 'rest', i, { timeout: 3000 });
        assert.deepEqual(errosDaPagina(s.consoleErrors), []);
      } finally { await s.close(); }
    });
  }
});

// O fundo: módulos de linhas finas atrás da página, que sobem perto do cursor.
describe('fundo de módulos', () => {
  it('fica atrás de tudo, não pega cliques e tem poucos traços', async () => {
    const s = await openPage({ reducedMotion: 'reduce' });
    try {
      const r = await s.page.evaluate(() => {
        const st = document.querySelector('[data-hairline="fundo"]');
        const caixa = st.closest('.fundo'), cs = getComputedStyle(caixa);
        return { pos: cs.position, eventos: cs.pointerEvents, z: cs.zIndex, oculto: caixa.getAttribute('aria-hidden'), paths: st.querySelectorAll('path').length };
      });
      assert.equal(r.pos, 'fixed');
      assert.equal(r.eventos, 'none');
      assert.equal(r.z, '-1');
      assert.equal(r.oculto, 'true');
      assert.ok(r.paths > 40 && r.paths < 1200, `traços no fundo: ${r.paths}`);
    } finally { await s.close(); }
  });

  // O navegador sempre informa onde o cursor está, já ao carregar (no teste, no canto 0,0).
  // Por isso o teste não espera um fundo todo parado: confere que o módulo aceso segue o cursor.
  it('o cursor passando sobre o texto levanta os módulos perto dele', async () => {
    const s = await openPage();
    try {
      const b = await s.page.$eval('.hero h1', el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
      await s.page.mouse.move(b[0] - 40, b[1]);
      await s.page.mouse.move(b[0], b[1], { steps: 4 });
      await s.page.waitForFunction(() => document.querySelector('[data-hairline="fundo"]').dataset.estado !== 'rest', null, { timeout: 3000 });
      await s.page.waitForTimeout(900);
      const d = await s.page.evaluate(([x, y]) => {
        const acesos = document.querySelectorAll('[data-hairline="fundo"] .hi');
        if (acesos.length !== 1) return -acesos.length;
        const r = acesos[0].getBoundingClientRect();
        return Math.hypot(r.left + r.width / 2 - x, r.top + r.height / 2 - y);
      }, b);
      assert.ok(d >= 0, `módulos acesos: ${-d}`);
      assert.ok(d < 160, `o módulo aceso está a ${Math.round(d)}px do cursor`);
      // o clique continua chegando no botão por cima do fundo
      await s.page.click('.hero [data-ir="0"]');
      assert.equal(await s.page.$eval('#p1', p => p.offsetParent !== null), true);
    } finally { await s.close(); }
  });

  it('com movimento reduzido, o fundo fica parado', async () => {
    const s = await openPage({ reducedMotion: 'reduce' });
    try {
      const b = await s.page.$eval('.hero h1', el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
      await s.page.mouse.move(b[0], b[1], { steps: 4 });
      await s.page.waitForTimeout(600);
      assert.equal(await s.page.$eval('[data-hairline="fundo"]', el => el.dataset.estado), 'rest');
    } finally { await s.close(); }
  });
});


// Card Como funciona: os quatro blocos são teclas 1 a 4, e o passo do bloco sob o mouse se destaca no texto.
describe('teclas de 1 a 4 no card Como funciona', () => {
  it('os blocos têm número, e passar o mouse em um deles destaca só o passo correspondente', async () => {
    const s = await openPage({ reducedMotion: 'reduce', viewport: { width: 1280, height: 900 } });
    try {
      await s.page.click('.no-btn[data-i="3"]');
      await s.page.$eval('#p4 [data-hairline]', el => el.scrollIntoView({ block: 'center' }));
      const teclas = await s.page.$$eval('#p4 .tecla', ts => ts.map(t => [t.textContent.trim(), t.getAttribute('aria-hidden')]));
      assert.deepEqual(teclas, [['1', 'true'], ['2', 'true'], ['3', 'true'], ['4', 'true']]);
      const alvos = await s.page.evaluate(() => { const f = window.hairline.figuras.funciona; return [f.tour[0], f.tour[1], f.tour[2]]; });
      const caixa = () => s.page.$eval('#p4 [data-hairline]', el => { const b = el.getBoundingClientRect(); return [b.left, b.top, b.width, b.height]; });
      const passo = async (i, alvo) => {
        // mede de novo a cada passo: a página pode se acomodar alguns pixels depois da rolagem
        const r = await caixa();
        await s.page.mouse.move(r[0] + (alvo[0] / 400) * r[2], r[1] + (alvo[1] / 320) * r[3], { steps: 4 });
        // espera o estado parar: passo certo ativo e os outros já apagados (o mouse cruza a figura no caminho)
        await s.page.waitForFunction(n => {
          const ul = document.querySelector('#p4 .passos');
          if (ul.dataset.ativo !== String(n)) return false;
          return [...ul.querySelectorAll('li')].every((l, j) => j === n ? l.classList.contains('ativo') : parseFloat(getComputedStyle(l).opacity) < 0.6);
        }, i, { timeout: 10000 });
        return s.page.$$eval('#p4 .passos li', ls => ls.map(l => [l.classList.contains('ativo'), parseFloat(getComputedStyle(l).opacity)]));
      };
      for (const [i, alvo] of [[0, alvos[0]], [1, alvos[1]], [3, alvos[2]]]) {
        const ls = await passo(i, alvo);
        ls.forEach(([ativo, op], j) => {
          if (j === i) { assert.ok(ativo); assert.equal(op, 1); } else { assert.ok(!ativo); assert.ok(op < 0.6, `passo ${j + 1} minimizado: ${op}`); }
        });
      }
      await s.page.mouse.move(2, 2);
      await s.page.waitForFunction(() => !document.querySelector('#p4 .passos').hasAttribute('data-ativo'), null, { timeout: 10000 });
    } finally { await s.close(); }
  });
});
