'use strict';
// Task 8, refeita pelo comentário do Caio (07/12/2026): folhas voando em volta de uma raposa
// (a pessoa), legenda que muda ao segurar, e no fim a tela de um app com metas e bem-estar.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { openPage } = require('./_harness');

const LEG_A = 'Esses são os seus assuntos, compromissos e tarefas.';
const LEG_B = 'Nós escutamos, planejamos e criamos o seu app, do seu jeito.';

async function abrir(opts) {
  const s = await openPage(opts);
  await s.page.evaluate(() => document.querySelector('#assente').scrollIntoView({ behavior: 'instant', block: 'center' }));
  await s.page.waitForTimeout(300);
  return s;
}
const estado = page => page.evaluate(() => {
  const r = document.querySelector('#assente');
  const op = q => parseFloat(getComputedStyle(r.querySelector(q)).opacity);
  return { done: r.classList.contains('done'), p: parseFloat(r.dataset.progress || '0'),
    app: op('.app'), appOculto: r.querySelector('.app').getAttribute('aria-hidden'), legA: op('.leg-a'), legB: op('.leg-b'),
    raposa: op('.raposa'), voz: r.querySelector('#hold-voz').textContent.trim() };
});
async function segurarMouse(page, ms) {
  const b = await page.locator('#assente .hold-btn').boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(ms);
  const antes = (await estado(page)).p;
  await page.mouse.up();
  return antes;
}

describe('Segure para assentar', () => {
  it('começa com a raposa, as folhas e a primeira legenda; o app ainda escondido', async () => {
    const s = await abrir();
    try {
      const e = await estado(s.page);
      assert.deepEqual({ done: e.done, p: e.p, app: e.app, appOculto: e.appOculto, legA: e.legA, legB: e.legB, raposa: e.raposa },
        { done: false, p: 0, app: 0, appOculto: 'true', legA: 1, legB: 0, raposa: 1 });
      assert.equal((await s.page.textContent('#assente .leg-a')).replace(/\s+/g, ' ').trim(), LEG_A);
    } finally { await s.close(); }
  });

  it('segurar troca a legenda e termina na tela do app com metas e bem-estar', async () => {
    const s = await abrir();
    try {
      await segurarMouse(s.page, 2000);
      await s.page.waitForTimeout(1400);
      const e = await estado(s.page);
      assert.deepEqual({ done: e.done, app: e.app, appOculto: e.appOculto, legA: e.legA, legB: e.legB },
        { done: true, app: 1, appOculto: null, legA: 0, legB: 1 });
      assert.equal(e.voz, LEG_B);
      for (const t of ['Sua semana', 'Metas batidas', 'Índice de bem-estar', 'Tempo de qualidade', 'Facilidade']) {
        assert.equal(await s.page.isVisible(`#assente .app :text("${t}")`), true, t);
      }
    } finally { await s.close(); }
  });

  it('soltar cedo desce o progresso suave, sem voltar a zero de uma vez', async () => {
    const s = await abrir();
    try {
      const noSoltar = await segurarMouse(s.page, 600);
      await s.page.waitForTimeout(150);
      const depois = (await estado(s.page)).p;
      assert.ok(noSoltar > 0.2 && depois < noSoltar && depois > 0, `${noSoltar} -> ${depois}`);
    } finally { await s.close(); }
  });

  it('funciona segurando a barra de espaço', async () => {
    const s = await abrir();
    try {
      await s.page.focus('#assente .hold-btn');
      await s.page.keyboard.down('Space');
      await s.page.waitForTimeout(2000);
      await s.page.keyboard.up('Space');
      await s.page.waitForTimeout(300);
      assert.equal((await estado(s.page)).done, true);
    } finally { await s.close(); }
  });

  it('com movimento reduzido já carrega no app, com a segunda legenda e sem o botão', async () => {
    const s = await abrir({ reducedMotion: 'reduce' });
    try {
      const e = await estado(s.page);
      assert.deepEqual({ done: e.done, app: e.app, appOculto: e.appOculto, legB: e.legB }, { done: true, app: 1, appOculto: null, legB: 1 });
      assert.equal(await s.page.isVisible('#assente .hold-btn'), false);
    } finally { await s.close(); }
  });
});
