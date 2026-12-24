'use strict';
// Página "Novidades". Gabarito da 1ª edição: fixtures/novidades-2026-12-16.md (8 cards do Caio).
// O feed cresce todo dia (cards novos no topo), então o teste exige que os 8 cards do gabarito
// continuem lá, idênticos, e que todo card (antigo ou novo) tenha a estrutura certa.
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

describe('Novidades', () => {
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

  it('grade fechada mostra resumo curto e selo de custo; card aberto mostra 4 mini-cards e ideia de Instagram', () => abrir(async (p, ctx, server) => {
    await p.goto(server.url + URL_NV);
    const d = dados();
    assert.equal(await p.locator('.pag-tit').innerText(), 'Atualizações');
    assert.deepEqual(await p.locator('.nov-ecard .ecard-tit').allInnerTexts(), d.map(n => n.titulo));
    const selos = await p.locator('.nov-ecard').evaluateAll(cs => cs.map(c => { const e = c.querySelector('.ferr-selo'); return e ? e.textContent.trim() : null; }));
    selos.forEach((x, i) => { const m = /^(Pago|Grátis|Freemium)\b/.exec(d[i].custo); assert.equal(x, m ? m[1] : null, 'selo do card ' + (i + 1)); });
    const resumos = await p.locator('.nov-ecard .ecard-res').allInnerTexts();
    resumos.forEach((r, i) => assert.ok(d[i].aconteceu.startsWith(r.trim()), 'resumo do card ' + (i + 1)));

    // abre primeiro card: grade 2x2 de mini-cards + Ideia de Instagram real + link em nova aba
    await p.locator('.nov-ecard .ecard-corpo').first().click();
    await p.locator('.card-modal').waitFor();
    const minis = await p.locator('.card-modal button.nov-mini .nov-mini-rot').allInnerTexts();
    assert.deepEqual(minis.map(x => x.trim()), ['O que aconteceu', 'Ganho real no dia a dia', 'Custo previsto', 'Como ter acesso já']);
    assert.equal(await p.locator('.card-modal .ig-card').count(), 1);
    const fonte = p.locator('.card-modal .modal-rod a.bt.p');
    assert.equal(await fonte.getAttribute('href'), d[0].link);
    assert.equal(await fonte.getAttribute('target'), '_blank');
    assert.match(await fonte.getAttribute('rel'), /noopener noreferrer/);
  }));

  it('filtro em lista oculta por edição', () => abrir(async (p, ctx, server) => {
    await p.goto(server.url + URL_NV);
    assert.equal(await p.locator('.filtro-painel').isVisible(), false);
    await p.locator('.filtro-btn').click();
    await p.locator('.pilulas-edicao .pilula[data-val="Edição de 16/12/2026"]').click();
    assert.equal(await p.locator('.nov-ecard').count(), 8);
    await p.locator('.pilulas-edicao .pilula[data-val="Edição de 17/12/2026"]').click();
    assert.equal(await p.locator('.nov-ecard').count(), 7);
    await p.locator('.pilulas-edicao .pilula[data-val=""]').click();
    assert.equal(await p.locator('.nov-ecard').count(), 15);
  }));

  it('mini-card amplia dentro do modal com texto inteiro e fecha com Esc devolvendo foco', () => abrir(async (p, ctx, server) => {
    await p.goto(server.url + URL_NV);
    const d = dados().filter(n => n.edicao === '2026-12-16');
    await p.locator('.filtro-btn').click();
    await p.locator('.pilulas-edicao .pilula[data-val="Edição de 16/12/2026"]').click();
    await p.keyboard.press('Escape');
    await p.locator('.nov-ecard .ecard-corpo').nth(2).click();
    await p.locator('.card-modal').waitFor();
    const mini = p.locator('.card-modal button.nov-mini', { hasText: 'Custo previsto' });
    await mini.click();
    const dlg = p.locator('.nov-zoom[role="dialog"]');
    await dlg.waitFor();
    assert.ok((await dlg.innerText()).includes(d[2].custo));
    await p.keyboard.press('Escape');
    await dlg.waitFor({ state: 'detached' });
    assert.equal(await p.locator('.card-modal').count(), 1, 'Esc fecha só o zoom, mantém o modal do card');
    await p.keyboard.press('Escape');
    await p.locator('.card-modal').waitFor({ state: 'detached' });
  }));

  it('salvar não abre o modal do card', () => abrir(async (p, ctx, server) => {
    await p.goto(server.url + URL_NV);
    const card = p.locator('.nov-ecard').first();
    await card.locator('.salvar').click();
    assert.equal(await p.locator('.card-modal').count(), 0);
    assert.equal(await card.locator('.salvar').getAttribute('aria-pressed'), 'true');
  }));

  it('movimento reduzido: amplia sem animação de escala', () => abrir(async (p, ctx, server) => {
    await p.goto(server.url + URL_NV);
    await p.locator('.nov-ecard .ecard-corpo').first().click();
    await p.locator('.card-modal button.nov-mini').first().click();
    const anim = await p.locator('.nov-zoom-cx').evaluate(e => e.getAnimations().map(a => JSON.stringify(a.effect.getKeyframes())));
    assert.ok(anim.every(k => !/scale|matrix/.test(k)), 'sem escala');
  }, { reducedMotion: 'reduce' }));

  it('tablet horizontal: mini-cards em 2x2 no modal; celular: empilhados e sem rolagem lateral', async () => {
    for (const [vp, colunas] of [[{ width: 1180, height: 820 }, 2], [{ width: 390, height: 844 }, 1]]) {
      await abrir(async (p, ctx, server) => {
        await p.goto(server.url + URL_NV);
        assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        await p.locator('.nov-ecard .ecard-corpo').first().click();
        await p.locator('.card-modal').waitFor();
        const xs = await p.locator('.card-modal button.nov-mini').evaluateAll(bs => bs.map(b => Math.round(b.getBoundingClientRect().left)));
        assert.equal(new Set(xs).size, colunas, vp.width + 'px');
      }, vp.width < 500 ? { viewport: vp, isMobile: true, hasTouch: true } : { viewport: vp });
    }
  });

  it('nenhum travessão nos arquivos da página', () => {
    for (const f of ['comunidade/novidades.js', 'comunidade/app.js', 'comunidade/dados.js', 'comunidade/app.css'])
      assert.ok(!/[\u2013\u2014]/.test(fs.readFileSync(path.join(ROOT_DIR, f), 'utf8')), f);
  });
});
