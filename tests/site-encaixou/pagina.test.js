'use strict';
// A página da encaixou.ia: marca, textos, WhatsApp e as regras do Hallmark e do Unslop
// que dá para medir (sem travessão, sem eyebrow, sem setas coladas, sem rolagem lateral).
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { openPage, rolagemLateral, errosDaPagina, ROOT_DIR } = require('./_harness');

const NUMERO = '5511990234473';
const PROIBIDAS = ['alavancar', 'robusto', 'empoderar', 'destravar', 'acionável', 'orientado a dados', 'sinergia',
  'escalável', 'testamento', 'panorama', 'mergulhar', 'elevar', 'revolucion', 'incrível', 'saiba mais', 'depoimento'];

// arquivos escritos para esta página (o kernel do Hairline é de terceiros e fica de fora)
function nossosArquivos() {
  const lista = [path.join(ROOT_DIR, 'gestao', 'index.html')];
  for (const pasta of ['assets/css', 'assets/js']) {
    const dir = path.join(ROOT_DIR, pasta);
    for (const f of fs.readdirSync(dir)) if (/\.(css|js)$/.test(f) && f !== 'hairline-kernel.js') lista.push(path.join(dir, f));
  }
  return lista;
}

describe('arquivos da página', () => {
  it('nenhum travessão nem meia-risca nos arquivos escritos para a página', () => {
    for (const f of nossosArquivos()) {
      const txt = fs.readFileSync(f, 'utf8');
      assert.ok(!/[–—]/.test(txt), `travessão em ${path.relative(ROOT_DIR, f)}`);
    }
  });

  it('a folha de estilo começa com o carimbo do Hallmark e a linha de crítica', () => {
    const css = fs.readFileSync(path.join(ROOT_DIR, 'assets/css/encaixou.css'), 'utf8').trimStart();
    assert.match(css, /^\/\* Hallmark · shape: /);
    assert.match(css.split('\n').slice(0, 40).join('\n'), /pre-emit critique: P\d H\d E\d S\d R\d V\d · weakest: /);
  });

  it('cores só em tokens: nenhum hex, rgb ou oklch solto fora de tokens.css', () => {
    for (const f of ['assets/css/base.css', 'assets/css/encaixou.css']) {
      const css = fs.readFileSync(path.join(ROOT_DIR, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
      assert.ok(!/#[0-9a-f]{3,8}\b|rgba?\(|oklch\(|hsla?\(/i.test(css), `cor solta em ${f}`);
    }
  });

  it('nada de transition: all nem animação de largura, altura, top ou left', () => {
    for (const f of ['assets/css/base.css', 'assets/css/encaixou.css']) {
      const css = fs.readFileSync(path.join(ROOT_DIR, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
      assert.ok(!/transition\s*:\s*all/.test(css), `transition all em ${f}`);
      assert.ok(!/transition[^;]*\b(width|height|top|left)\b/.test(css), `transição de medida em ${f}`);
    }
  });

  it('a licença do Hairline vai junto do kernel', () => {
    const lic = fs.readFileSync(path.join(ROOT_DIR, 'assets/js/hairline-LICENSE.txt'), 'utf8');
    assert.match(lic, /MIT License/);
    assert.match(lic, /Lucas Marques/);
  });
});

describe('página no computador (1280x800)', () => {
  let s;
  before(async () => { s = await openPage(); });
  after(async () => { await s.close(); });

  it('título, marca e frase do topo da encaixou.ia', async () => {
    const r = await s.page.evaluate(() => ({
      title: document.title,
      h1: document.querySelector('.hero h1').textContent.trim(),
      lede: document.querySelector('.hero .lede').textContent.trim(),
      marca: document.querySelector('.topo .marca').textContent.replace(/\s+/g, ''),
      icone: (document.querySelector('.topo .marca img') || {}).getAttribute?.('src') || ''
    }));
    assert.match(r.title, /^encaixou\.ia/);
    assert.equal(r.h1, 'A peça que faltava, finalmente entra');
    assert.ok(r.lede.split(/\s+/).length <= 12, 'frase do topo com até 12 palavras');
    assert.equal(r.marca, 'encaixou.ia');
    assert.match(r.icone, /encaixou-icone-128\.png(\?v=\w+)?$/, 'o logo é o E escolhido');
  });

  it('no logo, "encaixou" em branco gelo e ".ia" em ciano', async () => {
    const r = await s.page.evaluate(() => {
      const cor = v => { const p = document.createElement('i'); p.style.color = `var(${v})`; document.body.appendChild(p); const c = getComputedStyle(p).color; p.remove(); return c; };
      return {
        txt: getComputedStyle(document.querySelector('.topo .marca-txt')).color,
        ia: getComputedStyle(document.querySelector('.topo .marca-ia')).color,
        ink: cor('--color-ink'), acc: cor('--color-accent')
      };
    });
    assert.equal(r.txt, r.ink);
    assert.equal(r.ia, r.acc);
  });

  it('todos os links de WhatsApp usam o mesmo número e falam da encaixou.ia', async () => {
    const links = await s.page.$$eval('a[href*="wa.me"]', as => as.map(a => a.href));
    assert.ok(links.length >= 2, 'WhatsApp no topo e no convite');
    for (const h of links) {
      const u = new URL(h);
      assert.equal(u.pathname, '/' + '5511990234473');
      assert.match(decodeURIComponent(u.searchParams.get('text')), /encaixou\.ia/);
    }
  });

  it('a ação principal "Chamar no WhatsApp" aparece no topo e no convite', async () => {
    const r = await s.page.evaluate(() => ['.hero', '#conversar'].map(sel =>
      [...document.querySelectorAll(sel + ' a.btn-primario')].map(a => a.textContent.trim())));
    assert.deepEqual(r, [['Chamar no WhatsApp'], ['Chamar no WhatsApp']]);
  });

  it('título, frase e ação principal cabem na primeira tela', async () => {
    const r = await s.page.evaluate(() => ['.hero h1', '.hero .lede', '.hero .btn-primario']
      .map(q => document.querySelector(q).getBoundingClientRect().bottom));
    for (const b of r) assert.ok(b <= 800, `passou da dobra: ${b}`);
  });

  it('sem eyebrow, sem setas coladas, sem ponto do meio, sem exclamação', async () => {
    const r = await s.page.evaluate(() => {
      const caps = [...document.querySelectorAll('body *')].filter(el => {
        const cs = getComputedStyle(el);
        return cs.textTransform === 'uppercase' && el.textContent.trim();
      }).length;
      return { caps, kicker: document.querySelectorAll('.kicker').length, texto: document.body.textContent, title: document.title };
    });
    assert.equal(r.caps, 0);
    assert.equal(r.kicker, 0);
    assert.ok(!/[←-⇿]/.test(r.texto), 'seta no texto');
    assert.ok(!/·/.test(r.texto + r.title), 'ponto do meio');
    assert.ok(!/!/.test(r.texto), 'exclamação');
  });

  it('títulos, frases de apoio, rótulos e legendas sem ponto final (Unslop)', async () => {
    const comPonto = await s.page.evaluate(() => [...document.querySelectorAll('h1, h2, h3, h4, .lede, .nota, button, a')]
      .map(el => el.textContent.trim())
      // um parágrafo de várias frases guarda os pontos
      .filter(t => /\.$/.test(t) && (t.match(/[.?] /g) || []).length === 0));
    assert.deepEqual(comPonto, []);
  });

  it('nenhuma palavra proibida, nenhum preço fechado, nenhum número de clientes', async () => {
    const t = (await s.page.evaluate(() => document.body.textContent)).toLowerCase();
    for (const p of PROIBIDAS) assert.ok(!t.includes(p), `palavra proibida: ${p}`);
    assert.ok(!/r\$\s*\d/.test(t), 'preço fechado');
    assert.ok(!/\d+\s*(clientes|empresas atendidas|projetos entregues)/.test(t), 'número de clientes');
  });

  it('a palavra "etapa" não aparece na página', async () => {
    assert.ok(!/etapa/i.test(await s.page.evaluate(() => document.body.textContent)));
  });

  // o texto dos cards é o do Caio, copiado da versão anterior (copy: verbatim no carimbo do Hallmark),
  // por isso o teto de palavras sobe de 450 para 620 e o título da trilha pode passar de 6 palavras
  it('pouco texto: até 620 palavras, títulos de seção com até 6 (fora o título que o Caio ditou)', async () => {
    const r = await s.page.evaluate(() => ({
      total: document.body.innerText.split(/\s+/).filter(Boolean).length,
      todo: [document.querySelector('header'), document.querySelector('main'), document.querySelector('footer')]
        .map(e => e.textContent).join(' ').split(/\s+/).filter(Boolean).length,
      h2: [...document.querySelectorAll('h2:not(#t-trilha)')].map(h => h.textContent.trim().split(/\s+/).length)
    }));
    assert.ok(r.todo <= 620, `palavras na página com todos os cards: ${r.todo}`);
    for (const n of r.h2) assert.ok(n <= 6, `título de seção com ${n} palavras`);
  });

  it('botões de 44 a 52px de altura', async () => {
    const alturas = await s.page.$$eval('.btn, .no-btn', bs => bs.map(b => Math.round(b.getBoundingClientRect().height)));
    for (const h of alturas) assert.ok(h >= 44 && h <= 52, `altura ${h}`);
  });

  it('foco pelo teclado com anel sólido de 2px, sem transição', async () => {
    let foco = null;
    for (let i = 0; i < 8 && !foco; i++) {
      await s.page.keyboard.press('Tab');
      foco = await s.page.evaluate(() => document.activeElement.matches('.hero .btn-primario') ? (() => {
        const cs = getComputedStyle(document.activeElement);
        return { estilo: cs.outlineStyle, largura: parseFloat(cs.outlineWidth), tr: cs.transitionProperty, dur: cs.transitionDuration };
      })() : null);
    }
    assert.ok(foco, 'chegou na ação principal pelo Tab');
    assert.equal(foco.estilo, 'solid');
    assert.ok(foco.largura >= 2);
    assert.ok(!/outline|all/.test(foco.tr) || /^0s/.test(foco.dur), 'anel de foco sem transição');
  });

  it('nenhum pedido de rede fora da página e das fontes', async () => {
    const fora = s.requests.filter(u => !u.startsWith(s.server.url) && !/fonts\.(googleapis|gstatic)\.com/.test(u) && !u.startsWith('data:'));
    assert.deepEqual(fora, []);
  });

  it('sem erros no console', async () => {
    assert.deepEqual(errosDaPagina(s.consoleErrors), []);
  });

  it('nenhuma animação em loop', async () => {
    await s.page.waitForTimeout(600);
    const loops = await s.page.evaluate(() => document.getAnimations().filter(a => a.effect && a.effect.getTiming().iterations === Infinity).length);
    assert.equal(loops, 0);
  });
});

describe('largura da tela', () => {
  for (const vp of [{ width: 320, height: 640 }, { width: 375, height: 812 }, { width: 768, height: 1024 }, { width: 1024, height: 768 }, { width: 1920, height: 1080 }]) {
    it(`${vp.width}px: sem rolagem lateral e rótulos de botão numa linha só`, async () => {
      const s = await openPage({ viewport: vp, isMobile: vp.width < 500, hasTouch: vp.width < 500 });
      try {
        assert.ok(await rolagemLateral(s.page) <= 0, 'rolagem lateral');
        const altos = await s.page.$$eval('.btn', bs => bs.filter(b => b.getBoundingClientRect().height > 52).map(b => b.textContent.trim()));
        assert.deepEqual(altos, []);
        // com cada card aberto, nada passa da largura e as perguntas ficam numa linha só
        for (let i = 0; i < 5; i++) {
          await s.page.click(`.no-btn[data-i="${i}"]`);
          // mede depois do card terminar de virar (uma transição interrompida, como a cor de um traço, não conta)
          await s.page.evaluate(() => Promise.all(document.getAnimations().map(a => a.finished.catch(() => null))));
          assert.ok(await rolagemLateral(s.page) <= 0, `rolagem lateral com o card ${i + 1} aberto`);
        }
        // no celular a pergunta longa pode quebrar em duas linhas, mas nunca vaza do botão
        const perguntas = await s.page.$$eval('.q-btn', bs => bs.filter(b => b.scrollWidth > b.clientWidth).map(b => b.textContent.trim()));
        assert.deepEqual(perguntas, []);
        // e nada invade a margem lateral da página
        const naMargem = await s.page.evaluate(() => {
          const fora = [];
          for (const c of document.querySelectorAll('.container')) {
            const r = c.getBoundingClientRect(), cs = getComputedStyle(c);
            const dir = r.right - parseFloat(cs.paddingRight) + 1;
            for (const el of c.querySelectorAll('*')) {
              if (el.closest('svg') && el.tagName.toLowerCase() !== 'svg') continue;
              const e = el.getBoundingClientRect();
              if (e.width && e.height && e.right > dir) fora.push(`${el.tagName.toLowerCase()}.${el.className} ${Math.round(e.right - dir)}px`);
            }
          }
          return fora;
        });
        assert.deepEqual(naMargem, []);
      } finally { await s.close(); }
    });
  }
});

describe('movimento reduzido', () => {
  it('tudo aparece no lugar, sem animação rodando', async () => {
    const s = await openPage({ reducedMotion: 'reduce' });
    try {
      await s.page.mouse.wheel(0, 1600);
      await s.page.waitForTimeout(300);
      const r = await s.page.evaluate(() => ({
        anims: document.getAnimations().filter(a => a.playState === 'running').length,
        escondidos: [...document.querySelectorAll('.entra')].filter(e => getComputedStyle(e).opacity !== '1').length
      }));
      assert.deepEqual(r, { anims: 0, escondidos: 0 });
    } finally { await s.close(); }
  });
});

describe('sem JavaScript', () => {
  it('o topo, a trilha e o convite aparecem por inteiro', async () => {
    const s = await openPage({ js: false });
    try {
      const r = await s.page.evaluate(() => ({
        escondidos: [...document.querySelectorAll('.entra')].filter(e => getComputedStyle(e).opacity !== '1').length,
        h1: document.querySelector('.hero h1').offsetParent !== null,
        wa: [...document.querySelectorAll('a[href*="wa.me"]')].filter(a => a.offsetParent !== null).length
      }));
      assert.equal(r.escondidos, 0);
      assert.equal(r.h1, true);
      assert.ok(r.wa >= 2);
    } finally { await s.close(); }
  });
});
