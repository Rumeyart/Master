'use strict';
// Identidade da encaixou.ia: a croma tirada do ícone aprovado, o logo em SVG que segue esse ícone
// e os lugares onde o laranja sinal pode aparecer (o WhatsApp, a palavra "peça" e a peça da figura).
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { openPage, ROOT_DIR, REPO } = require('./_harness');

const CROMA = {
  '--color-paper': '#050914', '--color-paper-2': '#0A1633', '--color-violeta': '#7C3AED', '--color-azul': '#2563EB',
  '--color-accent': '#22D3EE', '--color-turquesa': '#2FF5D2', '--color-ink': '#EAF6FF', '--color-nevoa': '#FFD9A0',
  '--color-sinal': '#FF5A0A'
};
const rgb = h => { const n = parseInt(h.slice(1), 16); return `rgb(${n >> 16}, ${(n >> 8) & 255}, ${n & 255})`; };
const SINAL = rgb(CROMA['--color-sinal']);

// largura e altura de um PNG, lidas do cabeçalho
function tamanhoPng(f) {
  const b = fs.readFileSync(f);
  assert.equal(b.toString('hex', 0, 8), '89504e470d0a1a0a', `${path.basename(f)} não é PNG`);
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
}

// O logo E que o Caio escolheu (17/12/2026, Gemini), guardado como referência. A página usa essa mesma imagem,
// recortada no quadrado do losango e só com o fundo escuro tirado (transparente) para assentar no fundo do site.
const ORIGINAL = path.join(REPO, 'docs/superpowers/assets/logo-e-original.jpg');
const RECORTE = [198, 188, 1600]; // x, y e lado do quadrado recortado da arte de 2000 x 2000 (gerar-marca.py)
const FUNDO_ORIGINAL = [8, 14, 30]; // a cor média do fundo da arte, perto do losango
const PAGINA = [5, 9, 20];          // --color-paper: o ícone é desmisturado para assentar nesse fundo

