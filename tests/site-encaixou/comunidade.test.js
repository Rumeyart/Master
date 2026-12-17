'use strict';
// Espaço da comunidade sem dados fictícios (reestruturação de 17/12/2026):
// Ajuste de 17/12/2026: uma barra lateral só, com todos os destinos nomeados no mesmo nível (sem barra de ícones),
// Explorar como mapa livre (sem passos nem progresso), e o estado da tela no endereço: recarregar, puxar para
// atualizar ou voltar pelo navegador mantém a pessoa na mesma tela, com filtro e busca.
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

  const DESTINOS = ['Explorar', 'Novidades descomplicadas', 'Todas as skills', 'Ferramentas de bastidores', 'Gratuito para membros', 'Salvos'];
  const ir = (p, nome) => p.locator('nav.menus .menu-b', { hasText: nome }).click();

  it('uma barra lateral só, com todos os destinos nomeados e o ativo marcado', async () => {
    const { ctx, p, erros } = await abrir();
    assert.equal(await p.locator('.rail').count(), 0, 'sem barra de ícones separada');
    assert.equal(await p.locator('nav').count(), 1, 'um menu só');
    const nomes = (await p.locator('nav.menus .menu-b .menu-t').allInnerTexts()).map(t => t.trim());
    assert.deepEqual(nomes, DESTINOS);
    const nav = p.locator('nav.menus');
    assert.equal(await nav.locator('button', { hasText: 'Seja um apoiador' }).count(), 1);
    assert.equal(await nav.locator('a.porta-volta').count(), 1);
    assert.equal(await nav.locator('.menus-rod button.tema-b').count(), 1, 'tema discreto no rodapé');
    for (const nome of DESTINOS) {
      await ir(p, nome);
      const atual = p.locator('nav.menus .menu-b[aria-current="page"]');
      assert.equal(await atual.count(), 1);
      assert.equal((await atual.locator('.menu-t').innerText()).trim(), nome);
    }
    assert.deepEqual(erros, []);
    await ctx.close();
  });

  it('só conteúdo real e nenhum dado fictício', async () => {
    const { ctx, p, erros } = await abrir();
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
    const { ctx, p, erros } = await abrir(APP + '?secao=skills&menu=xx');
    assert.equal(await p.locator('.lista-tit h1').innerText(), 'Todas as skills');
    await p.goto(server.url + APP + '?secao=painel');
    assert.equal((await p.locator('.lista-tit h1').innerText()).replace(/\s+/g, ' ').trim(), 'Comunidade Encaixada');
    assert.deepEqual(erros, []);
    await ctx.close();
  });

  it('Explorar é um mapa livre: escolhas em qualquer ordem, sem passos, progresso nem etapa de WhatsApp', async () => {
    const { ctx, p } = await abrir();
    assert.equal((await p.locator('.lista-tit h1').innerText()).replace(/\s+/g, ' ').trim(), 'Comunidade Encaixada');
    const t = await p.locator('.lista').innerText();
    assert.ok(!/passo|\d+ de \d+/i.test(t), 'sem passo X de Y');
    assert.equal(await p.locator('.trilha, .trilha-prog, [role="progressbar"]').count(), 0);
    assert.equal(await p.locator('.lista a[href*="wa.me"]').count(), 0, 'sem etapa de reportar no WhatsApp');
    const mapa = p.locator('.explorar-card');
    const titulos = (await mapa.locator('.explorar-tit').allInnerTexts()).map(x => x.trim());
    assert.deepEqual(titulos, ['Novidades descomplicadas', 'Todas as skills', 'Ferramentas de bastidores', 'Gratuito para membros', 'Salvos', 'Seja um apoiador']);
    for (let k = 0; k < titulos.length; k++) assert.ok((await mapa.nth(k).locator('.explorar-tx').innerText()).trim().length > 20, 'frase curta em ' + titulos[k]);
    assert.match(await p.locator('.convite-dia').innerText(), /se quiser/i);
    // qualquer ordem: ferramentas direto, sem passar pelas novidades
    await mapa.nth(2).click();
    assert.equal(await p.locator('.lista-tit h1').innerText(), 'Ferramentas de bastidores');
    await ir(p, 'Explorar');
    await p.locator('.explorar-card', { hasText: 'Seja um apoiador' }).click();
    assert.equal(await p.locator('.apoio[role="dialog"]').count(), 1);
    await ctx.close();
  });

  it('quem volta para a tela inicial não recebe "continuar de onde parou" (pedido do Caio, 17/12/2026)', async () => {
    const { ctx, p } = await abrir(APP + '?secao=skills&menu=fb');
    await ir(p, 'Explorar');
    await p.locator('.explorar-card').first().waitFor();
    assert.equal(await p.locator('.continuar').count(), 0);
    assert.doesNotMatch(await p.locator('#app').innerText(), /onde parou|Voltar para lá/);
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

  it('Gratuito para membros: as 3 ideias de sempre, cada uma com o que já existe hoje e nenhuma data', async () => {
    const { ctx, p, erros } = await abrir(APP + '?secao=skills&menu=gm');
    assert.equal(await p.locator('.lista-tit h1').innerText(), 'Gratuito para membros');
    const cards = p.locator('.breve-card');
    assert.deepEqual((await cards.locator('h2').allInnerTexts()).map(t => t.trim()), [
      'Biblioteca viva "Peças prontas": skills + ferramentas de bastidores + receitas de gestão',
      'Desafio de 7 dias "Primeira peça no lugar"',
      'Raio-X da rotina: diagnóstico gratuito que vira proposta']);
    assert.equal(await p.locator('.breve-card ol li').count(), 5, 'os 7 dias do desafio');
    const t = await p.locator('.lista').innerText();
    assert.ok(!/\d{1,2}\/\d{1,2}(\/\d{2,4})?|janeiro|fevereiro|março|em breve/i.test(t), 'sem data prometida');
    assert.equal(await p.locator('.breve-hoje').count(), 3, 'cada ideia diz o que existe hoje');
    // o Raio-X já tem versão no ar: o diagnóstico da página inicial
    assert.equal(await cards.nth(2).locator('a.breve-ir').getAttribute('href'), '../#contato');
    // a Biblioteca leva às páginas que já existem aqui dentro
    await cards.nth(0).locator('button.breve-ir').click();
    assert.equal(await p.locator('.lista-tit h1').innerText(), 'Todas as skills');
    // destino achável pela Explorar também, e recarregar mantém a tela
    await ir(p, 'Explorar');
    await p.locator('.explorar-card', { hasText: 'Gratuito para membros' }).click();
    await p.reload();
    assert.equal(await p.locator('.lista-tit h1').innerText(), 'Gratuito para membros');
    assert.deepEqual(erros, []);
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

  it('celular: menu empilhado mostra todos os destinos, sem rolagem lateral', async () => {
    const { ctx, p } = await abrir(APP, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const caixas = await p.locator('nav.menus .menu-b').evaluateAll(bs => bs.map(b => { const r = b.getBoundingClientRect(); return [r.left, r.right, r.width, r.height]; }));
    assert.equal(caixas.length, DESTINOS.length);
    caixas.forEach(([l, r, w, h]) => { assert.ok(l >= 0 && r <= 390 && w > 0, 'destino escondido'); assert.ok(h >= 44, 'alvo de toque'); });
    await ctx.close();
  });

  // Recarregar (ou puxar para atualizar) mantém a tela, o filtro e a busca; testado em Novidades, Skills e Ferramentas.
  for (const caso of [
    { nome: 'Novidades descomplicadas', filtro: ['select.filtro-tema', 'Edição de 16/12/2026'], busca: 'Claude' },
    { nome: 'Todas as skills', filtro: ['select.filtro-ordem', 'menos'], busca: 'planilha' },
    { nome: 'Ferramentas de bastidores', filtro: ['select.filtro-selo', 'Grátis'], busca: 'a' }
  ]) {
    it('recarregar em ' + caso.nome + ' mantém a tela, o filtro e a busca', async () => {
      const { ctx, p, erros } = await abrir(APP, { viewport: { width: 1180, height: 820 } });
      await ir(p, caso.nome);
      await p.locator(caso.filtro[0]).selectOption(caso.filtro[1]);
      await p.locator('.lista .busca input').fill(caso.busca);
      await p.reload();
      assert.equal(await p.locator('.lista-tit h1').innerText(), caso.nome);
      assert.equal(await p.locator(caso.filtro[0]).inputValue(), caso.filtro[1]);
      assert.equal(await p.locator('.lista .busca input').inputValue(), caso.busca);
      assert.equal((await p.locator('nav.menus .menu-b[aria-current="page"] .menu-t').innerText()).trim(), caso.nome);
      // sair do app e voltar pelo navegador também cai na mesma tela
      await p.goto(server.url + '/');
      await p.goBack();
      assert.equal(await p.locator('.lista-tit h1').innerText(), caso.nome);
      assert.equal(await p.locator('.lista .busca input').inputValue(), caso.busca);
      assert.deepEqual(erros, []);
      await ctx.close();
    });
  }
});
