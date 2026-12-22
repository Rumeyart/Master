/* Dados da comunidade: só conteúdo real (skills.js, ferramentas.js, novidades.js). Sem login nem banco.
   P guarda os traços dos ícones; DADOS guarda seções, menus e itens. */
window.COMUNIDADE = (function () {
    const P = {
      home: 'M4 11l8-7 8 7v9h-5v-6h-6v6H4z',
      compass: 'M12 3a9 9 0 100 18 9 9 0 000-18zM15.5 8.5l-2 5-5 2 2-5z',
      users: 'M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.5a3.5 3.5 0 010 6.5M18 14c2.3.6 3.5 2.6 3.5 6',
      book: 'M12 6C10 4.5 7 4 4 4.5v14c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-14C17 4 14 4.5 12 6zM12 6v14',
      cal: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5',
      sliders: 'M4 7h9M17 7h3M4 12h3M11 12h9M4 17h11M19 17h1M15 5v4M9 10v4M17 15v4',
      sun: 'M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
      moon: 'M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z',
      spark: 'M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6',
      star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z',
      chat: 'M4 5h16v11H9l-5 4z',
      pen: 'M5 19l1-4L16 5a2.1 2.1 0 013 3L9 18zM14 7l3 3',
      mega: 'M4 10v4h3l6 4V6L7 10zM17 9a4 4 0 010 6',
      grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
      lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 017 0v3',
      play: 'M8 5l11 7-11 7z',
      video: 'M3 7h12v10H3zM15 10l6-3v10l-6-3z',
      key: 'M8 14a4 4 0 110-8 4 4 0 010 8zM11 10h10M17 10v3M20 10v2',
      tool: 'M14.5 6.5a4 4 0 00-5.2 5.2L4 17l3 3 5.3-5.3a4 4 0 005.2-5.2l-2.6 2.6-2.4-.6-.6-2.4z',
      inbox: 'M3 13l3-8h12l3 8v6H3zM3 13h5l1 3h6l1-3h5',
      clock: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l3 2',
      pin: 'M12 21s-7-6.5-7-12a7 7 0 0114 0c0 5.5-7 12-7 12zM12 11.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5z',
      chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
      globe: 'M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c2.5 3 2.5 15 0 18M12 3c-2.5 3-2.5 15 0 18',
      eye: 'M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6z',
      ticket: 'M3 8a2 2 0 002-2h14a2 2 0 002 2v2a2 2 0 000 4v2a2 2 0 00-2 2H5a2 2 0 00-2-2v-2a2 2 0 000-4z',
      search: 'M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-4-4',
      bell: 'M6 8a6 6 0 0112 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 003.4 0',
      layers: 'M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5',
      wrench: 'M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z',
      gift: 'M20 12v10H4V12M2 7h20v5H2zM12 22V7M12 7H7.5a2.5 2.5 0 010-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 000-5C13 2 12 7 12 7z',
      bookmark: 'M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z',
      heart: 'M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z',
      briefcase: 'M20 7H4a2 2 0 00-2 2v10a2 2 0 002 2h16a2 2 0 002-2V9a2 2 0 00-2-2zM16 21V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v16',
      panelLeft: 'M3 3h18v18H3zM9 3v18',
      copy: 'M9 9h11v11H9zM5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1',
      share: 'M4 12v8a2 2 0 002 2h12a2 2 0 002-2v-8M16 6l-4-4-4 4M12 2v13',
      check: 'M20 6L9 17l-5-5',
      x: 'M18 6L6 18M6 6l12 12',
      arrowRight: 'M5 12h14M12 5l7 7-7 7',
      chevronDown: 'M6 9l6 6 6-6',
      external: 'M15 3h6v6M10 14L21 3M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6',
      menu: 'M4 6h16M4 12h16M4 18h16',
      user: 'M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2M12 11a4 4 0 100-8 4 4 0 000 8z',
      logout: 'M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9',
      shield: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
      zap: 'M13 2L3 14h9l-1 8 10-12h-9l1-8z',
      trending: 'M23 6l-9.5 9.5-5-5L1 18M17 6h6v6',
      trash: 'M3 6h18M8 6V4h8v2M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6'
    };

    // ordem das categorias na página; dentro de cada uma, a ordem da lista do Caio
    function skillsAgrupadas() {
      var ORDEM = ['Design e marca', 'Documentos', 'Marketing e vendas', 'Finanças e negócios', 'Produtividade e gestão', 'Gestão e comunicação', 'Desenvolvimento e automação', 'Dados e planilhas'];
      var lista = window.SKILLS_ABERTAS || [], saida = [];
      ORDEM.forEach(function (cat) {
        lista.forEach(function (sk, i) {
          if (sk.categoria !== cat) return;
          saida.push({ id: 'g' + (i + 1), tipo: 'skill', aberta: true, d: P.layers, categoria: sk.categoria, nome: sk.nome, descricao: sk.descricao, link: sk.link, criador: sk.criador, perfil: sk.perfil, estrelas: sk.estrelas });
        });
      });
      var casa = 'Feitas pela encaixou';
      [
        { id: 'k1', titulo: 'Entender um recurso que você viu em outro site', meta: 'estudar-recurso', resumo: 'Viu algo legal num site ou app? Ela explica como funciona para você fazer a sua versão.' },
        { id: 'k6', titulo: 'Telas prontas e bonitas com shadcn', meta: 'shadcn-ui', resumo: 'Cria e ajusta telas, formulários e temas com shadcn/ui.' },
        { id: 'k7', titulo: 'Botões e textos animados', meta: 'magic-ui', resumo: 'Adiciona componentes animados do Magic UI: brilho, partículas, fundos e textos que se mexem.' },
        { id: 'k2', titulo: 'Mapa de um projeto grande', meta: 'mapa-do-projeto', resumo: 'Mostra como as partes de um projeto se ligam: telas, banco e funções.' },
        { id: 'k4', titulo: 'Entregar o projeto na conta do cliente', meta: 'entrega-projetos-clientes', resumo: 'Monta tudo nas contas do próprio cliente: Google, Cloudflare, Supabase e GitHub.' },
        { id: 'k5', titulo: 'Sistema de gestão para pequeno negócio', meta: 'sistema-gestao-negocio', resumo: 'Catálogo, clientes, propostas, financeiro e app no celular, sob medida.' },
        { id: 'k3', titulo: 'Checklist de segurança antes de publicar', meta: 'auditoria-antes-de-publicar', resumo: 'Confere 21 pontos de segurança e corrige o que faltar antes de pôr no ar.' }
      ].forEach(function (k) { k.tipo = 'skill'; k.d = P.layers; k.categoria = casa; k.link = ''; saida.push(k); });
      return saida;
    }

    // Novidades descomplicadas (novidades.js): mais recentes no topo, agrupadas por edição (data)
    function novidadesPorEdicao() {
      var lista = (window.NOVIDADES || []).map(function (n, i) { return { n: n, i: i }; });
      // agrupa e ordena pela edição (dia em que o card entrou); dentro da edição vale a ordem do arquivo
      function ed(n) { return n.edicao || n.data; }
      lista.sort(function (a, b) { return ed(a.n) < ed(b.n) ? 1 : ed(a.n) > ed(b.n) ? -1 : a.i - b.i; });
      return lista.map(function (x) {
        var n = x.n, eIso = ed(n), p = eIso.split('-');
        return { id: 'n' + (x.i + 1), tipo: 'nov', d: P.bell, titulo: n.titulo, aconteceu: n.aconteceu, ganho: n.ganho, custo: n.custo, acesso: n.acesso, link: n.link, data: n.data, edicao: eIso, fonte: n.fonte, instagram: n.instagram || null, categoria: 'Edição de ' + p[2] + '/' + p[1] + '/' + p[0] };
      });
    }

    // ferramentas de bastidores (ferramentas.js), agrupadas na ordem em que cada categoria aparece no portfólio
    function ferramentasAgrupadas() {
      var lista = window.FERRAMENTAS || [], cats = [], saida = [];
      lista.forEach(function (f) { if (cats.indexOf(f.categoria) < 0) cats.push(f.categoria); });
      cats.forEach(function (cat) {
        lista.forEach(function (f, i) {
          if (f.categoria === cat) saida.push({ id: 'f' + (i + 1), tipo: 'ferr', d: P.grid, nome: f.nome, categoria: f.categoria, selo: f.selo, descricao: f.descricao, preco: f.preco, link: f.link });
        });
      });
      return saida;
    }

    // Só seções com conteúdo real (reestruturação de 17/12/2026). As telas de exemplo (posts, cursos, painel
    // com pessoas e números fictícios) saíram: estão listadas no HANDOFF.md e no histórico do Git.
    const DADOS = [
      { id: 'inicio', nome: 'Início', d: P.home, menus: [
        { id: 'ca', nome: 'Explorar', d: P.compass, itens: [] },
        { id: 'sv', nome: 'Salvos', d: P.bookmark, itens: [] }
      ] },
      // Skills: as 50 abertas (skills.js, lista vetada pelo Caio) agrupadas por categoria, e as feitas pela encaixou no fim.
      { id: 'skills', nome: 'Ferramentas', d: P.wrench, menus: [
        { id: 'sk', nome: 'Todas as skills', d: P.layers, itens: skillsAgrupadas() },
        { id: 'fb', nome: 'Ferramentas de bastidores', d: P.wrench, itens: ferramentasAgrupadas() },
        { id: 'nv', nome: 'Novidades descomplicadas', d: P.bell, itens: novidadesPorEdicao() },
        { id: 'gm', nome: 'Gratuito para membros', d: P.gift, itens: [] }
      ] }
    ];



    // Gratuito para membros: as 3 ideias que já existiam (texto original de 16/12/2026), restauradas em 17/12/2026.
    // Sem data prometida. "hoje" diz só o que já existe de verdade; "ir" leva até lá.
    var GRATUITO = [
      { titulo: 'Biblioteca viva "Peças prontas": skills + ferramentas de bastidores + receitas de gestão', selo: 'Em construção',
        paragrafos: ['O catálogo que já está nascendo no site (50 skills vetadas + 54 ferramentas de bastidores) vira uma biblioteca pública e viva: cada item com descrição em português, para quem serve, selo de preço honesto e um mini-caso de uso de pequeno negócio ("como uma clínica usa isso", "como um autônomo usa isso").', 'Uma vez por mês entram 5-10 itens novos e sai um resumo do que mudou.'],
        hoje: 'Já dá para usar: as skills e as ferramentas de bastidores estão abertas aqui na comunidade. Os mini-casos por item ainda não foram escritos.',
        ir: { menu: 'sk', rotulo: 'Ver as skills →' } },
      { titulo: 'Desafio de 7 dias "Primeira peça no lugar"', selo: 'Ideia, sem data',
        paragrafos: ['Desafio gratuito de 7 dias, uma tarefa curta por dia (20-30 min), para o participante terminar a semana com UMA automação/assistente funcionando no negócio dele:'],
        passos: ['Dia 1: mapear a tarefa repetitiva.', 'Dia 2: escolher a peça (skill/ferramenta da biblioteca).', 'Dias 3 a 5: montar com roteiro guiado.', 'Dia 6: testar com caso real.', 'Dia 7: mostrar o resultado numa live/hotseat de encerramento.'],
        hoje: 'Ainda é uma ideia: não tem turma nem data marcada.' },
      { titulo: 'Raio-X da rotina: diagnóstico gratuito que vira proposta', selo: 'Primeira versão no ar',
        paragrafos: ['Um formulário/quiz curto no site (10-12 perguntas sobre a rotina do negócio: atendimento, pedidos, financeiro, agenda, estoque) que devolve na hora um diagnóstico simples: os 3 gargalos mais prováveis, quais peças da biblioteca ajudam em cada um e o que um sistema sob medida resolveria.', 'Quem quiser, deixa o contato para receber o plano detalhado.'],
        hoje: 'A primeira versão já funciona: o diagnóstico "Onde a sua rotina trava?" na página inicial, que monta a mensagem para o WhatsApp.',
        link: { href: '../#contato', rotulo: 'Fazer o diagnóstico →' } }
    ];

  return { P: P, DADOS: DADOS, GRATUITO: GRATUITO };
})();
