'use strict';
// Página de skills da comunidade. Gabarito: fixtures/skills-50.md (lista vetada pelo Caio em 16/12/2026).
// Nenhum dado de skill pode divergir do gabarito: nome, descrição, link, criador, estrelas e categoria.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { chromium } = require('playwright');
const { ROOT_DIR, startServer } = require('./_harness');

function gabarito() {
  const linhas = fs.readFileSync(path.join(__dirname, 'fixtures/skills-50.md'), 'utf8').split('\n');
  return linhas.filter(l => /^\d+\. /.test(l)).map(l => {
    const [nome, descricao, link, criador, estrelas, categoria] = l.replace(/^\d+\. /, '').split(' | ');
    const m = criador.match(/^criador: (.+) \((https:\/\/github\.com\/[^)]+)\)$/);
    return { nome, descricao, link, criador: m[1], perfil: m[2], estrelas: estrelas.replace(/^★ /, ''), categoria };
  });
}
// repositório = dono/nome tirado do link da skill
const chave = link => link.match(/^https:\/\/github\.com\/([^/]+\/[^/#?]+)/)[1];
function repos(g) {
  const m = new Map();
  g.forEach(x => { const k = chave(x.link); if (!m.has(k)) m.set(k, { nome: k, url: 'https://github.com/' + k }); });
  return [...m.values()];
}
function dados() {
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT_DIR, 'comunidade/skills.js'), 'utf8'), ctx);
  return ctx.window.SKILLS_ABERTAS;
}

