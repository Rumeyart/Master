/* encaixou.ia: inicial comercial. Abre a tela de cada app num quadro, guarda a origem do contato,
   mede cliques sem dado pessoal e monta o diagnóstico "Onde a sua rotina trava?" como mensagem de
   WhatsApp (não há servidor: nada do que a pessoa escreve fica salvo no site). */
(function () {
  'use strict';

  var ZAP = '5511990234473';

  /* origem do contato: ?origem=instagram, ?utm_source=... ou ?ref=... (QR da rua, indicação, Instagram).
     Fica na sessão para valer mesmo depois de navegar pela página. */
  var origem = 'site';
  try {
    var q = new URLSearchParams(location.search);
    var o = (q.get('origem') || q.get('utm_source') || q.get('ref') || '').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 40);
    if (o) sessionStorage.setItem('encaixou-origem', o);
    origem = sessionStorage.getItem('encaixou-origem') || (document.referrer && !/encaixou\.ia\.br/.test(document.referrer) ? 'link-externo' : 'site');
  } catch (e) { /* navegação privada: segue como "site" */ }

  /* medição: eventos no dataLayer, sem nome, telefone ou texto da pessoa. Quando um analytics for
     conectado (com aviso de privacidade), ele lê daqui; até lá nada sai do navegador. */
  window.dataLayer = window.dataLayer || [];
  function evento(nome, dados) {
    var e = { event: nome, origem: origem };
    if (dados) for (var k in dados) e[k] = dados[k];
    window.dataLayer.push(e);
  }
  window.encaixouEvento = evento;
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-evento]');
    if (a) evento(a.getAttribute('data-evento'), { onde: a.getAttribute('data-onde') || '' });
  });

  /* quadro com a tela de cada app do portfólio */
  var APPS = [
    { nome: 'Acervo dos Rezos', logo: 'comunidade/img/apps/acervo-logo.png', tela: 'comunidade/img/apps/acervo-tela.jpg', url: 'https://rumeyarezo.github.io/acervo-dos-rezos/' },
    { nome: 'Grana a Dois', logo: 'comunidade/img/apps/grana-logo.png', tela: 'comunidade/img/apps/grana-tela.jpg', url: 'https://grana-a-dois-beta.netlify.app/' },
    { nome: 'Simbiosys', logo: 'comunidade/img/apps/simbiosys-logo.png', tela: 'comunidade/img/apps/simbiosys-tela.jpg', url: 'https://simbiosys.carpintaria.workers.dev/' },
    { nome: 'Sandevistan', logo: 'comunidade/img/apps/sandevistan-logo.png', tela: 'comunidade/img/apps/sandevistan-tela.jpg', url: 'https://sandevistan.appgestao.workers.dev/' }
  ];
  var tela = document.getElementById('tela');
  var fechar = document.getElementById('tela-fechar');
  var volta = null;
  if (tela && fechar) {
  function abrir(i, de) {
    var a = APPS[i];
    document.getElementById('tela-logo').src = a.logo;
    document.getElementById('tela-nome').textContent = a.nome;
    document.getElementById('tela-abrir').href = a.url;
    var img = document.getElementById('tela-img');
    img.src = a.tela;
    img.alt = 'Tela do ' + a.nome;
    tela.hidden = false;
    document.body.style.overflow = 'hidden';
    volta = de;
    fechar.focus();
    evento('portfolio_abrir', { app: a.nome });
  }
  function encerrar() {
    tela.hidden = true;
    document.body.style.overflow = '';
    if (volta) volta.focus();
  }
  [].forEach.call(document.querySelectorAll('[data-app]'), function (b) {
    b.addEventListener('click', function () { abrir(Number(b.getAttribute('data-app')), b); });
  });
  fechar.addEventListener('click', encerrar);
  tela.addEventListener('click', function (e) { if (e.target === tela) encerrar(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !tela.hidden) encerrar(); });
  }

  /* diagnóstico */
  var REC = {
    'Clientes e vendas': 'um módulo de clientes e funil de vendas: cada contato com histórico, próxima ação e proposta no mesmo lugar.',
    'Pedidos e estoque': 'um módulo de pedidos ligado ao estoque: o pedido entra, baixa o que saiu e avisa o que está acabando.',
    'Financeiro e cobrança': 'um módulo financeiro: o que entra, o que sai e quem está devendo, com lembrete de cobrança.',
    'Agenda e atendimento': 'uma agenda com histórico do cliente e lembretes, e se fizer sentido o cliente agendando sozinho.',
    'Documentos e propostas': 'propostas, contratos e recibos saindo prontos com os seus dados e a sua marca.',
    'Ferramentas que não conversam': 'ligar as ferramentas que você já usa, para o dado ser digitado uma vez só.'
  };
  var HOJE = {
    'Caderno ou papel': 'Como hoje está no papel, o primeiro passo é levar isso para o celular de um jeito tão simples quanto anotar.',
    'Planilha': 'A sua planilha vira o ponto de partida: aproveito o que já está nela.',
    'WhatsApp e memória': 'O objetivo é tirar isso da memória e das conversas soltas, sem mudar o jeito como você fala com o cliente.',
    'Um sistema que não serve mais': 'Dá para começar pelo pedaço que o sistema atual não resolve, sem trocar tudo de uma vez.'
  };
  var EQUIPE = {
    'Só eu': 'Feito para uma pessoa, rápido de usar no dia a dia.',
    '2 a 5 pessoas': 'Com login para cada pessoa e cada uma vendo o que precisa.',
    '6 a 20 pessoas': 'Com perfis por função, para cada cargo ver só a sua parte.',
    'Mais de 20 pessoas': 'Com perfis por função e etapas de implantação por equipe.'
  };

  var form = document.getElementById('pedido');
  if (!form) return; // páginas de solução: só a medição de cliques, o diagnóstico fica na inicial
  var nota = document.getElementById('pedido-nota');
  var rec = form.querySelector('.diag-rec');
  var reserva = form.querySelector('.diag-reserva');
  var f = form.elements;
  function marcado(n) { var r = form.querySelector('input[name="' + n + '"]:checked'); return r ? r.value : ''; }
  var completo = false;
  function recomendar() {
    var area = marcado('area'), hoje = marcado('hoje'), eq = marcado('equipe');
    if (!area) { rec.hidden = true; return; }
    rec.textContent = '';
    var t = document.createElement('p');
    var b = document.createElement('strong'); b.textContent = 'Por onde eu começaria: ';
    t.appendChild(b); t.appendChild(document.createTextNode(REC[area]));
    rec.appendChild(t);
    [HOJE[hoje], EQUIPE[eq]].forEach(function (x) { if (x) { var p = document.createElement('p'); p.textContent = x; rec.appendChild(p); } });
    var p2 = document.createElement('p'); p2.className = 'diag-rec-nota';
    p2.textContent = 'É um ponto de partida. A conversa confirma ou muda isso antes de qualquer proposta.';
    rec.appendChild(p2);
    rec.hidden = false;
    if (area && hoje && eq && !completo) { completo = true; evento('diagnostico_concluido', { area: area, hoje: hoje, equipe: eq }); }
  }
  form.addEventListener('change', function (e) {
    if (e.target.type === 'radio') { evento('diagnostico_resposta', { pergunta: e.target.name, resposta: e.target.value }); recomendar(); }
  });
  // os links "Falar sobre..." das ofertas já marcam a área no diagnóstico
  [].forEach.call(document.querySelectorAll('[data-area]'), function (a) {
    a.addEventListener('click', function () {
      var r = form.querySelector('input[name="area"][value="' + a.getAttribute('data-area') + '"]');
      if (r && !r.checked) { r.checked = true; recomendar(); }
    });
  });
  // vindo de uma página de solução (?area=Clientes%20e%20vendas): a área já chega marcada.
  // Compara com os valores dos botões, sem montar seletor com o texto da URL.
  try {
    var areaUrl = new URLSearchParams(location.search).get('area');
    if (areaUrl) [].forEach.call(form.querySelectorAll('input[name="area"]'), function (r) {
      if (r.value === areaUrl) { r.checked = true; recomendar(); }
    });
  } catch (e) { /* navegador antigo: segue sem marcar */ }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var nome = f.nome.value.trim(), ideia = f.ideia.value.trim();
    var area = marcado('area'), hoje = marcado('hoje'), eq = marcado('equipe');
    form.classList.remove('com-erro');
    if (!nome) { nota.textContent = 'Falta o seu nome, para eu saber com quem estou falando.'; form.classList.add('com-erro'); f.nome.focus(); return; }
    if (!area && !ideia) { nota.textContent = 'Marque o que mais trava ou conte em poucas palavras.'; form.classList.add('com-erro'); form.querySelector('input[name="area"]').focus(); return; }
    var linhas = ['Oi! Vim pelo site da encaixou.ia. Meu nome é ' + nome + '.'];
    if (area) linhas.push('O que mais trava: ' + area);
    if (hoje) linhas.push('Como controlo hoje: ' + hoje);
    if (eq) linhas.push('Quem usaria: ' + eq);
    if (ideia) linhas.push('Mais detalhes: ' + ideia);
    linhas.push('(origem: ' + origem + ')');
    var url = 'https://wa.me/' + ZAP + '?text=' + encodeURIComponent(linhas.join('\n'));
    reserva.href = url;
    evento('whatsapp_clique', { onde: 'diagnostico', area: area || 'texto livre' });
    window.open(url, '_blank', 'noopener');
    nota.textContent = 'Pronto! O WhatsApp abriu numa nova aba com a sua mensagem. É só revisar e enviar.';
    reserva.hidden = false; // se um bloqueador impediu a nova aba, este link resolve
  });
})();
