// Monta a imagem de compartilhamento (1200 x 630) com a marca completa que o Caio montou
// (encaixou-marca.png, gerada por gerar-composicao.py) e copia a marca como logo horizontal.
// Rode depois de gerar-composicao.py:  node docs/superpowers/assets/gerar-marca-composicao.js
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const IMG = path.join(__dirname, '..', '..', '..', 'site-encaixou', 'assets', 'img');
fs.copyFileSync(path.join(IMG, 'encaixou-marca.png'), path.join(IMG, 'encaixou-logo.png'));
const marca = 'data:image/png;base64,' + fs.readFileSync(path.join(IMG, 'encaixou-marca.png')).toString('base64');
const FONTE = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geologica:wght@400&display=block">';
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  await p.setContent(`<html><head>${FONTE}<style>body{margin:0;width:1200px;height:630px;background:#050914;position:relative;overflow:hidden;font-family:Geologica,sans-serif}
    .luz{position:absolute;inset:0;background:radial-gradient(40rem 26rem at 18% 30%, rgba(124,58,237,.20), transparent 70%),radial-gradient(40rem 26rem at 86% 78%, rgba(34,211,238,.12), transparent 70%)}
    .g{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px}
    .g img{width:900px;height:auto}.sub{color:#C1CEDC;font-size:34px}</style></head>
    <body><div class="luz"></div><div class="g"><img src="${marca}"><div class="sub">Sistemas e apps sob medida para quem empreende.</div></div></body></html>`);
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: path.join(IMG, 'encaixou-og.png') });
  await b.close();
})();
