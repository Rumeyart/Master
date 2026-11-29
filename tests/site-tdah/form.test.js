'use strict';
// Task 5: formulário de 3 passos ligado ao CRM (sempre interceptado aqui).
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { openPage } = require('./_harness');

const DIA = 'Atendo pelo WhatsApp e esqueço de cobrar';

async function preencher(page, { dia = DIA, nome = 'Ana', whats = '(11) 99999-0000', para, tipos = [] } = {}) {
  await page.fill('#f-dia', dia);
  if (para) await page.check(`input[name="para"][value="${para}"]`);
  for (const t of tipos) await page.check(`input[name="tipo"][value="${t}"]`);
  await page.click('[data-avancar="2"]');
  await page.fill('#f-nome', nome);
  await page.click('[data-avancar="3"]');
  await page.fill('#f-whats', whats);
}

describe('funções puras do formulário', () => {
  let s;
  before(async () => { s = await openPage(); });
  after(async () => { await s.close(); });
  const ev = (fn, ...a) => s.page.evaluate(([f, args]) => window.RY.form[f](...args), [fn, a]);

  it('mapPara traduz para os valores que a função do CRM reconhece', async () => {
    assert.equal(await ev('mapPara', 'Mim'), 'Para mim (uso pessoal)');
    assert.equal(await ev('mapPara', 'Meu negócio'), 'Para minha empresa');
    assert.equal(await ev('mapPara', 'Os dois'), 'Para minha empresa');
    assert.equal(await ev('mapPara', ''), '');
  });

  it('digits aceita qualquer formato de WhatsApp sem duplicar o 55', async () => {
    assert.equal(await ev('digits', '+55 (11) 99023-4473'), '11990234473');
    assert.equal(await ev('digits', '11 9 9023 4473'), '11990234473');
    assert.equal(await ev('digits', '5511990234473'), '11990234473');
    assert.equal(await ev('digits', '(11) 3456-7890'), '1134567890');
  });

  it('buildPayload monta o corpo da chamada ao CRM', async () => {
    const p = await ev('buildPayload', { ideia: DIA, nome: ' Ana  Paula ', whats: '(11) 99999-0000', para: 'Mim', tipos: ['App', 'Sistema'] }, null);
    assert.deepEqual(p, {
      p_nome: 'Ana Paula', p_whatsapp: '(11) 99999-0000', p_ideia: DIA,
      p_respostas: { para: 'Para mim (uso pessoal)', tipo: 'App, Sistema', whats: '(11) 99999-0000', pagina: 'assentar' }
    });
    const o = await ev('buildPayload', { ideia: DIA, nome: 'Ana', whats: '11999990000', para: '', tipos: [] },
      { source: 'ig', medium: 'cpc', campaign: 'tdah1', content: '', em: '2026-11-29T00:00:00.000Z' });
    assert.equal(o.p_respostas.origem.campaign, 'tdah1');
  });

  it('waLink abre o WhatsApp da Rumëyart com o nome e o dia', async () => {
    const url = await ev('waLink', { ideia: DIA, nome: 'Ana', whats: '11999990000', para: '', tipos: [] });
    assert.ok(url.startsWith('https://wa.me/5511990234473?text='));
    const texto = decodeURIComponent(url.split('?text=')[1]);
    assert.ok(texto.includes('Ana') && texto.includes(DIA));
  });

  it('readOrigem guarda os utm na sessão e devolve o guardado depois', async () => {
    const r = await s.page.evaluate(() => {
      sessionStorage.clear();
      const a = window.RY.form.readOrigem('?utm_source=ig&utm_medium=cpc&utm_campaign=tdah1', sessionStorage);
      const b = window.RY.form.readOrigem('', sessionStorage);
      const c = (sessionStorage.clear(), window.RY.form.readOrigem('', sessionStorage));
      return { a: a && a.campaign, b: b && b.source, c };
    });
    assert.deepEqual(r, { a: 'tdah1', b: 'ig', c: null });
  });
});

