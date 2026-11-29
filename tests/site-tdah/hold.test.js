'use strict';
// Task 8: o momento interativo "Segure para assentar".
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { openPage } = require('./_harness');

async function abrir(opts) {
  const s = await openPage(opts);
  await s.page.evaluate(() => document.querySelector('#assente').scrollIntoView({ behavior: 'instant', block: 'center' }));
  await s.page.waitForTimeout(300);
  return s;
}
const estado = page => page.evaluate(() => {
  const r = document.querySelector('#assente');
  return { done: r.classList.contains('done'), p: parseFloat(r.dataset.progress || '0'),
    hoje: getComputedStyle(r.querySelector('.hoje')).opacity, leg: getComputedStyle(r.querySelector('.hold-leg')).opacity };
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
  it('começa armado, com o cartão Hoje escondido', async () => {
    const s = await abrir();
    try {
      const e = await estado(s.page);
      assert.deepEqual({ done: e.done, p: e.p, hoje: e.hoje }, { done: false, p: 0, hoje: '0' });
    } finally { await s.close(); }
  });

  it('segurar até o fim acende o cartão Hoje e depois a legenda', async () => {
    const s = await abrir();
    try {
      await segurarMouse(s.page, 2000);
      await s.page.waitForTimeout(1400);
      const e = await estado(s.page);
      assert.deepEqual({ done: e.done, hoje: e.hoje, leg: e.leg }, { done: true, hoje: '1', leg: '1' });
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

  it('com movimento reduzido já carrega assentado e sem o botão', async () => {
    const s = await abrir({ reducedMotion: 'reduce' });
    try {
      const e = await estado(s.page);
      assert.equal(e.done, true);
      assert.equal(e.hoje, '1');
      assert.equal(await s.page.isVisible('#assente .hold-btn'), false);
    } finally { await s.close(); }
  });
});
