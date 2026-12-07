'use strict';
// Task 1: a página completa sem movimento. Cópia ao pé da letra do spec, marcos,
// nada de rolagem lateral, gate de texto, og pronto para publicar e console limpo.
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { openPage, ROOT_DIR } = require('./_harness');

// Linhas visíveis das seções 9, 10 e 11 do spec, ao pé da letra.
const REQUIRED_COPY = [
  // §9 faixas do hero
  'RUMËYART CRIAÇÃO', 'Mil abas abertas na cabeça.', 'Cliente, prazo, ideia nova, boleto. Tudo ao mesmo tempo.',
  'E cada app pede que você mude.', 'Mais uma lista para alimentar. Mais um aviso para ignorar. Mais uma senha.',
  'E se o app se adaptasse a você?', 'A gente cria a ferramenta a partir da sua rotina. Com as suas palavras, no seu ritmo.',
  'Apps, sistemas e documentos sob medida', 'Ferramentas que assentam a sua rotina.',
  'Para quem tem TDAH e para quem empreende com um dia que não cabe em app pronto.',
  'Contar minha rotina', 'Ver como funciona',
  // §10 hero estático
  'Rumëyart Criação',
  'Apps, sistemas e documentos feitos sob medida para quem tem TDAH e para quem empreende com um dia que não cabe em app pronto.',
  // §11 navegação
  'Como funciona', 'Perguntas',
  // §11.1
  'Parece familiar?', 'Não é falta de força de vontade.',
  'Monto o app perfeito no domingo. Na quarta, já larguei.', 'Se não está na minha frente, eu esqueço que existe.',
  'Cinco apps. Cinco jeitos de pensar.', 'Tanto aviso que eu não leio nenhum.', 'Semana que vem parece longe. Até virar hoje.',
  'A sua cabeça funciona. Falta uma ferramenta que acompanhe.',
  // §11.2
  'Como a gente desenha', 'Menos coisa na tela. Mais coisa resolvida.',
  'Uma tela, uma coisa.', 'Você vê o que importa agora. O resto espera a vez, guardado.',
  'Fica à vista.', 'Instala na tela inicial como qualquer app e aparece quando precisa de você.',
  'Poucos avisos, os certos.', 'Você escolhe o que merece aviso. O resto fica quieto.',
  'O tempo à vista.', 'Prazo aparece como "faltam 2 dias", e não só como uma data perdida no calendário.',
  'Tudo num lugar só.', 'O que hoje está em cinco apps e num caderno vira uma ferramenta, com os nomes que você já usa.',
  // §11.3
  'Experimente', 'Segure para assentar.', 'Segure aqui',
  'Esses são os seus assuntos, compromissos e tarefas.', 'Nós escutamos, planejamos e criamos o seu app, do seu jeito.',
  'Sua semana', 'Metas batidas', 'Índice de bem-estar', 'Tempo de qualidade', 'Facilidade',
  // §11.4
  'O que a gente cria', 'Do jeito que a sua rotina já funciona.', 'Apps',
  'Seu dia num app com as suas cores e os seus nomes. Abre e mostra só o que é de hoje.', 'Sistemas',
  'Clientes, pedidos e cobranças num painel só. Sem planilha paralela, sem caderno escondido.', 'Documentos inteligentes',
  'Proposta, contrato ou checklist que se preenche com o que você já informou uma vez.',
  'Aproveita as ferramentas que você já usa e cria as funções que fazem falta.',
  // §11.5
  'Do primeiro papo ao app no seu celular', 'Quatro passos. Você decide em cada um.',
  'Escuta', 'Uma conversa sobre o seu dia real, não o dia ideal.',
  'Protótipo', 'Telas para tocar antes de construir. O que não encaixar, muda ali.',
  'Construção', 'Funciona no celular e no computador, com login e dados protegidos.',
  'Evolução', 'Você usa, conta o que sentiu e a ferramenta muda junto.',
  // §11.6
  'Antes de você perguntar.',
  'Já tentei vários apps e larguei todos. Por que esse seria diferente?',
  'Porque ele nasce da sua rotina, e não o contrário. Você testa as telas antes de tudo ficar pronto, e o que não encaixar a gente muda.',
  'Vou ter que aprender a mexer num sistema complicado?',
  'Não. A ferramenta usa as suas palavras e mostra pouca coisa por vez. Se precisar de manual, a gente errou.',
  'Quanto custa?',
  'Depende do tamanho do que você precisa. Depois da primeira conversa você recebe uma proposta com escopo, prazo e valor. Nada começa sem a sua aprovação.',
  'Meus dados ficam seguros?',
  'Cada pessoa entra com o próprio login e vê só o que é dela. Os dados ficam num banco com regras de acesso e cópia de segurança diária.',
  'Funciona no celular?', 'Funciona no celular e no computador, e instala na tela inicial como qualquer app.',
  // §11.7
  'Leva uns 2 minutos', 'Conta como é o seu dia.',
  'Três passos, sem formulário sem fim. A gente lê e te chama no WhatsApp para continuar.',
  'Passo 1 de 3', 'Como é um dia seu? Escreve do jeito que vier.', 'É para:', 'Mim', 'Meu negócio', 'Os dois',
  'Formato:', 'App', 'Sistema', 'Documento', 'Ainda não sei', 'Continuar', 'Escreve pelo menos uma frase.',
  'Como podemos te chamar?', 'Qual WhatsApp usamos para continuar a conversa?', 'Só para falar deste projeto.',
  'Enviar minha rotina', 'Confere o número com DDD.',
  'Seu pedido é o nº', 'A gente te chama no WhatsApp para continuar.', 'Quer adiantar? Abrir o WhatsApp',
  'Sua rotina já tinha chegado para nós há instantes.',
  'Não conseguimos registrar agora. Manda pelo WhatsApp que chega do mesmo jeito.', 'Enviar pelo WhatsApp',
  // §11.8
  'Apps, sistemas e documentos sob medida para quem tem TDAH e para quem empreende.',
  'WhatsApp +55 11 99023-4473', '© 2026 Rumëyart Criação', 'O vídeo e as imagens de fundo foram gerados com IA.'
];
// Tirado a pedido do Caio (comentário na prévia, 07/12/2026): a pergunta ficou sem contexto.
const REMOVED_COPY = ['Preciso ter diagnóstico de TDAH?', 'Não. Se a sua cabeça funciona de um jeito que os apps prontos não acompanham',
  // trocados pela nova história do Segure para assentar (comentário do Caio, 07/12/2026)
  'Hoje · 3 coisas', 'Responder a Ana', 'Buscar as crianças às 17h', 'Uma ferramenta feita para você abre assim'];
