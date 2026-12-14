'use strict';
// Profundidade em CSS 3D (opção Misto, 14/12/2026): moedas na trilha, card que vira e inclina,
// topo com paralaxe, seções que sobem do fundo. Movimento reduzido e falta de JS deixam tudo parado e visível.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { openPage, rolagemLateral } = require('./_harness');

// o vídeo do topo fica de fora: estes testes não são sobre ele, e decodificar 1920 em CPU
// em vários navegadores ao mesmo tempo deixa os quadros lentos demais
const DESK = { viewport: { width: 1280, height: 800 }, blockVideo: true };
const PHONE = { viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true, blockVideo: true };
const varCard = (page, nome) => page.evaluate(n => document.querySelector('#trilha .card').style.getPropertyValue(n), nome);
const graus = v => parseFloat(v);
// a inclinação é aplicada no próximo quadro; sob carga um quadro do navegador de teste passa de 150 ms
const esperaVar = (page, nome, cond) => page.waitForFunction(([n, c]) => {
  const v = parseFloat(document.querySelector('#trilha .card').style.getPropertyValue(n));
  return new Function('v', 'return ' + c)(v);
}, [nome, cond], { timeout: 5000 });
const opacidadesRevela = page => page.evaluate(() => [...document.querySelectorAll('.revela')].map(el => getComputedStyle(el).opacity));

