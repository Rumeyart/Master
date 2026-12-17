'use strict';
// Página "Novidades descomplicadas". Gabarito da 1ª edição: fixtures/novidades-2026-12-16.md (8 cards do Caio).
// O feed cresce todo dia (cards novos no topo), então o teste exige que os 8 cards do gabarito
// continuem lá, idênticos, e que todo card (antigo ou novo) tenha a estrutura certa.
// Mudanças permitidas nos dados (regra do projeto, sem travessão): travessão com espaços vira "; " e intervalo com traço entre números vira "N a M".
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { chromium } = require('playwright');
const { ROOT_DIR, startServer } = require('./_harness');

const semTravessao = t => t.replace(/ \u2014 /g, '; ').replace(/(\d)\u2013(\d)/g, '$1 a $2');
const CAMPOS = ['titulo', 'aconteceu', 'ganho', 'custo', 'acesso', 'link', 'data', 'fonte'];
const PREFIXOS = ['', 'O que aconteceu: ', 'Ganho real: ', 'Custo: ', 'Como acessar: ', 'Link: ', 'Data: ', 'Fonte: '];
// 2ª edição em diante: a linha traz também "Instagram (formato): texto", guardado no campo instagram.
function gabarito(arquivo = 'novidades-2026-12-16.md') {
  return fs.readFileSync(path.join(__dirname, 'fixtures', arquivo), 'utf8').split('\n')
    .filter(l => /^\d+\. /.test(l)).map(l => {
      const partes = semTravessao(l.replace(/^\d+\. /, '')).split(' | ');
      const o = {};
      CAMPOS.forEach((c, i) => { assert.ok(partes[i].startsWith(PREFIXOS[i]), c); o[c] = partes[i].slice(PREFIXOS[i].length); });
      if (partes[8]) { const m = partes[8].match(/^Instagram \(([^)]+)\): (.+)$/); assert.ok(m, 'instagram'); o.instagram = { formato: m[1], texto: m[2] }; }
      return o;
    });
}
function dados() {
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT_DIR, 'comunidade/novidades.js'), 'utf8'), ctx);
  return JSON.parse(JSON.stringify(ctx.window.NOVIDADES));
}
const URL_NV = '/comunidade/app.html?secao=skills&menu=nv';
async function abrir(fn, opts = {}) {
  const server = await startServer(); const b = await chromium.launch();
  try {
    const ctx = await b.newContext(Object.assign({ viewport: { width: 1280, height: 800 } }, opts));
    await ctx.route(/fonts\.|^https:\/\/(?!127\.0\.0\.1)/, r => r.fulfill({ status: 200, body: 'ok' }));
    const p = await ctx.newPage(); const erros = []; p.on('pageerror', e => erros.push(String(e)));
    await fn(p, ctx, server);
    assert.deepEqual(erros, []);
  } finally { await b.close(); await server.close(); }
}

