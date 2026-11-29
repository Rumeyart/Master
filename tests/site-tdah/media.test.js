'use strict';
// Task 4: mídia do topo processada e ligada à página.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { openPage, ROOT_DIR } = require('./_harness');

const A = f => path.join(ROOT_DIR, 'assets', f);
const probe = (args) => execFileSync('ffprobe', ['-v', 'error', ...args], { encoding: 'utf8' }).trim();

describe('arquivos de mídia', () => {
  it('hero-scrub.mp4: sem áudio, 4 a 7 s, keyframe a cada 8 quadros ou menos, 2 a 9 MB', () => {
    const f = A('hero-scrub.mp4');
    assert.ok(fs.existsSync(f), 'hero-scrub.mp4 existe');
    const streams = probe(['-show_entries', 'stream=codec_type', '-of', 'csv=p=0', f]).split('\n');
    assert.deepEqual(streams, ['video']);
    const dur = parseFloat(probe(['-show_entries', 'format=duration', '-of', 'csv=p=0', f]));
    assert.ok(dur >= 4 && dur <= 7, `duração ${dur}`);
    const [num, den] = probe(['-select_streams', 'v', '-show_entries', 'stream=r_frame_rate', '-of', 'csv=p=0', f]).split('/').map(Number);
    const fps = num / den;
    const keys = probe(['-select_streams', 'v', '-skip_frame', 'nokey', '-show_entries', 'frame=pts_time', '-of', 'csv=p=0', f])
      .split('\n').map(l => parseFloat(l));
    let maxGap = 0;
    for (let i = 1; i < keys.length; i++) maxGap = Math.max(maxGap, Math.round((keys[i] - keys[i - 1]) * fps));
    assert.ok(keys.length > 10 && maxGap <= 8, `maior intervalo entre keyframes: ${maxGap} quadros`);
    const mb = fs.statSync(f).size / 1e6;
    assert.ok(mb >= 2 && mb <= 9, `tamanho ${mb.toFixed(2)} MB`);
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
  it('no celular, o topo parado usa o quadro final', async () => {
    const s = await openPage({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });
    try {
      const bg = await s.page.evaluate(() => getComputedStyle(document.querySelector('.hero-static')).backgroundImage);
      assert.match(bg, /hero-ending\.jpg/);
    } finally { await s.close(); }
  });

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