describe('profundidade no computador', () => {
  it('o card vira para trás ao voltar de etapa e para a frente ao avançar', async () => {
    const s = await openPage(DESK);
    try {
      await s.page.click('.no-btn[data-i="2"]');
      await s.page.click('.no-btn[data-i="1"]');
      assert.equal(await s.page.evaluate(() => document.querySelector('#trilha .card').classList.contains('volta')), true);
      await s.page.click('.no-btn[data-i="3"]');
      const c = await s.page.evaluate(() => document.querySelector('#trilha .card').className);
      assert.match(c, /\bvai\b/);
      assert.doesNotMatch(c, /\bvolta\b/);
    } finally { await s.close(); }
  });

  it('o card inclina até 3,5 graus seguindo o mouse e volta a zero quando o mouse sai', async () => {
    const s = await openPage(DESK);
    try {
      await s.page.click('.no-btn[data-i="0"]');
      await s.page.waitForTimeout(900);
      const b = await s.page.locator('#trilha .card').boundingBox();
      await s.page.mouse.move(b.x + 12, b.y + 12);
      await s.page.mouse.move(b.x + 10, b.y + 10);
      await esperaVar(s.page, '--rx', 'v !== 0 && !Number.isNaN(v)');
      const rx = graus(await varCard(s.page, '--rx')), ry = graus(await varCard(s.page, '--ry'));
      assert.ok(rx !== 0 && ry !== 0, `rx ${rx} ry ${ry}`);
      assert.ok(Math.abs(rx) <= 3.5 && Math.abs(ry) <= 3.5, `rx ${rx} ry ${ry}`);
      await s.page.mouse.move(5, 5);
      await esperaVar(s.page, '--rx', 'v === 0');
      assert.deepEqual([graus(await varCard(s.page, '--rx')), graus(await varCard(s.page, '--ry'))], [0, 0]);
    } finally { await s.close(); }
  });

  it('com o mouse parado perto da borda o card fica inclinado, sem tremer', async () => {
    const s = await openPage(DESK);
    try {
      await s.page.click('.no-btn[data-i="0"]');
      await s.page.waitForFunction(() => document.querySelector('#trilha .card').getAnimations().length === 0, null, { timeout: 5000 });
      const b = await s.page.locator('#trilha .card').boundingBox();
      await s.page.mouse.move(b.x + 30, b.y + b.height / 2);
      await s.page.mouse.move(b.x + 4, b.y + b.height / 2);
      await esperaVar(s.page, '--ry', 'v < -3');
      const ry = [];
      for (let i = 0; i < 4; i++) { await s.page.waitForTimeout(120); ry.push(graus(await varCard(s.page, '--ry'))); }
      assert.ok(ry.every(v => v < -3), `ry ${ry}`);
    } finally { await s.close(); }
  });

  it('o card desinclina quando a rolagem tira ele de baixo do mouse parado', async () => {
    const s = await openPage(DESK);
    try {
      await s.page.click('.no-btn[data-i="0"]');
      await s.page.waitForFunction(() => document.querySelector('#trilha .card').getAnimations().length === 0, null, { timeout: 5000 });
      await s.page.evaluate(() => document.querySelector('#trilha .card').scrollIntoView({ behavior: 'instant', block: 'center' }));
      const b = await s.page.locator('#trilha .card').boundingBox();
      assert.ok(b.y >= 0 && b.y + b.height <= 800, `card fora da tela: ${JSON.stringify(b)}`);
      await s.page.mouse.move(b.x + 40, b.y + b.height - 40);
      await s.page.mouse.move(b.x + 30, b.y + b.height - 30);
      await s.page.waitForFunction(() => document.querySelector('#trilha .card').classList.contains('inclinado'), null, { timeout: 5000 });
      const y0 = await s.page.evaluate(() => scrollY);
      // rodinha do mouse para cima: o conteúdo desce e o mouse, parado, fica acima do card
      await s.page.mouse.wheel(0, -(b.height + 200));
      await s.page.waitForFunction(y => scrollY < y - 300, y0, { timeout: 5000 });
      await s.page.waitForFunction(() => {
        const c = document.querySelector('#trilha .card');
        return !c.classList.contains('inclinado') && c.style.getPropertyValue('--rx') === '0deg';
      }, null, { timeout: 3000 });
    } finally { await s.close(); }
  });

  it('a moeda da etapa aberta gira em 3D e as outras ficam paradas', async () => {
    const s = await openPage(DESK);
    try {
      await s.page.click('.no-btn[data-i="1"]');
      await s.page.mouse.move(5, 5);
      await s.page.waitForTimeout(1100);
      const t = await s.page.evaluate(() => [...document.querySelectorAll('.no-ponto')].map(p => getComputedStyle(p).transform));
      assert.match(t[1], /^matrix3d/);
      assert.deepEqual(t.filter((_, i) => i !== 1), ['none', 'none', 'none', 'none']);
    } finally { await s.close(); }
  });

  it('no meio do topo a paralaxe está na metade do caminho', async () => {
    const s = await openPage(DESK);
    try {
      await s.page.evaluate(() => scrollTo({ top: document.querySelector('#hero').offsetHeight / 2, behavior: 'instant' }));
      await s.page.waitForTimeout(300);
      const v = parseFloat(await s.page.evaluate(() => document.querySelector('#hero').style.getPropertyValue('--s')));
      assert.ok(v >= 0.3 && v <= 0.7, `--s ${v}`);
    } finally { await s.close(); }
  });

  it('ao rolar só o vídeo afunda: o véu fica parado e a base do topo se dissolve no céu', async () => {
    const s = await openPage(DESK);
    try {
      await s.page.evaluate(() => scrollTo({ top: document.querySelector('#hero').offsetHeight / 2, behavior: 'instant' }));
      await s.page.waitForTimeout(300);
      const r = await s.page.evaluate(() => ({
        stage: getComputedStyle(document.querySelector('.stage')).transform,
        video: getComputedStyle(document.querySelector('#hero-video')).transform,
        mask: getComputedStyle(document.querySelector('.stage')).maskImage || getComputedStyle(document.querySelector('.stage')).webkitMaskImage
      }));
      assert.equal(r.stage, 'none');
      assert.notEqual(r.video, 'none');
      assert.match(r.mask, /linear-gradient/);
    } finally { await s.close(); }
  });

  it('as partes da trilha sobem do fundo quando chegam na tela', async () => {
    const s = await openPage(DESK);
    try {
      assert.equal(await s.page.evaluate(() => document.documentElement.classList.contains('p3d')), true);
      await s.page.evaluate(() => document.querySelector('#trilha').scrollIntoView({ behavior: 'instant' }));
      await s.page.waitForFunction(() => [...document.querySelectorAll('#trilha .revela')].every(el => el.classList.contains('visivel')), null, { timeout: 3000 });
      assert.ok(await s.page.evaluate(() => document.querySelectorAll('#trilha .revela').length) >= 3);
    } finally { await s.close(); }
  });
});

describe('profundidade no celular', () => {
  it('o card inclina quando o dedo encosta e volta a zero quando solta', async () => {
    const s = await openPage(PHONE);
    try {
      await s.page.click('.no-btn[data-i="0"]');
      await s.page.waitForTimeout(900);
      const toque = tipo => s.page.evaluate(t => {
        const card = document.querySelector('#trilha .card');
        const r = card.getBoundingClientRect();
        card.dispatchEvent(new PointerEvent(t, { bubbles: true, pointerType: 'touch', clientX: r.left + 20, clientY: r.top + 20 }));
      }, tipo);
      await toque('pointerdown');
      await esperaVar(s.page, '--rx', 'v !== 0 && !Number.isNaN(v)');
      const rx = graus(await varCard(s.page, '--rx'));
      assert.ok(rx !== 0 && Math.abs(rx) <= 3.5, `rx ${rx}`);
      await toque('pointerup');
      await s.page.waitForTimeout(100);
      assert.equal(graus(await varCard(s.page, '--rx')), 0);
    } finally { await s.close(); }
  });

  it('pelo teclado o foco nunca cai numa parte ainda escondida', async () => {
    const s = await openPage(PHONE);
    try {
      let achou = false;
      for (let i = 0; i < 30 && !achou; i++) {
        await s.page.keyboard.press('Tab');
        achou = await s.page.evaluate(() => document.activeElement.matches('.no-btn'));
      }
      assert.equal(achou, true, 'o Tab não chegou nas etapas da trilha');
      await s.page.waitForFunction(() => {
        const el = document.activeElement.closest('.revela');
        return el && el.classList.contains('visivel') && getComputedStyle(el).opacity === '1';
      }, null, { timeout: 3000 });
    } finally { await s.close(); }
  });
});

