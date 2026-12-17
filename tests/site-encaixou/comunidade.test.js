'use strict';
// Espaço da comunidade sem dados fictícios (reestruturação de 17/12/2026):
// Início com "Comece aqui" (trilha com progresso, continuar de onde parou, busca geral) e "Salvos" (favoritos),
// Ferramentas com Skills, Ferramentas de bastidores e Novidades. Nenhuma tarja "em breve" sem destino.
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { startServer } = require('./_harness');

const APP = '/comunidade/app.html';

describe('Comunidade', () => {
  let server, browser;
  before(async () => { server = await startServer(); browser = await chromium.launch(); });
  after(async () => { await browser.close(); await server.close(); });
  async function abrir(caminho = APP, opts = {}) {
    const ctx = await browser.newContext(Object.assign({ viewport: { width: 1280, height: 800 } }, opts));
    await ctx.route(/fonts\.|^https:\/\/(?!127\.0\.0\.1)/, r => r.fulfill({ status: 200, body: 'ok' }));
    const p = await ctx.newPage(); const erros = []; p.on('pageerror', e => erros.push(String(e)));
    await p.goto(server.url + caminho);
    return { ctx, p, erros };
  }

  it('só seções reais no trilho e nenhum dado fictício', async () => {
    const { ctx, p, erros } = await abrir();
    const secoes = await p.locator('.rail > button[aria-label]').evaluateAll(bs => bs.map(b => b.getAttribute('aria-label')));
    assert.deepEqual(secoes, ['Início', 'Ferramentas']);
    for (const c of [APP, APP + '?secao=skills', APP + '?secao=skills&menu=fb', APP + '?secao=skills&menu=nv', APP + '?menu=sv']) {
      await p.goto(server.url + c);
      const t = await p.locator('#app').innerText();
      for (const proibido of ['Rafael Lima', 'Lia Mendes', '312 membros', 'Pedidos de acesso', 'Mentoria']) assert.ok(!t.includes(proibido), c + ': ' + proibido);
      assert.ok(!/em breve/i.test(t), c + ': tarja em breve');
    }
    assert.deepEqual(erros, []);
    await ctx.close();
  });

  it('endereço antigo de menu removido cai numa página real', async () => {
    const { ctx, p, erros } = await abrir(APP + '?secao=skills&menu=gm');
    assert.equal(await p.locator('.lista-tit h1').innerText(), 'Todas as skills');
    await p.goto(server.url + APP + '?secao=painel');
    assert.equal(await p.locator('.lista-tit h1').innerText(), 'Comece aqui');
    assert.deepEqual(erros, []);
    await ctx.close();
  });

  it('Comece aqui: trilha de 4 passos com progresso guardado', async () => {
    const { ctx, p } = await abrir();
    assert.equal(await p.locator('.lista-tit h1').innerText(), 'Comece aqui');
    const passos = p.locator('.trilha-passo');
    assert.equal(await passos.count(), 4);
    assert.match(await p.locator('.trilha-prog').innerText(), /0 de 4/);
    await passos.first().locator('.trilha-ir').click();
    assert.equal(await p.locator('.lista-tit h1').innerText(), 'Novidades descomplicadas');
    await p.locator('.rail button[aria-label="Início"]').click();
    assert.match(await p.locator('.trilha-prog').innerText(), /1 de 4/);
    assert.equal(await passos.first().getAttribute('data-feito'), 'sim');
    // marcar à mão e recarregar
    await passos.nth(3).locator('.trilha-marca').click();
    await p.reload();
    assert.match(await p.locator('.trilha-prog').innerText(), /2 de 4/);
    assert.equal(await p.locator('.trilha-passo').nth(3).getAttribute('data-feito'), 'sim');
    await ctx.close();
  });

  it('continuar de onde parou', async () => {
    const { ctx, p } = await abrir(APP + '?secao=skills&menu=fb');
    await p.locator('.rail button[aria-label="Início"]').click();
    const c = p.locator('.continuar');
    assert.match(await c.innerText(), /Ferramentas de bastidores/);
    await c.locator('button, a').first().click();
    assert.equal(await p.locator('.lista-tit h1').innerText(), 'Ferramentas de bastidores');
    await ctx.close();
  });

  it('busca geral atravessa Novidades, Skills e Ferramentas', async () => {
    const { ctx, p } = await abrir();
    const inp = p.locator('input.busca-geral');
    await inp.fill('gemini');
    const grupos = await p.locator('.busca-grupo h2').allInnerTexts();
    assert.ok(grupos.some(g => /Novidades/.test(g)), 'achou novidade');
    await inp.fill('n8n');
    assert.ok((await p.locator('.busca-grupo h2').allInnerTexts()).some(g => /Skills/.test(g)));
    await p.locator('.busca-res').first().click();
    assert.equal(await p.locator('.lista-tit h1').innerText(), 'Todas as skills');
    assert.equal(await p.locator('.busca input').inputValue(), 'n8n');
    await inp.isVisible().catch(() => {});
    await ctx.close();
  });

  it('salvar nos favoritos e ver em Salvos, mesmo depois de recarregar', async () => {
    const { ctx, p } = await abrir(APP + '?secao=skills&menu=nv');
    const tit = await p.locator('.nov-card .nov-tit').first().innerText();
    const s = p.locator('.nov-card .salvar').first();
    assert.equal(await s.getAttribute('aria-pressed'), 'false');
    await s.click();
    assert.equal(await p.locator('.nov-card .salvar').first().getAttribute('aria-pressed'), 'true');
    await p.locator('.skill-gh').count();
    await p.goto(server.url + APP + '?secao=skills&menu=fb');
    await p.locator('.item.ferr .salvar').first().click();
    await p.goto(server.url + APP + '?menu=sv');
    await p.reload();
    assert.equal(await p.locator('.lista-tit h1').innerText(), 'Salvos');
    assert.equal(await p.locator('.lista .nov-card').count(), 1);
    assert.equal(await p.locator('.lista .nov-card .nov-tit').innerText(), tit);
    assert.equal(await p.locator('.lista .item.ferr').count(), 1);
    await p.locator('.lista .nov-card .salvar').click();
    assert.equal(await p.locator('.lista .nov-card').count(), 0);
    await ctx.close();
  });

  it('Salvos vazio explica como salvar', async () => {
    const { ctx, p } = await abrir(APP + '?menu=sv');
    assert.match(await p.locator('.lista').innerText(), /Nada salvo ainda/);
    await ctx.close();
  });

  it('porta de volta para o negócio e skills da casa com destino', async () => {
    const { ctx, p } = await abrir();
    const porta = p.locator('.menus a.porta-volta');
    assert.equal(await porta.getAttribute('href'), '../');
    assert.match(await porta.innerText(), /Para meu negócio/);
    await p.goto(server.url + APP + '?secao=skills');
    const casa = p.locator('.repo-card').last();
    await casa.locator('button.repo-skill').first().click();
    const a = casa.locator('.repo-detalhe a.pedir').first();
    assert.match(await a.getAttribute('href'), /^https:\/\/wa\.me\/5511990234473\?text=/);
    await ctx.close();
  });

  it('celular: Início sem rolagem lateral', async () => {
    const { ctx, p } = await abrir(APP, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await ctx.close();
  });
});
