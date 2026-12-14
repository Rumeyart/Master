'use strict';
// Fundo em 3D (opção Misto, 14/12/2026): campo de estrelas em WebGL puro, atravessado pela câmera
// conforme a rolagem. Sem WebGL ou com movimento reduzido, fica a foto do céu como antes.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { openPage, PY, PY_FLAGS } = require('./_harness');

// o vídeo do topo fica de fora: estes testes não são sobre ele, e decodificar 1920 em CPU
// em vários navegadores ao mesmo tempo deixa os quadros lentos demais
const DESK = { viewport: { width: 1280, height: 800 }, blockVideo: true };
const PHONE = { viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true, blockVideo: true };
const estado = page => page.evaluate(() => ({
  ...window.RY.estrelas, canvas: document.querySelectorAll('canvas.estrelas').length,
  gl: document.documentElement.classList.contains('gl')
}));
const quadros = page => page.evaluate(() => window.RY.estrelas.quadros);
// o vídeo bloqueado de propósito gera um aviso de rede, que não conta como erro da página
const errosDaPagina = s => s.consoleErrors.filter(m => !/ERR_FAILED|Failed to load resource/i.test(m));
const semGetContext = () => { HTMLCanvasElement.prototype.getContext = function () { return null; }; };
// relógio na mão: os quadros só rodam quando o teste chama __quadro(ts), com o horário que o teste quiser
const relogioManual = () => {
  let id = 0; const fila = new Map();
  window.requestAnimationFrame = cb => { fila.set(++id, cb); return id; };
  window.cancelAnimationFrame = i => { fila.delete(i); };
  window.__quadro = ts => { const cbs = [...fila.values()]; fila.clear(); cbs.forEach(cb => cb(ts)); };
};
// escala do céu em pixels por unidade, lida do próprio WebGL (uEsc = escala / largura)
const escalaDoCeu = page => page.evaluate(() => {
  const gl = document.querySelector('canvas.estrelas').getContext('webgl');
  const prog = gl.getParameter(gl.CURRENT_PROGRAM);
  return gl.getUniform(prog, gl.getUniformLocation(prog, 'uEsc'))[0] * innerWidth;
});

// conta pixels claros de uma imagem com o Pillow (mesmo interpretador da auditoria de contraste)
function pixelsClaros(arquivo, limite) {
  const code = 'import sys\nfrom PIL import Image\nim = Image.open(sys.argv[1]).convert("L")\n' +
    'print(sum(im.histogram()[int(sys.argv[2]) + 1:]))';
  return Number(execFileSync(PY, [...PY_FLAGS, '-c', code, arquivo, String(limite)], { encoding: 'utf8' }));
}