describe('profundidade desligada', () => {
  it('com movimento reduzido nada inclina e nada fica escondido esperando aparecer', async () => {
    const s = await openPage({ ...DESK, reducedMotion: 'reduce' });
    try {
      assert.equal(await s.page.evaluate(() => document.documentElement.classList.contains('p3d')), false);
      await s.page.click('.no-btn[data-i="0"]');
      const b = await s.page.locator('#trilha .card').boundingBox();
      await s.page.mouse.move(b.x + 10, b.y + 10);
      await s.page.waitForTimeout(150);
      assert.equal(await varCard(s.page, '--rx'), '');
      const op = await opacidadesRevela(s.page);
      assert.ok(op.length >= 4, `revela ${op.length}`);
      assert.deepEqual(op.filter(o => o !== '1'), []);
    } finally { await s.close(); }
  });

  it('sem JavaScript tudo aparece de primeira', async () => {
    const s = await openPage({ ...DESK, js: false });
    try {
      const op = await opacidadesRevela(s.page);
      assert.ok(op.length >= 4, `revela ${op.length}`);
      assert.deepEqual(op.filter(o => o !== '1'), []);
    } finally { await s.close(); }
  });
});

describe('anel em volta do convite', () => {
  it('no computador o anel aparece e o astro passa na frente embaixo e atrás em cima', async () => {
    const s = await openPage(DESK);
    try {
      await s.page.evaluate(() => document.querySelector('#conversar').scrollIntoView({ behavior: 'instant', block: 'center' }));
      await s.page.waitForTimeout(1200);
      const vis = await s.page.evaluate(() => ({
        anel: getComputedStyle(document.querySelector('.anel')).display,
        orbita: getComputedStyle(document.querySelector('.convite-orbita')).display
      }));
      assert.notEqual(vis.anel, 'none');
      assert.equal(vis.orbita, 'none');
      const amostras = await s.page.evaluate(() => {
        const a = document.querySelector('.astro3d');
        const anel = document.querySelector('.anel').getBoundingClientRect();
        const meio = anel.top + anel.height / 2;
        const anims = a.getAnimations();
        return [0.25, 0.75].map(f => {
          anims.forEach(an => { an.pause(); an.currentTime = f * 18000; });
          const r = a.getBoundingClientRect();
          return { z: getComputedStyle(a).zIndex, embaixo: r.top > meio };
        });
      });
      assert.deepEqual(amostras, [{ z: '3', embaixo: true }, { z: '0', embaixo: false }]);
    } finally { await s.close(); }
  });

  it('no celular o anel some e a órbita de dentro do card deita em perspectiva', async () => {
    const s = await openPage(PHONE);
    try {
      const r = await s.page.evaluate(() => ({
        anel: getComputedStyle(document.querySelector('.anel')).display,
        orbita: getComputedStyle(document.querySelector('.convite-orbita')).transform
      }));
      assert.equal(r.anel, 'none');
      assert.match(r.orbita, /^matrix3d/);
    } finally { await s.close(); }
  });

  for (const [nome, opts] of [['computador', DESK], ['celular', PHONE]]) {
    it(`${nome}: o anel não cria rolagem lateral nem cobre o botão do WhatsApp`, async () => {
      const s = await openPage(opts);
      try {
        await s.page.evaluate(() => document.querySelector('#conversar').scrollIntoView({ behavior: 'instant', block: 'center' }));
        await s.page.waitForTimeout(1200);
        assert.ok(await rolagemLateral(s.page) <= 0);
        const ok = await s.page.evaluate(() => {
          const b = document.querySelector('.btn-wa');
          const r = b.getBoundingClientRect();
          const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          return b === el || b.contains(el);
        });
        assert.equal(ok, true);
      } finally { await s.close(); }
    });
  }

  it('a medida de rolagem lateral pega um estouro de verdade no celular', async () => {
    // guarda do próprio teste acima: se a medida não enxerga estouro, aquele teste nunca falha
    const s = await openPage(PHONE);
    try {
      await s.page.evaluate(() => {
        const d = document.createElement('div');
        d.style.cssText = 'width:600px;height:10px';
        document.body.appendChild(d);
      });
      const px = await rolagemLateral(s.page);
      assert.ok(px > 0, `estouro medido: ${px}`);
    } finally { await s.close(); }
  });
});
