/* encaixou.ia: espaço de membros. Primeira entrega: dados de exemplo (dados.js), sem login nem banco.
   Endereço aceita: ?secao=cursos&menu=ci&abrir=a3&menu-fechado=1&tema=claro */
(function () {
  'use strict';
  var C = window.COMUNIDADE, P = C.P, DADOS = C.DADOS;
  var raiz = document.getElementById('app');
  var q = new URLSearchParams(location.search);

  var estado = {
    secao: q.get('secao') || 'inicio',
    menu: q.get('menu') || null,
    item: q.get('abrir') || '',
    menuAberto: !(q.get('menu-fechado') === '1' || q.get('menu') === 'fechado'),
    listaAberta: true,
    tema: q.get('tema') === 'claro' ? 'claro' : 'escuro',
    acessos: {},
    busca: ''
  };
  // atalho de endereço: ?secao=painel&abrir=s2 acha o menu que contém o item
  function acharMenu(s, id) {
    for (var i = 0; i < s.menus.length; i++) for (var j = 0; j < s.menus[i].itens.length; j++) if (s.menus[i].itens[j].id === id) return s.menus[i].id;
    return null;
  }

  // Pix do apoio. ATENÇÃO: chave, nome e código só mudam com autorização do Caio por escrito no chat.
  // O teste tests/site-encaixou/pix.test.js trava estes valores e a imagem do QR: qualquer troca faz o teste falhar.
  var PIX = Object.freeze({
    chave: '+5511990234473',
    nome: 'Caio Oliveira Rosa',
    banco: 'PicPay',
    codigo: '00020126360014br.gov.bcb.pix0114+55119902344735204000053039865802BR5918CAIO OLIVEIRA ROSA6013VARGEM GRANDE62070503***63047D1F',
    qr: 'img/pix-qr.svg'
  });
  var WHATS = 'https://wa.me/5511990234473';

  var SVG = 'http://www.w3.org/2000/svg';
  function ico(d, cls) {
    var s = document.createElementNS(SVG, 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'ico' + (cls ? ' ' + cls : '')); s.setAttribute('aria-hidden', 'true');
    var p = document.createElementNS(SVG, 'path'); p.setAttribute('d', d); s.appendChild(p);
    return s;
  }
  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }
  function botaoIcone(d, rotulo, cls, fn) {
    var b = el('button', 'btn-i ' + (cls || ''));
    b.type = 'button'; b.title = rotulo; b.setAttribute('aria-label', rotulo);
    b.appendChild(ico(d));
    if (fn) b.addEventListener('click', fn);
    return b;
  }
  function set(parte) { for (var k in parte) estado[k] = parte[k]; desenhar(); }

  var CORES = { post: 'var(--app-azul)', aula: 'var(--app-laranja-texto)', evento: 'var(--app-sol)', espaco: 'var(--app-azul)', pessoa: 'var(--app-laranja-texto)', bloq: 'var(--app-suave)', skill: 'var(--app-azul)' };
  var OPCOES = [
    { id: 'aberto', nome: 'Aberto', desc: 'Qualquer membro entra e participa.', d: P.globe },
    { id: 'membros', nome: 'Apoiadores', desc: 'Só quem apoiou a comunidade.', d: P.ticket },
    { id: 'convite', nome: 'Convite', desc: 'Você libera um por um.', d: P.key },
    { id: 'oculto', nome: 'Oculto', desc: 'Ninguém vê, só você.', d: P.eye }
  ];

  function desenhar() {
    var foco = document.activeElement && document.activeElement.getAttribute && document.activeElement.getAttribute('data-foco');
    document.documentElement.setAttribute('data-tema', estado.tema);
    var secao = DADOS.filter(function (s) { return s.id === estado.secao; })[0] || DADOS[0];
    if (estado.item && !estado.menu) estado.menu = acharMenu(secao, estado.item);
    var menu = secao.menus.filter(function (m) { return m.id === estado.menu; })[0] || secao.menus[0];
    var item = menu.itens.filter(function (i) { return i.id === estado.item; })[0] || null;
    var listaVisivel = item ? estado.listaAberta : true;

    raiz.textContent = '';
    raiz.appendChild(trilho(secao));
    if (estado.menuAberto) raiz.appendChild(colunaMenus(secao, menu));
    if (listaVisivel) raiz.appendChild(colunaLista(secao, menu, item));
    if (item) raiz.appendChild(colunaDetalhe(secao, menu, item));
    var lista = raiz.querySelector('.lista');
    if (lista) lista.id = 'lista';
    if (foco) { var f = raiz.querySelector('[data-foco="' + foco + '"]'); if (f) f.focus(); }
  }

  function trilho(secao) {
    var n = el('nav', 'rail'); n.setAttribute('aria-label', 'Seções');
    var m = el('a', 'rail-marca'); m.href = '../'; m.setAttribute('aria-label', 'encaixou.ia, página da comunidade');
    var im = el('img'); im.src = '../assets/img/encaixou-icone.png'; im.alt = ''; im.width = 40; im.height = 40; m.appendChild(im);
    n.appendChild(m);
    DADOS.forEach(function (s) {
      var on = s.id === secao.id;
      var b = botaoIcone(s.d, s.nome, on ? 'on' : '', function () {
        if (on) set({ menuAberto: !estado.menuAberto });
        else set({ secao: s.id, menu: null, item: '', menuAberto: true, listaAberta: true });
      });
      if (on) b.setAttribute('aria-current', 'true');
      n.appendChild(b);
    });
    var fim = el('div', 'rail-fim');
    fim.appendChild(botaoIcone(estado.tema === 'claro' ? P.moon : P.sun, 'Trocar tema', '', function () { set({ tema: estado.tema === 'claro' ? 'escuro' : 'claro' }); }));
    fim.appendChild(el('span', 'eu', 'M'));
    n.appendChild(fim);
    return n;
  }

  function colunaMenus(secao, menu) {
    var n = el('nav', 'menus'); n.setAttribute('aria-label', 'Menus de ' + secao.nome);
    var cab = el('div', 'menus-cab');
    cab.appendChild(el('span', '', secao.nome));
    cab.appendChild(botaoIcone('M15 5l-7 7 7 7', 'Minimizar menu', 'p', function () { set({ menuAberto: false }); }));
    n.appendChild(cab);
    secao.menus.forEach(function (m) {
      var b = el('button', 'menu-b'); b.type = 'button';
      if (m.id === menu.id) b.setAttribute('aria-current', 'true');
      var i = el('span', 'menu-i'); i.appendChild(ico(m.d)); b.appendChild(i);
      b.appendChild(el('span', 'menu-t', m.nome));
      if (m.trancado) { var l = ico(P.lock); l.setAttribute('aria-hidden', 'false'); l.setAttribute('role', 'img'); l.setAttribute('aria-label', 'Sem acesso'); b.appendChild(l); }
      if (m.qtd) b.appendChild(el('span', 'qtd', m.qtd));
      b.addEventListener('click', function () { set({ secao: secao.id, menu: m.id, item: '', listaAberta: true, busca: '' }); });
      n.appendChild(b);
    });
    var pl = el('div', 'plano');
    pl.appendChild(el('strong', '', 'Me pague um café ☕'));
    pl.appendChild(el('small', '', 'Uma ajuda de custo para continuar produzindo conteúdo e manter a comunidade no ar.'));
    var ap = el('button', 'bt p', 'Seja um apoiador'); ap.type = 'button'; ap.setAttribute('data-foco', 'apoiar');
    ap.addEventListener('click', abrirApoio);
    pl.appendChild(ap);
    n.appendChild(pl);
    return n;
  }

  function colunaLista(secao, menu, item) {
    var s = el('section', 'lista' + (item ? ' com-detalhe' : '')); s.setAttribute('aria-label', menu.nome);
    var cab = el('div', 'lista-cab');
    if (!estado.menuAberto) cab.appendChild(botaoIcone('M4 6h16M4 12h16M4 18h16', 'Abrir menu', 'p', function () { set({ menuAberto: true }); }));
    var t = el('span', 'tipo'); t.style.color = 'var(--app-laranja-texto)'; t.appendChild(ico(menu.d)); cab.appendChild(t);
    var tit = el('div', 'lista-tit');
    tit.appendChild(el('h1', '', menu.nome));
    tit.appendChild(el('span', '', secao.nome + ' · ' + (menu.itens.length === 1 ? '1 item' : menu.itens.length + ' itens')));
    cab.appendChild(tit);
    if (item) cab.appendChild(botaoIcone('M15 5l-7 7 7 7', 'Minimizar lista', 'p', function () { set({ listaAberta: false }); }));
    s.appendChild(cab);

    var bl = el('label', 'busca'); bl.appendChild(ico('M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-4-4'));
    var inp = el('input'); inp.type = 'search'; inp.value = estado.busca; inp.placeholder = 'Buscar em ' + menu.nome; inp.setAttribute('aria-label', 'Buscar nesta lista'); inp.setAttribute('data-foco', 'busca');
    inp.addEventListener('input', function () { estado.busca = inp.value; filtrar(); });
    bl.appendChild(inp); s.appendChild(bl);

    var grade = el('div', 'itens');
    s.appendChild(grade);
    var catAtual = '';
    var cards = menu.itens.map(function (i) {
      if (i.tipo === 'skill') {
        // lista em uma coluna, com um cabeçalho a cada categoria nova
        grade.classList.add('skills-lista');
        if (i.categoria && i.categoria !== catAtual) { catAtual = i.categoria; grade.appendChild(el('h2', 'skill-cat', i.categoria)); }
        var k = cartaoSkill(i); grade.appendChild(k.b); return k;
      }
      var b = el('button', 'item'); b.type = 'button';
      if (item && i.id === item.id) b.setAttribute('aria-current', 'true');
      var tp = el('span', 'tipo'); tp.style.color = CORES[i.tipo]; tp.appendChild(ico(i.d)); b.appendChild(tp);
      var tx = el('span', 'item-txt');
      tx.appendChild(el('span', 'item-meta', i.meta));
      tx.appendChild(el('span', 'item-tit', i.titulo));
      tx.appendChild(el('span', 'item-res', i.resumo));
      b.appendChild(tx);
      b.addEventListener('click', function () { set({ secao: secao.id, menu: menu.id, item: i.id, listaAberta: true }); });
      grade.appendChild(b);
      return { b: b, texto: (i.titulo + ' ' + i.resumo + ' ' + i.meta).toLowerCase() };
    });
    var vazio = el('p', 'vazio', 'Nada por aqui com essa busca.'); vazio.hidden = true; s.appendChild(vazio);
    function filtrar() {
      var t2 = estado.busca.trim().toLowerCase(), n = 0;
      cards.forEach(function (c) { var ok = !t2 || c.texto.indexOf(t2) >= 0; c.b.hidden = !ok; if (ok) n++; });
      vazio.hidden = n > 0;
      // cabeçalho de categoria some quando nenhum card dele aparece na busca
      [].forEach.call(grade.querySelectorAll('.skill-cat'), function (h) {
        var x = h.nextElementSibling, vis = false;
        while (x && !x.classList.contains('skill-cat')) { if (!x.hidden) vis = true; x = x.nextElementSibling; }
        h.hidden = !vis;
      });
    }
    filtrar();
    return s;
  }

  // Card de skill: nome fácil, nome real embaixo e o link em seguida
  function cartaoSkill(i) {
    var c = el('div', 'item skill');
    var tp = el('span', 'tipo'); tp.style.color = CORES.skill; tp.appendChild(ico(i.d)); c.appendChild(tp);
    var tx = el('span', 'item-txt');
    tx.appendChild(el('span', 'item-tit', i.titulo));
    tx.appendChild(el('code', 'skill-real', i.meta));
    tx.appendChild(el('span', 'item-res', i.resumo));
    if (i.link) { var l = el('a', 'skill-link', 'Abrir a skill ↗'); l.href = i.link; l.target = '_blank'; l.rel = 'noopener'; tx.appendChild(l); }
    else tx.appendChild(el('span', 'skill-link breve', 'Link em breve'));
    c.appendChild(tx);
    return { b: c, texto: (i.titulo + ' ' + i.resumo + ' ' + i.meta).toLowerCase() };
  }

  function bloco(titulo) { var b = el('div', 'bloco'); b.appendChild(el('span', 'bloco-t', titulo)); return b; }

  function colunaDetalhe(secao, menu, item) {
    var a = el('article', 'detalhe'); a.setAttribute('aria-label', item.titulo);
    var cab = el('div', 'det-cab');
    if (!estado.listaAberta) cab.appendChild(botaoIcone('M4 6h16M4 12h16M4 18h16', 'Voltar para a lista', 'p', function () { set({ listaAberta: true }); }));
    var tp = el('span', 'tipo'); tp.style.color = CORES[item.tipo]; tp.appendChild(ico(item.d)); cab.appendChild(tp);
    cab.appendChild(el('span', 'det-cam', menu.nome + ' › ' + item.meta));
    cab.appendChild(botaoIcone(P.star, 'Salvar', 'p'));
    cab.appendChild(botaoIcone('M6 6l12 12M18 6L6 18', 'Fechar', 'p', function () { set({ item: '', listaAberta: true }); }));
    a.appendChild(cab);

    var comVideo = item.tipo === 'aula' && item.video;
    if (!comVideo) { var f = el('div', 'figura-d ticks'); f.appendChild(ico(item.d)); a.appendChild(f); }
    a.appendChild(el('h2', '', item.titulo));

    if (comVideo) {
      var v = el('div', 'video');
      var pb = el('button', 'video-play'); pb.type = 'button'; pb.setAttribute('aria-label', 'Assistir'); pb.appendChild(ico(P.play)); v.appendChild(pb);
      var vb = el('div', 'video-barra'); vb.appendChild(el('span', 'num', '04:12'));
      var tr = el('div'); tr.appendChild(el('i')); vb.appendChild(tr); vb.appendChild(el('span', 'num', item.duracao)); v.appendChild(vb);
      a.appendChild(v);
    }
    if (item.autor) {
      var au = el('div', 'autor'); au.appendChild(el('span', 'eu', item.inicial));
      var d = el('div'); d.appendChild(el('b', '', item.autor)); d.appendChild(el('small', '', item.papel)); au.appendChild(d);
      a.appendChild(au);
    }
    if (item.info && item.info.length) {
      var inf = el('div', 'info');
      item.info.forEach(function (f2) {
        var c = el('div', 'info-c'); var t2 = el('span', 'tipo'); t2.appendChild(ico(f2.d)); c.appendChild(t2);
        var dd = el('div'); dd.appendChild(el('small', '', f2.rotulo)); dd.appendChild(el('b', '', f2.valor)); c.appendChild(dd); inf.appendChild(c);
      });
      a.appendChild(inf);
    }
    a.appendChild(el('p', 'texto', item.texto));

    if (item.tipo === 'espaco') {
      var atual = estado.acessos[item.id] || item.acesso;
      var bq = bloco('Quem pode entrar'), g = el('div', 'acessos');
      OPCOES.forEach(function (o) {
        var b = el('button', 'acesso'); b.type = 'button'; b.setAttribute('aria-pressed', String(o.id === atual));
        var ic = el('span', 'tipo'); ic.appendChild(ico(o.d)); b.appendChild(ic);
        var tx = el('span'); tx.appendChild(el('b', '', o.nome)); tx.appendChild(el('small', '', o.desc)); b.appendChild(tx);
        b.addEventListener('click', function () { estado.acessos[item.id] = o.id; desenhar(); });
        g.appendChild(b);
      });
      bq.appendChild(g); a.appendChild(bq);
    }
    if (item.materiais && item.materiais.length) {
      var bm = bloco('Materiais');
      item.materiais.forEach(function (x) {
        var l = el('a', 'mat'); l.href = '#materiais';
        var t3 = el('span', 'tipo'); t3.appendChild(ico(P.grid)); l.appendChild(t3);
        l.appendChild(el('span', '', x.nome)); l.appendChild(el('small', '', x.tipo)); bm.appendChild(l);
      });
      a.appendChild(bm);
    }
    if (item.comentarios && item.comentarios.length) {
      var bc = bloco('Comentários');
      item.comentarios.forEach(function (c) {
        var w = el('div', 'coment'); w.appendChild(el('span', 'eu', c.i));
        var dd = el('div'); dd.appendChild(el('b', '', c.nome)); dd.appendChild(el('span', '', c.texto)); w.appendChild(dd); bc.appendChild(w);
      });
      var lb = el('label', 'escrever'); var ei = el('input'); ei.type = 'text'; ei.placeholder = 'Escreva um comentário'; ei.setAttribute('aria-label', 'Escrever comentário'); lb.appendChild(ei);
      bc.appendChild(lb); a.appendChild(bc);
    }
    if (item.botao1) {
      var bt = el('div', 'botoes'); var p1 = el('button', 'bt p', item.botao1); p1.type = 'button'; bt.appendChild(p1);
      if (item.botao2) { var p2 = el('button', 'bt', item.botao2); p2.type = 'button'; bt.appendChild(p2); }
      a.appendChild(bt);
    }
    return a;
  }

  var apoio = null;
  function abrirApoio() {
    if (apoio) return;
    var de = document.activeElement;
    apoio = el('div', 'apoio'); apoio.setAttribute('role', 'dialog'); apoio.setAttribute('aria-modal', 'true'); apoio.setAttribute('aria-labelledby', 'apoio-t');
    var cx = el('div', 'apoio-cx');
    var cab = el('div', 'apoio-cab');
    var h = el('h2', '', 'Seja um apoiador'); h.id = 'apoio-t'; cab.appendChild(h);
    cab.appendChild(botaoIcone('M6 6l12 12M18 6L6 18', 'Fechar', 'p', fechar));
    cx.appendChild(cab);
    var ctx = el('p', 'texto', 'Esta comunidade é ');
    ctx.appendChild(el('strong', 'pix-valor', 'aberta e gratuita'));
    ctx.appendChild(document.createTextNode(', e continua assim. O apoio é uma ajuda de custo para eu seguir produzindo conteúdo, testando as ferramentas e mantendo tudo no ar.'));
    cx.appendChild(ctx);
    var ul = el('ul', 'check');
    ['Pagamento único, sem mensalidade', 'Você escolhe o valor que cabe no seu bolso', 'Todo o apoio volta para o conteúdo e para a comunidade'].forEach(function (t) { ul.appendChild(el('li', '', t)); });
    cx.appendChild(ul);
    var bt = el('div', 'botoes');
    var ok = el('button', 'bt p', 'Quero apoiar'); ok.type = 'button';
    var nao = el('button', 'bt', 'Agora não'); nao.type = 'button'; nao.addEventListener('click', fechar);
    bt.appendChild(ok); bt.appendChild(nao); cx.appendChild(bt);
    ok.addEventListener('click', function () {
      bt.remove();
      var pix = el('div', 'pix');
      var img = el('img', 'pix-qr'); img.src = PIX.qr; img.alt = 'QR Code Pix para apoiar a comunidade'; img.width = 220; img.height = 220;
      pix.appendChild(img);
      var ptx = el('p', 'texto', 'Escaneie o QR Code ou copie o código abaixo no app do seu banco. ');
      ptx.appendChild(el('strong', 'pix-valor', 'Você escolhe o valor na hora de pagar.'));
      pix.appendChild(ptx);
      var lb = el('label', 'campo', 'Pix copia e cola');
      var cod = el('textarea', 'pix-cod'); cod.readOnly = true; cod.rows = 3; cod.value = PIX.codigo; lb.appendChild(cod);
      pix.appendChild(lb);
      var copiar = el('button', 'bt p', 'Copiar código Pix'); copiar.type = 'button';
      copiar.addEventListener('click', function () {
        function feito() { copiar.textContent = 'Código copiado'; obg.hidden = false; setTimeout(function () { copiar.textContent = 'Copiar código Pix'; }, 2500); }
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(PIX.codigo).then(feito, function () { cod.select(); document.execCommand('copy'); feito(); });
        else { cod.select(); document.execCommand('copy'); feito(); }
      });
      var bt2 = el('div', 'botoes'); bt2.appendChild(copiar);
      var fim = el('button', 'bt', 'Fechar'); fim.type = 'button'; fim.addEventListener('click', fechar); bt2.appendChild(fim);
      pix.appendChild(bt2);
      // agradecimento aparece ao copiar e fica na tela; o Pix continua visível
      var obg = el('p', 'pix-obrigado', 'Obrigado pelo apoio! 🧡 Cada café ajuda a comunidade a continuar aberta e gratuita.');
      obg.setAttribute('role', 'status'); obg.hidden = true;
      pix.appendChild(obg);
      pix.appendChild(el('p', 'pix-conf', 'Antes de confirmar, confira se aparece ' + PIX.nome + ' (' + PIX.banco + ') como recebedor.'));
      cx.appendChild(pix);
      copiar.focus();
    });
    apoio.appendChild(cx);
    apoio.addEventListener('click', function (e) { if (e.target === apoio) fechar(); });
    document.body.appendChild(apoio);
    ok.focus();
    function tecla(e) { if (e.key === 'Escape') fechar(); }
    document.addEventListener('keydown', tecla);
    function fechar() {
      document.removeEventListener('keydown', tecla);
      if (apoio) { apoio.remove(); apoio = null; }
      if (de && de.focus) de.focus();
    }
  }

  desenhar();
})();