describe('céu de estrelas em 3D', () => {
  it('no computador desenha 1600 estrelas sem parar e apaga um pouco a foto', async () => {
    const s = await openPage(DESK);
    try {
      // sob carga o navegador de teste desenha devagar: o que importa é seguir desenhando
      await s.page.waitForFunction(() => window.RY.estrelas.quadros > 10, null, { timeout: 8000 });
      const e = await estado(s.page);
      assert.deepEqual({ ativo: e.ativo, n: e.n, canvas: e.canvas, gl: e.gl }, { ativo: true, n: 1600, canvas: 1, gl: true });
      const op = await s.page.evaluate(() => parseFloat(getComputedStyle(document.body, '::before').opacity));
      assert.ok(op < 1, `opacidade da foto ${op}`);
      assert.deepEqual(errosDaPagina(s), []);
    } finally { await s.close(); }
  });

  it('as estrelas aparecem de verdade na tela', async () => {
    const s = await openPage(DESK);
    try {
      await s.page.waitForTimeout(800);
      await s.page.addStyleTag({ content: 'body>*:not(canvas.estrelas){visibility:hidden!important}body::before,body::after{display:none!important}' });
      await s.page.waitForTimeout(200);
      const arq = path.join(os.tmpdir(), 'estrelas-canvas.png');
      await s.page.screenshot({ path: arq });
      const n = pixelsClaros(arq, 120);
      fs.unlinkSync(arq);
      assert.ok(n >= 200, `pixels claros ${n}`);
    } finally { await s.close(); }
  });

  it('no celular desenha 800 estrelas', async () => {
    const s = await openPage(PHONE);
    try {
      await s.page.waitForTimeout(800);
      const e = await estado(s.page);
      assert.deepEqual({ ativo: e.ativo, n: e.n }, { ativo: true, n: 800 });
    } finally { await s.close(); }
  });

  it('com movimento reduzido não cria o céu 3D e a foto fica inteira', async () => {
    const s = await openPage({ ...DESK, reducedMotion: 'reduce' });
    try {
      await s.page.waitForTimeout(600);
      const e = await estado(s.page);
      assert.deepEqual({ ativo: e.ativo, canvas: e.canvas, gl: e.gl }, { ativo: false, canvas: 0, gl: false });
      const op = await s.page.evaluate(() => parseFloat(getComputedStyle(document.body, '::before').opacity));
      assert.equal(op, 1);
    } finally { await s.close(); }
  });

  it('sem WebGL fica a foto do céu e o console continua limpo', async () => {
    const s = await openPage({ ...DESK, init: semGetContext });
    try {
      await s.page.waitForTimeout(600);
      const e = await estado(s.page);
      assert.deepEqual({ ativo: e.ativo, canvas: e.canvas, gl: e.gl }, { ativo: false, canvas: 0, gl: false });
      assert.deepEqual(errosDaPagina(s), []);
    } finally { await s.close(); }
  });

  it('se o WebGL se perde no meio da visita, volta a foto inteira', async () => {
    const s = await openPage(DESK);
    try {
      await s.page.waitForTimeout(600);
      await s.page.evaluate(() => document.querySelector('canvas.estrelas').getContext('webgl').getExtension('WEBGL_lose_context').loseContext());
      await s.page.waitForTimeout(300);
      const e = await estado(s.page);
      assert.deepEqual({ ativo: e.ativo, gl: e.gl }, { ativo: false, gl: false });
      // a foto volta com esmaecimento de 1,2 s
      await s.page.waitForFunction(() => parseFloat(getComputedStyle(document.body, '::before').opacity) === 1, null, { timeout: 3000 });
    } finally { await s.close(); }
  });

  it('para de desenhar com a aba escondida e volta quando ela reaparece', async () => {
    const s = await openPage(DESK);
    try {
      await s.page.waitForTimeout(500);
      await s.page.evaluate(() => {
        Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
        document.dispatchEvent(new Event('visibilitychange'));
      });
      await s.page.waitForTimeout(100);
      const a = await quadros(s.page);
      await s.page.waitForTimeout(500);
      assert.equal(await quadros(s.page), a);
      await s.page.evaluate(() => {
        Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
        document.dispatchEvent(new Event('visibilitychange'));
      });
      // sob carga o navegador de teste desenha devagar: o que importa é voltar a desenhar
      await s.page.waitForFunction(n => window.RY.estrelas.quadros > n + 3, a, { timeout: 8000 });
    } finally { await s.close(); }
  });

  it('rolar a página leva a câmera para dentro das estrelas', async () => {
    const s = await openPage(DESK);
    try {
      await s.page.waitForTimeout(500);
      const antes = await s.page.evaluate(() => window.RY.estrelas.cam);
      const y = await s.page.evaluate(() => { scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }); return scrollY; });
      assert.ok(y >= 800, `rolagem ${y}`);
      await s.page.waitForTimeout(1500);
      const depois = await s.page.evaluate(() => window.RY.estrelas.cam);
      assert.ok(depois - antes > 0.25, `câmera ${antes} → ${depois} com rolagem ${y}`);
    } finally { await s.close(); }
  });

  it('ao voltar para a aba depois de minutos fora, as estrelas seguem no mesmo passo, sem disparar', async () => {
    // caso comum: o visitante abre o WhatsApp em outra aba e volta
    const s = await openPage({ ...DESK, init: relogioManual });
    try {
      const max = await s.page.evaluate(() => {
        const vis = v => {
          Object.defineProperty(document, 'hidden', { configurable: true, get: () => !v });
          document.dispatchEvent(new Event('visibilitychange'));
        };
        let ts = performance.now();
        for (let i = 0; i < 60; i++) window.__quadro(ts += 16.7);
        vis(false);
        ts += 180000;
        vis(true);
        let ant = window.RY.estrelas.cam, m = 0;
        for (let i = 0; i < 60; i++) {
          window.__quadro(ts += 16.7);
          m = Math.max(m, Math.abs(window.RY.estrelas.cam - ant));
          ant = window.RY.estrelas.cam;
        }
        return m;
      });
      assert.ok(max < 0.001, `maior passo da câmera num quadro: ${max}`);
    } finally { await s.close(); }
  });

  it('a câmera anda no mesmo ritmo em tela de 60 Hz e de 120 Hz', async () => {
    const s = await openPage({ ...DESK, init: relogioManual });
    try {
      const [a, b] = await s.page.evaluate(() => {
        scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' });
        const E = window.RY.estrelas;
        let ts = performance.now();
        window.__quadro(ts);
        const andar = passo => { E.cam = 0; for (let t = 0; t < 300; t += passo) window.__quadro(ts += passo); return E.cam; };
        return [andar(16.7), andar(8.35)];
      });
      assert.ok(a > 0.1, `câmera ${a}`);
      assert.ok(Math.abs(a - b) / Math.max(a, b) < 0.03, `60 Hz ${a} contra 120 Hz ${b}`);
    } finally { await s.close(); }
  });

  it('no celular, a barra do navegador sumir ao rolar não dá zoom no céu', async () => {
    const s = await openPage({ ...PHONE, viewport: { width: 375, height: 700 } });
    try {
      await s.page.waitForFunction(() => window.RY.estrelas.ativo);
      const antes = await escalaDoCeu(s.page);
      await s.page.setViewportSize({ width: 375, height: 790 });
      await s.page.waitForFunction(() => innerHeight === 790);
      await s.page.waitForTimeout(100);
      const depois = await escalaDoCeu(s.page);
      assert.ok(Math.abs(depois - antes) < 1, `escala ${antes} → ${depois}`);
      // girar o celular muda a largura: aí a escala acompanha a tela nova
      await s.page.setViewportSize({ width: 812, height: 375 });
      await s.page.waitForFunction(() => innerWidth === 812);
      await s.page.waitForTimeout(100);
      assert.equal(Math.round(await escalaDoCeu(s.page)), 812);
    } finally { await s.close(); }
  });
});
