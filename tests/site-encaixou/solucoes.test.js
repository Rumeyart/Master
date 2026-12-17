'use strict';
// Páginas por serviço/dor (bloco C do adendo de 17/12/2026): uma página por oferta da inicial,
// cada uma com a dor, o ganho antes da função, peças possíveis, perguntas e um CTA que já marca a
// área no diagnóstico da inicial.
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { ROOT_DIR, startServer } = require('./_harness');

const PAGINAS = [
  { slug: 'gestao', area: 'Clientes e vendas' },
  { slug: 'app-e-portal', area: 'Agenda e atendimento' },
  { slug: 'automacao', area: 'Ferramentas que não conversam' },
  { slug: 'documentos', area: 'Documentos e propostas' }
];

describe('Páginas de solução', () => {
  let server, browser;
  before(async () => { server = await startServer(); browser = await chromium.launch(); });
  after(async () => { await browser.close(); await server.close(); });

  async function abrir(caminho, opts = {}) {
    const ctx = await browser.newContext(Object.assign({ viewport: { width: 1280, height: 800 } }, opts));
    await ctx.route(/fonts\.|^https:\/\/(?!127\.0\.0\.1)/, r => r.fulfill({ status: 200, body: 'ok' }));
    const p = await ctx.newPage(); const erros = []; p.on('pageerror', e => erros.push(String(e)));
    await p.goto(server.url + caminho, { waitUntil: 'load' });
    return { ctx, p, erros };
  }

  for (const { slug, area } of PAGINAS) {
    it(`/solucoes/${slug}/ tem a estrutura completa e um CTA que leva ao diagnóstico com a área marcada`, async () => {
      const { ctx, p, erros } = await abrir(`/solucoes/${slug}/`);
      assert.match(await p.title(), /encaixou\.ia/);
      assert.equal(await p.locator('h1').count(), 1);
      assert.equal(await p.locator('link[rel=canonical]').getAttribute('href'), `https://encaixou.ia.br/solucoes/${slug}/`);
      assert.ok((await p.locator('meta[name=description]').getAttribute('content')).length > 60);
      // porta entre ambientes no cabeçalho
      assert.equal(await p.locator('header .porta a').count(), 2);
      // blocos: sinais da dor, o que muda (ganho), peças, como começa, perguntas
      for (const id of ['sinais', 'muda', 'pecas', 'comeca', 'perguntas']) {
        assert.equal(await p.locator('#' + id).count(), 1, 'falta #' + id);
      }
      assert.ok(await p.locator('#sinais li').count() >= 3);
      assert.ok(await p.locator('#perguntas details').count() >= 3);
      // dados estruturados: Service + FAQPage igual ao texto visível
      const ld = await p.locator('script[type="application/ld+json"]').evaluateAll(ss => ss.map(s => JSON.parse(s.textContent)));
      assert.ok(ld.some(j => j['@type'] === 'Service'));
      const faq = ld.find(j => j['@type'] === 'FAQPage');
      const perguntas = await p.locator('#perguntas summary').allInnerTexts();
      assert.deepEqual(faq.mainEntity.map(q => q.name), perguntas.map(t => t.trim()));
      // um CTA primário, que leva à inicial com a área
      const cta = p.locator('main .btn-primario');
      assert.ok(await cta.count() >= 1);
      const href = await cta.first().getAttribute('href');
      assert.equal(href, '../../?area=' + encodeURIComponent(area) + '#contato');
      await cta.first().click();
      await p.waitForURL(/#contato$/);
      assert.equal(await p.locator(`input[name="area"][value="${area}"]`).isChecked(), true, 'área marcada no diagnóstico');
      assert.equal(await p.locator('.diag-rec').isHidden(), false, 'recomendação aparece');
      assert.deepEqual(erros, []);
      await ctx.close();
    });
  }

  it('cada oferta da inicial leva à sua página de solução', async () => {
    const { ctx, p } = await abrir('/');
    const hrefs = await p.locator('#ofertas .oferta a.oferta-mais').evaluateAll(as => as.map(a => a.getAttribute('href')));
    assert.deepEqual(hrefs, PAGINAS.map(x => `solucoes/${x.slug}/`));
    await ctx.close();
  });

  it('?area= desconhecida não quebra nem marca nada', async () => {
    const { ctx, p, erros } = await abrir('/?area=' + encodeURIComponent('<script>') + '#contato');
    assert.equal(await p.locator('input[name="area"]:checked').count(), 0);
    assert.deepEqual(erros, []);
    await ctx.close();
  });

  it('sitemap, llms.txt e rodapé listam as quatro páginas', async () => {
    const sitemap = fs.readFileSync(path.join(ROOT_DIR, 'sitemap.xml'), 'utf8');
    const llms = fs.readFileSync(path.join(ROOT_DIR, 'llms.txt'), 'utf8');
    const ini = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
    for (const { slug } of PAGINAS) {
      assert.ok(sitemap.includes(`https://encaixou.ia.br/solucoes/${slug}/`), 'sitemap ' + slug);
      assert.ok(llms.includes(`https://encaixou.ia.br/solucoes/${slug}/`), 'llms ' + slug);
      assert.ok(ini.includes(`<footer`) && new RegExp(`<footer[\\s\\S]*solucoes/${slug}/`).test(ini), 'rodapé ' + slug);
    }
  });

  it('celular: sem rolagem lateral e sem travessão nos textos', async () => {
    for (const { slug } of PAGINAS) {
      const { ctx, p } = await abrir(`/solucoes/${slug}/`, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
      const sobra = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      assert.ok(sobra <= 0, `${slug}: ${sobra}px de sobra`);
      await ctx.close();
      const html = fs.readFileSync(path.join(ROOT_DIR, 'solucoes', slug, 'index.html'), 'utf8');
      assert.equal((html.match(/[\u2013\u2014]/g) || []).length, 0, slug + ' tem travessão');
      assert.doesNotMatch(html, /R\$\s*\d|\d+\s*(clientes|empresas atendidas)|\d+\s*dias/i, slug + ' inventa número/preço/prazo');
    }
  });
});
