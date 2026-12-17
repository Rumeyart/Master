/* encaixou.ia: espaço da comunidade. Só conteúdo real (dados.js), sem login nem banco.
   Endereço aceita: ?secao=skills&menu=nv&menu-fechado=1&tema=claro (sem secao: Início).
   Progresso da trilha, favoritos e último lugar visitado ficam só neste navegador (localStorage). */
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
    busca: '',
    buscaGeral: ''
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
  function set(parte) {
    var mudouTela = ['secao', 'menu', 'item'].some(function (k) { return k in parte && parte[k] !== estado[k]; });
    for (var k in parte) estado[k] = parte[k];
    desenhar();
    if (mudouTela) window.scrollTo(0, 0);
  }

  // A tela atual fica no endereço: recarregar (ou um puxão sem querer) volta para o mesmo lugar, não para o Início.
  function gravarEndereco(secao, menu, item) {
    var u = new URLSearchParams();
    if (secao.id !== 'inicio') u.set('secao', secao.id);
    if (secao.menus.length > 1 && menu.id !== secao.menus[0].id) u.set('menu', menu.id);
    if (item) u.set('abrir', item.id);
    if (!estado.menuAberto) u.set('menu-fechado', '1');
    if (estado.tema === 'claro') u.set('tema', 'claro');
    var novo = location.pathname + (u.toString() ? '?' + u.toString() : '') + location.hash;
    try { if (novo !== location.pathname + location.search + location.hash) history.replaceState(null, '', novo); } catch (e) { /* prévia sem histórico */ }
  }
  // posição de rolagem por tela, guardada só nesta aba
  // memória local: trilha "Comece aqui", favoritos e onde a pessoa parou (nada sai do navegador)
  function lerLocal(k, padrao) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? padrao : v; } catch (e) { return padrao; } }
  function gravarLocal(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sem armazenamento: segue sem lembrar */ } }
  var TRILHA_K = 'encaixou-trilha', SALVOS_K = 'encaixou-salvos', ULTIMO_K = 'encaixou-ultimo';
  function marcarPasso(id, feito) { var t = lerLocal(TRILHA_K, {}); if (feito === false) delete t[id]; else t[id] = 1; gravarLocal(TRILHA_K, t); }
  function salvo(chave) { return lerLocal(SALVOS_K, []).indexOf(chave) >= 0; }
  function alternarSalvo(chave) {
    var l = lerLocal(SALVOS_K, []), i = l.indexOf(chave);
    if (i >= 0) l.splice(i, 1); else l.unshift(chave);
    gravarLocal(SALVOS_K, l); return i < 0;
  }
  // botão de estrela dos cards: a chave usa o link oficial, que não muda quando entram cards novos
  function botaoSalvar(chave, nome, aoMudar) {
    var b = el('button', 'salvar'); b.type = 'button';
    function pintar() { var on = salvo(chave); b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.setAttribute('aria-label', (on ? 'Tirar dos salvos: ' : 'Salvar: ') + nome); b.title = on ? 'Tirar dos salvos' : 'Salvar para depois'; }
    b.appendChild(ico(P.star)); pintar();
    b.addEventListener('click', function (e) { e.stopPropagation(); alternarSalvo(chave); pintar(); if (aoMudar) aoMudar(); });
    return b;
  }

  var CHAVE_ROLAGEM = 'encaixou-rolagem';
  function lerRolagens() { try { return JSON.parse(sessionStorage.getItem(CHAVE_ROLAGEM) || '{}'); } catch (e) { return {}; } }
  function guardarRolagem() {
    try { var r = lerRolagens(); r[location.search || '?'] = window.scrollY; sessionStorage.setItem(CHAVE_ROLAGEM, JSON.stringify(r)); } catch (e) { /* sem armazenamento */ }
  }
  try { if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; } catch (e) { /* ok */ }
  var esperaRolagem = 0;
  window.addEventListener('scroll', function () { clearTimeout(esperaRolagem); esperaRolagem = setTimeout(guardarRolagem, 120); }, { passive: true });
  window.addEventListener('pagehide', guardarRolagem);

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
    gravarEndereco(secao, menu, item);
    if (secao.id === 'skills') {
      gravarLocal(ULTIMO_K, { secao: secao.id, menu: menu.id, nome: menu.nome });
      var PASSO = { nv: 'novidade', sk: 'skill', fb: 'ferramenta' };
      if (PASSO[menu.id]) marcarPasso(PASSO[menu.id]);
    }
    var lista = raiz.querySelector('.lista');
    if (lista) lista.id = 'lista';
    if (foco) { var f = raiz.querySelector('[data-foco="' + foco + '"]'); if (f) f.focus(); }
  }

  function trilho(secao) {
    var n = el('nav', 'rail'); n.setAttribute('aria-label', 'Seções');
    var m = el('a', 'rail-marca'); m.href = '../'; m.setAttribute('aria-label', 'encaixou.ia, página inicial');
    var im = el('img'); im.src = '../assets/img/encaixou-icone-128.png'; im.alt = ''; im.width = 40; im.height = 40; m.appendChild(im);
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
    var pv = el('a', 'porta-volta'); pv.href = '../';
    pv.appendChild(el('small', '', 'Quer isso feito para o seu negócio?'));
    pv.appendChild(el('strong', '', 'Para meu negócio →'));
    n.appendChild(pv);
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
    var nSalvos = lerLocal(SALVOS_K, []).length;
    var sub = menu.id === 'ca' ? 'primeiros passos' : menu.id === 'sv' ? (nSalvos === 1 ? '1 salvo' : nSalvos + ' salvos') : menu.itens.length === 1 ? '1 item' : menu.itens.length + ' itens';
    tit.appendChild(el('span', '', secao.nome + ' · ' + sub));
    cab.appendChild(tit);
    if (item) cab.appendChild(botaoIcone('M15 5l-7 7 7 7', 'Minimizar lista', 'p', function () { set({ listaAberta: false }); }));
    s.appendChild(cab);

    var bl = el('label', 'busca'); bl.appendChild(ico('M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-4-4'));
    var inp = el('input'); inp.type = 'search'; inp.value = estado.busca; inp.placeholder = 'Buscar em ' + menu.nome; inp.setAttribute('aria-label', 'Buscar nesta lista'); inp.setAttribute('data-foco', 'busca');
    inp.addEventListener('input', function () { estado.busca = inp.value; if (cards) filtrar(); });
    bl.appendChild(inp);
    if (secao.id === 'inicio') return menu.id === 'sv' ? paginaSalvos(s) : paginaComece(s);
    if (secao.id === 'skills') {
      if (menu.id === 'fb') {
        s.appendChild(el('p', 'breve-intro', 'Programas que você não usa em primeiro plano, mas fazem seu agente trabalhar melhor e o negócio rodar.'));
        s.appendChild(bl);
        return listaFiltrada(s, menu, inp, {
          filtros: [{ cls: 'filtro-tema', rotulo: 'Categoria', campo: 'categoria', todos: 'Todas as categorias' }, { cls: 'filtro-selo', rotulo: 'Preço', campo: 'selo', todos: 'Todos os preços' }],
          cartao: cartaoFerramenta, vazio: 'Nenhuma ferramenta com esse filtro.',
          aviso: el('p', 'ferr-aviso', 'Preços e limites verificados em 16/12/2026 e podem mudar; confira na página oficial.')
        });
      }
      if (menu.id === 'nv') {
        s.appendChild(el('p', 'breve-intro', 'Novidades de tecnologia e IA traduzidas para o dia a dia do pequeno negócio: o que mudou, o ganho real, quanto custa e como ter acesso já. Mais recentes no topo.'));
        s.appendChild(bl);
        return listaFiltrada(s, menu, inp, {
          filtros: [{ cls: 'filtro-tema', rotulo: 'Edição', campo: 'categoria', todos: 'Todas as edições' }],
          cartao: cartaoNovidade, vazio: 'Nenhuma novidade com esse filtro.',
          aviso: el('p', 'ferr-aviso', 'Preços e condições conforme a fonte na data de cada card e podem mudar; confira no link antes de assinar.')
        });
      }
      s.appendChild(guiaSkills());
      s.appendChild(bl);
      return listaRepos(s, menu, inp);
    }
    s.appendChild(bl);

    var grade = el('div', 'itens');
    s.appendChild(grade);
    var cards = menu.itens.map(function (i) {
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
    }
    filtrar();
    return s;
  }

  // Lista de skills: barra de filtros (tema e ordem por estrelas), busca e cards.
  // Por categoria mostra cabeçalhos; por estrelas vira uma lista só, do maior para o menor (ou o contrário).
  function numeroEstrelas(i) { return i.estrelas ? Number(String(i.estrelas).replace(/[^0-9]/g, '')) : -1; }
  // Lista com barra de filtros (usada nas skills e nas ferramentas de bastidores).
  // cfg.filtros: seletores por campo do item; cfg.ordem: ordenar por estrelas; cfg.cartao: monta o card.
  function listaFiltrada(s, menu, inp, cfg) {
    estado.filtros = estado.filtros || {};
    var f = estado.filtros[menu.id] = estado.filtros[menu.id] || { ordem: 'categoria' };
    var barra = el('div', 'filtros'); barra.setAttribute('role', 'group'); barra.setAttribute('aria-label', 'Filtros');
    function seletor(cls, rotulo, opcoes, chave) {
      var lb = el('label', 'filtro'); lb.appendChild(el('span', '', rotulo));
      var se = el('select', cls);
      opcoes.forEach(function (o) { var op = el('option', '', o[1]); op.value = o[0]; se.appendChild(op); });
      se.value = f[chave] || opcoes[0][0]; se.addEventListener('change', function () { f[chave] = se.value; montar(); });
      lb.appendChild(se); barra.appendChild(lb);
    }
    cfg.filtros.forEach(function (fi) {
      var vals = [];
      menu.itens.forEach(function (i) { if (vals.indexOf(i[fi.campo]) < 0) vals.push(i[fi.campo]); });
      seletor(fi.cls, fi.rotulo, [['', fi.todos]].concat(vals.map(function (v) { return [v, v]; })), fi.campo);
    });
    if (cfg.ordem) seletor('filtro-ordem', 'Ordenar', [['categoria', 'Por tema'], ['mais', 'Mais estrelas'], ['menos', 'Menos estrelas']], 'ordem');
    s.appendChild(barra);
    if (cfg.aviso) s.appendChild(cfg.aviso);

    var grade = el('div', 'itens skills-lista'); s.appendChild(grade);
    var cards = menu.itens.map(function (i) { var k = cfg.cartao(i); k.i = i; return k; });
    var vazio = el('p', 'vazio', cfg.vazio); vazio.hidden = true; s.appendChild(vazio);
    function montar() {
      var t2 = estado.busca.trim().toLowerCase();
      var vis = cards.filter(function (c) {
        for (var j = 0; j < cfg.filtros.length; j++) { var campo = cfg.filtros[j].campo; if (f[campo] && c.i[campo] !== f[campo]) return false; }
        return !t2 || c.texto.indexOf(t2) >= 0;
      });
      grade.textContent = '';
      if (!cfg.ordem || f.ordem === 'categoria') {
        var cat = '';
        vis.forEach(function (c) { if (c.i.categoria !== cat) { cat = c.i.categoria; grade.appendChild(el('h2', 'skill-cat', cat)); } grade.appendChild(c.b); });
      } else {
        var dir = f.ordem === 'mais' ? -1 : 1;
        vis.slice().sort(function (a, b) {
          var x = numeroEstrelas(a.i), y = numeroEstrelas(b.i);
          if (x < 0 || y < 0) return y - x; // sem estrelas (skills da casa) sempre no fim
          return dir * (x - y);
        }).forEach(function (c) { grade.appendChild(c.b); });
      }
      vazio.hidden = vis.length > 0;
    }
    inp.addEventListener('input', montar);
    montar();
    return s;
  }

  // Skills agrupadas por repositório: um card por repo (nome, estrelas, criador e botão do repo inteiro),
  // com as skills minimizadas, uma por linha. Clicar no nome abre um cartãozinho com o valor da skill e o botão Acessar.
  function listaRepos(s, menu, inp) {
    estado.filtros = estado.filtros || {};
    var f = estado.filtros[menu.id] = estado.filtros[menu.id] || {};
    if (f.ordem !== 'menos') f.ordem = 'mais';
    estado.skillsAbertas = estado.skillsAbertas || {};
    var mapa = {}, grupos = [];
    menu.itens.forEach(function (i) {
      var m = i.aberta && /^https:\/\/github\.com\/([^/]+\/[^/#?]+)/.exec(i.link);
      var k = m ? m[1] : 'casa';
      if (!mapa[k]) { mapa[k] = { chave: k, skills: [], casa: !m }; grupos.push(mapa[k]); }
      mapa[k].skills.push(i);
    });
    grupos.forEach(function (gr) {
      gr.skills.sort(function (a, b) { return a.aberta && b.aberta ? Number(a.id.slice(1)) - Number(b.id.slice(1)) : 0; });
      gr.est = gr.casa ? -1 : numeroEstrelas(gr.skills[0]);
      gr.card = cartaoRepo(gr);
    });

    var barra = el('div', 'filtros'); barra.setAttribute('role', 'group'); barra.setAttribute('aria-label', 'Filtros');
    function seletor(cls, rotulo, opcoes, chave) {
      var lb = el('label', 'filtro'); lb.appendChild(el('span', '', rotulo));
      var se = el('select', cls);
      opcoes.forEach(function (o) { var op = el('option', '', o[1]); op.value = o[0]; se.appendChild(op); });
      se.value = f[chave] || opcoes[0][0]; se.addEventListener('change', function () { f[chave] = se.value; montar(); });
      lb.appendChild(se); barra.appendChild(lb);
    }
    var temas = [];
    menu.itens.forEach(function (i) { if (temas.indexOf(i.categoria) < 0) temas.push(i.categoria); });
    seletor('filtro-tema', 'Tema', [['', 'Todos os temas']].concat(temas.map(function (t) { return [t, t]; })), 'categoria');
    seletor('filtro-ordem', 'Ordenar', [['mais', 'Mais estrelas'], ['menos', 'Menos estrelas']], 'ordem');
    s.appendChild(barra);

    var grade = el('div', 'itens skills-lista'); s.appendChild(grade);
    var vazio = el('p', 'vazio', 'Nenhuma skill com esse filtro.'); vazio.hidden = true; s.appendChild(vazio);
    function montar() {
      var t2 = estado.busca.trim().toLowerCase(), total = 0;
      var dir = f.ordem === 'menos' ? 1 : -1;
      grupos.slice().sort(function (a, b) {
        if (a.casa || b.casa) return (a.casa ? 1 : 0) - (b.casa ? 1 : 0); // as da casa sempre no fim
        return dir * (a.est - b.est);
      }).forEach(function (gr) {
        var cabOk = !t2 || gr.card.texto.indexOf(t2) >= 0, n = 0;
        gr.card.linhas.forEach(function (l) {
          var ok = (!f.categoria || l.i.categoria === f.categoria) && (cabOk || l.texto.indexOf(t2) >= 0);
          l.li.hidden = !ok; if (ok) n++;
        });
        gr.card.b.hidden = n === 0; total += n;
        grade.appendChild(gr.card.b);
      });
      vazio.hidden = total > 0;
    }
    inp.addEventListener('input', montar);
    montar();
    return s;
  }

  function cartaoRepo(gr) {
    var c = el('article', 'item skill repo-card');
    var tx = el('div', 'item-txt');
    var topo = el('div', 'skill-topo');
    var esq = el('div', 'skill-esq'); topo.appendChild(esq);
    var prim = gr.skills[0];
    if (gr.casa) {
      esq.appendChild(el('h2', 'item-tit repo-nome', 'Feitas pela encaixou'));
    } else {
      esq.appendChild(el('h2', 'item-tit repo-nome skill-nome', gr.chave));
      var caixa = el('span', 'skill-est-caixa'); esq.appendChild(caixa);
      caixa.appendChild(el('span', 'skill-estrelas', '★ ' + prim.estrelas));
      var DICA = 'Estrelas do repositório inteiro, em 16/12/2026.';
      var inf = el('button', 'skill-info', 'i'); inf.type = 'button'; inf.setAttribute('aria-label', DICA);
      caixa.appendChild(inf);
      var dica = el('span', 'skill-dica', DICA); dica.setAttribute('aria-hidden', 'true'); caixa.appendChild(dica);
      var gh = novaAba(el('a', 'skill-gh repo-gh')); gh.href = 'https://github.com/' + gr.chave;
      gh.title = 'Abrir o repositório ' + gr.chave + ' no GitHub'; gh.setAttribute('aria-label', 'Acessar o repositório ' + gr.chave + ' no GitHub');
      gh.appendChild(iconeGitHub()); gh.appendChild(el('span', '', 'Acessar repositório')); topo.appendChild(gh);
    }
    tx.appendChild(topo);
    var rod = el('div', 'skill-rod');
    if (!gr.casa) { var por = el('span', 'skill-por', 'por '); var cr = novaAba(el('a', 'skill-criador', prim.criador)); cr.href = prim.perfil; por.appendChild(cr); rod.appendChild(por); }
    rod.appendChild(el('span', '', gr.skills.length === 1 ? '1 skill' : gr.skills.length + ' skills'));
    tx.appendChild(rod);
    var ul = el('ul', 'repo-skills');
    var linhas = gr.skills.map(function (i) {
      var li = el('li');
      var bt = el('button', 'repo-skill'); bt.type = 'button';
      var det = el('div', 'repo-detalhe'); det.id = 'det-' + i.id;
      bt.setAttribute('aria-controls', det.id);
      bt.appendChild(el(i.aberta ? 'code' : 'span', '', i.aberta ? i.nome : i.titulo));
      var seta = el('span', 'repo-seta', '›'); seta.setAttribute('aria-hidden', 'true'); bt.appendChild(seta);
      if (i.aberta) {
        det.appendChild(el('p', '', i.descricao));
        var lin = el('div', 'repo-det-rod');
        lin.appendChild(el('span', 'skill-chip', i.categoria));
        var ac = novaAba(el('a', 'skill-gh')); ac.href = i.link;
        ac.title = 'Abrir ' + i.nome + ' no GitHub'; ac.setAttribute('aria-label', 'Acessar a skill ' + i.nome + ' no GitHub');
        ac.appendChild(iconeGitHub()); ac.appendChild(el('span', '', 'Acessar'));
        lin.appendChild(botaoSalvar('skill:' + i.link, i.nome, aoMudarSalvo)); lin.appendChild(ac);
        det.appendChild(lin);
      } else {
        det.appendChild(el('code', 'skill-real', i.meta));
        det.appendChild(el('p', '', i.resumo));
        var pe = novaAba(el('a', 'skill-link pedir', 'Pedir esta skill pelo WhatsApp ↗'));
        pe.href = WHATS + '?text=' + encodeURIComponent('Oi! Sou da comunidade encaixou.ia e quero a skill "' + i.titulo + '" (' + i.meta + ').');
        det.appendChild(pe);
      }
      function aplicar() { var ab = !!estado.skillsAbertas[i.id]; bt.setAttribute('aria-expanded', ab ? 'true' : 'false'); det.hidden = !ab; }
      bt.addEventListener('click', function () { estado.skillsAbertas[i.id] = !estado.skillsAbertas[i.id]; aplicar(); });
      aplicar();
      li.appendChild(bt); li.appendChild(det); ul.appendChild(li);
      var texto = (i.aberta ? i.nome + ' ' + i.descricao + ' ' + i.categoria : i.titulo + ' ' + i.resumo + ' ' + i.meta + ' ' + i.categoria).toLowerCase();
      return { li: li, i: i, texto: texto };
    });
    tx.appendChild(ul);
    c.appendChild(tx);
    return { b: c, linhas: linhas, texto: (gr.casa ? 'feitas pela encaixou' : gr.chave + ' ' + prim.criador).toLowerCase() };
  }

  // Na página Salvos, tirar um item redesenha a lista; nas outras, só o botão muda
  function aoMudarSalvo() { if (estado.secao === 'inicio' && estado.menu === 'sv') desenhar(); }

  // índice único para a busca geral e para Salvos
  function indice() {
    var sec = DADOS.filter(function (x) { return x.id === 'skills'; })[0];
    var out = [];
    sec.menus.forEach(function (m) {
      m.itens.forEach(function (i) {
        if (m.id === 'nv') out.push({ menu: m, i: i, chave: 'nov:' + i.link, tit: i.titulo, sub: i.categoria, texto: (i.titulo + ' ' + i.aconteceu + ' ' + i.ganho + ' ' + i.fonte).toLowerCase() });
        else if (m.id === 'fb') out.push({ menu: m, i: i, chave: 'ferr:' + i.link, tit: i.nome, sub: i.categoria + ' · ' + i.selo, texto: (i.nome + ' ' + i.descricao + ' ' + i.categoria).toLowerCase() });
        else if (i.aberta) out.push({ menu: m, i: i, chave: 'skill:' + i.link, tit: i.nome, sub: (/github\.com\/([^/]+\/[^/#?]+)/.exec(i.link) || [, ''])[1], texto: (i.nome + ' ' + i.descricao + ' ' + i.categoria + ' ' + i.criador).toLowerCase() });
      });
    });
    return out;
  }
  var GRUPO = { nv: 'Novidades descomplicadas', sk: 'Skills', fb: 'Ferramentas de bastidores' };

  var PASSOS = [
    { id: 'novidade', tit: 'Leia a novidade do dia', txt: 'O que mudou em tecnologia e IA, traduzido para o dia a dia do pequeno negócio, com custo e como ter acesso.', ir: 'nv', botao: 'Abrir as novidades' },
    { id: 'skill', tit: 'Escolha uma skill', txt: 'Um pacote de instruções que ensina o seu agente de IA a fazer uma tarefa do jeito certo. Comece pelo seu problema.', ir: 'sk', botao: 'Ver as skills' },
    { id: 'ferramenta', tit: 'Conheça uma ferramenta de bastidores', txt: 'Programas que fazem o agente trabalhar melhor e o negócio rodar, cada um com selo de preço honesto.', ir: 'fb', botao: 'Ver as ferramentas' },
    { id: 'projeto', tit: 'Mostre o que você criou', txt: 'Mande o seu projeto pelo WhatsApp: o que deu certo e onde travou. Os melhores aprendizados viram conteúdo aqui.', zap: 'Oi! Sou da comunidade encaixou.ia e quero mostrar o que eu criei:', botao: 'Mandar pelo WhatsApp' }
  ];

  function paginaComece(s) {
    s.appendChild(el('p', 'breve-intro', 'A comunidade é aberta e gratuita, para estudar e compartilhar como usar IA e tecnologia no seu negócio. Quatro passos para começar; o progresso fica guardado neste aparelho.'));
    // busca geral
    var bl = el('label', 'busca busca-g'); bl.appendChild(ico('M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-4-4'));
    var inp = el('input', 'busca-geral'); inp.type = 'search'; inp.placeholder = 'Buscar em novidades, skills e ferramentas'; inp.setAttribute('aria-label', 'Buscar em toda a comunidade'); inp.setAttribute('data-foco', 'busca-geral');
    inp.value = estado.buscaGeral || '';
    bl.appendChild(inp); s.appendChild(bl);
    var res = el('div', 'busca-res-lista'); res.setAttribute('aria-live', 'polite'); s.appendChild(res);
    var corpo = el('div', 'comece'); s.appendChild(corpo);
    var idx = null;
    function buscar() {
      var t = inp.value.trim().toLowerCase(); estado.buscaGeral = inp.value;
      res.textContent = ''; corpo.hidden = !!t;
      if (!t) return;
      idx = idx || indice();
      var achados = idx.filter(function (x) { return x.texto.indexOf(t) >= 0 || x.tit.toLowerCase().indexOf(t) >= 0; });
      if (!achados.length) { res.appendChild(el('p', 'vazio', 'Nada encontrado para "' + inp.value.trim() + '". Tente outra palavra, como "vídeo", "planilha" ou "WhatsApp".')); return; }
      ['nv', 'sk', 'fb'].forEach(function (mid) {
        var g = achados.filter(function (x) { return x.menu.id === mid; });
        if (!g.length) return;
        var box = el('section', 'busca-grupo');
        box.appendChild(el('h2', '', GRUPO[mid] + ' · ' + g.length));
        g.slice(0, 5).forEach(function (x) {
          var b = el('button', 'busca-res'); b.type = 'button';
          b.appendChild(el('strong', '', x.tit)); b.appendChild(el('small', '', x.sub));
          b.addEventListener('click', function () { set({ secao: 'skills', menu: mid, item: '', busca: inp.value.trim(), listaAberta: true }); });
          box.appendChild(b);
        });
        if (g.length > 5) {
          var mais = el('button', 'btn-mais', 'Ver os ' + g.length + ' resultados em ' + GRUPO[mid] + ' →'); mais.type = 'button';
          mais.addEventListener('click', function () { set({ secao: 'skills', menu: mid, item: '', busca: inp.value.trim(), listaAberta: true }); });
          box.appendChild(mais);
        }
        res.appendChild(box);
      });
    }
    inp.addEventListener('input', buscar);

    // continuar de onde parou
    var ult = lerLocal(ULTIMO_K, null);
    if (ult && ult.menu) {
      var c = el('div', 'continuar');
      var tx = el('div'); tx.appendChild(el('small', '', 'Continuar de onde parou')); tx.appendChild(el('strong', '', ult.nome)); c.appendChild(tx);
      var vb = el('button', 'bt p', 'Voltar para lá'); vb.type = 'button';
      vb.addEventListener('click', function () { set({ secao: ult.secao, menu: ult.menu, item: '', listaAberta: true, busca: '' }); });
      c.appendChild(vb); corpo.appendChild(c);
    }

    // trilha
    var feitos = lerLocal(TRILHA_K, {});
    var n = PASSOS.filter(function (p) { return feitos[p.id]; }).length;
    var prog = el('div', 'trilha-prog');
    prog.appendChild(el('span', '', n + ' de ' + PASSOS.length + ' passos feitos'));
    var barra = el('div', 'trilha-barra'); barra.setAttribute('role', 'progressbar'); barra.setAttribute('aria-valuemin', '0'); barra.setAttribute('aria-valuemax', String(PASSOS.length)); barra.setAttribute('aria-valuenow', String(n)); barra.setAttribute('aria-label', 'Progresso dos primeiros passos');
    var fill = el('i'); fill.style.width = (100 * n / PASSOS.length) + '%'; barra.appendChild(fill); prog.appendChild(barra);
    corpo.appendChild(prog);
    var ol = el('ol', 'trilha');
    PASSOS.forEach(function (p, k) {
      var feito = !!feitos[p.id];
      var li = el('li', 'trilha-passo'); li.setAttribute('data-feito', feito ? 'sim' : 'nao');
      var mk = el('button', 'trilha-marca'); mk.type = 'button'; mk.setAttribute('aria-pressed', feito ? 'true' : 'false');
      mk.setAttribute('aria-label', (feito ? 'Desmarcar: ' : 'Marcar como feito: ') + p.tit);
      mk.appendChild(el('span', '', feito ? '✓' : String(k + 1)));
      mk.addEventListener('click', function () { marcarPasso(p.id, !feito); desenhar(); });
      li.appendChild(mk);
      var tx2 = el('div', 'trilha-tx'); tx2.appendChild(el('h2', '', p.tit)); tx2.appendChild(el('p', '', p.txt));
      var ir;
      if (p.zap) { ir = novaAba(el('a', 'trilha-ir bt', p.botao + ' ↗')); ir.href = WHATS + '?text=' + encodeURIComponent(p.zap); ir.addEventListener('click', function () { marcarPasso(p.id); setTimeout(desenhar, 0); }); }
      else { ir = el('button', 'trilha-ir bt', p.botao + ' →'); ir.type = 'button'; ir.addEventListener('click', function () { set({ secao: 'skills', menu: p.ir, item: '', listaAberta: true, busca: '' }); }); }
      tx2.appendChild(ir); li.appendChild(tx2); ol.appendChild(li);
    });
    corpo.appendChild(ol);

    // convite discreto para contratar
    var cv = el('p', 'comece-negocio');
    cv.appendChild(document.createTextNode('Prefere que alguém construa para você? '));
    var la = el('a', '', 'Conheça o sob medida da encaixou.ia →'); la.href = '../'; cv.appendChild(la);
    corpo.appendChild(cv);
    if (inp.value) buscar();
    return s;
  }

  function paginaSalvos(s) {
    var chaves = lerLocal(SALVOS_K, []);
    s.appendChild(el('p', 'breve-intro', 'Novidades, skills e ferramentas que você marcou com a estrela. Ficam guardadas neste aparelho.'));
    if (!chaves.length) {
      var v = el('div', 'vazio-caixa');
      v.appendChild(el('strong', '', 'Nada salvo ainda'));
      v.appendChild(el('p', '', 'Toque na estrela de qualquer novidade, skill ou ferramenta para guardar aqui e achar depois.'));
      var b = el('button', 'bt p', 'Ver as novidades →'); b.type = 'button';
      b.addEventListener('click', function () { set({ secao: 'skills', menu: 'nv', item: '', listaAberta: true, busca: '' }); });
      v.appendChild(b); s.appendChild(v);
      return s;
    }
    var mapa = {}; indice().forEach(function (x) { mapa[x.chave] = x; });
    var grade = el('div', 'itens skills-lista'); s.appendChild(grade);
    var sumiram = 0;
    chaves.forEach(function (k) {
      var x = mapa[k];
      if (!x) { sumiram++; return; }
      if (x.menu.id === 'nv') grade.appendChild(cartaoNovidade(x.i).b);
      else if (x.menu.id === 'fb') grade.appendChild(cartaoFerramenta(x.i).b);
      else {
        var c = el('div', 'item skill salvo-skill');
        var tx = el('div', 'item-txt');
        var topo = el('div', 'skill-topo');
        var esq = el('div', 'skill-esq'); esq.appendChild(el('code', 'item-tit skill-nome', x.i.nome)); esq.appendChild(el('span', 'skill-chip', x.sub)); topo.appendChild(esq);
        topo.appendChild(botaoSalvar(k, x.i.nome, aoMudarSalvo));
        var ac = novaAba(el('a', 'skill-gh')); ac.href = x.i.link; ac.setAttribute('aria-label', 'Acessar a skill ' + x.i.nome + ' no GitHub'); ac.appendChild(iconeGitHub()); ac.appendChild(el('span', '', 'Acessar')); topo.appendChild(ac);
        tx.appendChild(topo); tx.appendChild(el('span', 'item-res', x.i.descricao)); c.appendChild(tx); grade.appendChild(c);
      }
    });
    if (sumiram) s.appendChild(el('p', 'ferr-aviso', sumiram === 1 ? '1 item salvo saiu da comunidade e não aparece mais.' : sumiram + ' itens salvos saíram da comunidade e não aparecem mais.'));
    return s;
  }

  // Card de ferramenta de bastidores: nome, selo de preço, descrição, categoria, nota de preço e site oficial
  var SELO = { 'Grátis': 'gratis', 'Freemium': 'freemium', 'Pago': 'pago' };
  function cartaoFerramenta(i) {
    var c = el('div', 'item skill ferr');
    var tx = el('div', 'item-txt');
    var topo = el('div', 'skill-topo');
    var esq = el('div', 'skill-esq'); topo.appendChild(esq);
    esq.appendChild(el('span', 'item-tit ferr-nome', i.nome));
    esq.appendChild(el('span', 'ferr-selo ' + (SELO[i.selo] || ''), i.selo));
    var a = novaAba(el('a', 'ferr-link', 'Site oficial ↗')); a.href = i.link; a.setAttribute('aria-label', 'Site oficial de ' + i.nome + ' (abre em nova aba)');
    topo.appendChild(botaoSalvar('ferr:' + i.link, i.nome, aoMudarSalvo));
    topo.appendChild(a);
    tx.appendChild(topo);
    tx.appendChild(el('span', 'item-res', i.descricao));
    var pr = el('p', 'ferr-preco'); pr.appendChild(el('strong', '', 'Preço: ')); pr.appendChild(document.createTextNode(i.preco)); tx.appendChild(pr);
    var rod = el('div', 'skill-rod'); rod.appendChild(el('span', 'skill-chip', i.categoria)); tx.appendChild(rod);
    c.appendChild(tx);
    return { b: c, texto: (i.nome + ' ' + i.descricao + ' ' + i.categoria + ' ' + i.selo + ' ' + i.preco).toLowerCase() };
  }

  // Card de novidade: título, o que aconteceu, ganho real, custo, como ter acesso, data, fonte e link em nova aba
  function cartaoNovidade(i) {
    var c = el('article', 'item skill nov-card');
    var tx = el('div', 'item-txt');
    var p = i.data.split('-');
    var topo = el('div', 'skill-topo');
    var dt = el('time', 'nov-data', p[2] + '/' + p[1] + '/' + p[0]); dt.dateTime = i.data; topo.appendChild(dt);
    var a = novaAba(el('a', 'ferr-link nov-link', 'Abrir fonte ↗')); a.href = i.link; a.setAttribute('aria-label', 'Abrir a fonte de: ' + i.titulo + ' (abre em nova aba)');
    topo.appendChild(botaoSalvar('nov:' + i.link, i.titulo, aoMudarSalvo));
    topo.appendChild(a);
    tx.appendChild(topo);
    tx.appendChild(el('h2', 'item-tit nov-tit', i.titulo));
    function bloco(rot, txt, cls) { var d = el('div', 'nov-bloco' + (cls ? ' ' + cls : '')); d.appendChild(el('strong', '', rot)); d.appendChild(el('p', '', txt)); tx.appendChild(d); return d; }
    bloco('O que aconteceu', i.aconteceu);
    bloco('Ganho real no dia a dia', i.ganho, 'nov-ganho');
    var cu = bloco('Custo previsto', i.custo);
    if (/confirmar/i.test(i.custo)) cu.appendChild(el('span', 'nov-confirmar', 'ⓘ Parte do custo ainda a confirmar na página oficial.'));
    bloco('Como ter acesso já', i.acesso);
    tx.appendChild(el('p', 'nov-fonte', 'Fonte: ' + i.fonte));
    c.appendChild(tx);
    return { b: c, texto: (i.titulo + ' ' + i.aconteceu + ' ' + i.ganho + ' ' + i.custo + ' ' + i.acesso + ' ' + i.fonte).toLowerCase() };
  }

  // ícone oficial do GitHub (Octicons mark-github, licença MIT)
  var GH = 'M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z';
  function iconeGitHub() {
    var sv = document.createElementNS(SVG, 'svg');
    sv.setAttribute('viewBox', '0 0 16 16'); sv.setAttribute('class', 'gh'); sv.setAttribute('aria-hidden', 'true');
    var pa = document.createElementNS(SVG, 'path'); pa.setAttribute('d', GH); sv.appendChild(pa);
    return sv;
  }
  function novaAba(a) { a.target = '_blank'; a.rel = 'noopener noreferrer'; return a; }

  // Guia curto no topo da página de skills, para quem está começando
  function guiaSkills() {
    var g = el('section', 'skill-guia'); g.setAttribute('aria-labelledby', 'guia-skill');
    var h = el('h2', '', 'Como usar uma skill?'); h.id = 'guia-skill'; g.appendChild(h);
    g.appendChild(el('p', 'skill-guia-intro', 'Skill é um pacote de instruções que ensina o seu agente de IA a fazer uma tarefa do jeito certo. Seis passos para aproveitar bem:'));
    var ol = el('ol');
    [
      ['Escolha pelo problema.', 'Pense no que você quer resolver e procure pela categoria ou pela busca.'],
      ['Leia antes de instalar.', 'Abra no GitHub pelo ícone e leia o arquivo SKILL.md. A skill é uma instrução para o agente, então confira o que ela manda fazer.'],
      ['Instale.', 'Copie a pasta da skill para a pasta de skills do seu agente (por exemplo, .claude/skills) ou siga o README do repositório.'],
      ['Peça normalmente.', 'Descreva a tarefa como sempre: o agente reconhece quando a skill serve. Se preferir, chame a skill pelo nome.'],
      ['Revise antes de usar.', 'Confira o resultado antes de publicar ou enviar, principalmente números, citações e qualquer ação fora do seu computador.'],
      ['Proteja seus dados.', 'Nunca cole senhas ou chaves numa skill e desconfie de skill que peça para baixar e rodar código sem explicar por quê.']
    ].forEach(function (p) { var li = el('li'); li.appendChild(el('strong', '', p[0])); li.appendChild(document.createTextNode(' ' + p[1])); ol.appendChild(li); });
    g.appendChild(ol);
    return g;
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
  // volta para a mesma altura da tela depois de recarregar
  var salva = lerRolagens()[location.search || '?'];
  if (salva > 0) requestAnimationFrame(function () { window.scrollTo(0, salva); });
})();
