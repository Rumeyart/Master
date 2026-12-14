'use strict';
// A página inteira: cópia ao pé da letra, marcos, nada de rolagem lateral, gate de texto,
// links do WhatsApp, og pronto para publicar e console limpo.
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { openPage, ROOT_DIR } = require('./_harness');

// Linhas visíveis da versão escura da prévia (14/12/2026), ao pé da letra.
const REQUIRED_COPY = [
  // topo
  'Apps, sistemas e documentos sob medida', 'Ferramentas que seguem o jeito do seu negócio.',
  'Para quem empreende e quer a rotina organizada num lugar só.', 'Começar pela etapa 1', 'Conversar',
  // trilha
  'Siga a trilha', 'Cinco etapas, uma de cada vez.', 'Quem somos', 'O que criamos', 'Para quem', 'Como funciona',
  'Perguntas', 'comece aqui', 'Voltar',
  // etapa 1
  'Rumëyart Criação',
  'Existimos para facilitar e otimizar o dia a dia de microempreendedores, autônomos e empresários que querem usar a inteligência artificial a favor do próprio negócio.',
  'Não vendemos pacotes prontos. Entendemos a sua rotina e desenhamos a solução exata para a sua necessidade, porque para cada desafio do dia a dia existe uma solução excelente com as capacidades da IA.',
  'O que criamos →',
  // etapa 2
  'Apps, sistemas e documentos com IA, feitos para o seu negócio.', 'O dia a dia da empresa num app com a sua marca.',
  'Clientes, pedidos e cobranças num painel só.', 'Propostas e contratos que se preenchem sozinhos.', 'Para quem →',
  // etapa 3
  'Você sabe o quanto a inteligência artificial pode otimizar o seu negócio e a sua rotina, mas não consegue acompanhar tantos aplicativos e funções novas lançados todos os dias.',
  'Você quer gerenciar o negócio com mais facilidade e gastar menos tempo preenchendo campos e tirando relatórios.',
  'Você quer escolher o que o seu aplicativo prioriza e como ele conversa com você.',
  'Você paga mais de uma assinatura porque nenhuma plataforma atende tudo o que você precisa.',
  'Se você se reconheceu aqui, é para você que criamos as nossas soluções.', 'Como funciona →',
  // etapa 4
  'Quatro passos. Você aprova cada um.', 'Escuta', 'Uma conversa sobre como o negócio roda hoje.', 'Protótipo',
  'Telas para testar antes de construir.', 'Construção', 'No celular e no computador, com login e dados protegidos.',
  'Evolução', 'A ferramenta acompanha o crescimento.', 'Perguntas →',
  // etapa 5
  'Antes de você perguntar.', 'Quanto custa?', 'Meus dados ficam seguros?', 'Funciona no celular?',
  'Vou ter que aprender um sistema novo?',
  'Depende do tamanho do projeto. Depois da primeira conversa você recebe uma proposta com escopo, prazo e valor, e nada começa sem a sua aprovação.',
  'Cada pessoa entra com o próprio login e vê só o que é dela. Os dados ficam num banco com regras de acesso e cópia de segurança diária.',
  'Funciona no celular e no computador, e instala na tela inicial como qualquer app.',
  'Não. A ferramenta usa as palavras do seu negócio e mostra pouca coisa por vez.', 'Vamos conversar →',
  // convite
  'Um convite', 'Seu negócio merece uma ferramenta feita para ele.',
  'Conte como é a sua rotina. Em uma conversa a gente mostra o que a IA pode resolver por você.',
  'Chamar no WhatsApp', 'Sem compromisso. A primeira conversa é por nossa conta.',
  // rodapé
  '© 2026 Rumëyart Criação', 'WhatsApp +55 11 99023-4473', 'O vídeo do topo foi gerado com IA.'
];
// Tirados a pedido do Caio nos comentários da prévia (07/12 e 14/12/2026).
const REMOVED_COPY = ['Preciso ter diagnóstico de TDAH?', 'Contar minha rotina', 'Segure para assentar.', 'Próximo:',
  'Etapa 3 de 5', 'Para quem empreende.', 'É para você se'];
const WA = 'https://wa.me/5511990234473?text=';
const STOCK = ['alavanc', 'robust', 'empoder', 'destrav', 'acionáve', 'orientado a dados', 'sinergia',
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
      await s.page.evaluate(() => { location.hash = '#trilha'; });
      await s.page.waitForTimeout(300);
      assert.ok(await wide() <= 0);
      assert.equal(await s.page.evaluate(() => scrollX), 0);
    });

    it('esconde de verdade o que está marcado como hidden', async () => {
      const vis = await s.page.evaluate(() => [...document.querySelectorAll('[hidden]')]
        .filter(el => getComputedStyle(el).display !== 'none').map(el => el.className || el.tagName));
      assert.deepEqual(vis, []);
    });

    it('Conversar do topo e o número do rodapé abrem o WhatsApp com a mensagem, em nova aba', async () => {
      const links = await s.page.evaluate(() => [document.querySelector('.topo a.btn'), document.querySelector('.rodape a')]
        .map(a => ({ href: a.href, target: a.target, rel: a.rel })));
      for (const l of links) {
        assert.ok(l.href.startsWith(WA), l.href);
        assert.equal(l.target, '_blank');
        assert.match(l.rel, /noopener/);
      }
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
