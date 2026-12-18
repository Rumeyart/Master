'use strict';
// Trilha de 5 etapas: cada botão abre um card, uma etapa por vez, e a seguinte fica marcada
// como "próximo". No celular o card abre logo abaixo do botão. Sem JS, os 5 cards aparecem em sequência.
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { openPage } = require('./_harness');

const visiveis = page => page.evaluate(() => [...document.querySelectorAll('.card-p')]
  .filter(p => p.offsetParent !== null).map(p => p.id));

for (const vp of [{ width: 1280, height: 800 }, { width: 375, height: 812 }]) {
  describe(`trilha em ${vp.width}x${vp.height}`, () => {
    let s;
    before(async () => { s = await openPage({ viewport: vp, isMobile: vp.width < 500, hasTouch: vp.width < 500 }); });
    after(async () => { await s.close(); });

    it('começa fechada, com a etapa 1 marcada como próxima', async () => {
      assert.deepEqual(await visiveis(s.page), []);
      assert.equal(await s.page.evaluate(() => document.querySelector('.no-btn[data-i="0"]').classList.contains('proximo')), true);
    });

    it('os cinco nomes das etapas', async () => {
      const nomes = await s.page.$$eval('.no-nome', ns => ns.map(n => n.textContent.trim()));
      assert.deepEqual(nomes, ['Quem somos', 'O que criamos', 'Para quem', 'Como funciona', 'Perguntas']);
    });

    it('clicar na etapa 2 abre só o card dela e marca a 3 como próxima', async () => {
      await s.page.click('.no-btn[data-i="1"]');
      assert.deepEqual(await visiveis(s.page), ['p2']);
      const r = await s.page.evaluate(() => ({
        aberto: document.querySelector('.no-btn[data-i="1"]').getAttribute('aria-expanded'),
        prox: document.querySelector('.no-btn[data-i="2"]').classList.contains('proximo')
      }));
      assert.deepEqual(r, { aberto: 'true', prox: true });
    });

    it('o botão de seguir do card 3 abre o card 4', async () => {
      await s.page.click('.no-btn[data-i="2"]');
      await s.page.click('#p3 [data-ir="3"]');
      assert.deepEqual(await visiveis(s.page), ['p4']);
    });

    it('voltar do card 4 abre o card 3 e o card vira para trás', async () => {
      await s.page.click('#p4 [data-ir="2"]');
      assert.deepEqual(await visiveis(s.page), ['p3']);
      assert.equal(await s.page.evaluate(() => document.querySelector('.card').classList.contains('volta')), true);
    });

    it('cada pergunta do card 5 mostra só a sua resposta', async () => {
      await s.page.click('#p3 [data-ir="3"]');
      await s.page.click('#p4 [data-ir="4"]');
      for (const q of ['r2', 'r4', 'r3', 'r1']) {
        await s.page.click(`.q-btn[aria-controls="${q}"]`);
        const vis = await s.page.evaluate(() => [...document.querySelectorAll('.q-resp')].filter(p => p.offsetParent !== null).map(p => p.id));
        assert.deepEqual(vis, [q]);
      }
    });

    it('a resposta de preço fala em implantação e mensalidade, sem valor fechado', async () => {
      const t = await s.page.$eval('#r1', p => p.textContent);
      assert.match(t, /implantação/);
      assert.match(t, /mensalidade/);
      assert.match(t, /nada começa sem a sua aprovação/);
      assert.ok(!/R\$/.test(t));
    });
  });
}

describe('título da trilha e atalho do topo', () => {
  it('a trilha se chama "Como otimizamos o seu negócio e a sua rotina"', async () => {
    const s = await openPage();
    try {
      assert.equal(await s.page.$eval('#t-trilha', h => h.textContent.trim()), 'Como otimizamos o seu negócio e a sua rotina');
    } finally { await s.close(); }
  });

  it('"Como otimizamos o seu negócio" no topo abre o primeiro card', async () => {
    const s = await openPage();
    try {
      assert.equal(await s.page.$eval('.hero [data-ir="0"]', a => a.textContent.trim()), 'Como otimizamos o seu negócio');
      await s.page.click('.hero [data-ir="0"]');
      assert.deepEqual(await visiveis(s.page), ['p1']);
    } finally { await s.close(); }
  });
});

describe('trilha sem JavaScript', () => {
  it('mostra os 5 cards em sequência', async () => {
    const s = await openPage({ js: false });
    try {
      assert.deepEqual(await visiveis(s.page), ['p1', 'p2', 'p3', 'p4', 'p5']);
    } finally { await s.close(); }
  });
});

// Textos dos cards: os mesmos que o Caio usou na versão anterior (prévia da Rumëyart), com a marca trocada.
describe('textos dos cards vindos da versão anterior', () => {
  let s, txt;
  before(async () => {
    s = await openPage({ js: false });
    txt = await s.page.evaluate(() => Object.fromEntries([...document.querySelectorAll('.card-p')].map(p => [p.id, p.textContent.replace(/\s+/g, ' ').trim()])));
  });
  after(async () => { await s.close(); });

  it('Quem somos', () => {
    assert.ok(txt.p1.includes('Existimos para facilitar e otimizar o dia a dia de microempreendedores, autônomos e empresários que querem usar a inteligência artificial a favor do próprio negócio.'));
    assert.ok(txt.p1.includes('Não vendemos pacotes prontos. Entendemos a sua rotina e desenhamos a solução exata para a sua necessidade, porque para cada desafio do dia a dia existe uma solução excelente com as capacidades da IA.'));
    assert.ok(!/Rumëyart/.test(txt.p1));
  });

  it('O que criamos', () => {
    for (const t of ['Apps, sistemas e documentos com IA, feitos para o seu negócio', 'O dia a dia da empresa num app com a sua marca.',
      'Clientes, pedidos e cobranças num painel só.', 'Propostas e contratos que se preenchem sozinhos.']) assert.ok(txt.p2.includes(t), t);
  });

  it('Para quem: as quatro frases e o fechamento do Caio', () => {
    for (const t of [
      'Você sabe o quanto a inteligência artificial pode otimizar o seu negócio e a sua rotina, mas não consegue acompanhar tantos aplicativos e funções novas lançados todos os dias.',
      'Você quer gerenciar o negócio com mais facilidade e gastar menos tempo preenchendo campos e tirando relatórios.',
      'Você quer escolher o que o seu aplicativo prioriza e como ele conversa com você.',
      'Você paga mais de uma assinatura porque nenhuma plataforma atende tudo o que você precisa.',
      'Se você se reconheceu aqui, é para você que criamos as nossas soluções.'
    ]) assert.ok(txt.p3.includes(t), t);
  });

  it('Como funciona: quatro passos', () => {
    for (const t of ['Quatro passos. Você aprova cada um', 'Escuta', 'Uma conversa sobre como o negócio roda hoje.', 'Protótipo',
      'Telas para testar antes de construir.', 'Construção', 'No celular e no computador, com login e dados protegidos.',
      'Evolução', 'A ferramenta acompanha o crescimento.']) assert.ok(txt.p4.includes(t), t);
  });

  it('Perguntas: as quatro perguntas e respostas', () => {
    for (const t of ['Quanto custa?', 'Meus dados ficam seguros?', 'Funciona no celular?', 'Vou ter que aprender um sistema novo?',
      'Cada pessoa entra com o próprio login e vê só o que é dela.', 'Funciona no celular e no computador, e instala na tela inicial como qualquer app.',
      'Não. A ferramenta usa as palavras do seu negócio e mostra pouca coisa por vez.']) assert.ok(txt.p5.includes(t), t);
  });
});
