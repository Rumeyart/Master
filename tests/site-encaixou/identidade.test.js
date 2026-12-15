'use strict';
// Identidade da encaixou.ia: a croma tirada do ícone aprovado, o logo em SVG que segue esse ícone
// e os lugares onde o laranja sinal pode aparecer (o WhatsApp, a palavra "peça" e a peça da figura).
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { openPage, ROOT_DIR } = require('./_harness');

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

describe('arquivos da marca', () => {
  it('o ícone em SVG segue o ícone aprovado: degradê violeta, azul, ciano e turquesa, nós turquesa e faíscas', () => {
    const svg = fs.readFileSync(path.join(ROOT_DIR, 'assets/img/encaixou-icone.svg'), 'utf8');
    assert.match(svg, /<linearGradient/);
    for (const c of ['#7C3AED', '#2563EB', '#22D3EE', '#2FF5D2']) assert.ok(svg.toUpperCase().includes(c), `degradê sem ${c}`);
    assert.ok((svg.match(/class="no"/g) || []).length >= 8, 'os nós da rede');
    assert.ok((svg.match(/class="fio"/g) || []).length >= 1, 'as linhas finas entre os nós');
    assert.match(svg, /#FFD9A0/i, 'faíscas em névoa quente');
    assert.ok(!/#FF5A0A/i.test(svg), 'o laranja sinal não entra no ícone');
  });

  it('favicon com o mesmo E, ícone de celular e imagem de compartilhamento', () => {
    const fav = fs.readFileSync(path.join(ROOT_DIR, 'assets/img/favicon.svg'), 'utf8');
    assert.match(fav, /<linearGradient/);
    assert.ok(fav.toUpperCase().includes('#7C3AED') && fav.toUpperCase().includes('#2FF5D2'), 'favicon com o degradê do ícone');
    assert.deepEqual(tamanhoPng(path.join(ROOT_DIR, 'assets/img/apple-touch-icon.png')), [180, 180]);
    assert.deepEqual(tamanhoPng(path.join(ROOT_DIR, 'assets/img/encaixou-og.png')), [1200, 630]);
  });

  it('logo completo: "encaixou" em branco gelo e ".ia" em ciano', () => {
    const svg = fs.readFileSync(path.join(ROOT_DIR, 'assets/img/encaixou-logo.svg'), 'utf8');
    assert.match(svg, /<linearGradient/);
    assert.match(svg, /fill="#EAF6FF"[^>]*>encaixou/i);
    assert.match(svg, /fill="#22D3EE"[^>]*>\.ia/i);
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

  it('o laranja só aparece no WhatsApp, na palavra "peça" do título e na peça da figura do topo', async () => {
    const r = await s.page.evaluate(sinal => {
      const props = ['color', 'backgroundColor', 'borderTopColor', 'borderRightColor', 'borderBottomColor', 'borderLeftColor', 'outlineColor', 'fill', 'stroke', 'boxShadow'];
      const fora = [];
      for (const el of document.querySelectorAll('body *')) {
        const cs = getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden') continue;
        if (!props.some(p => (cs[p] || '').includes(sinal))) continue;
        if (el.closest('.btn-primario') || el.closest('#t-hero .sinal') || el.closest('#figura')) continue;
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

  it('o logo usa o ícone, no topo e no rodapé', async () => {
    const r = await s.page.$$eval('.marca img.marca-e', is => is.map(i => [i.getAttribute('src'), i.getAttribute('alt'), i.complete && i.naturalWidth > 0]));
    assert.equal(r.length, 2);
    for (const [src, alt, ok] of r) { assert.match(src, /encaixou-icone\.svg$/); assert.equal(alt, ''); assert.ok(ok, 'o ícone carregou'); }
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

  it('degradê só no foco de luz atrás da figura do topo: nada atrás de texto nem como fundo de seção', async () => {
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
    assert.deepEqual(r, ['hero-figura::before']);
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