describe('arquivos da marca', () => {
  it('o ícone da página é o logo E escolhido, sem redesenho: só recorte e o fundo tirado', async () => {
    const s = await openPage({ reducedMotion: 'reduce' });
    try {
      const orig = 'data:image/jpeg;base64,' + fs.readFileSync(ORIGINAL).toString('base64');
      const r = await s.page.evaluate(async ([orig, fundo, rec, pagina]) => {
        const carrega = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(src.slice(0, 40))); i.src = src; });
        const a = await carrega(orig), b = await carrega('/assets/img/encaixou-icone.png');
        const N = 256;
        const tela = () => { const c = document.createElement('canvas'); c.width = N; c.height = N; return c.getContext('2d', { willReadFrequently: true }); };
        const ca = tela(); ca.imageSmoothingQuality = 'high'; ca.drawImage(a, rec[0], rec[1], rec[2], rec[2], 0, 0, N, N);
        // o ícone da página sobre a cor de fundo da imagem aprovada deve voltar a ser a imagem aprovada
        const cb = tela(); cb.imageSmoothingQuality = 'high';
        cb.fillStyle = `rgb(${pagina.join(',')})`; cb.fillRect(0, 0, N, N); cb.drawImage(b, 0, 0, N, N);
        const da = ca.getImageData(0, 0, N, N).data, db = cb.getImageData(0, 0, N, N).data;
        let soma = 0, pior = 0, n = 0;
        // sobre o fundo da página, o ícone é a arte com o azul do fundo dela trocado pelo da página
        for (let i = 0; i < da.length; i += 4) for (let c = 0; c < 3; c++) { const d = Math.abs(Math.max(0, da[i + c] - (fundo[c] - pagina[c])) - db[i + c]); soma += d; if (d > pior) pior = d; n++; }
        // cantos: devem ser transparentes, senão aparece um quadrado sobre o fundo do site
        const cc = tela(); cc.drawImage(b, 0, 0, N, N);
        const cantos = [[2, 2], [N - 3, 2], [2, N - 3], [N - 3, N - 3]].map(([x, y]) => cc.getImageData(x, y, 1, 1).data[3]);
        return { media: soma / n, pior, cantos, w: b.naturalWidth, h: b.naturalHeight };
      }, [orig, FUNDO_ORIGINAL, RECORTE, PAGINA]);
      assert.ok(r.w >= 256 && r.w === r.h, `tamanho do ícone: ${r.w}x${r.h}`);
      assert.ok(r.media < 5, `diferença média para o logo E escolhido: ${r.media.toFixed(2)}`);
      assert.deepEqual(r.cantos, [0, 0, 0, 0], 'os cantos têm que ser transparentes');
    } finally { await s.close(); }
  });

  it('nenhum desenho refeito: sem SVG de ícone, favicon ou logo na pasta de imagens', () => {
    const arqs = fs.readdirSync(path.join(ROOT_DIR, 'assets/img'));
    assert.deepEqual(arqs.filter(f => /icone|favicon|logo/i.test(f) && f.endsWith('.svg')), []);
  });

  it('favicon, ícone de celular, logo completo e imagem de compartilhamento saem do mesmo ícone', () => {
    assert.deepEqual(tamanhoPng(path.join(ROOT_DIR, 'assets/img/favicon.png')), [64, 64]);
    assert.deepEqual(tamanhoPng(path.join(ROOT_DIR, 'assets/img/apple-touch-icon.png')), [180, 180]);
    assert.deepEqual(tamanhoPng(path.join(ROOT_DIR, 'assets/img/encaixou-og.png')), [1200, 630]);
    const [lw, lh] = tamanhoPng(path.join(ROOT_DIR, 'assets/img/encaixou-logo.png'));
    assert.ok(lw > lh * 2.2, `logo completo na horizontal: ${lw}x${lh}`);
  });

  it('a página aponta para esses arquivos', () => {
    const html = fs.readFileSync(path.join(ROOT_DIR, 'gestao', 'index.html'), 'utf8');
    assert.match(html, /<link rel="icon" type="image\/png"[^>]*href="\.\.\/assets\/img\/favicon\.png(\?v=\w+)?"/);
    assert.match(html, /<link rel="apple-touch-icon" href="\.\.\/assets\/img\/apple-touch-icon\.png(\?v=\w+)?"/);
    assert.match(html, /og:image" content="[^"]*encaixou-og\.png"/);
  });
});

