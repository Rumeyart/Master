'use strict';
// Espaço da comunidade em cards essenciais com sidebar liquid glass (reestruturação de 22/12/2026):
// Uma barra lateral flutuante com todos os destinos nomeados no mesmo nível, busca viva em pílula,
// Explorar com cards essenciais (Novidade do dia grande + 6 cards pequenos) e estado na URL.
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

  const DESTINOS = ['Explorar', 'Atualizações', 'Skills', 'Ferramentas', 'Gratuito para membros', 'Salvos'];
  const ir = (p, nome) => p.locator('nav.menus .menu-b[data-menu-id]', { hasText: nome }).first().click();

  it('uma barra lateral só, com todos os destinos nomeados e o ativo marcado', async () => {
    const { ctx, p, erros } = await abrir();
    await p.locator('.exp-titulo, .pag-tit').first().waitFor();
    assert.equal(await p.locator('.rail').count(), 0, 'sem barra de ícones separada');
    assert.equal(await p.locator('nav').count(), 1, 'um menu só');
    const nomes = (await p.locator('nav.menus .menu-b[data-menu-id] .menu-t').allInnerTexts()).map(t => t.trim());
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
      await p.locator('.exp-titulo, .pag-tit').first().waitFor();
      const t = await p.locator('#app').innerText();
      for (const proibido of ['Rafael Lima', 'Lia Mendes', '312 membros', 'Pedidos de acesso', 'Mentoria', 'Membro Pro']) assert.ok(!t.includes(proibido), c + ': ' + proibido);
      assert.ok(!/em breve/i.test(t), c + ': tarja em breve');
    }
    assert.deepEqual(erros, []);
    await ctx.close();
  });

  it('endereço antigo de menu removido cai numa página real', async () => {
    const { ctx, p, erros } = await abrir(APP + '?secao=skills&menu=xx');
    assert.equal(await p.locator('.pag-tit').innerText(), 'Skills');
    await p.goto(server.url + APP + '?secao=painel');
    assert.equal((await p.locator('.exp-titulo').innerText()).replace(/\s+/g, ' ').trim(), 'Comunidade Encaixada');
    assert.deepEqual(erros, []);
    await ctx.close();
  });

  it('Explorar só com cards essenciais: Atualização do dia grande e 6 cards pequenos', async () => {
    const { ctx, p } = await abrir();
    assert.equal((await p.locator('.exp-titulo').innerText()).replace(/\s+/g, ' ').trim(), 'Comunidade Encaixada');
    const t = await p.locator('#lista').innerText();
    assert.ok(!/passo|\d+ de \d+/i.test(t), 'sem passo X de Y');
    assert.equal(await p.locator('.trilha, .trilha-prog, [role="progressbar"]').count(), 0);
    assert.equal(await p.locator('#lista a[href*="wa.me/5511990234473"]').count(), 0, 'sem etapa de reportar no WhatsApp');
    const mapa = p.locator('.exp-card');
    const titulos = (await mapa.locator('.exp-card-tit').allInnerTexts()).map(x => x.trim());
    assert.deepEqual(titulos, ['Skills', 'Ferramentas', 'Salvos', 'Gratuito para membros', 'Seja um apoiador', 'Para meu negócio']);
    for (let k = 0; k < titulos.length; k++) assert.ok((await mapa.nth(k).locator('.exp-card-lin').innerText()).trim().length >= 10, 'linha curta em ' + titulos[k]);
    assert.equal(await p.locator('.hero-card').count(), 1, 'Atualização do dia grande');
    assert.equal(await p.locator('.hero-mini').count(), 3, '3 assuntos reais da edição');
    // qualquer ordem: ferramentas direto, sem passar pelas atualizações
    await mapa.nth(1).click();
    assert.equal(await p.locator('.pag-tit').innerText(), 'Ferramentas');
    await ir(p, 'Explorar');
    await p.locator('.exp-card', { hasText: 'Seja um apoiador' }).click();
    assert.equal(await p.locator('.apoio[role="dialog"]').count(), 1);
    await ctx.close();
  });

  it('quem volta para a tela inicial não recebe "continuar de onde parou"', async () => {
    const { ctx, p } = await abrir(APP + '?secao=skills&menu=fb');
    await ir(p, 'Explorar');
    await p.locator('.exp-card').first().waitFor();
    assert.equal(await p.locator('.continuar').count(), 0);
    assert.doesNotMatch(await p.locator('#app').innerText(), /onde parou|Voltar para lá/);
    await ctx.close();
  });

  it('busca viva atravessa Atualizações, Skills e Ferramentas', async () => {
    const { ctx, p } = await abrir();
    await p.locator('.sb-busca').click();
    const inp = p.locator('.busca-modal-inp');
    await inp.fill('gemini');
    const grupos = await p.locator('.busca-modal .busca-grupo h2').allInnerTexts();
    assert.ok(grupos.some(g => /Atualizações/i.test(g)), 'achou atualização');
    await inp.fill('n8n');
    assert.ok((await p.locator('.busca-modal .busca-grupo h2').allInnerTexts()).some(g => /Skills/i.test(g)));
    await p.locator('.busca-modal .busca-res').first().click();
    assert.equal(await p.locator('.pag-tit').innerText(), 'Skills');
    assert.equal(await p.locator('.busca-inline input').inputValue(), 'n8n');
    await ctx.close();
  });

  it('salvar nos favoritos e ver em Salvos, mesmo depois de recarregar', async () => {
    const { ctx, p } = await abrir(APP + '?secao=skills&menu=nv');
    const tit = await p.locator('.nov-ecard .ecard-tit').first().innerText();
    const s = p.locator('.nov-ecard .salvar').first();
    assert.equal(await s.getAttribute('aria-pressed'), 'false');
    await s.click();
    assert.equal(await p.locator('.nov-ecard .salvar').first().getAttribute('aria-pressed'), 'true');
    await p.goto(server.url + APP + '?secao=skills&menu=fb');
    await p.locator('.ferr-ecard .salvar').first().click();
    await p.goto(server.url + APP + '?menu=sv');
    await p.reload();
    assert.equal(await p.locator('.pag-tit').innerText(), 'Salvos');
    assert.equal(await p.locator('.salvo-ecard').count(), 2);
    assert.ok((await p.locator('.salvo-ecard .ecard-tit').allInnerTexts()).includes(tit));
    await p.locator('.salvo-ecard', { hasText: tit }).locator('.salvar').click();
    assert.equal(await p.locator('.salvo-ecard').count(), 1);
    await ctx.close();
  });

  it('Gratuito para membros: as 3 ideias reais, cada uma com o que existe hoje e nenhuma data', async () => {
    const { ctx, p, erros } = await abrir(APP + '?secao=skills&menu=gm');
    assert.equal(await p.locator('.pag-tit').innerText(), 'Gratuito para membros');
    const cards = p.locator('.gratuito-ecard');
    assert.deepEqual((await cards.locator('.ecard-tit').allInnerTexts()).map(t => t.trim()), [
      'Biblioteca viva "Peças prontas": skills + ferramentas de bastidores + receitas de gestão',
      'Desafio de 7 dias "Primeira peça no lugar"',
      'Raio-X da rotina: diagnóstico gratuito que vira proposta']);
    const t = await p.locator('#lista').innerText();
    assert.ok(!/\d{1,2}\/\d{1,2}(\/\d{2,4})?|janeiro|fevereiro|março|em breve/i.test(t), 'sem data prometida');
    // abre o Raio-X e verifica link do diagnóstico
    await cards.nth(2).locator('.ecard-corpo').click();
    assert.equal(await p.locator('.card-modal a.bt.p').getAttribute('href'), '../#contato');
    await p.keyboard.press('Escape');
    // abre o desafio e verifica os 5 passos
    await cards.nth(1).locator('.ecard-corpo').click();
    assert.equal(await p.locator('.card-modal .modal-passos li').count(), 5);
    await p.keyboard.press('Escape');
    // abre a Biblioteca e navega para Skills
    await cards.nth(0).locator('.ecard-corpo').click();
    await p.locator('.card-modal button.bt.p').click();
    assert.equal(await p.locator('.pag-tit').innerText(), 'Skills');
    // destino achável pela Explorar também, e recarregar mantém a tela
    await ir(p, 'Explorar');
    await p.locator('.exp-card', { hasText: 'Gratuito para membros' }).click();
    await p.reload();
    assert.equal(await p.locator('.pag-tit').innerText(), 'Gratuito para membros');
    assert.deepEqual(erros, []);
    await ctx.close();
  });

  it('Salvos vazio mostra mensagem curta e botão Explorar', async () => {
    const { ctx, p } = await abrir(APP + '?menu=sv');
    assert.match(await p.locator('#lista').innerText(), /Nada salvo ainda/);
    await p.locator('.vazio-caixa button', { hasText: 'Explorar' }).click();
    assert.equal((await p.locator('.exp-titulo').innerText()).trim(), 'Comunidade Encaixada');
    await ctx.close();
  });

  it('porta de volta para o negócio e skills da casa com WhatsApp', async () => {
    const { ctx, p } = await abrir();
    const porta = p.locator('.menus a.porta-volta');
    assert.equal(await porta.getAttribute('href'), '../');
    assert.match(await porta.innerText(), /Para meu negócio/);
    await p.goto(server.url + APP + '?secao=skills');
    const casa = p.locator('.skills-faixa-casa .skill-ecard').first();
    await casa.locator('.ecard-corpo').click();
    const a = p.locator('.card-modal a.bt.p');
    assert.match(await a.getAttribute('href'), /^https:\/\/wa\.me\/5511990234473\?text=/);
    await ctx.close();
  });

  it('celular: barra inferior flutuante com 5 destinos nomeados, sem rolagem lateral e alvos >= 44px', async () => {
    const { ctx, p } = await abrir(APP, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await p.locator('.hero-card').waitFor();
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const itens = await p.locator('nav.menus .menu-b[data-menu-id]').evaluateAll(bs =>
      bs.filter(b => getComputedStyle(b).display !== 'none').map(b => {
        const r = b.getBoundingClientRect();
        return { txt: b.innerText.trim(), l: r.left, r: r.right, w: r.width, h: r.height, top: r.top };
      })
    );
    assert.deepEqual(itens.map(x => x.txt), ['Explorar', 'Atualizações', 'Skills', 'Ferramentas', 'Salvos']);
    itens.forEach(x => {
      assert.ok(x.l >= 0 && x.r <= 390 && x.w > 0, 'destino fora da tela: ' + x.txt);
      assert.ok(x.h >= 44, 'alvo de toque: ' + x.txt);
      assert.ok(x.top > 700, 'barra deve ficar na base da tela: ' + x.txt);
    });
    await ctx.close();
  });

  for (const caso of [
    { nome: 'Atualizações', filtro: '.pilulas-edicao .pilula[data-val="Edição de 16/12/2026"]', busca: 'Claude' },
    { nome: 'Skills', filtro: '.pilulas-ord .pilula[data-val="menos"]', busca: 'planilha' },
    { nome: 'Ferramentas', filtro: '.pilulas-preco .pilula[data-val="Grátis"]', busca: 'a' }
  ]) {
    it('recarregar em ' + caso.nome + ' mantém a tela, o filtro e a busca', async () => {
      const { ctx, p, erros } = await abrir(APP, { viewport: { width: 1180, height: 820 } });
      await ir(p, caso.nome);
      await p.locator('.filtro-btn').click();
      await p.locator(caso.filtro).click();
      await p.keyboard.press('Escape');
      await p.locator('.busca-inline input').fill(caso.busca);
      await p.reload();
      assert.equal(await p.locator('.pag-tit').innerText(), caso.nome);
      await p.locator('.filtro-btn').click();
      assert.equal(await p.locator(caso.filtro).getAttribute('aria-pressed'), 'true');
      await p.keyboard.press('Escape');
      assert.equal(await p.locator('.busca-inline input').inputValue(), caso.busca);
      assert.equal((await p.locator('nav.menus .menu-b[aria-current="page"] .menu-t').innerText()).trim(), caso.nome);
      await p.goto(server.url + '/');
      await p.goBack();
      assert.equal(await p.locator('.pag-tit').innerText(), caso.nome);
      assert.equal(await p.locator('.busca-inline input').inputValue(), caso.busca);
      assert.deepEqual(erros, []);
      await ctx.close();
    });
  }
});