const REQUIRED_PLACEHOLDERS = [
  'Ex.: Atendo clientes pelo WhatsApp, anoto os pedidos num caderno e sempre esqueço de cobrar alguém.',
  'Seu nome', '(11) 9 9999-9999'
];
const STOCK = ['alavanc', 'robust', 'empoder', 'destrav', 'acionáve', 'orientado a dados', 'soluç', 'sinergia',
  'escaláve', 'testamento', 'panorama', 'mergulh', 'elevar'];

function siteFiles() {
  const out = [path.join(ROOT_DIR, 'index.html')];
  const walk = d => { if (!fs.existsSync(d)) return; for (const f of fs.readdirSync(d)) {
    const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (/\.(js|css)$/.test(f)) out.push(p); } };
  walk(path.join(ROOT_DIR, 'assets'));
  return out;
}

for (const vp of [{ width: 1280, height: 800 }, { width: 375, height: 812 }]) {
  describe(`página em ${vp.width}x${vp.height}`, () => {
    let s;
    before(async () => { s = await openPage({ viewport: vp, isMobile: vp.width < 500, hasTouch: vp.width < 500 }); });
    after(async () => { await s.close(); });

    it('mostra cada linha do spec ao pé da letra', async () => {
      const text = await s.page.evaluate(() => document.body.textContent.replace(/\s+/g, ' '));
      const missing = REQUIRED_COPY.filter(line => !text.includes(line));
      assert.deepEqual(missing, []);
      assert.deepEqual(REMOVED_COPY.filter(line => text.includes(line)), []);
      for (const ph of REQUIRED_PLACEHOLDERS) {
        assert.equal(await s.page.locator(`[placeholder="${ph}"]`).count(), 1, `placeholder: ${ph}`);
      }
    });

    it('tem marcos, link de pular primeiro e um único h1', async () => {
      const r = await s.page.evaluate(() => ({
        nav: !!document.querySelector('nav'), main: !!document.querySelector('main#main[tabindex="-1"]'),
        footer: !!document.querySelector('footer'), h1: document.querySelectorAll('h1').length
      }));
      assert.deepEqual(r, { nav: true, main: true, footer: true, h1: 1 });
      await s.page.keyboard.press('Tab');
      assert.equal(await s.page.evaluate(() => document.activeElement.getAttribute('href')), '#main');
    });

    it('não rola para o lado, nem depois de um link de âncora', async () => {
      const wide = () => s.page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      assert.ok(await wide() <= 0);
      await s.page.evaluate(() => { location.hash = '#perguntas'; });
      await s.page.waitForTimeout(300);
      assert.ok(await wide() <= 0);
      assert.equal(await s.page.evaluate(() => scrollX), 0);
    });

    it('esconde de verdade o que está marcado como hidden (só o passo 1 do formulário aparece)', async () => {
      const vis = await s.page.evaluate(() => [...document.querySelectorAll('[hidden]')]
        .filter(el => getComputedStyle(el).display !== 'none').map(el => el.className || el.tagName));
      assert.deepEqual(vis, []);
      assert.equal(await s.page.locator('fieldset[data-etapa="1"]').isVisible(), true);
    });

    it('não tem erro no console', () => { assert.deepEqual(s.consoleErrors, []); });
  });
}

describe('arquivos do site', () => {
  it('passam no gate de texto: zero travessões e zero palavras de estoque', () => {
    const hits = [];
    for (const f of siteFiles()) {
      const t = fs.readFileSync(f, 'utf8');
      if (/[—–]/.test(t)) hits.push(`${path.basename(f)}: travessão`);
      for (const w of STOCK) if (t.toLowerCase().includes(w)) hits.push(`${path.basename(f)}: ${w}`);
    }
    assert.deepEqual(hits, []);
  });

  it('deixam og:url e og:image marcadas para a publicação', () => {
    const html = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
    assert.match(html, /<!-- DEPLOY STEP -->\s*<meta property="og:url"[^>]*>\s*<meta property="og:image"/);
  });
});