describe('cores na página (1280x800)', () => {
  let s;
  before(async () => { s = await openPage({ reducedMotion: 'reduce' }); });
  after(async () => { await s.close(); });

  it('os tokens têm a croma do ícone', async () => {
    const r = await s.page.evaluate(nomes => Object.fromEntries(nomes.map(v => {
      const p = document.createElement('i'); p.style.color = `var(${v})`; document.body.appendChild(p);
      const c = getComputedStyle(p).color; p.remove(); return [v, c];
    })), Object.keys(CROMA));
    for (const [v, h] of Object.entries(CROMA)) assert.equal(r[v], rgb(h), v);
  });

  it('fundo profundo na página e azul-marinho nos cards', async () => {
    await s.page.click('.no-btn[data-i="0"]');
    const r = await s.page.evaluate(() => ({
      body: getComputedStyle(document.body).backgroundColor,
      card: getComputedStyle(document.querySelector('.card')).backgroundColor,
      tema: document.querySelector('meta[name="theme-color"]').content
    }));
    assert.equal(r.body, rgb(CROMA['--color-paper']));
    assert.equal(r.card, rgb(CROMA['--color-paper-2']));
    assert.equal(r.tema.toUpperCase(), CROMA['--color-paper']);
  });

  it('o WhatsApp é a ação em laranja sinal, com texto escuro', async () => {
    const bs = await s.page.$$eval('a.btn-primario', as => as.map(a => [getComputedStyle(a).backgroundColor, getComputedStyle(a).color]));
    assert.equal(bs.length, 2);
    for (const [bg, cor] of bs) { assert.equal(bg, SINAL); assert.equal(cor, 'rgb(5, 9, 20)'); }
  });

  it('o laranja só aparece no WhatsApp, na palavra "peça", no ".ia" do card Quem somos, nas palavras-chave do card Para quem e na peça da figura do topo', async () => {
    const r = await s.page.evaluate(sinal => {
      const props = ['color', 'backgroundColor', 'borderTopColor', 'borderRightColor', 'borderBottomColor', 'borderLeftColor', 'outlineColor', 'fill', 'stroke', 'boxShadow'];
      const fora = [];
      for (const el of document.querySelectorAll('body *')) {
        const cs = getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden') continue;
        if (!props.some(p => (cs[p] || '').includes(sinal))) continue;
        if (el.closest('.btn-primario') || el.closest('#t-hero .sinal') || el.closest('#p1 h3 .nome-ia') || el.closest('#figura') || el.closest('#p3 .afirma .chave')) continue;
        fora.push(el.tagName + '.' + (el.getAttribute('class') || ''));
      }
      const palavra = document.querySelector('#t-hero .sinal');
      return {
        fora,
        palavra: palavra && palavra.textContent, palavraCor: palavra && getComputedStyle(palavra).color,
        figura: [...document.querySelectorAll('#figura .dot, #figura .hi')].map(e => getComputedStyle(e).fill + getComputedStyle(e).stroke).join()
      };
    }, SINAL);
    assert.deepEqual(r.fora, []);
    assert.equal(r.palavra, 'peça');
    assert.equal(r.palavraCor, SINAL);
    assert.ok(r.figura.includes(SINAL), 'a peça da figura do topo é laranja já em repouso');
  });

  it('no topo só o logo oficial (símbolo + E); a marca com o nome fica no rodapé', async () => {
    const topo = await s.page.$$eval('.topo .marca img', is => is.map(i => [i.className, i.getAttribute('src'), i.complete && i.naturalWidth > 0]));
    assert.equal(topo.length, 1);
    assert.equal(topo[0][0], 'marca-icone');
    assert.match(topo[0][1], /encaixou-icone-128\.png(\?v=\w+)?$/);
    assert.ok(topo[0][2], 'o logo do topo carregou');
    const r = await s.page.$$eval('.marca img.marca-comp', is => is.map(i => [i.getAttribute('src'), i.getAttribute('alt'), i.complete && i.naturalWidth > 0]));
    assert.equal(r.length, 1, 'a marca com o nome só no rodapé');
    for (const [src, alt, ok] of r) { assert.match(src, /encaixou-marca-640\.webp(\?v=\w+)?$/); assert.equal(alt, ''); assert.ok(ok, 'a marca carregou'); }
  });

  it('a marca com o nome na abertura da inicial: à esquerda, 10% menor que os 36rem de antes', async () => {
    const p = await s.page.context().newPage();
    await p.setViewportSize({ width: 1280, height: 800 });
    await p.goto(s.server.url + '/', { waitUntil: 'load' });
    const r = await p.evaluate(() => {
      const m = document.querySelector('.hero-marca').getBoundingClientRect();
      const t = document.querySelector('.hero-txt').getBoundingClientRect();
      return { esq: m.left, txt: t.left, w: m.width, rem: parseFloat(getComputedStyle(document.documentElement).fontSize) };
    });
    assert.ok(Math.abs(r.esq - r.txt) <= 2, `alinhada com o texto à esquerda (${r.esq} x ${r.txt})`);
    assert.ok(Math.abs(r.w - 36 * r.rem * 0.9) <= 2, 'largura ' + r.w);
    await p.close();
  });

  it('o traço claro: laranja no topo, turquesa nos cards e violeta no fundo', async () => {
    const r = await s.page.evaluate(() => {
      const hi = sel => getComputedStyle(document.querySelector(sel)).getPropertyValue('--hl-hi').trim();
      const cor = v => { const p = document.createElement('i'); p.style.color = v; document.body.appendChild(p); const c = getComputedStyle(p).color; p.remove(); return c; };
      return { topo: cor(hi('#figura')), card: cor(hi('[data-figura="quem"]')), fundo: cor(hi('[data-figura="fundo"]')) };
    });
    assert.equal(r.topo, SINAL);
    assert.equal(r.card, rgb(CROMA['--color-turquesa']));
    assert.equal(r.fundo, rgb(CROMA['--color-violeta']));
  });

  it('degradê só nos lugares da marca: linha do topo, bordas de contorno, focos do fundo e luz atrás da figura; nada atrás de texto nem como fundo de seção', async () => {
    const r = await s.page.evaluate(() => {
      const achados = [];
      for (const el of document.querySelectorAll('body, body *')) {
        for (const ps of [null, '::before', '::after']) {
          const bi = getComputedStyle(el, ps).backgroundImage;
          if (bi && /gradient/.test(bi)) achados.push((el.getAttribute('class') || el.tagName) + (ps || ''));
        }
      }
      return achados;
    });
    const PERMITIDOS = ['btn btn-linha nav-cta', 'btn btn-linha', 'fundo::after', 'hero-figura::before', 'porta-op', 'topo::after'];
    for (const a of r) assert.ok(PERMITIDOS.includes(a), `degradê fora do lugar: ${a}`);
    for (const a of ['topo::after', 'hero-figura::before', 'fundo::after']) assert.ok(r.includes(a), `faltou ${a}`);
  });
});

