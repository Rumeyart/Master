'use strict';
// Mídia do topo: o vídeo em câmera lenta (vai e volta) em duas versões, pôster e quadro calmo.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { openPage, ROOT_DIR } = require('./_harness');

const A = f => path.join(ROOT_DIR, 'assets', f);
const probe = (args) => execFileSync('ffprobe', ['-v', 'error', ...args], { encoding: 'utf8' }).trim();
const linhas = txt => txt.split(String.fromCharCode(10)).map(l => l.trim()).filter(Boolean);

describe('arquivos de mídia', () => {
  for (const [nome, maxMB, largura] of [['hero-loop.mp4', 18, 1920], ['hero-loop-m.mp4', 6, 1280]]) {
    it(`${nome}: sem áudio, 60 fps, vai e volta de 25 a 35 s, até ${maxMB} MB`, () => {
      const f = A(nome);
      assert.ok(fs.existsSync(f), `${nome} existe`);
      assert.deepEqual(linhas(probe(['-show_entries', 'stream=codec_type', '-of', 'csv=p=0', f])), ['video']);
      const dur = parseFloat(probe(['-show_entries', 'format=duration', '-of', 'csv=p=0', f]));
      assert.ok(dur >= 25 && dur <= 35, `duração ${dur}`);
      const [num, den] = probe(['-select_streams', 'v', '-show_entries', 'stream=r_frame_rate', '-of', 'csv=p=0', f]).split('/').map(Number);
      assert.equal(num / den, 60);
      assert.equal(Number(probe(['-select_streams', 'v', '-show_entries', 'stream=width', '-of', 'csv=p=0', f])), largura);
      const mb = fs.statSync(f).size / 1e6;
      assert.ok(mb <= maxMB, `tamanho ${mb.toFixed(2)} MB`);
    });
  }

  it('o vídeo antigo controlado pela rolagem saiu do site', () => {
    assert.equal(fs.existsSync(A('hero-scrub.mp4')), false);
  });

  it('pôster e final têm 1920 de largura', () => {
    for (const n of ['hero-poster.jpg', 'hero-ending.jpg']) {
      assert.ok(fs.existsSync(A(n)), `${n} existe`);
      const w = Number(probe(['-show_entries', 'stream=width', '-of', 'csv=p=0', A(n)]));
      assert.equal(w, 1920, n);
    }
  });
});

describe('mídia ligada à página', () => {
  it('no computador, o fundo do formulário só baixa perto de #contar', async () => {
    const s = await openPage();
    try {
      await s.page.waitForTimeout(400);
      assert.equal(s.requests.filter(u => u.includes('hero-ending.jpg')).length, 0);
      await s.page.evaluate(() => document.querySelector('#contar').scrollIntoView({ behavior: 'instant' }));
      await s.page.waitForTimeout(600);
      const bg = await s.page.evaluate(() => getComputedStyle(document.querySelector('.contar-bg')).backgroundImage);
      assert.match(bg, /hero-ending\.jpg/);
    } finally { await s.close(); }
  });
});