describe('fluxo na página', () => {
  it('avança passo a passo, valida e leva o foco junto', async () => {
    const s = await openPage();
    try {
      const { page } = s;
      await page.fill('#f-dia', 'curto');
      await page.click('[data-avancar="2"]');
      assert.equal(await page.isVisible('#e-dia'), true);
      assert.equal(await page.isVisible('fieldset[data-etapa="2"]'), false);
      await page.fill('#f-dia', DIA);
      await page.click('[data-avancar="2"]');
      assert.equal((await page.textContent('.passo-ind')).trim(), 'Passo 2 de 3');
      assert.equal(await page.evaluate(() => document.activeElement.id), 'f-nome');
      await page.fill('#f-nome', 'Ana');
      await page.click('[data-avancar="3"]');
      await page.fill('#f-whats', '1234');
      await page.click('button[type="submit"]');
      assert.equal(await page.isVisible('#e-whats'), true);
      assert.equal(s.crmCalls.length, 0);
    } finally { await s.close(); }
  });

  it('mostra o sucesso com o nome e o número do pedido', async () => {
    const s = await openPage();
    try {
      await preencher(s.page, { para: 'Os dois', tipos: ['App'] });
      await s.page.click('button[type="submit"]');
      await s.page.waitForSelector('.estado-ok', { state: 'visible' });
      const t = (await s.page.textContent('.estado-ok .estado-t')).replace(/\s+/g, ' ').trim();
      assert.equal(t, 'Recebido, Ana. Seu pedido é o nº 777. A gente te chama no WhatsApp para continuar.');
      assert.ok((await s.page.getAttribute('.estado-ok [data-wa]', 'href')).startsWith('https://wa.me/5511990234473?text='));
      assert.equal(s.crmCalls.length, 1);
      assert.equal(s.crmCalls[0].p_respostas.para, 'Para minha empresa');
      assert.equal(s.crmCalls[0].p_respostas.pagina, 'assentar');
    } finally { await s.close(); }
  });

  it('manda uma única requisição mesmo com clique duplo', async () => {
    const s = await openPage({ crm: { status: 200, body: '778', delayMs: 800 } });
    try {
      await preencher(s.page);
      await s.page.dblclick('button[type="submit"]');
      await s.page.waitForSelector('.estado-ok', { state: 'visible' });
      assert.equal(s.crmCalls.length, 1);
    } finally { await s.close(); }
  });

  it('avisa quando o pedido já tinha chegado', async () => {
    const s = await openPage({ crm: { status: 400, body: '{"code":"P0001","message":"pedido_repetido"}' } });
    try {
      await preencher(s.page);
      await s.page.click('button[type="submit"]');
      await s.page.waitForSelector('.estado-rep', { state: 'visible' });
    } finally { await s.close(); }
  });

  it('cai no WhatsApp quando o CRM está fora do ar', async () => {
    const s = await openPage({ crm: { abort: true } });
    try {
      await preencher(s.page);
      await s.page.click('button[type="submit"]');
      await s.page.waitForSelector('.estado-erro', { state: 'visible' });
      const href = await s.page.getAttribute('.estado-erro [data-wa]', 'href');
      assert.ok(decodeURIComponent(href).includes(DIA));
    } finally { await s.close(); }
  });

  it('leva a origem da campanha quando a visita chega com utm', async () => {
    const s = await openPage({ pathName: '/?utm_source=ig&utm_medium=cpc&utm_campaign=tdah1' });
    try {
      await preencher(s.page);
      await s.page.click('button[type="submit"]');
      await s.page.waitForSelector('.estado-ok', { state: 'visible' });
      assert.equal(s.crmCalls[0].p_respostas.origem.campaign, 'tdah1');
    } finally { await s.close(); }
  });

  it('funciona só com teclado', async () => {
    const s = await openPage();
    try {
      const { page } = s;
      await page.focus('#f-dia');
      await page.keyboard.type(DIA);
      for (let i = 0; i < 12; i++) {
        await page.keyboard.press('Tab');
        if (await page.evaluate(() => document.activeElement.matches('[data-avancar="2"]'))) break;
      }
      await page.keyboard.press('Enter');
      assert.equal(await page.evaluate(() => document.activeElement.id), 'f-nome');
      await page.keyboard.type('Ana');
      await page.keyboard.press('Enter');
      assert.equal(await page.evaluate(() => document.activeElement.id), 'f-whats');
      await page.keyboard.type('11999990000');
      await page.keyboard.press('Enter');
      await page.waitForSelector('.estado-ok', { state: 'visible' });
      assert.equal(s.crmCalls.length, 1);
    } finally { await s.close(); }
  });

  it('anuncia o erro para leitor de tela mesmo no caminho do Enter', async () => {
    const s = await openPage();
    try {
      const { page } = s;
      await preencher(page, { whats: '1234' });
      await page.focus('#f-whats');
      await page.keyboard.press('Enter');
      assert.equal(await page.isVisible('#e-whats'), true);
      assert.equal(await page.getAttribute('#e-whats', 'role'), 'alert');
      assert.equal(s.crmCalls.length, 0);
    } finally { await s.close(); }
  });

  it('abre o WhatsApp em outra aba, sem tirar a pessoa da página', async () => {
    const s = await openPage({ crm: { abort: true } });
    try {
      await preencher(s.page);
      await s.page.click('button[type="submit"]');
      await s.page.waitForSelector('.estado-erro', { state: 'visible' });
      const links = await s.page.evaluate(() => [...document.querySelectorAll('a[href*="wa.me"]')]
        .map(a => ({ target: a.target, rel: a.rel })));
      assert.ok(links.length >= 3);
      assert.ok(links.every(l => l.target === '_blank' && /noopener/.test(l.rel)), JSON.stringify(links));
    } finally { await s.close(); }
  });
});
