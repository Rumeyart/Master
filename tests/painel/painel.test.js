'use strict';
// Painel de controle da encaixou.ia (adendo de 17/12/2026). Fica fora da pasta pública
// (painel-encaixou/), lê só fontes reais do repositório e mostra "conectar" onde não há fonte.
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { chromium } = require('playwright');
const { startServer } = require('../site-encaixou/_harness');

const REPO = path.resolve(__dirname, '..', '..');
const URL_PAINEL = '/painel-encaixou/index.html';

function carregar(arq, nome) {
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(REPO, arq), 'utf8'), ctx);
  return JSON.parse(JSON.stringify(ctx.window[nome]));
}

describe('Painel de controle', () => {
  let server, browser;
  before(async () => { server = await startServer(REPO); browser = await chromium.launch(); });
  after(async () => { await browser.close(); await server.close(); });

  async function abrir(caminho = URL_PAINEL, opts = {}) {
    const ctx = await browser.newContext(Object.assign({ viewport: { width: 1440, height: 900 } }, opts));
    await ctx.route(/fonts\./, r => r.abort());
    const p = await ctx.newPage(); const erros = []; p.on('pageerror', e => erros.push(String(e)));
    await p.goto(server.url + caminho, { waitUntil: 'load' });
    await p.waitForSelector('body[data-pronto] .cartao[data-id]');
    return { ctx, p, erros };
  }

  it('fica fora da pasta pública do site', () => {
    assert.ok(fs.existsSync(path.join(REPO, 'painel-encaixou', 'index.html')));
    assert.ok(!fs.existsSync(path.join(REPO, 'site-encaixou', 'painel')));
    assert.ok(!fs.existsSync(path.join(REPO, 'site-encaixou', 'painel-encaixou')));
  });

  it('os dados do painel batem com os arquivos do site e do git', () => {
    const d = carregar('painel-encaixou/dados.js', 'PAINEL_DADOS');
    assert.equal(d.conteudo.novidades.total, carregar('site-encaixou/comunidade/novidades.js', 'NOVIDADES').length);
    assert.equal(d.conteudo.skills.abertas, carregar('site-encaixou/comunidade/skills.js', 'SKILLS_ABERTAS').length);
    assert.equal(d.conteudo.ferramentas.total, carregar('site-encaixou/comunidade/ferramentas.js', 'FERRAMENTAS').length);
    assert.match(d.gerado_em, /^\d{4}-\d{2}-\d{2}T/);
    assert.ok(d.git.commits_por_dia.length >= 28);
    assert.match(d.git.ultimo.hash, /^[0-9a-f]{7,}$/);
    const sitemap = fs.readFileSync(path.join(REPO, 'site-encaixou', 'sitemap.xml'), 'utf8');
    assert.equal(d.site.rotas.length, (sitemap.match(/<loc>/g) || []).length);
  });

  it('abre respondendo o que precisa de você, com fonte e horário, sem erro', async () => {
    const { ctx, p, erros } = await abrir();
    assert.match(await p.locator('h1').innerText(), /Painel/);
    assert.ok(await p.locator('#atencao .atencao-item').count() >= 1, 'faixa Precisa de você com itens reais');
    assert.match(await p.locator('.topo-atualizado').innerText(), /Dados de \d{2}\/\d{2}\/\d{4}/);
    assert.ok(await p.locator('#indicadores .cartao').count() >= 4);
    // todo cartão mostra fonte e estado
    const semFonte = await p.locator('.cartao[data-id]').evaluateAll(cs => cs.filter(c => !c.querySelector('.cartao-fonte')).map(c => c.dataset.id));
    assert.deepEqual(semFonte, []);
    assert.deepEqual(erros, []);
    await ctx.close();
  });

  it('áreas sem fonte real mostram "conectar" e nenhum número', async () => {
    const { ctx, p } = await abrir();
    for (const id of ['comercial', 'financeiro', 'agenda', 'visitas']) {
      const c = p.locator(`.cartao[data-id="${id}"]`);
      assert.equal(await c.getAttribute('data-estado'), 'conectar', id);
      assert.doesNotMatch(await c.locator('.cartao-valor').innerText(), /\d/, id + ' inventou número');
    }
    await ctx.close();
  });

  it('todo cartão abre um detalhe sobre a tela, com endereço próprio, e fecha com Esc devolvendo o foco', async () => {
    const { ctx, p } = await abrir();
    const ids = await p.locator('.cartao[data-id]').evaluateAll(cs => cs.map(c => c.dataset.id));
    assert.ok(ids.length >= 10, 'cartões: ' + ids.length);
    for (const id of ids) {
      const btn = p.locator(`.cartao[data-id="${id}"] .cartao-abrir`);
      await btn.click();
      const det = p.locator('#detalhe');
      await det.waitFor({ state: 'visible' });
      assert.equal(new URL(p.url()).hash, '#' + id);
      assert.ok((await det.locator('h2').innerText()).length > 2, id);
      assert.match(await det.locator('.det-fonte').innerText(), /Fonte/, id);
      assert.ok((await det.locator('.det-corpo').innerText()).length > 40, id + ': detalhe vazio');
      await p.keyboard.press('Escape');
      await det.waitFor({ state: 'hidden' });
      assert.equal(await p.evaluate(() => document.activeElement.closest('.cartao') && document.activeElement.closest('.cartao').dataset.id), id, 'foco volta ao cartão');
    }
    await ctx.close();
  });

  it('recarregar com #id reabre o mesmo detalhe', async () => {
    const { ctx, p } = await abrir(URL_PAINEL + '#conteudo');
    await p.locator('#detalhe').waitFor({ state: 'visible' });
    assert.match(await p.locator('#detalhe h2').innerText(), /Conteúdo/);
    await ctx.close();
  });

  it('personalização: ocultar, fixar e voltar ao padrão ficam salvos', async () => {
    const { ctx, p } = await abrir();
    await p.locator('.cartao[data-id="agenda"] .cartao-menu').click();
    await p.locator('.cartao[data-id="agenda"] [data-acao="ocultar"]').click();
    assert.equal(await p.locator('.cartao[data-id="agenda"]').count(), 0);
    await p.locator('.cartao[data-id="sistema"] .cartao-menu').click();
    await p.locator('.cartao[data-id="sistema"] [data-acao="fixar"]').click();
    await p.reload(); await p.waitForSelector('body[data-pronto] .cartao[data-id]');
    assert.equal(await p.locator('.cartao[data-id="agenda"]').count(), 0, 'oculto continua oculto');
    const primeiro = await p.locator('#areas .cartao').first().getAttribute('data-id');
    assert.equal(primeiro, 'sistema', 'fixado vai para o começo');
    assert.match(await p.locator('#ocultos').innerText(), /Agenda/);
    await p.locator('#voltar-padrao').click();
    assert.equal(await p.locator('.cartao[data-id="agenda"]').count(), 1);
    await ctx.close();
  });

  it('reordenar pelo teclado move o cartão e salva', async () => {
    const { ctx, p } = await abrir();
    const antes = await p.locator('#areas .cartao').evaluateAll(cs => cs.map(c => c.dataset.id));
    await p.locator(`.cartao[data-id="${antes[1]}"] .cartao-menu`).click();
    await p.locator(`.cartao[data-id="${antes[1]}"] [data-acao="antes"]`).click();
    const depois = await p.locator('#areas .cartao').evaluateAll(cs => cs.map(c => c.dataset.id));
    assert.deepEqual(depois.slice(0, 2), [antes[1], antes[0]]);
    await p.reload(); await p.waitForSelector('body[data-pronto] .cartao[data-id]');
    assert.deepEqual((await p.locator('#areas .cartao').evaluateAll(cs => cs.map(c => c.dataset.id))).slice(0, 2), [antes[1], antes[0]]);
    await ctx.close();
  });

  it('busca rápida com Ctrl+K acha cartão, pendência e novidade', async () => {
    const { ctx, p } = await abrir();
    await p.keyboard.press('Control+k');
    assert.equal(await p.evaluate(() => document.activeElement.id), 'busca');
    await p.keyboard.type('ferramentas');
    assert.ok(await p.locator('#busca-res [role=option]').count() >= 1);
    await p.keyboard.press('Enter');
    await p.locator('#detalhe').waitFor({ state: 'visible' });
    await p.keyboard.press('Escape');
    await p.fill('#busca', 'CRM');
    assert.ok(await p.locator('#busca-res [role=option]').count() >= 1, 'pendência do CRM aparece');
    await ctx.close();
  });

  it('período muda o gráfico de atividade', async () => {
    const { ctx, p } = await abrir();
    const barras = async () => p.locator('#grafico-atividade rect.barra').count();
    await p.selectOption('#periodo', '7');
    assert.equal(await barras(), 7);
    await p.selectOption('#periodo', '28');
    assert.equal(await barras(), 28);
    await ctx.close();
  });

  it('densidade compacta fica salva', async () => {
    const { ctx, p } = await abrir();
    await p.locator('#densidade').click();
    assert.equal(await p.locator('body').getAttribute('data-densidade'), 'compacta');
    await p.reload(); await p.waitForSelector('body[data-pronto] .cartao[data-id]');
    assert.equal(await p.locator('body').getAttribute('data-densidade'), 'compacta');
    await ctx.close();
  });

  it('tablet na horizontal mostra a coluna lateral; celular empilha sem rolagem lateral', async () => {
    for (const [vp, lateral] of [[{ width: 1180, height: 820 }, true], [{ width: 390, height: 844 }, false]]) {
      const { ctx, p, erros } = await abrir(URL_PAINEL, { viewport: vp });
      const sobra = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      assert.ok(sobra <= 0, `${vp.width}: ${sobra}px`);
      const lado = await p.evaluate(() => { const a = document.querySelector('#lateral').getBoundingClientRect(), m = document.querySelector('#principal').getBoundingClientRect(); return a.left >= m.right - 1; });
      assert.equal(lado, lateral, vp.width + ': coluna lateral');
      assert.deepEqual(erros, []);
      await ctx.close();
    }
  });

  it('"há N dias" conta dias de calendário, não horas', async () => {
    const { ctx, p } = await abrir();
    const d = carregar('painel-encaixou/dados.js', 'PAINEL_DADOS');
    const esperado = await p.evaluate(u => { const a = new Date(); a.setHours(0, 0, 0, 0); const b = new Date(u + 'T00:00:00'); return Math.round((a - b) / 864e5); }, d.conteudo.novidades.ultima_data);
    const txt = await p.locator('.cartao[data-id="novidades"] .cartao-comp').innerText();
    if (esperado === 0) assert.match(txt, /\(hoje\)/); else if (esperado === 1) assert.match(txt, /\(ontem\)/); else assert.match(txt, new RegExp('há ' + esperado + ' dias'));
    await ctx.close();
  });

  it('sem travessão no painel', () => {
    for (const f of ['index.html', 'painel.js', 'painel.css', 'pendencias.js']) {
      const s = fs.readFileSync(path.join(REPO, 'painel-encaixou', f), 'utf8');
      assert.equal((s.match(/[\u2013\u2014]/g) || []).length, 0, f);
    }
  });
});