describe('Novidades descomplicadas', () => {
  it('os 8 cards da 1ª edição estão no arquivo, campo a campo', () => {
    const g = gabarito(), d = dados();
    assert.equal(g.length, 8);
    g.forEach(x => {
      const achado = d.find(n => n.link === x.link && n.titulo === x.titulo);
      assert.ok(achado, 'card ausente: ' + x.titulo);
      const so = {}; CAMPOS.forEach(c => { so[c] = achado[c]; });
      assert.deepEqual(so, x);
      assert.equal(achado.edicao, '2026-12-16');
    });
  });

  it('os 7 cards da 2ª edição (17/12/2026) estão no topo, na ordem do Caio, campo a campo', () => {
    const g = gabarito('novidades-2026-12-17.md'), d = dados();
    assert.equal(g.length, 7);
    g.forEach((x, i) => {
      const so = {}; CAMPOS.concat('instagram').forEach(c => { so[c] = d[i][c]; });
      assert.deepEqual(so, x, 'card ' + (i + 1));
      assert.equal(d[i].edicao, '2026-12-17');
    });
    // os 8 da 1ª edição vêm logo depois, na mesma ordem de antes
    assert.deepEqual(d.slice(7, 15).map(n => n.titulo), gabarito().map(n => n.titulo));
  });

  it('todo card tem os campos, datas válidas, link https e o feed vem da edição mais recente para a mais antiga', () => {
    const d = dados();
    d.forEach((n, i) => {
      CAMPOS.forEach(c => assert.ok(typeof n[c] === 'string' && n[c].trim(), 'card ' + (i + 1) + ' sem ' + c));
      assert.match(n.data, /^\d{4}-\d{2}-\d{2}$/);
      assert.match(n.edicao, /^\d{4}-\d{2}-\d{2}$/);
      assert.ok(n.data <= n.edicao, 'o fato não pode ser depois da edição: card ' + (i + 1));
      assert.match(n.link, /^https:\/\//);
      if (i) assert.ok(d[i - 1].edicao >= n.edicao, 'ordem do card ' + (i + 1));
    });
  });

  it('página mostra os cards na ordem, com todos os campos e link em nova aba', () => abrir(async (p, ctx, server) => {
    await p.goto(server.url + URL_NV);
    const d = dados();
    assert.equal(await p.locator('.lista-tit h1').innerText(), 'Novidades descomplicadas');
    assert.deepEqual(await p.locator('.nov-card .nov-tit').allInnerTexts(), d.map(n => n.titulo));
    const primeiro = await p.locator('.nov-card').first().innerText();
    for (const t of ['O que aconteceu', 'Ganho real no dia a dia', 'Custo previsto', 'Como ter acesso já', d[0].aconteceu, d[0].custo, d[0].acesso, d[0].fonte]) assert.ok(primeiro.includes(t), t);
    assert.deepEqual(await p.locator('.skill-cat').allInnerTexts(), ['Edição de 17/12/2026', 'Edição de 16/12/2026']);
    const links = await p.locator('a.nov-link').evaluateAll(as => as.map(a => [a.getAttribute('href'), a.target, a.rel]));
    assert.deepEqual(links.map(l => l[0]), d.map(n => n.link));
    links.forEach(l => { assert.equal(l[1], '_blank'); assert.match(l[2], /noopener/); assert.match(l[2], /noreferrer/); });
  }));

  it('ressalva "confirmar" aparece discreta só nos cards que têm', () => abrir(async (p, ctx, server) => {
    await p.goto(server.url + URL_NV);
    const d = dados();
    const n = d.filter(x => /confirmar/i.test(x.custo)).length;
    assert.ok(n >= 4);
    assert.equal(await p.locator('.nov-card .nov-confirmar').count(), n);
  }));

  it('filtro por edição', () => abrir(async (p, ctx, server) => {
    await p.goto(server.url + URL_NV);
    await p.locator('select.filtro-tema').selectOption('Edição de 16/12/2026');
    assert.equal(await p.locator('.nov-card:visible').count(), dados().filter(n => n.edicao === '2026-12-16').length);
    assert.equal(await p.locator('.nov-card:visible').count(), 8);
    await p.locator('select.filtro-tema').selectOption('Edição de 17/12/2026');
    assert.equal(await p.locator('.nov-card:visible').count(), 7);
  }));

  it('link abre nova aba sem mexer na rolagem; recarregar mantém a página; sem pull-to-refresh', () => abrir(async (p, ctx, server) => {
    await p.goto(server.url + URL_NV);
    const alvo = p.locator('a.nov-link').nth(5);
    await alvo.scrollIntoViewIfNeeded();
    const antes = await p.evaluate(() => scrollY);
    assert.ok(antes > 200);
    const [nova] = await Promise.all([ctx.waitForEvent('page'), alvo.click()]);
    assert.ok(nova);
    assert.equal(await p.evaluate(() => scrollY), antes);
    await p.reload();
    await p.waitForFunction(v => Math.abs(scrollY - v) < 5, antes, { timeout: 3000 });
    assert.equal(await p.locator('.lista-tit h1').innerText(), 'Novidades descomplicadas');
    assert.equal(await p.evaluate(() => getComputedStyle(document.documentElement).overscrollBehaviorY), 'none');
  }));

  it('celular: sem rolagem lateral', () => abrir(async (p, ctx, server) => {
    await p.goto(server.url + URL_NV);
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }));

  it('nenhum travessão nos arquivos da página', () => {
    for (const f of ['comunidade/novidades.js', 'comunidade/app.js', 'comunidade/dados.js', 'comunidade/app.css'])
      assert.ok(!/[\u2013\u2014]/.test(fs.readFileSync(path.join(ROOT_DIR, f), 'utf8')), f);
  });
});