describe('nome da empresa em destaque no card Quem somos', () => {
  it('"encaixou" em negrito com o ".ia" em laranja sinal, na mesma linha, sem mudar o texto', async () => {
    const s = await openPage({ reducedMotion: 'reduce' });
    try {
      await s.page.click('.no-btn[data-i="0"]');
      const r = await s.page.evaluate(() => {
        const h = document.querySelector('#p1 h3'), n = h.querySelector('.nome'), ia = n && n.querySelector('.nome-ia');
        return n && { txt: n.textContent, tit: h.textContent.replace(/\s+/g, ' ').trim(), peso: getComputedStyle(n).fontWeight, ia: getComputedStyle(ia).color, disp: getComputedStyle(n).display };
      });
      assert.ok(r, 'o nome está marcado');
      assert.equal(r.txt, 'encaixou.ia');
      assert.equal(r.tit, 'A encaixou.ia faz tudo que se encaixa na sua rotina');
      assert.equal(r.peso, '700');
      assert.equal(r.ia, SINAL);
      assert.equal(r.disp, 'inline');
    } finally { await s.close(); }
  });
});

describe('foco de luz do topo', () => {
  for (const vp of [{ width: 1280, height: 800 }, { width: 375, height: 812 }]) {
    it(`${vp.width}px: fica atrás da figura, contido, e não encosta no texto`, async () => {
      const s = await openPage({ viewport: vp, reducedMotion: 'reduce' });
      try {
        const r = await s.page.evaluate(() => {
          const fig = document.querySelector('.hero-figura');
          const cs = getComputedStyle(fig, '::before');
          const f = fig.getBoundingClientRect();
          const toca = sel => [...document.querySelectorAll(sel)].some(e => {
            const t = e.getBoundingClientRect();
            return t.left < f.right && t.right > f.left && t.top < f.bottom && t.bottom > f.top;
          });
          return { bi: cs.backgroundImage, eventos: cs.pointerEvents, z: cs.zIndex, inset: [cs.top, cs.right, cs.bottom, cs.left], texto: toca('.hero h1, .hero .lede, .hero .acoes') };
        });
        assert.match(r.bi, /^radial-gradient/);
        assert.equal(r.eventos, 'none');
        assert.equal(r.z, '-1');
        assert.deepEqual(r.inset, ['0px', '0px', '0px', '0px']);
        assert.equal(r.texto, false);
      } finally { await s.close(); }
    });
  }
});