describe('Skills da comunidade', () => {
  it('as 50 skills batem campo a campo com a lista do Caio', () => {
    const g = gabarito(), d = dados();
    assert.equal(g.length, 50);
    assert.equal(d.length, 50);
    g.forEach((x, i) => assert.deepEqual(
      { nome: d[i].nome, descricao: d[i].descricao, link: d[i].link, criador: d[i].criador, perfil: d[i].perfil, estrelas: d[i].estrelas, categoria: d[i].categoria }, x, 'skill ' + (i + 1)));
  });

  it('página agrupa as skills por repositório: card do repo, skills minimizadas, detalhe ao clicar', async () => {
    const server = await startServer(); const b = await chromium.launch();
    try {
      const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
      await p.route(/fonts\./, r => r.abort());
      const erros = []; p.on('pageerror', e => erros.push(String(e)));
      await p.goto(server.url + '/comunidade/app.html?secao=skills');
      await p.locator('.lista').waitFor(); // a tela desenha depois de perguntar ao Supabase se o login é obrigatório
      assert.equal(await p.locator('h2', { hasText: 'Como usar uma skill?' }).count(), 1);
      assert.equal(await p.locator('.skill-guia li').count(), 6);
      const g = gabarito(), rs = repos(g);
      // um card por repositório (+ o card das feitas pela encaixou, no fim)
      assert.equal(await p.locator('.repo-card').count(), rs.length + 1);
      assert.deepEqual((await p.locator('.repo-card .repo-nome').allInnerTexts()).slice(0, -1).sort(), rs.map(r => r.nome).sort());
      assert.equal(await p.locator('.repo-card .repo-nome').last().innerText(), 'Feitas pela encaixou');
      // botão do repositório inteiro já aparece de cara, com o logo do GitHub, em nova aba
      const rg = await p.locator('a.repo-gh:visible').evaluateAll(as => as.map(a => [a.getAttribute('href'), a.target, a.rel, a.querySelector('svg') !== null, a.innerText.trim()]));
      assert.deepEqual(rg.map(x => x[0]).sort(), rs.map(r => r.url).sort());
      rg.forEach(x => { assert.equal(x[1], '_blank'); assert.match(x[2], /noopener/); assert.ok(x[3]); assert.equal(x[4], 'Acessar repositório'); });
      // estrelas são do repositório: ficam no card do repo, com o ícone de informação
      assert.equal(await p.locator('.repo-card .skill-estrelas + .skill-info').count(), rs.length);
      const info = p.locator('.skill-info').first();
      assert.match(await info.getAttribute('aria-label'), /16\/12\/2026/);
      const dica = p.locator('.skill-dica').first();
      assert.equal(await dica.isVisible(), false, 'texto escondido até repousar o mouse');
      const caixa = await info.boundingBox();
      assert.ok(caixa.width <= 16 && caixa.height <= 16, 'ícone pequeno');
      await info.hover();
      await dica.waitFor({ state: 'visible', timeout: 2000 });
      assert.match(await dica.innerText(), /repositório inteiro/);
      assert.equal(await dica.evaluate(e => getComputedStyle(e).position), 'absolute');
      await p.mouse.move(5, 5);
      await dica.waitFor({ state: 'hidden', timeout: 2000 });
      // skills minimizadas: só o nome, uma por linha, nenhum detalhe aberto
      assert.equal(await p.locator('button.repo-skill').count(), 57);
      assert.equal(await p.locator('.repo-detalhe:visible').count(), 0);
      const sk = p.locator('button.repo-skill').first();
      assert.equal(await sk.getAttribute('aria-expanded'), 'false');
      const nome = (await sk.locator('code').innerText()).trim();
      const alvo = g.find(x => x.nome === nome);
      assert.ok(alvo, 'botão mostra o nome da skill: ' + nome);
      await sk.click();
      assert.equal(await sk.getAttribute('aria-expanded'), 'true');
      const det = p.locator('.repo-detalhe:visible');
      assert.equal(await det.count(), 1);
      assert.ok((await det.innerText()).includes(alvo.descricao));
      const ac = det.locator('a.skill-gh');
      assert.equal(await ac.getAttribute('href'), alvo.link);
      assert.equal(await ac.getAttribute('target'), '_blank');
      assert.equal((await ac.innerText()).trim(), 'Acessar');
      assert.equal(await ac.locator('svg').count(), 1);
      await sk.click();
      assert.equal(await p.locator('.repo-detalhe:visible').count(), 0, 'clicar de novo fecha');
      // os 50 links de skill continuam todos lá
      const hrefs = await p.locator('.repo-detalhe a.skill-gh').evaluateAll(as => as.map(a => a.getAttribute('href')));
      assert.deepEqual(hrefs.sort(), g.map(x => x.link).sort());
      const cri = await p.locator('a.skill-criador').evaluateAll(as => as.map(a => [a.getAttribute('href'), a.target, a.rel]));
      assert.equal(cri.length, rs.length);
      cri.forEach(c => { assert.match(c[0], /^https:\/\/github\.com\//); assert.equal(c[1], '_blank'); assert.match(c[2], /noreferrer/); });
      assert.deepEqual(erros, []);
    } finally { await b.close(); await server.close(); }
  });

  it('clicar no criador abre nova aba e a página fica no mesmo lugar', async () => {
    const server = await startServer(); const b = await chromium.launch();
    try {
      const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } });
      await ctx.route(/github\.com|fonts\./, r => r.fulfill({ status: 200, body: 'ok' }));
      const p = await ctx.newPage();
      await p.goto(server.url + '/comunidade/app.html?secao=skills');
      await p.locator('.lista').waitFor(); // a tela desenha depois de perguntar ao Supabase se o login é obrigatório
      const alvo = p.locator('a.skill-criador').nth(12);
      await alvo.scrollIntoViewIfNeeded();
      const antes = await p.evaluate(() => scrollY);
      assert.ok(antes > 200, 'rolou a página');
      const [nova] = await Promise.all([ctx.waitForEvent('page'), alvo.click()]);
      assert.ok(nova);
      assert.equal(await p.evaluate(() => scrollY), antes);
      assert.match(p.url(), /secao=skills/);
    } finally { await b.close(); await server.close(); }
  });

  it('recarregar mantém a seção e a rolagem, e o puxar para atualizar fica desligado', async () => {
    const server = await startServer(); const b = await chromium.launch();
    try {
      const p = await b.newPage({ viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true });
      await p.route(/fonts\./, r => r.abort());
      await p.goto(server.url + '/comunidade/app.html');
      await p.locator('nav.menus .menu-b', { hasText: 'Todas as skills' }).click();
      assert.match(p.url(), /secao=skills/);
      await p.evaluate(() => scrollTo(0, 1500)); await p.waitForTimeout(400);
      const antes = await p.evaluate(() => scrollY);
      await p.reload();
      await p.waitForFunction(y => Math.abs(scrollY - y) < 5, antes, { timeout: 3000 });
      assert.equal(await p.locator('h2', { hasText: 'Como usar uma skill?' }).count(), 1);
      const ob = await p.evaluate(() => [getComputedStyle(document.documentElement).overscrollBehaviorY, getComputedStyle(document.body).overscrollBehaviorY]);
      assert.deepEqual(ob, ['none', 'none']);
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'sem rolagem lateral');
    } finally { await b.close(); await server.close(); }
  });

  it('barra de filtros: tema e ordem dos repositórios por estrelas', async () => {
    const server = await startServer(); const b = await chromium.launch();
    try {
      const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
      await p.route(/fonts\./, r => r.abort());
      await p.goto(server.url + '/comunidade/app.html?secao=skills');
      await p.locator('.lista').waitFor(); // a tela desenha depois de perguntar ao Supabase se o login é obrigatório
      const g = gabarito();
      const n = s => Number(s.replace(/[^0-9]/g, ''));
      // padrão: mais estrelas primeiro
      let est = (await p.locator('.repo-card:visible .skill-estrelas').allInnerTexts()).map(n);
      assert.equal(est.length, repos(g).length);
      for (let i = 1; i < est.length; i++) assert.ok(est[i - 1] >= est[i], 'ordem decrescente');
      await p.locator('select.filtro-ordem').selectOption('menos');
      est = (await p.locator('.repo-card:visible .skill-estrelas').allInnerTexts()).map(n);
      for (let i = 1; i < est.length; i++) assert.ok(est[i - 1] <= est[i], 'ordem crescente');
      assert.equal(await p.locator('.repo-card .repo-nome').last().innerText(), 'Feitas pela encaixou', 'as da casa sempre no fim');
      await p.locator('select.filtro-ordem').selectOption('mais');
      // tema mostra só as skills daquele tema, e só os repos que têm alguma
      const mk = g.filter(x => x.categoria === 'Marketing e vendas');
      await p.locator('select.filtro-tema').selectOption('Marketing e vendas');
      assert.equal(await p.locator('button.repo-skill:visible').count(), mk.length);
      assert.equal(await p.locator('.repo-card:visible').count(), new Set(mk.map(x => chave(x.link))).size);
      await p.locator('select.filtro-tema').selectOption('');
      // busca continua valendo
      await p.locator('.busca input').fill('anthropic');
      assert.equal(await p.locator('button.repo-skill:visible').count(), g.filter(x => x.criador === 'Anthropic').length);
      assert.equal(await p.locator('.repo-card:visible').count(), 1);
    } finally { await b.close(); await server.close(); }
  });

  it('nenhum travessão nos textos das skills', () => {
    const s = fs.readFileSync(path.join(ROOT_DIR, 'comunidade/skills.js'), 'utf8') + fs.readFileSync(path.join(ROOT_DIR, 'comunidade/app.js'), 'utf8');
    assert.ok(!/[\u2013\u2014]/.test(s));
  });
});
