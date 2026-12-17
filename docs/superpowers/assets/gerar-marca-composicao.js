// Monta o logo horizontal (E + nome) e a imagem de compartilhamento a partir do encaixou-icone-e.png,
// com o nome escrito na fonte do site (Geologica). Rode depois de gerar-marca.py:
//   node docs/superpowers/assets/gerar-marca-composicao.js
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const IMG = path.join(__dirname, '..', '..', '..', 'site-encaixou', 'assets', 'img');
const e = 'data:image/png;base64,' + fs.readFileSync(path.join(__dirname, 'encaixou-icone-e.png')).toString('base64');
const FONTE = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geologica:wght@400;500&display=block">';
const NOME = '<span class="nome">encaixou<span class="ia">.ia</span></span>';
const BASE = 'body{margin:0;font-family:Geologica,sans-serif} .nome{color:#EAF6FF;font-weight:500;letter-spacing:-0.02em;line-height:1} .ia{color:#22D3EE}';
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ deviceScaleFactor: 1 });
  // logo horizontal, fundo transparente
  await p.setViewportSize({ width: 1000, height: 240 });
  await p.setContent(`<html><head>${FONTE}<style>${BASE} html,body{background:transparent} .l{display:inline-flex;align-items:center;gap:18px;padding:10px 24px 10px 0} .l img{width:220px;height:220px} .nome{font-size:116px}</style></head><body><div class="l"><img src="${e}">${NOME}</div></body></html>`);
  await p.evaluate(() => document.fonts.ready);
  await (await p.$('.l')).screenshot({ path: path.join(IMG, 'encaixou-logo.png'), omitBackground: true });
  // imagem de compartilhamento 1200 x 630
  await p.setViewportSize({ width: 1200, height: 630 });
  await p.setContent(`<html><head>${FONTE}<style>${BASE} body{width:1200px;height:630px;background:#050914;position:relative;overflow:hidden} .luz{position:absolute;inset:0;background:radial-gradient(closest-side at 30% 50%, rgba(124,58,237,.22), transparent 70%),radial-gradient(closest-side at 36% 58%, rgba(34,211,238,.12), transparent 75%)} .g{position:absolute;inset:0;display:flex;align-items:center;gap:36px;padding-left:84px} .g img{width:380px;height:380px} .nome{font-size:104px} .sub{margin-top:22px;color:#C1CEDC;font-size:32px;font-weight:400;max-width:620px;line-height:1.3}</style></head><body><div class="luz"></div><div class="g"><img src="${e}"><div>${NOME}<div class="sub">Sistemas e apps sob medida para quem empreende.</div></div></div></body></html>`);
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: path.join(IMG, 'encaixou-og.png') });
  await b.close();
})();
