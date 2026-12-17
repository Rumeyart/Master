/* Dados de exemplo da comunidade (primeira entrega: sem login nem banco). Texto e estrutura vêm do desenho aprovado.
   P guarda os traços dos ícones; DADOS guarda seções, menus e itens. */
window.COMUNIDADE = (function () {
    const P = {
      home: 'M4 11l8-7 8 7v9h-5v-6h-6v6H4z',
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
      ticket: 'M3 8a2 2 0 002-2h14a2 2 0 002 2v2a2 2 0 000 4v2a2 2 0 00-2 2H5a2 2 0 00-2-2v-2a2 2 0 000-4z'
    };

    // ordem das categorias na página; dentro de cada uma, a ordem da lista do Caio
    function skillsAgrupadas() {
      var ORDEM = ['Design e marca', 'Documentos', 'Marketing e vendas', 'Finanças e negócios', 'Produtividade e gestão', 'Gestão e comunicação', 'Desenvolvimento e automação', 'Dados e planilhas'];
      var lista = window.SKILLS_ABERTAS || [], saida = [];
      ORDEM.forEach(function (cat) {
        lista.forEach(function (sk, i) {
          if (sk.categoria !== cat) return;
          saida.push({ id: 'g' + (i + 1), tipo: 'skill', aberta: true, d: P.tool, categoria: sk.categoria, nome: sk.nome, descricao: sk.descricao, link: sk.link, criador: sk.criador, perfil: sk.perfil, estrelas: sk.estrelas });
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
      ].forEach(function (k) { k.tipo = 'skill'; k.d = P.tool; k.categoria = casa; k.link = ''; saida.push(k); });
      return saida;
    }

    // Novidades descomplicadas (novidades.js): mais recentes no topo, agrupadas por edição (data)
    function novidadesPorEdicao() {
      var lista = (window.NOVIDADES || []).map(function (n, i) { return { n: n, i: i }; });
      lista.sort(function (a, b) { return a.n.data < b.n.data ? 1 : a.n.data > b.n.data ? -1 : a.i - b.i; });
      return lista.map(function (x) {
        var n = x.n, p = n.data.split('-');
        return { id: 'n' + (x.i + 1), tipo: 'nov', d: P.mega, titulo: n.titulo, aconteceu: n.aconteceu, ganho: n.ganho, custo: n.custo, acesso: n.acesso, link: n.link, data: n.data, fonte: n.fonte, categoria: 'Edição de ' + p[2] + '/' + p[1] + '/' + p[0] };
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

    const DADOS = [
      { id: 'inicio', nome: 'Início', d: P.home, menus: [
        { id: 'pv', nome: 'Para você', d: P.spark, itens: [
          { id: 'p1', tipo: 'post', d: P.mega, meta: 'Avisos · há 2 h', titulo: 'Encontro de quinta: vamos montar um CRM ao vivo', resumo: 'Traga o problema do seu negócio. Desenhamos juntos telas e tabelas.', autor: 'Caio', inicial: 'C', papel: 'Anfitrião', texto: 'Traga o problema do seu negócio. Vamos desenhar juntos as telas e as tabelas antes de escrever qualquer linha, e no fim cada um sai com o esqueleto do seu CRM.', comentarios: [{ i: 'R', nome: 'Rafael Lima', texto: 'Vou levar o caso do salão da minha irmã.' }, { i: 'L', nome: 'Lia Mendes', texto: 'Vai ficar gravado para quem não puder ir?' }] },
          { id: 'p2', tipo: 'post', d: P.pen, meta: 'Mostre seu projeto · ontem', titulo: 'Meu primeiro app de agenda saiu do papel', resumo: 'Segui o módulo 1 e coloquei no ar uma agenda para o salão.', autor: 'Rafael Lima', inicial: 'R', papel: 'Apoiador', texto: 'Segui o módulo 1 e coloquei no ar uma agenda para o salão da minha irmã. Ainda falta o lembrete por WhatsApp, alguém já fez?', comentarios: [{ i: 'C', nome: 'Caio', texto: 'Ficou lindo. O lembrete entra no módulo 4.' }] },
          { id: 'e1', tipo: 'evento', d: P.cal, meta: 'Agenda · quinta, 18 dez', titulo: 'Montando um CRM ao vivo', resumo: 'Encontro dos apoiadores, com gravação depois.', texto: 'Uma hora e meia mão na massa. O link aparece aqui 10 minutos antes de começar.', info: [{ d: P.cal, rotulo: 'Data', valor: 'Quinta, 18 dez' }, { d: P.clock, rotulo: 'Horário', valor: '19h às 20h30' }, { d: P.pin, rotulo: 'Onde', valor: 'Google Meet' }, { d: P.ticket, rotulo: 'Acesso', valor: 'Apoiador' }], botao1: 'Confirmar presença', botao2: 'Pôr na agenda' }
        ] },
        { id: 'sv', nome: 'Salvos', d: P.star, itens: [
          { id: 'a3s', tipo: 'aula', d: P.play, meta: 'Módulo 2 · aula 3', titulo: 'Desenhando as tabelas antes das telas', resumo: 'Cliente, proposta, pagamento: cada um vira uma tabela.', video: true, duracao: '18:40', texto: 'Antes de abrir qualquer editor, escrevemos o que o sistema precisa lembrar. Cada coisa vira uma tabela, e as ligações entre elas viram o caminho das telas.', materiais: [{ nome: 'Modelo de tabelas do CRM', tipo: 'Planilha' }, { nome: 'Roteiro da aula', tipo: 'PDF' }], botao1: 'Marcar como concluída', botao2: 'Próxima aula' }
        ] }
      ] },
      { id: 'comunidade', nome: 'Comunidade', d: P.users, menus: [
        { id: 'cv', nome: 'Conversas', d: P.chat, qtd: '5', itens: [
          { id: 'c1', tipo: 'post', d: P.chat, meta: 'Conversas · ontem', titulo: 'Supabase ou planilha para começar?', resumo: 'Tenho uns 40 clientes e controlo tudo no Excel.', autor: 'Juliana Prado', inicial: 'J', papel: 'Roda aberta', texto: 'Tenho uns 40 clientes e controlo tudo no Excel. Vale migrar agora ou espero crescer?', comentarios: [{ i: 'C', nome: 'Caio', texto: 'Com 40 já vale. A aula 2.3 mostra como montar as tabelas.' }] },
          { id: 'c2', tipo: 'post', d: P.chat, meta: 'Conversas · há 3 dias', titulo: 'Qual IA vocês usam para escrever os textos do app?', resumo: 'Botões, avisos e mensagens de erro.', autor: 'Lia Mendes', inicial: 'L', papel: 'Apoiador', texto: 'Estou travando nos textos pequenos: botões, avisos e mensagens de erro. Como vocês fazem?', comentarios: [{ i: 'T', nome: 'Tiago Alves', texto: 'Peço três versões e escolho a mais curta.' }] }
        ] },
        { id: 'mp', nome: 'Mostre seu projeto', d: P.pen, itens: [
          { id: 'm1', tipo: 'post', d: P.pen, meta: 'Mostre seu projeto · ontem', titulo: 'Meu primeiro app de agenda saiu do papel', resumo: 'Segui o módulo 1 e coloquei no ar uma agenda para o salão.', autor: 'Rafael Lima', inicial: 'R', papel: 'Apoiador', texto: 'Segui o módulo 1 e coloquei no ar uma agenda para o salão da minha irmã.', comentarios: [{ i: 'C', nome: 'Caio', texto: 'Ficou lindo. O lembrete entra no módulo 4.' }] }
        ] },
        { id: 'av', nome: 'Avisos', d: P.mega, qtd: '2', itens: [
          { id: 'v1', tipo: 'post', d: P.mega, meta: 'Avisos · há 2 h', titulo: 'Encontro de quinta: vamos montar um CRM ao vivo', resumo: 'Traga o problema do seu negócio.', autor: 'Caio', inicial: 'C', papel: 'Anfitrião', texto: 'Traga o problema do seu negócio. Vamos desenhar juntos as telas e as tabelas.' }
        ] }
      ] },
      { id: 'cursos', nome: 'Cursos', d: P.book, menus: [
        { id: 'ci', nome: 'Criando com IA', d: P.book, itens: [
          { id: 'a2', tipo: 'aula', d: P.play, meta: 'Módulo 2 · aula 2 · concluída', titulo: 'As telas essenciais', resumo: 'O mínimo de telas para o sistema funcionar.', video: true, duracao: '16:05', texto: 'Quais telas o seu sistema precisa no primeiro dia, e quais podem esperar.', botao1: 'Rever aula' },
          { id: 'a3', tipo: 'aula', d: P.play, meta: 'Módulo 2 · aula 3', titulo: 'Desenhando as tabelas antes das telas', resumo: 'Cliente, proposta, pagamento: cada um vira uma tabela.', video: true, duracao: '18:40', texto: 'Antes de abrir qualquer editor, escrevemos o que o sistema precisa lembrar. Cada coisa vira uma tabela, e as ligações entre elas viram o caminho das telas.', materiais: [{ nome: 'Modelo de tabelas do CRM', tipo: 'Planilha' }, { nome: 'Roteiro da aula', tipo: 'PDF' }], botao1: 'Marcar como concluída', botao2: 'Próxima aula' },
          { id: 'a4', tipo: 'aula', d: P.play, meta: 'Módulo 2 · aula 4', titulo: 'Login e permissões', resumo: 'Quem vê o quê dentro do seu sistema.', video: true, duracao: '22:10', texto: 'Como separar o que cada pessoa pode ver e fazer.', botao1: 'Assistir' },
          { id: 'a5', tipo: 'aula', d: P.play, meta: 'Módulo 3 · aula 1', titulo: 'Publicando no seu domínio', resumo: 'Do computador para o endereço da sua marca.', video: true, duracao: '17:30', texto: 'Colocando o sistema no ar com o seu próprio endereço.', botao1: 'Assistir' }
        ] },
        { id: 'bm', nome: 'Biblioteca de modelos', d: P.grid, itens: [
          { id: 'b1', tipo: 'aula', d: P.grid, meta: 'Modelo', titulo: 'CRM para pequenos negócios', resumo: 'Clientes, propostas e funil em um só lugar.', texto: 'Um ponto de partida pronto para você adaptar ao seu negócio.', materiais: [{ nome: 'Estrutura das tabelas', tipo: 'Planilha' }, { nome: 'Prompt de criação', tipo: 'Texto' }], botao1: 'Usar este modelo' }
        ] },
        { id: 'mt', nome: 'Mentoria', d: P.lock, trancado: true, itens: [
          { id: 'x1', tipo: 'bloq', d: P.lock, meta: 'Por convite', titulo: 'Mentoria é por convite', resumo: 'Grupo pequeno com acompanhamento no seu projeto real.', texto: 'Este espaço é para um grupo pequeno, com acompanhamento de perto no seu projeto real. Peça um convite e o Caio responde por aqui.', botao1: 'Pedir convite' }
        ] }
      ] },
      // Skills: as 50 abertas (skills.js, lista vetada pelo Caio) agrupadas por categoria, e as feitas pela encaixou no fim.
      { id: 'skills', nome: 'Ferramentas', d: P.tool, menus: [
        { id: 'sk', nome: 'Todas as skills', d: P.tool, itens: skillsAgrupadas() },
        { id: 'fb', nome: 'Ferramentas de bastidores', d: P.grid, itens: ferramentasAgrupadas() },
        { id: 'nv', nome: 'Novidades descomplicadas', d: P.mega, itens: novidadesPorEdicao() },
        { id: 'gm', nome: 'Gratuito para membros', d: P.spark, itens: [] }
      ] },
      { id: 'painel', nome: 'Painel', d: P.sliders, menus: [
        { id: 'ea', nome: 'Espaços e acessos', d: P.key, itens: [
          { id: 's1', tipo: 'espaco', d: P.chat, meta: 'Discussão · 312 membros', titulo: 'Conversas', resumo: 'Acesso: aberto para todos.', acesso: 'aberto', texto: 'Defina quem vê e quem participa deste espaço. A mudança vale na hora.', info: [{ d: P.users, rotulo: 'Membros', valor: '312' }, { d: P.chart, rotulo: 'Ativos na semana', valor: '141' }] },
          { id: 's2', tipo: 'espaco', d: P.book, meta: 'Curso · 86 membros', titulo: 'Curso Criando com IA', resumo: 'Acesso: só apoiadores.', acesso: 'membros', texto: 'Defina quem vê e quem participa deste espaço. A mudança vale na hora.', info: [{ d: P.users, rotulo: 'Membros', valor: '86' }, { d: P.chart, rotulo: 'Concluíram', valor: '12' }] },
          { id: 's3', tipo: 'espaco', d: P.lock, meta: 'Discussão · 9 membros', titulo: 'Grupo da mentoria', resumo: 'Acesso: só por convite.', acesso: 'convite', texto: 'Defina quem vê e quem participa deste espaço. A mudança vale na hora.', info: [{ d: P.users, rotulo: 'Membros', valor: '9' }, { d: P.inbox, rotulo: 'Pedidos', valor: '1' }] },
          { id: 's4', tipo: 'espaco', d: P.eye, meta: 'Discussão · só você', titulo: 'Bastidores', resumo: 'Acesso: oculto.', acesso: 'oculto', texto: 'Defina quem vê e quem participa deste espaço. A mudança vale na hora.', info: [{ d: P.users, rotulo: 'Membros', valor: '1' }, { d: P.chart, rotulo: 'Posts', valor: '7' }] }
        ] },
        { id: 'pd', nome: 'Pedidos de acesso', d: P.inbox, qtd: '2', itens: [
          { id: 'q1', tipo: 'pessoa', d: P.inbox, meta: 'Quer ser apoiador', titulo: 'Ana Ribeiro', resumo: 'Pediu acesso há 1 hora.', autor: 'Ana Ribeiro', inicial: 'A', papel: 'Roda aberta desde nov', texto: 'Quero aprender a montar um sistema de pedidos para a minha confeitaria.', info: [{ d: P.ticket, rotulo: 'Pede', valor: 'Apoiador' }, { d: P.chart, rotulo: 'Posts', valor: '6' }], botao1: 'Liberar acesso', botao2: 'Recusar' },
          { id: 'q2', tipo: 'pessoa', d: P.inbox, meta: 'Quer entrar na Mentoria', titulo: 'Bruno Sato', resumo: 'Pediu acesso ontem.', autor: 'Bruno Sato', inicial: 'B', papel: 'Apoiador desde out', texto: 'Estou com um CRM quase pronto e queria revisão antes de vender.', info: [{ d: P.ticket, rotulo: 'Pede', valor: 'Mentoria' }, { d: P.book, rotulo: 'Curso', valor: '83%' }], botao1: 'Liberar acesso', botao2: 'Recusar' }
        ] },
        { id: 'mb', nome: 'Membros', d: P.users, itens: [
          { id: 'u1', tipo: 'pessoa', d: P.users, meta: 'Apoiador · hoje', titulo: 'Marina Costa', resumo: 'Curso em 39%.', autor: 'Marina Costa', inicial: 'M', papel: 'Apoiador desde set', texto: 'Ativa nas Conversas, entrou pelo encontro aberto.', info: [{ d: P.ticket, rotulo: 'Plano', valor: 'Apoiador' }, { d: P.book, rotulo: 'Curso', valor: '39%' }], botao1: 'Mudar plano', botao2: 'Mandar mensagem' }
        ] }
      ] }
    ];



    // Gratuito para membros, em breve: três ideias do Caio, sem data prometida
    var EM_BREVE = [
      { titulo: 'Biblioteca viva "Peças prontas": skills + ferramentas de bastidores + receitas de gestão',
        paragrafos: ['O catálogo que já está nascendo no site (50 skills vetadas + 54 ferramentas de bastidores) vira uma biblioteca pública e viva: cada item com descrição em português, para quem serve, selo de preço honesto e um mini-caso de uso de pequeno negócio ("como uma clínica usa isso", "como um autônomo usa isso").', 'Uma vez por mês entram 5-10 itens novos e sai um resumo do que mudou.'] },
      { titulo: 'Desafio de 7 dias "Primeira peça no lugar"',
        paragrafos: ['Desafio gratuito de 7 dias, uma tarefa curta por dia (20-30 min), para o participante terminar a semana com UMA automação/assistente funcionando no negócio dele:'],
        passos: ['Dia 1: mapear a tarefa repetitiva.', 'Dia 2: escolher a peça (skill/ferramenta da biblioteca).', 'Dias 3 a 5: montar com roteiro guiado.', 'Dia 6: testar com caso real.', 'Dia 7: mostrar o resultado numa live/hotseat de encerramento.'] },
      { titulo: 'Raio-X da rotina: diagnóstico gratuito que vira proposta',
        paragrafos: ['Um formulário/quiz curto no site (10-12 perguntas sobre a rotina do negócio: atendimento, pedidos, financeiro, agenda, estoque) que devolve na hora um diagnóstico simples: os 3 gargalos mais prováveis, quais peças da biblioteca ajudam em cada um e o que um sistema sob medida resolveria.', 'Quem quiser, deixa o contato para receber o plano detalhado.'] }
    ];
  return { P: P, DADOS: DADOS, EM_BREVE: EM_BREVE };
})();
