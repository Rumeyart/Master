/* encaixou.ia: espaço da comunidade. Só conteúdo real (dados.js). Contas e Salvos por pessoa: conta.js (Supabase).
   Endereço aceita: ?secao=skills&menu=nv&categoria=...&selo=...&ordem=...&busca=...&tema=claro (sem secao: Explorar).
   O endereço guarda a tela, o filtro e a busca: recarregar, puxar para atualizar ou voltar pelo navegador mantém o lugar.
   Último lugar visitado fica neste navegador; os Salvos também, e com conta vão para a conta. */
(function () {
  'use strict';
  var C = window.COMUNIDADE, P = C.P, DADOS = C.DADOS;
  var raiz = document.getElementById('app');
  var q = new URLSearchParams(location.search);

  var estado = {
    secao: q.get('secao') || 'inicio',
    menu: q.get('menu') || null,
    item: q.get('abrir') || '',
    listaAberta: true,
    tema: q.get('tema') === 'claro' ? 'claro' : 'escuro',
    acessos: {},
    busca: q.get('busca') || '',
    buscaGeral: '',
    filtros: {}
  };
  // filtros vindos do endereço valem para o menu aberto (o padrão da seção skills é "Todas as skills")
  (function () {
    var f = {}, tem = false;
    ['categoria', 'selo', 'ordem'].forEach(function (k) { if (q.get(k)) { f[k] = q.get(k); tem = true; } });
    if (tem) estado.filtros[estado.menu || (estado.secao === 'skills' ? 'sk' : 'ca')] = f;
  })();
  var ORDEM_PADRAO = { sk: 'mais' };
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
    estado.atual = [secao, menu, item];
    var u = new URLSearchParams();
    if (secao.id !== 'inicio') u.set('secao', secao.id);
    if (secao.menus.length > 1 && menu.id !== secao.menus[0].id) u.set('menu', menu.id);
    if (item) u.set('abrir', item.id);
    var f = estado.filtros[menu.id] || {};
    if (f.categoria) u.set('categoria', f.categoria);
    if (f.selo) u.set('selo', f.selo);
    if (f.ordem && f.ordem !== (ORDEM_PADRAO[menu.id] || 'categoria')) u.set('ordem', f.ordem);
    if (estado.busca.trim() && secao.id !== 'inicio') u.set('busca', estado.busca);
    if (estado.tema === 'claro') u.set('tema', 'claro');
    var novo = location.pathname + (u.toString() ? '?' + u.toString() : '') + location.hash;
    try { if (novo !== location.pathname + location.search + location.hash) history.replaceState(null, '', novo); } catch (e) { /* prévia sem histórico */ }
  }
  // filtro ou busca mudou sem redesenhar a tela: só atualiza o endereço
  function gravarAtual() { if (estado.atual) gravarEndereco(estado.atual[0], estado.atual[1], estado.atual[2]); }
  // memória local: favoritos e onde a pessoa parou (nada sai do navegador)
  function lerLocal(k, padrao) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? padrao : v; } catch (e) { return padrao; } }
  function gravarLocal(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sem armazenamento: segue sem lembrar */ } }
  var SALVOS_K = 'encaixou-salvos';
  // a trilha de passos saiu (17/12/2026): apaga o progresso antigo guardado neste aparelho
  try { localStorage.removeItem('encaixou-trilha'); } catch (e) { /* sem armazenamento */ }
  function salvo(chave) { return lerLocal(SALVOS_K, []).indexOf(chave) >= 0; }
  function alternarSalvo(chave) {
    var l = lerLocal(SALVOS_K, []), i = l.indexOf(chave);
    if (i >= 0) l.splice(i, 1); else l.unshift(chave);
    gravarLocal(SALVOS_K, l); salvoMudou(chave, i < 0); return i < 0;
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
    gravarEndereco(secao, menu, item);
    raiz.appendChild(colunaMenus(secao, menu));
    if (listaVisivel) raiz.appendChild(colunaLista(secao, menu, item));
    if (item) raiz.appendChild(colunaDetalhe(secao, menu, item));
    var lista = raiz.querySelector('.lista');
    if (lista) lista.id = 'lista';
    if (foco) { var f = raiz.querySelector('[data-foco="' + foco + '"]'); if (f) f.focus(); }
  }

  // Um menu só: todos os destinos no mesmo nível, com nome (o ícone acompanha, nunca substitui).
  var DESTINOS = [['inicio', 'ca'], ['skills', 'nv'], ['skills', 'sk'], ['skills', 'fb'], ['skills', 'gm'], ['inicio', 'sv']];
  function acharDestino(sid, mid) {
    var sec = DADOS.filter(function (x) { return x.id === sid; })[0];
    return { secao: sec, menu: sec.menus.filter(function (m) { return m.id === mid; })[0] };
  }
  function irPara(sid, mid, busca) { set({ secao: sid, menu: mid, item: '', listaAberta: true, busca: busca || '' }); }

  function colunaMenus(secao, menu) {
    var n = el('nav', 'menus'); n.setAttribute('aria-label', 'Comunidade');
    var m = el('a', 'menus-marca'); m.href = '../'; m.setAttribute('aria-label', 'encaixou.ia, página inicial');
    var im = el('img'); im.src = '../assets/img/encaixou-icone-128.png?v=20261218a'; im.alt = ''; im.width = 32; im.height = 32; m.appendChild(im);
    var mt = el('span', 'menus-marca-tx'); mt.appendChild(el('strong', '', NOME)); mt.appendChild(el('small', '', 'encaixou.ia')); m.appendChild(mt);
    n.appendChild(m);
    var lista = el('div', 'menus-lista');
    DESTINOS.forEach(function (d) {
      var x = acharDestino(d[0], d[1]);
      var b = el('button', 'menu-b'); b.type = 'button';
      if (x.secao.id === secao.id && x.menu.id === menu.id) b.setAttribute('aria-current', 'page');
      var i = el('span', 'menu-i'); i.appendChild(ico(x.menu.d)); b.appendChild(i);
      b.appendChild(el('span', 'menu-t', x.menu.nome));
      if (x.menu.id === 'sv') { var ns = lerLocal(SALVOS_K, []).length; if (ns) { var qd = el('span', 'qtd', String(ns)); qd.setAttribute('aria-label', ns === 1 ? '1 salvo' : ns + ' salvos'); b.appendChild(qd); } }
      b.addEventListener('click', function () { irPara(d[0], d[1]); });
      lista.appendChild(b);
    });
    n.appendChild(lista);
    var pl = el('div', 'plano');
    pl.appendChild(el('strong', '', 'Me pague um café ☕'));
    pl.appendChild(el('small', '', 'Uma ajuda de custo para continuar produzindo conteúdo e manter a comunidade no ar.'));
    var ap = el('button', 'bt p', 'Seja um apoiador'); ap.type = 'button'; ap.setAttribute('data-foco', 'apoiar');
    ap.addEventListener('click', abrirApoio);
    pl.appendChild(ap);
    n.appendChild(pl);
    var pv = el('a', 'porta-volta'); pv.href = '../';
    pv.appendChild(el('small', '', 'Quer isso feito para o seu negócio?'));
    pv.appendChild(el('strong', '', 'Para meu negócio →'));
    n.appendChild(pv);
    var rod = el('div', 'menus-rod');
    if (AUTH.usuario) rod.appendChild(perfil());
    else if (AUTH.indisponivel) rod.appendChild(el('p', 'login-aviso', 'Contas fora do ar agora. A comunidade segue aberta, e os Salvos ficam neste aparelho.'));
    else {
      var en = el('div', 'entrar-caixa');
      var eb = el('button', 'bt entrar-b', 'Entrar ou criar conta'); eb.type = 'button'; eb.addEventListener('click', abrirEntrada); en.appendChild(eb);
      en.appendChild(el('small', '', 'Com conta, os seus Salvos vão junto para qualquer aparelho.'));
      rod.appendChild(en);
    }
    var claro = estado.tema === 'claro';
    var tb = el('button', 'tema-b'); tb.type = 'button'; tb.setAttribute('data-foco', 'tema');
    tb.appendChild(ico(claro ? P.moon : P.sun)); tb.appendChild(el('span', '', claro ? 'Tema escuro' : 'Tema claro'));
    tb.setAttribute('aria-label', claro ? 'Trocar para o tema escuro' : 'Trocar para o tema claro');
    tb.addEventListener('click', function () { set({ tema: claro ? 'escuro' : 'claro' }); });
    rod.appendChild(tb);
    n.appendChild(rod);
    return n;
  }

  function colunaLista(secao, menu, item) {
    var s = el('section', 'lista' + (item ? ' com-detalhe' : '')); s.setAttribute('aria-label', menu.nome);
    var cab = el('div', 'lista-cab');
    var t = el('span', 'tipo'); t.style.color = 'var(--app-laranja-texto)'; t.appendChild(ico(menu.d)); cab.appendChild(t);
    var tit = el('div', 'lista-tit');
    if (menu.id === 'ca') { // topo do Explorar: o nome da comunidade, recolhido num cabeçalho
      cab.classList.add('apresentacao');
      var hn = el('h1', 'apresentacao-nome'); hn.appendChild(document.createTextNode('Comunidade ')); hn.appendChild(el('span', 'sinal', 'Encaixada')); tit.appendChild(hn);
      tit.appendChild(el('p', 'apresentacao-linha', (AUTH.usuario ? 'Que bom te ver, ' + AUTH.usuario.nome.split(' ')[0] + '. ' : '') + LINHA));
    } else tit.appendChild(el('h1', '', menu.nome));
    var nSalvos = lerLocal(SALVOS_K, []).length;
    var NOME_QTD = { nv: ['novidade', 'novidades'], sk: ['skill', 'skills'], fb: ['ferramenta', 'ferramentas'] }[menu.id] || ['item', 'itens'];
    if (menu.id === 'gm') { NOME_QTD = ['ideia', 'ideias']; menu = Object.assign({}, menu, { itens: C.GRATUITO || [] }); }
    var sub = menu.id === 'ca' ? 'escolha por onde quer ir' : menu.id === 'sv' ? (nSalvos === 1 ? '1 salvo' : nSalvos + ' salvos') : menu.itens.length === 1 ? '1 ' + NOME_QTD[0] : menu.itens.length + ' ' + NOME_QTD[1];
    tit.appendChild(el('span', '', (menu.id === 'ca' ? 'Explorar' : NOME) + ' · ' + sub));
    cab.appendChild(tit);
    if (item) cab.appendChild(botaoIcone('M15 5l-7 7 7 7', 'Minimizar lista', 'p', function () { set({ listaAberta: false }); }));
    s.appendChild(cab);
    if (AUTH.recado) { var rc = el('p', 'conta-recado', AUTH.recado); rc.setAttribute('role', 'status'); AUTH.recado = ''; s.appendChild(rc); }

    var bl = el('label', 'busca'); bl.appendChild(ico('M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-4-4'));
    var inp = el('input'); inp.type = 'search'; inp.value = estado.busca; inp.placeholder = 'Buscar em ' + menu.nome; inp.setAttribute('aria-label', 'Buscar nesta lista'); inp.setAttribute('data-foco', 'busca');
    inp.addEventListener('input', function () { estado.busca = inp.value; gravarAtual(); if (cards) filtrar(); });
    bl.appendChild(inp);
    if (secao.id === 'inicio') return menu.id === 'sv' ? paginaSalvos(s) : paginaExplorar(s);
    if (secao.id === 'skills') {
      if (menu.id === 'gm') return paginaGratuito(s);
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
          cartao: cartaoNovidade, vazio: 'Nenhuma novidade com esse filtro.', classe: 'nov-lista',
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
    var f = estado.filtros[menu.id] = estado.filtros[menu.id] || {};
    if (!f.ordem) f.ordem = 'categoria';
    var barra = el('div', 'filtros'); barra.setAttribute('role', 'group'); barra.setAttribute('aria-label', 'Filtros');
    function seletor(cls, rotulo, opcoes, chave) {
      var lb = el('label', 'filtro'); lb.appendChild(el('span', '', rotulo));
      var se = el('select', cls);
      opcoes.forEach(function (o) { var op = el('option', '', o[1]); op.value = o[0]; se.appendChild(op); });
      se.value = f[chave] || opcoes[0][0]; se.addEventListener('change', function () { f[chave] = se.value; gravarAtual(); montar(); });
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

    var grade = el('div', 'itens skills-lista' + (cfg.classe ? ' ' + cfg.classe : '')); s.appendChild(grade);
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
      se.value = f[chave] || opcoes[0][0]; se.addEventListener('change', function () { f[chave] = se.value; gravarAtual(); montar(); });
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

  // Explorar: mapa da comunidade. Cada destino é uma escolha, em qualquer ordem, com uma frase do que tem lá.
  // Sem passos, sem progresso cobrado: a sugestão de começo é só um convite.
  function paginaExplorar(s) {
    s.appendChild(el('p', 'breve-intro', 'A comunidade é gratuita, para estudar e compartilhar como usar IA e tecnologia no seu negócio. Explore na ordem que quiser e volte quando der.'));
    // busca geral
    var bl = el('label', 'busca busca-g'); bl.appendChild(ico('M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-4-4'));
    var inp = el('input', 'busca-geral'); inp.type = 'search'; inp.placeholder = 'Buscar em novidades, skills e ferramentas'; inp.setAttribute('aria-label', 'Buscar em toda a comunidade'); inp.setAttribute('data-foco', 'busca-geral');
    inp.value = estado.buscaGeral || '';
    bl.appendChild(inp); s.appendChild(bl);
    var res = el('div', 'busca-res-lista'); res.setAttribute('aria-live', 'polite'); s.appendChild(res);
    var corpo = el('div', 'explorar-corpo'); s.appendChild(corpo);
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
          b.addEventListener('click', function () { irPara('skills', mid, inp.value.trim()); });
          box.appendChild(b);
        });
        if (g.length > 5) {
          var mais = el('button', 'btn-mais', 'Ver os ' + g.length + ' resultados em ' + GRUPO[mid] + ' →'); mais.type = 'button';
          mais.addEventListener('click', function () { irPara('skills', mid, inp.value.trim()); });
          box.appendChild(mais);
        }
        res.appendChild(box);
      });
    }
    inp.addEventListener('input', buscar);

    // convite (nunca obrigação): a novidade mais recente
    var nv = acharDestino('skills', 'nv').menu, primeira = nv.itens[0];
    if (primeira) {
      var cv = el('div', 'convite-dia');
      var ctx = el('div');
      ctx.appendChild(el('small', '', 'Se quiser, comece pela novidade do dia'));
      ctx.appendChild(el('strong', '', primeira.titulo));
      cv.appendChild(ctx);
      var lb = el('button', 'bt', 'Ler a novidade →'); lb.type = 'button';
      lb.addEventListener('click', function () { irPara('skills', 'nv'); });
      cv.appendChild(lb); corpo.appendChild(cv);
    }

    // mapa: os destinos como escolhas, com o que tem em cada um (números contados dos dados)
    var nSk = acharDestino('skills', 'sk').menu.itens.length, nFb = acharDestino('skills', 'fb').menu.itens.length, nSv = lerLocal(SALVOS_K, []).length;
    var mapa = el('div', 'explorar');
    [
      { ir: ['skills', 'nv'], tit: 'Novidades descomplicadas', tx: 'O que mudou em tecnologia e IA, traduzido para o dia a dia do pequeno negócio, com custo e como ter acesso já.', meta: nv.itens.length + ' novidades, as mais recentes no topo' },
      { ir: ['skills', 'sk'], tit: 'Todas as skills', tx: 'Pacotes de instruções que ensinam o seu agente de IA a fazer uma tarefa do jeito certo. Procure pelo seu problema.', meta: nSk + ' skills, por repositório' },
      { ir: ['skills', 'fb'], tit: 'Ferramentas de bastidores', tx: 'Programas que fazem o agente trabalhar melhor e o negócio rodar, cada um com selo de preço honesto.', meta: nFb + ' ferramentas, por categoria' },
      { ir: ['skills', 'gm'], tit: 'Gratuito para membros', tx: 'Três ideias gratuitas para quem faz parte, cada uma dizendo o que já dá para usar hoje. Sem data prometida.', meta: (C.GRATUITO || []).length + ' ideias' },
      { ir: ['inicio', 'sv'], tit: 'Salvos', tx: AUTH.usuario ? 'O que você marcou com a estrela para achar depois. Fica na sua conta, em qualquer aparelho.' : 'O que você marcou com a estrela para achar depois. Fica neste aparelho; com conta, vai junto para qualquer um.', meta: nSv === 1 ? '1 salvo' : nSv + ' salvos' },
      { apoio: true, tit: 'Seja um apoiador', tx: 'A comunidade é gratuita. Se ela te ajuda, um café ajuda a continuar produzindo conteúdo e manter tudo no ar.', meta: 'Pix, valor que você escolher' }
    ].forEach(function (x) {
      var d = x.ir ? acharDestino(x.ir[0], x.ir[1]).menu : null;
      var b = el('button', 'explorar-card' + (x.apoio ? ' apoio-card' : '')); b.type = 'button';
      var ic = el('span', 'explorar-i'); ic.appendChild(ico(d ? d.d : P.star)); b.appendChild(ic);
      var t = el('span', 'explorar-txt');
      t.appendChild(el('span', 'explorar-tit', x.tit));
      t.appendChild(el('span', 'explorar-tx', x.tx));
      t.appendChild(el('span', 'explorar-meta', x.meta));
      b.appendChild(t);
      b.appendChild(el('span', 'explorar-seta', '→'));
      b.addEventListener('click', x.apoio ? abrirApoio : function () { irPara(x.ir[0], x.ir[1]); });
      mapa.appendChild(b);
    });
    corpo.appendChild(mapa);

    // convite discreto para contratar
    var cn = el('p', 'comece-negocio');
    cn.appendChild(document.createTextNode('Prefere que alguém construa para você? '));
    var la = el('a', '', 'Conheça o sob medida da encaixou.ia →'); la.href = '../'; cn.appendChild(la);
    corpo.appendChild(cn);
    if (inp.value) buscar();
    return s;
  }

  function paginaSalvos(s) {
    var chaves = lerLocal(SALVOS_K, []);
    s.appendChild(el('p', 'breve-intro', AUTH.usuario && salvosNaConta ? 'Novidades, skills e ferramentas que você marcou com a estrela. Ficam na sua conta, em qualquer aparelho.' : 'Novidades, skills e ferramentas que você marcou com a estrela. Ficam guardadas neste aparelho.'));
    if (!chaves.length) {
      var v = el('div', 'vazio-caixa');
      v.appendChild(el('strong', '', 'Nada salvo ainda'));
      v.appendChild(el('p', '', 'Toque na estrela de qualquer novidade, skill ou ferramenta para guardar aqui e achar depois.'));
      var b = el('button', 'bt p', 'Ver as novidades →'); b.type = 'button';
      b.addEventListener('click', function () { irPara('skills', 'nv'); });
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

  // Gratuito para membros: as 3 ideias, com o selo do estado real, o que já existe hoje e o caminho até lá
  function paginaGratuito(s) {
    s.appendChild(el('p', 'breve-intro', 'Ideias gratuitas para quem faz parte da comunidade. Nenhuma tem data marcada: cada card diz o que já dá para usar hoje.'));
    var g = el('div', 'breve-lista'); s.appendChild(g);
    (C.GRATUITO || []).forEach(function (b) {
      var c = el('article', 'breve-card');
      c.appendChild(el('span', 'breve-selo', b.selo));
      c.appendChild(el('h2', '', b.titulo));
      b.paragrafos.forEach(function (t) { c.appendChild(el('p', '', t)); });
      if (b.passos) { var ol = el('ol'); b.passos.forEach(function (t) { ol.appendChild(el('li', '', t)); }); c.appendChild(ol); }
      var h = el('p', 'breve-hoje'); h.appendChild(el('strong', '', 'Hoje: ')); h.appendChild(document.createTextNode(b.hoje)); c.appendChild(h);
      if (b.ir) { var bi = el('button', 'bt breve-ir', b.ir.rotulo); bi.type = 'button'; bi.addEventListener('click', function () { irPara('skills', b.ir.menu); }); c.appendChild(bi); }
      if (b.link) { var a = el('a', 'bt breve-ir', b.link.rotulo); a.href = b.link.href; c.appendChild(a); }
      g.appendChild(c);
    });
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

  // Card de novidade em prévia: data, título, resumo de 1 a 2 linhas, selo de custo (quando o texto do custo
  // começa por Pago, Grátis ou Freemium), fonte e salvar. Cada assunto é um mini-card que amplia sobre a tela.
  var ASSUNTOS = [['aconteceu', 'O que aconteceu'], ['ganho', 'Ganho real no dia a dia'], ['custo', 'Custo previsto'], ['acesso', 'Como ter acesso já']];
  // primeira frase do "o que aconteceu" vira o resumo; o mini-card mostra o resto (o texto inteiro fica no ampliado)
  function partirResumo(t) {
    var m = /^(.{30,}?[.!?])\s+(?=["'(A-ZÁÉÍÓÚÂÊÔÃÕÇ0-9])/.exec(t);
    return m ? [m[1], t.slice(m[0].length)] : [t, t];
  }
  function cartaoNovidade(i) {
    var c = el('article', 'item skill nov-card');
    var tx = el('div', 'item-txt');
    var p = i.data.split('-');
    var topo = el('div', 'skill-topo');
    var dt = el('time', 'nov-data', p[2] + '/' + p[1] + '/' + p[0]); dt.dateTime = i.data; topo.appendChild(dt);
    var selo = /^(Pago|Grátis|Freemium)\b/.exec(i.custo);
    if (selo) topo.appendChild(el('span', 'ferr-selo nov-selo ' + (SELO[selo[1]] || ''), selo[1]));
    var a = novaAba(el('a', 'ferr-link nov-link', 'Abrir fonte ↗')); a.href = i.link; a.setAttribute('aria-label', 'Abrir a fonte de: ' + i.titulo + ' (abre em nova aba)');
    topo.appendChild(botaoSalvar('nov:' + i.link, i.titulo, aoMudarSalvo));
    topo.appendChild(a);
    tx.appendChild(topo);
    tx.appendChild(el('h2', 'item-tit nov-tit', i.titulo));
    var partes = partirResumo(i.aconteceu);
    tx.appendChild(el('p', 'nov-resumo', partes[0]));
    var grade = el('div', 'nov-minis');
    ASSUNTOS.forEach(function (as) {
      var b = el('button', 'nov-mini nov-mini-' + as[0]); b.type = 'button'; b.setAttribute('aria-haspopup', 'dialog');
      b.appendChild(el('span', 'nov-mini-rot', as[1]));
      b.appendChild(el('span', 'nov-mini-tx', as[0] === 'aconteceu' ? partes[1] : i[as[0]]));
      if (as[0] === 'custo' && /confirmar/i.test(i.custo)) b.appendChild(el('span', 'nov-confirmar', 'ⓘ Parte do custo ainda a confirmar na página oficial.'));
      var mais = el('span', 'nov-mini-mais'); mais.appendChild(ico('M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7')); mais.appendChild(el('span', '', 'Ampliar'));
      b.appendChild(mais);
      b.setAttribute('aria-label', as[1] + ': ampliar. ' + i.titulo);
      b.addEventListener('click', function (e) { e.stopPropagation(); ampliar(b, i, as); });
      grade.appendChild(b);
    });
    tx.appendChild(grade);
    tx.appendChild(el('p', 'nov-fonte', 'Fonte: ' + i.fonte));
    c.appendChild(tx);
    return { b: c, texto: (i.titulo + ' ' + i.aconteceu + ' ' + i.ganho + ' ' + i.custo + ' ' + i.acesso + ' ' + i.fonte).toLowerCase() };
  }

  // Mini-card ampliado: cresce a partir do lugar dele, com fundo escurecido. Fecha ao clicar fora, com Esc ou no X;
  // a lista fica intacta por baixo (mesma rolagem, filtro e busca) e o foco volta para o mini-card.
  var zoom = null;
  function semMovimento() { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
  function ampliar(origem, i, as) {
    if (zoom) return;
    var z = el('div', 'nov-zoom'); z.setAttribute('role', 'dialog'); z.setAttribute('aria-modal', 'true'); z.setAttribute('aria-labelledby', 'nov-zoom-t');
    var fundo = el('div', 'nov-zoom-fundo'); z.appendChild(fundo);
    var cx = el('div', 'nov-zoom-cx nov-zoom-' + as[0]);
    var cab = el('div', 'nov-zoom-cab');
    var h = el('h2', '', as[1]); h.id = 'nov-zoom-t'; cab.appendChild(h);
    var fx = botaoIcone('M6 6l12 12M18 6L6 18', 'Fechar', 'p nov-zoom-fechar', function () { fechar(); }); cab.appendChild(fx);
    cx.appendChild(cab);
    cx.appendChild(el('p', 'nov-zoom-de', i.titulo));
    cx.appendChild(el('p', 'nov-zoom-tx', i[as[0]]));
    if (as[0] === 'custo' && /confirmar/i.test(i.custo)) cx.appendChild(el('p', 'nov-zoom-nota', 'ⓘ Parte do custo ainda a confirmar na página oficial. Preços e condições podem mudar; confira antes de assinar.'));
    var rod = el('div', 'nov-zoom-rod');
    var p = i.data.split('-');
    rod.appendChild(el('span', 'nov-zoom-fonte', 'Fonte: ' + i.fonte + ' · ' + p[2] + '/' + p[1] + '/' + p[0]));
    var a = novaAba(el('a', 'bt p nov-zoom-link', (as[0] === 'acesso' ? 'Ir para a página oficial' : 'Abrir fonte') + ' ↗')); a.href = i.link;
    rod.appendChild(a);
    cx.appendChild(rod);
    z.appendChild(cx);
    document.body.appendChild(z);
    document.documentElement.classList.add('com-zoom');
    zoom = z;
    // cresce a partir do mini-card (FLIP); com movimento reduzido, só aparece
    var r0 = origem.getBoundingClientRect(), r1 = cx.getBoundingClientRect();
    if (!semMovimento() && cx.animate && r1.width) {
      var dx = (r0.left + r0.width / 2) - (r1.left + r1.width / 2), dy = (r0.top + r0.height / 2) - (r1.top + r1.height / 2);
      cx.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + Math.max(r0.width / r1.width, 0.2) + ',' + Math.max(r0.height / r1.height, 0.1) + ')', opacity: 0.4 }, { transform: 'none', opacity: 1 }], { duration: 280, easing: 'cubic-bezier(.2,.8,.2,1)' });
      fundo.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: 'ease-out' });
    } else if (cx.animate) {
      cx.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120 });
    }
    fx.focus({ preventScroll: true });
    fundo.addEventListener('click', function () { fechar(); });
    z.addEventListener('click', function (e) { if (e.target === z) fechar(); });
    function tecla(e) {
      if (e.key === 'Escape') { e.preventDefault(); fechar(); return; }
      if (e.key === 'Tab') { // foco preso no ampliado
        var fs = cx.querySelectorAll('button, a[href]'), pr = fs[0], ul = fs[fs.length - 1];
        if (e.shiftKey && document.activeElement === pr) { e.preventDefault(); ul.focus(); }
        else if (!e.shiftKey && document.activeElement === ul) { e.preventDefault(); pr.focus(); }
      }
    }
    document.addEventListener('keydown', tecla);
    function fechar() {
      if (zoom !== z) return;
      zoom = null;
      document.removeEventListener('keydown', tecla);
      var fim = function () { z.remove(); document.documentElement.classList.remove('com-zoom'); if (origem.isConnected) origem.focus({ preventScroll: true }); };
      if (!semMovimento() && cx.animate) {
        var rA = origem.getBoundingClientRect(), rB = cx.getBoundingClientRect();
        var dx2 = (rA.left + rA.width / 2) - (rB.left + rB.width / 2), dy2 = (rA.top + rA.height / 2) - (rB.top + rB.height / 2);
        fundo.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' });
        cx.animate([{ transform: 'none', opacity: 1 }, { transform: 'translate(' + dx2 + 'px,' + dy2 + 'px) scale(' + Math.max(rA.width / rB.width, 0.2) + ',' + Math.max(rA.height / rB.height, 0.1) + ')', opacity: 0 }], { duration: 200, easing: 'ease-in', fill: 'forwards' }).onfinish = fim;
      } else fim();
    }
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

  // ---------- Comunidade Encaixada: entrada com e-mail e senha ou Google (contas no Supabase, conta.js) ----------
  var NOME = 'Comunidade Encaixada';
  var LINHA = 'Aprenda, compartilhe e monte a peça que faltava no seu negócio, junto.';
  var CONTA = window.CONTA;
  var AUTH = { usuario: null, recado: '', indisponivel: false, googleLigado: null };
  function carregando() {
    raiz.className = 'app app-carregando'; raiz.textContent = '';
    var c = el('p', 'app-espera', 'Abrindo a ' + NOME + '…'); c.setAttribute('role', 'status'); raiz.appendChild(c);
  }
  var rolagemFeita = false;
  function entrarNoApp() {
    raiz.className = 'app';
    desenhar();
    if (rolagemFeita) { window.scrollTo(0, 0); return; }
    rolagemFeita = true;
    // volta para a mesma altura da tela depois de recarregar
    var salva = lerRolagens()[location.search || '?'];
    if (salva > 0) requestAnimationFrame(function () { window.scrollTo(0, salva); });
  }

  // Salvos: com conta, a lista do aparelho se junta à da conta e passa a ir junto para qualquer aparelho
  var salvosNaConta = false;
  function sincronizarSalvos() {
    if (!AUTH.usuario) return Promise.resolve();
    return CONTA.salvos.listar().then(function (r) {
      if (!r.ok) { salvosNaConta = false; return; }
      salvosNaConta = true;
      var locais = lerLocal(SALVOS_K, []), daConta = r.chaves;
      var faltam = locais.filter(function (k) { return daConta.indexOf(k) < 0; });
      gravarLocal(SALVOS_K, faltam.concat(daConta));
      return CONTA.salvos.adicionar(faltam);
    });
  }
  function salvoMudou(chave, ligado) {
    if (!AUTH.usuario || !salvosNaConta) return;
    if (ligado) CONTA.salvos.adicionar([chave]); else CONTA.salvos.remover(chave);
  }
  function aposEntrar(u, recado) {
    AUTH.usuario = u; AUTH.recado = recado || '';
    var vem = null; try { vem = localStorage.getItem(CONTA.VOLTAR_K); localStorage.removeItem(CONTA.VOLTAR_K); } catch (e) { /* ok */ }
    if (vem && !location.search && /^\?[\w=&%.+-]*$/.test(vem)) location.replace(location.pathname + vem); // volta para a seção de onde saiu para o e-mail
    return sincronizarSalvos().then(entrarNoApp, entrarNoApp);
  }

  function perfil() {
    var u = AUTH.usuario, p = el('div', 'perfil');
    var topo = el('div', 'perfil-topo');
    if (u.foto) { var im = el('img', 'perfil-foto'); im.src = u.foto; im.alt = ''; im.width = 36; im.height = 36; im.referrerPolicy = 'no-referrer'; im.setAttribute('referrerpolicy', 'no-referrer'); topo.appendChild(im); }
    else topo.appendChild(el('span', 'eu', (u.nome || '?').charAt(0).toUpperCase()));
    var tx = el('span', 'perfil-tx'); tx.appendChild(el('strong', '', u.nome)); tx.appendChild(el('small', '', u.email)); topo.appendChild(tx);
    p.appendChild(topo);
    var ac = el('div', 'perfil-acoes');
    var sair = el('button', 'perfil-sair', 'Sair da conta'); sair.type = 'button'; sair.addEventListener('click', sairDaConta); ac.appendChild(sair);
    var ap = el('button', 'perfil-apagar', 'Apagar minha conta'); ap.type = 'button'; ap.addEventListener('click', apagarConta); ac.appendChild(ap);
    var dados = el('a', 'perfil-dados', 'Meus dados'); dados.href = '../privacidade/#comunidade'; ac.appendChild(dados);
    p.appendChild(ac);
    return p;
  }
  function depoisDeSair(msg) {
    try { if (window.google && google.accounts && google.accounts.id) google.accounts.id.disableAutoSelect(); } catch (e) { /* ok */ }
    AUTH.usuario = null; salvosNaConta = false;
    try { localStorage.removeItem(SALVOS_K); } catch (e) { /* ok */ } // os Salvos da conta não ficam neste aparelho
    if (CONTA.exigirLogin) telaEntrada({ msg: msg || 'Você saiu da conta.' });
    else { AUTH.recado = msg || 'Você saiu da conta.'; entrarNoApp(); }
  }
  var saindo = false;
  function sairDaConta() { saindo = true; CONTA.sair().then(function () { depoisDeSair(''); saindo = false; }); }
  function apagarConta() {
    if (!window.confirm('Apagar a sua conta da Comunidade Encaixada? Seus dados de acesso e seus Salvos somem na hora e isso não tem volta.')) return;
    saindo = true;
    CONTA.apagarConta().then(function (r) {
      saindo = false;
      if (r.ok) depoisDeSair('Conta apagada. Seus dados e Salvos foram removidos.');
      else { AUTH.recado = r.msg; desenhar(); }
    });
  }
  function abrirEntrada() { telaEntrada({ podeVoltar: true }); }

  // campo de senha com olho para mostrar e ocultar
  function campoSenha(id, rotulo, auto) {
    var w = el('div', 'campo');
    var lb = el('label', '', rotulo); lb.htmlFor = id; w.appendChild(lb);
    var cx = el('div', 'campo-senha');
    var inp = el('input'); inp.type = 'password'; inp.id = id; inp.name = id; inp.autocomplete = auto; inp.required = true; inp.minLength = 8; inp.maxLength = 72;
    cx.appendChild(inp);
    var olho = el('button', 'entrada-olho'); olho.type = 'button';
    function pintar() {
      var vis = inp.type === 'text';
      olho.setAttribute('aria-pressed', vis ? 'true' : 'false'); olho.setAttribute('aria-label', vis ? 'Ocultar senha' : 'Mostrar senha'); olho.title = vis ? 'Ocultar senha' : 'Mostrar senha';
      olho.textContent = ''; olho.appendChild(ico(vis ? 'M3 3l18 18M10.6 6.1A9.8 9.8 0 0 1 12 6c5 0 9 4.5 10 6-.4.7-1.4 2-2.9 3.3M6.6 6.6C4.4 8 2.8 10.1 2 12c1 1.5 5 6 10 6 1.8 0 3.4-.6 4.8-1.4M9.9 9.9a3 3 0 0 0 4.2 4.2' : 'M2 12c1-1.5 5-6 10-6s9 4.5 10 6c-1 1.5-5 6-10 6S3 13.5 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z'));
    }
    olho.addEventListener('click', function () { inp.type = inp.type === 'password' ? 'text' : 'password'; pintar(); inp.focus(); });
    pintar(); cx.appendChild(olho); w.appendChild(cx);
    return { w: w, inp: inp };
  }
  function campo(id, rotulo, tipo, auto, obrig) {
    var w = el('div', 'campo');
    var lb = el('label', '', rotulo); lb.htmlFor = id; w.appendChild(lb);
    var inp = el('input'); inp.type = tipo; inp.id = id; inp.name = id; inp.autocomplete = auto; inp.required = !!obrig; if (tipo === 'email') { inp.inputMode = 'email'; inp.spellcheck = false; inp.autocapitalize = 'off'; }
    w.appendChild(inp);
    return { w: w, inp: inp };
  }

  // limite de tentativas na tela (o Supabase também limita do lado dele)
  var tentativas = { falhas: 0, ate: 0 };
  function esperaRestante() { return Math.max(0, Math.ceil((tentativas.ate - Date.now()) / 1000)); }
  function registrarFalha() { tentativas.falhas++; if (tentativas.falhas >= 3) tentativas.ate = Date.now() + Math.min(60, 5 * (tentativas.falhas - 2)) * 1000; }

  // Ícones SVG criados via DOM (sem innerHTML) para o login neumórfico
  function svgEl(tag, attrs, parent) {
    var n = document.createElementNS(SVG, tag);
    for (var k in attrs) n.setAttribute(k, String(attrs[k]));
    if (parent) parent.appendChild(n);
    return n;
  }
  function iconeCampo(tipo) {
    var sv = svgEl('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.8', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' });
    if (tipo === 'email') {
      svgEl('rect', { x: 3, y: 5.5, width: 18, height: 13, rx: 2.5 }, sv);
      svgEl('path', { d: 'M3.5 7l8.5 6 8.5-6' }, sv);
    } else if (tipo === 'lock') {
      svgEl('rect', { x: 5, y: 10.5, width: 14, height: 9.5, rx: 2.5 }, sv);
      svgEl('path', { d: 'M8 10.5V8a4 4 0 0 1 8 0v2.5' }, sv);
      svgEl('circle', { cx: 12, cy: 15.2, r: 1.4, fill: 'currentColor', stroke: 'none' }, sv);
    } else {
      svgEl('circle', { cx: 12, cy: 8, r: 3.6 }, sv);
      svgEl('path', { d: 'M5 20c1.2-3.4 3.8-5 7-5s5.8 1.6 7 5' }, sv);
    }
    return sv;
  }
  function iconeSol() {
    var sv = svgEl('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.8', 'stroke-linecap': 'round', 'aria-hidden': 'true', 'class': 'neu-theme-icon neu-icon-sun' });
    svgEl('circle', { cx: 12, cy: 12, r: 4 }, sv);
    svgEl('path', { d: 'M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4' }, sv);
    return sv;
  }
  function iconeLua() {
    var sv = svgEl('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.8', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', 'class': 'neu-theme-icon neu-icon-moon' });
    svgEl('path', { d: 'M20 13.5A8.5 8.5 0 1 1 10.5 4a7 7 0 0 0 9.5 9.5z' }, sv);
    return sv;
  }
  function iconeOlho(visivel) {
    var sv = svgEl('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.8', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' });
    if (visivel) {
      svgEl('path', { d: 'M3 3l18 18' }, sv);
      svgEl('path', { d: 'M10.6 6.1A9.8 9.8 0 0 1 12 6c5 0 9 4.5 10 6-.4.7-1.4 2-2.9 3.3' }, sv);
      svgEl('path', { d: 'M6.6 6.6C4.4 8 2.8 10.1 2 12c1 1.5 5 6 10 6 1.8 0 3.4-.6 4.8-1.4' }, sv);
      svgEl('path', { d: 'M9.9 9.9a3 3 0 0 0 4.2 4.2' }, sv);
    } else {
      svgEl('path', { d: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z' }, sv);
      svgEl('circle', { cx: 12, cy: 12, r: 3 }, sv);
    }
    return sv;
  }
  function iconeGoogle() {
    var sv = svgEl('svg', { viewBox: '0 0 24 24', 'class': 'neu-google-icon', 'aria-hidden': 'true' });
    svgEl('path', { fill: '#4285F4', d: 'M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z' }, sv);
    svgEl('path', { fill: '#34A853', d: 'M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z' }, sv);
    svgEl('path', { fill: '#FBBC05', d: 'M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z' }, sv);
    svgEl('path', { fill: '#EA4335', d: 'M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z' }, sv);
    return sv;
  }
  function gravarTemaNoEndereco() {
    try {
      var u = new URLSearchParams(location.search);
      if (estado.tema === 'claro') u.set('tema', 'claro'); else u.delete('tema');
      var qs = u.toString();
      var novo = location.pathname + (qs ? '?' + qs : '') + location.hash;
      if (novo !== location.pathname + location.search + location.hash) history.replaceState(null, '', novo);
    } catch (e) { /* ok */ }
  }

  // o: { modo: 'entrar' | 'criar' | 'esqueci' | 'nova-senha', msg, erro, podeVoltar, email }
  function telaEntrada(o) {
    o = o || {};
    var modoInicial = o.modo || 'entrar';
    document.documentElement.setAttribute('data-tema', estado.tema);
    raiz.className = 'app app-entrada';
    raiz.textContent = '';

    var FLOWS = {
      entrar: {
        subtitle: 'Entre no seu espaço',
        steps: [
          { key: 'email', label: 'E-mail', type: 'email', icon: 'email', autocomplete: 'email', submitLabel: 'Avançar' },
          { key: 'password', label: 'Senha', type: 'password', icon: 'lock', autocomplete: 'current-password', submitLabel: 'Entrar' }
        ]
      },
      criar: {
        subtitle: 'Um passo de cada vez',
        steps: [
          { key: 'name', label: 'Nome completo', type: 'text', icon: 'person', autocomplete: 'name', submitLabel: 'Avançar' },
          { key: 'email', label: 'E-mail', type: 'email', icon: 'email', autocomplete: 'email', submitLabel: 'Avançar' },
          { key: 'password', label: 'Senha', type: 'password', icon: 'lock', autocomplete: 'new-password', submitLabel: 'Criar conta' }
        ]
      },
      esqueci: {
        subtitle: 'Recupere seu acesso',
        steps: [
          { key: 'email', label: 'E-mail', type: 'email', icon: 'email', autocomplete: 'email', submitLabel: 'Mandar link' }
        ]
      },
      'nova-senha': {
        subtitle: 'Crie sua senha nova',
        steps: [
          { key: 'password', label: 'Senha nova', type: 'password', icon: 'lock', autocomplete: 'new-password', submitLabel: 'Salvar senha' }
        ]
      }
    };

    var st = {
      modo: FLOWS[modoInicial] ? modoInicial : 'entrar',
      step: 0,
      loading: false,
      done: false,
      values: { name: '', email: o.email || '', password: '' }
    };
    var ARC_LENGTH = 2 * Math.PI * 78;
    var animTimer = 0;

    var main = el('main', 'entrada');
    main.id = 'lista';

    // alternador claro/escuro com sol e lua
    var themeRow = el('div', 'neu-theme-row neu-reveal');
    var themeBtn = el('button', 'neu-theme-toggle' + (estado.tema === 'escuro' ? ' is-dark' : ''));
    themeBtn.id = 'themeToggle';
    themeBtn.type = 'button';
    themeBtn.setAttribute('aria-label', 'Alternar tema claro e escuro');
    themeBtn.setAttribute('aria-pressed', String(estado.tema === 'escuro'));
    var themeKnob = el('span', 'neu-theme-knob');
    themeKnob.appendChild(iconeSol());
    themeKnob.appendChild(iconeLua());
    themeBtn.appendChild(themeKnob);
    themeRow.appendChild(themeBtn);
    main.appendChild(themeRow);

    // card principal neumórfico
    var cartao = el('section', 'entrada-cartao entrada-modo-' + st.modo + ' neu-reveal');
    cartao.setAttribute('aria-labelledby', 'entrada-t');

    // alternância Entrar / Criar conta com deslize de 420 ms
    var segmented = el('div', 'neu-segmented' + (st.modo === 'criar' ? ' is-signup' : ''));
    segmented.setAttribute('role', 'tablist');
    segmented.setAttribute('aria-label', 'Modo de acesso');
    var thumb = el('span', 'neu-segmented-thumb');
    thumb.setAttribute('aria-hidden', 'true');
    segmented.appendChild(thumb);
    var tabEntrar = el('button', 'neu-segmented-btn', 'Entrar');
    tabEntrar.id = 'tabSignin'; tabEntrar.type = 'button'; tabEntrar.setAttribute('role', 'tab');
    var tabCriar = el('button', 'neu-segmented-btn', 'Criar conta');
    tabCriar.id = 'tabSignup'; tabCriar.type = 'button'; tabCriar.setAttribute('role', 'tab');
    segmented.appendChild(tabEntrar);
    segmented.appendChild(tabCriar);
    cartao.appendChild(segmented);

    // disco central com o símbolo oficial (64px) e arco coral de progresso
    var craterWrap = el('div', 'neu-crater-wrap neu-reveal');
    craterWrap.setAttribute('aria-hidden', 'true');
    craterWrap.appendChild(el('div', 'neu-crater'));
    var arcSvg = svgEl('svg', { 'class': 'neu-progress-arc', viewBox: '0 0 162 162' });
    var arcCircle = svgEl('circle', { cx: 81, cy: 81, r: 78 }, arcSvg);
    arcCircle.style.strokeDasharray = String(ARC_LENGTH);
    arcCircle.style.strokeDashoffset = String(ARC_LENGTH);
    craterWrap.appendChild(arcSvg);
    var craterDisc = el('div', 'neu-crater-disc');
    var logo = el('img', 'neu-logo entrada-logo');
    logo.src = 'img/logo-encaixou-simbolo.png?v=20261221a';
    logo.alt = '';
    logo.width = 64;
    logo.height = 64;
    logo.decoding = 'async';
    craterDisc.appendChild(logo);
    var checkSvg = svgEl('svg', { 'class': 'neu-check-icon', viewBox: '0 0 48 48', fill: 'none', stroke: 'currentColor', 'stroke-width': '3', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
    var checkPath = svgEl('path', { 'class': 'neu-check-path', d: 'M12 25l8 8 16-18' }, checkSvg);
    craterDisc.appendChild(checkSvg);
    craterWrap.appendChild(craterDisc);
    cartao.appendChild(craterWrap);

    // título fixo: Comunidade Encaixada (sem manchete do protótipo)
    var titleBlock = el('div', 'neu-title-block');
    var h = el('h1', 'entrada-nome'); h.id = 'entrada-t';
    h.appendChild(document.createTextNode('Comunidade '));
    h.appendChild(el('span', 'sinal', 'Encaixada'));
    titleBlock.appendChild(h);
    var subtitle = el('p', 'neu-subtitle', FLOWS[st.modo].subtitle);
    subtitle.id = 'entrada-sub';
    titleBlock.appendChild(subtitle);
    cartao.appendChild(titleBlock);

    // corpo: Google como opção principal -> divisor "ou com e-mail" -> campo em passos -> links
    var corpo = el('div', 'entrada-corpo neu-corpo');

    var alvoGoogle = el('div', 'entrada-google');
    corpo.appendChild(alvoGoogle);

    var googleWrap = el('div', 'entrada-ou');
    googleWrap.appendChild(el('span', '', 'ou com e-mail'));
    corpo.appendChild(googleWrap);

    var form = el('form', 'entrada-form neu-form');
    form.noValidate = true;

    var fieldZone = el('div', 'neu-field-zone');
    var fieldWrap = el('div', 'neu-field-wrap is-entered');
    var field = el('div', 'neu-field');
    var fieldIcon = el('span', 'neu-field-icon');
    fieldIcon.setAttribute('aria-hidden', 'true');
    field.appendChild(fieldIcon);

    var fieldBody = el('div', 'neu-field-body');
    var fieldLabel = el('label', 'neu-field-label');
    fieldLabel.htmlFor = 'ent-input';
    fieldBody.appendChild(fieldLabel);
    var fieldInput = el('input', 'neu-field-input');
    fieldInput.id = 'ent-input';
    fieldBody.appendChild(fieldInput);
    field.appendChild(fieldBody);

    var eyeBtn = el('button', 'entrada-olho');
    eyeBtn.type = 'button';
    eyeBtn.hidden = true;
    eyeBtn.setAttribute('aria-label', 'Mostrar senha');
    eyeBtn.setAttribute('aria-pressed', 'false');
    eyeBtn.appendChild(iconeOlho(false));
    field.appendChild(eyeBtn);

    fieldWrap.appendChild(field);
    fieldZone.appendChild(fieldWrap);

    var aviso = el('p', 'entrada-msg' + (o.erro ? ' erro' : ''));
    aviso.setAttribute('role', o.erro ? 'alert' : 'status');
    aviso.setAttribute('aria-live', 'polite');
    aviso.hidden = !o.msg;
    aviso.textContent = o.msg || '';
    fieldZone.appendChild(aviso);
    form.appendChild(fieldZone);

    var stepBar = el('div', 'neu-step-bar');
    var dots = el('div', 'neu-dots');
    dots.setAttribute('aria-hidden', 'true');
    stepBar.appendChild(dots);
    var backBtn = el('button', 'neu-back-btn');
    backBtn.type = 'button';
    backBtn.hidden = true;
    stepBar.appendChild(backBtn);
    form.appendChild(stepBar);

    var advanceZone = el('div', 'neu-advance-zone');
    var advanceBtn = el('button', 'entrada-enviar');
    advanceBtn.type = 'submit';
    var arrowSvg = svgEl('svg', { 'class': 'neu-advance-arrow', viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' });
    svgEl('path', { d: 'M4 12h15' }, arrowSvg);
    svgEl('path', { d: 'M13 5l7 7-7 7' }, arrowSvg);
    advanceBtn.appendChild(arrowSvg);
    advanceZone.appendChild(advanceBtn);
    var spinnerSvg = svgEl('svg', { 'class': 'neu-spinner', viewBox: '0 0 84 84', 'aria-hidden': 'true' });
    svgEl('circle', { cx: 42, cy: 42, r: 39 }, spinnerSvg);
    advanceZone.appendChild(spinnerSvg);
    form.appendChild(advanceZone);
    corpo.appendChild(form);

    var links = el('div', 'entrada-links');
    corpo.appendChild(links);
    cartao.appendChild(corpo);
    main.appendChild(cartao);

    var liveRegion = el('p', 'visually-hidden');
    liveRegion.setAttribute('aria-live', 'polite');
    main.appendChild(liveRegion);
    raiz.appendChild(main);

    function dizer(t, erro, sacudir) {
      aviso.hidden = !t;
      aviso.textContent = t || '';
      aviso.classList.toggle('erro', !!erro);
      aviso.setAttribute('role', erro ? 'alert' : 'status');
      if (t) liveRegion.textContent = t;
      if (erro && sacudir) {
        field.classList.remove('is-shaking');
        void field.offsetWidth;
        field.classList.add('is-shaking');
      }
    }

    function arcDegrees() {
      if (st.done) return 340;
      if (st.modo === 'criar') return [0, 113, 226][st.step] || 0;
      if (st.modo === 'entrar') return [0, 170][st.step] || 0;
      return st.loading ? 170 : 0;
    }
    function updateArc() {
      var deg = arcDegrees();
      arcSvg.style.opacity = deg > 0 ? '1' : '0';
      arcCircle.style.strokeDashoffset = String(ARC_LENGTH - (deg / 360) * ARC_LENGTH);
      arcCircle.style.transform = 'rotate(' + (deg * 0.25) + 'deg)';
    }
    function updateDots() {
      var multi = st.modo === 'entrar' || st.modo === 'criar';
      dots.hidden = !multi;
      if (!multi) { dots.textContent = ''; return; }
      var current = st.done ? 2 : st.step;
      dots.textContent = '';
      for (var i = 0; i < 3; i++) {
        var dot = el('span', 'neu-dot');
        if (i === current) dot.classList.add('is-bar');
        else if (i < current || (st.done && i === 0)) dot.classList.add('is-done');
        dots.appendChild(dot);
      }
    }
    function updateChrome() {
      cartao.className = 'entrada-cartao entrada-modo-' + st.modo + ' neu-reveal is-visible';
      var showTabs = st.modo === 'entrar' || st.modo === 'criar';
      segmented.hidden = !showTabs;
      segmented.classList.toggle('is-signup', st.modo === 'criar');
      tabEntrar.classList.toggle('is-active', st.modo === 'entrar');
      tabCriar.classList.toggle('is-active', st.modo === 'criar');
      tabEntrar.setAttribute('aria-selected', String(st.modo === 'entrar'));
      tabCriar.setAttribute('aria-selected', String(st.modo === 'criar'));
      var showGoogle = st.modo === 'entrar' || st.modo === 'criar';
      googleWrap.hidden = !showGoogle;
      alvoGoogle.hidden = !showGoogle;
      updateBackButton();
      renderLinks();
    }
    function updateBackButton() {
      if (st.step > 0 && !st.loading && !st.done) {
        var anterior = FLOWS[st.modo].steps[st.step - 1];
        var txt = '← Voltar';
        if (anterior.key === 'email' && st.values.email) txt = '← ' + st.values.email;
        else if (anterior.key === 'name') txt = '← Voltar para nome';
        backBtn.textContent = txt;
        backBtn.setAttribute('aria-label', 'Voltar para ' + anterior.label);
        backBtn.hidden = false;
      } else {
        backBtn.hidden = true;
      }
    }
    function updateSubtitle(texto) {
      if (semMovimento()) { subtitle.textContent = texto; return; }
      titleBlock.classList.add('is-swapping');
      window.setTimeout(function () {
        subtitle.textContent = texto;
        titleBlock.classList.remove('is-swapping');
      }, 180);
    }
    function syncEye(visivel) {
      eyeBtn.setAttribute('aria-pressed', visivel ? 'true' : 'false');
      eyeBtn.setAttribute('aria-label', visivel ? 'Ocultar senha' : 'Mostrar senha');
      eyeBtn.title = visivel ? 'Ocultar senha' : 'Mostrar senha';
      eyeBtn.textContent = '';
      eyeBtn.appendChild(iconeOlho(visivel));
    }
    function applyStep() {
      var stepDef = FLOWS[st.modo].steps[st.step];
      fieldIcon.textContent = '';
      fieldIcon.appendChild(iconeCampo(stepDef.icon));
      fieldLabel.textContent = stepDef.label;
      if (stepDef.key === 'password' && (st.modo === 'criar' || st.modo === 'nova-senha')) {
        var rg = el('span', 'entrada-regra', 'mín. 8, letras e números');
        rg.id = 'ent-regra';
        fieldLabel.appendChild(rg);
        fieldInput.setAttribute('aria-describedby', 'ent-regra');
      } else {
        fieldInput.removeAttribute('aria-describedby');
      }
      fieldInput.type = stepDef.type;
      fieldInput.name = stepDef.key;
      fieldInput.setAttribute('data-campo', stepDef.key);
      fieldInput.autocomplete = stepDef.autocomplete;
      fieldInput.value = st.values[stepDef.key] || '';
      if (stepDef.key === 'email') {
        fieldInput.inputMode = 'email';
        fieldInput.spellcheck = false;
        fieldInput.autocapitalize = 'off';
        fieldInput.maxLength = 254;
      } else if (stepDef.key === 'name') {
        fieldInput.inputMode = 'text';
        fieldInput.spellcheck = false;
        fieldInput.autocapitalize = 'words';
        fieldInput.maxLength = 80;
      } else {
        fieldInput.inputMode = 'text';
        fieldInput.spellcheck = false;
        fieldInput.autocapitalize = 'off';
        fieldInput.maxLength = 72;
      }
      eyeBtn.hidden = stepDef.key !== 'password';
      syncEye(false);
      advanceBtn.setAttribute('aria-label', stepDef.submitLabel);
      advanceBtn.title = stepDef.submitLabel;
      updateBackButton();
    }
    function renderField(animate, focar) {
      if (animTimer) { window.clearTimeout(animTimer); animTimer = 0; }
      if (!animate || semMovimento()) {
        fieldWrap.className = 'neu-field-wrap is-entered';
        applyStep();
        if (focar) fieldInput.focus({ preventScroll: true });
        return;
      }
      fieldWrap.classList.remove('is-entered');
      fieldWrap.classList.add('is-exiting');
      animTimer = window.setTimeout(function () {
        applyStep();
        fieldWrap.classList.remove('is-exiting');
        fieldWrap.classList.add('is-entering');
        void fieldWrap.offsetWidth;
        animTimer = window.setTimeout(function () {
          fieldWrap.classList.remove('is-entering');
          fieldWrap.classList.add('is-entered');
          if (focar) fieldInput.focus({ preventScroll: true });
        }, 40);
      }, 200);
    }

    function renderLinks() {
      links.textContent = '';
      if (st.modo === 'entrar') {
        var bEsq = el('button', 'entrada-link', 'Esqueci minha senha');
        bEsq.type = 'button';
        bEsq.addEventListener('click', function () { mudarModo('esqueci', true); });
        links.appendChild(bEsq);
      } else if (st.modo === 'esqueci') {
        var bVolt = el('button', 'entrada-link', 'Voltar para entrar');
        bVolt.type = 'button';
        bVolt.addEventListener('click', function () { mudarModo('entrar', true); });
        links.appendChild(bVolt);
      } else if (st.modo === 'criar') {
        var bReenv = el('button', 'entrada-link', 'Reenviar confirmação');
        bReenv.type = 'button';
        bReenv.addEventListener('click', function () {
          if (st.loading) return;
          guardarCampoAtual();
          var em = String(st.values.email || '').trim();
          if (!CONTA.emailBom(em)) {
            if (st.step !== 1) { st.step = 1; renderField(true, true); updateDots(); updateArc(); }
            else fieldInput.focus({ preventScroll: true });
            dizer('Digite o e-mail do cadastro acima.', true, true);
            return;
          }
          st.loading = true;
          CONTA.reenviar(em).then(function (r) {
            st.loading = false;
            dizer(r.msg, !r.ok, !r.ok);
          });
        });
        links.appendChild(bReenv);
      }
      if (o.podeVoltar && st.modo !== 'nova-senha') {
        var bSem = el('button', 'entrada-link entrada-sem-conta', 'Continuar sem conta');
        bSem.type = 'button';
        bSem.addEventListener('click', entrarNoApp);
        links.appendChild(bSem);
      }
      var pv = el('a', 'entrada-privacidade', 'Privacidade');
      pv.href = '../privacidade/#comunidade';
      links.appendChild(pv);
    }

    function guardarCampoAtual() {
      var stepDef = FLOWS[st.modo].steps[st.step];
      if (stepDef && stepDef.key !== 'password') st.values[stepDef.key] = fieldInput.value;
    }
    function setLoading(sim) {
      st.loading = sim;
      advanceBtn.classList.toggle('is-loading', sim);
      advanceBtn.disabled = sim || st.done;
      tabEntrar.disabled = sim;
      tabCriar.disabled = sim;
      updateBackButton();
      updateArc();
    }
    function mostrarSucesso(subTxt, aoConcluir) {
      st.done = true;
      st.loading = false;
      advanceBtn.classList.remove('is-loading');
      advanceBtn.classList.add('is-done');
      advanceBtn.disabled = true;
      tabEntrar.disabled = false;
      tabCriar.disabled = false;
      logo.classList.add('is-hidden');
      window.setTimeout(function () { checkPath.classList.add('is-drawn'); }, semMovimento() ? 0 : 120);
      craterDisc.classList.add('is-pulse');
      window.setTimeout(function () { craterDisc.classList.remove('is-pulse'); }, 180);
      updateSubtitle(subTxt);
      updateDots();
      updateArc();
      updateBackButton();
      liveRegion.textContent = subTxt;
      if (aoConcluir) window.setTimeout(aoConcluir, semMovimento() ? 100 : 620);
    }
    function limparSucesso() {
      st.done = false;
      advanceBtn.classList.remove('is-done', 'is-loading');
      advanceBtn.disabled = false;
      logo.classList.remove('is-hidden');
      checkPath.classList.remove('is-drawn');
    }
    function mudarModo(novoModo, focar) {
      if (!FLOWS[novoModo] || st.loading) return;
      if (st.modo === novoModo && !st.done) return;
      guardarCampoAtual();
      st.values.password = '';
      st.modo = novoModo;
      st.step = 0;
      limparSucesso();
      dizer('', false, false);
      updateChrome();
      updateSubtitle(FLOWS[novoModo].subtitle);
      renderField(true, focar);
      updateDots();
      updateArc();
    }
    function validarPasso(stepDef, valor) {
      var v = String(valor || '').trim();
      if (stepDef.key === 'name' && v.replace(/[^A-Za-zÀ-ÖØ-öø-ÿ]/g, '').length < 2)
        return 'Digite seu nome completo.';
      if (stepDef.key === 'email' && !CONTA.emailBom(v))
        return 'Confira o e-mail: parece que falta alguma parte.';
      if (stepDef.key === 'password') {
        if (st.modo === 'entrar' && !valor) return 'Digite sua senha.';
        if (st.modo !== 'entrar' && !CONTA.senhaBoa(valor))
          return 'Use pelo menos 8 caracteres, com letra e número.';
      }
      return '';
    }

    themeBtn.addEventListener('click', function () {
      var escuro = estado.tema === 'escuro';
      estado.tema = escuro ? 'claro' : 'escuro';
      document.documentElement.setAttribute('data-tema', estado.tema);
      themeBtn.classList.toggle('is-dark', estado.tema === 'escuro');
      themeBtn.setAttribute('aria-pressed', String(estado.tema === 'escuro'));
      gravarTemaNoEndereco();
    });
    tabEntrar.addEventListener('click', function () { mudarModo('entrar', true); });
    tabCriar.addEventListener('click', function () { mudarModo('criar', true); });
    backBtn.addEventListener('click', function () {
      if (st.loading || st.done || st.step === 0) return;
      guardarCampoAtual();
      st.step -= 1;
      dizer('', false, false);
      if (st.modo === 'entrar' && st.step === 0) updateSubtitle('Entre no seu espaço');
      renderField(true, true);
      updateDots();
      updateArc();
    });
    eyeBtn.addEventListener('click', function () {
      var mostrar = fieldInput.type === 'password';
      fieldInput.type = mostrar ? 'text' : 'password';
      syncEye(mostrar);
      fieldInput.focus({ preventScroll: true });
    });
    fieldInput.addEventListener('input', function () {
      if (aviso.classList.contains('erro') && !aviso.hidden) dizer('', false, false);
    });

    function aoEntrarGoogle(usuario) {
      mostrarSucesso('Entrada confirmada', function () { aposEntrar(usuario, ''); });
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (st.loading || st.done) return;
      var flow = FLOWS[st.modo];
      var stepDef = flow.steps[st.step];
      var erroPasso = validarPasso(stepDef, fieldInput.value);
      if (erroPasso) {
        dizer(erroPasso, true, true);
        fieldInput.focus({ preventScroll: true });
        return;
      }
      st.values[stepDef.key] = fieldInput.value;
      dizer('', false, false);

      // passos intermediários avançam sem enviar nada
      if (st.step < flow.steps.length - 1) {
        st.step += 1;
        if (st.modo === 'entrar' && st.step === 1) updateSubtitle('Digite sua senha');
        renderField(true, true);
        updateDots();
        updateArc();
        return;
      }

      // último passo: envia para o Supabase real
      var falta = esperaRestante();
      if (falta) {
        dizer('Muitas tentativas. Espere ' + falta + ' segundos.', true, true);
        return;
      }
      var emailFinal = String(st.values.email || '').trim();
      var senhaFinal = st.values.password;
      var nomeFinal = String(st.values.name || '').trim();
      setLoading(true);
      var p = st.modo === 'entrar' ? CONTA.entrar(emailFinal, senhaFinal)
        : st.modo === 'criar' ? CONTA.criar(nomeFinal, emailFinal, senhaFinal)
        : st.modo === 'esqueci' ? CONTA.esqueci(emailFinal)
        : CONTA.novaSenha(senhaFinal);
      p.then(function (r) {
        st.values.password = '';
        if (stepDef.key === 'password') fieldInput.value = '';
        if (!r.ok) {
          setLoading(false);
          if (st.modo === 'entrar') registrarFalha();
          dizer(r.msg, true, true);
          fieldInput.focus({ preventScroll: true });
          return;
        }
        tentativas.falhas = 0;
        tentativas.ate = 0;
        if (r.usuario) {
          var subOk = st.modo === 'nova-senha' ? 'Senha atualizada' : 'Entrada confirmada';
          mostrarSucesso(subOk, function () { aposEntrar(r.usuario, r.msg || ''); });
          return;
        }
        setLoading(false);
        mostrarSucesso(st.modo === 'criar' ? 'Confira seu e-mail' : 'Link enviado', null);
        dizer(r.msg, false, false);
      });
    });

    // inicialização
    updateChrome();
    applyStep();
    updateDots();
    updateArc();
    botaoGoogle(alvoGoogle, dizer, aoEntrarGoogle);
    main.querySelectorAll('.neu-reveal').forEach(function (node, i) {
      window.setTimeout(function () { node.classList.add('is-visible'); }, semMovimento() ? 0 : 60 * i + 40);
    });
    if (st.modo !== 'entrar') fieldInput.focus({ preventScroll: true });
  }

  var gisPromessa = null;
  function carregarGIS() {
    if (window.google && google.accounts && google.accounts.id) return Promise.resolve();
    if (gisPromessa) return gisPromessa;
    gisPromessa = new Promise(function (ok, falha) {
      var sc = document.createElement('script'); sc.src = 'https://accounts.google.com/gsi/client?hl=pt-BR'; sc.async = true;
      sc.onload = function () { window.google && google.accounts ? ok() : falha(); };
      sc.onerror = function () { gisPromessa = null; sc.remove(); falha(); };
      document.head.appendChild(sc);
    });
    return gisPromessa;
  }
  // o Google aceita de 200 a 400 px: usa a largura disponível do card
  function larguraGoogle(alvo) { return Math.max(200, Math.min(400, Math.round(alvo.getBoundingClientRect().width) || 320)); }
  function botaoGoogle(alvo, dizer, aoEntrar) {
    alvo.textContent = '';
    var espera = el('span', 'entrada-espera', 'Carregando…');
    alvo.appendChild(espera);
    var ligado = AUTH.googleLigado === null ? CONTA.googleLigado().then(function (v) { AUTH.googleLigado = v; return v; }) : Promise.resolve(AUTH.googleLigado);
    ligado.then(function (sim) {
      if (!alvo.isConnected) return;
      if (!sim) { alvo.textContent = ''; alvo.appendChild(el('span', 'entrada-espera', 'Google em configuração. Use e-mail e senha.')); return; }
      // cada botão desenhado usa um nonce novo: o Google assina o hash, o Supabase confere com o original
      return Promise.all([carregarGIS(), CONTA.novoNonce()]).then(function (v) {
        var nonce = v[1];
        if (!alvo.isConnected) return;
        alvo.textContent = '';
        var shell = el('div', 'neu-google-shell');
        var pill = el('div', 'neu-google-pill');
        pill.setAttribute('aria-hidden', 'true');
        pill.appendChild(iconeGoogle());
        pill.appendChild(el('span', 'neu-google-label', 'Continuar com o Google'));
        shell.appendChild(pill);

        var gisMount = el('div', 'neu-google-gis');
        gisMount.setAttribute('aria-label', 'Continuar com o Google');
        shell.appendChild(gisMount);
        alvo.appendChild(shell);

        shell.addEventListener('pointerdown', function () {
          shell.classList.add('is-pressed');
          var soltar = function () { shell.classList.remove('is-pressed'); };
          window.addEventListener('pointerup', soltar, { once: true });
          window.addEventListener('pointercancel', soltar, { once: true });
        });

        google.accounts.id.initialize({
          client_id: CONTA.googleClientId, nonce: nonce.hash, ux_mode: 'popup', auto_select: false, cancel_on_tap_outside: true, context: 'signin', itp_support: true, use_fedcm_for_prompt: true,
          callback: function (resp) {
            dizer('Entrando…', false, false);
            CONTA.entrarGoogle(resp && resp.credential, nonce.cru).then(function (r) {
              if (r.ok) {
                if (aoEntrar) aoEntrar(r.usuario);
                else aposEntrar(r.usuario, '');
              } else {
                dizer(r.msg, true, true);
                botaoGoogle(alvo, dizer, aoEntrar);
              }
            });
          }
        });
        google.accounts.id.renderButton(gisMount, {
          type: 'standard',
          theme: estado.tema === 'claro' ? 'outline' : 'filled_black',
          size: 'large',
          text: 'continue_with',
          shape: 'pill',
          logo_alignment: 'center',
          locale: 'pt-BR',
          width: larguraGoogle(shell)
        });
      });
    }).catch(function () {
      if (!alvo.isConnected) return;
      alvo.textContent = '';
      alvo.appendChild(el('span', 'entrada-espera', 'O botão do Google não carregou. Use e-mail e senha ou recarregue.'));
    });
  }

  function iniciar() {
    carregando();
    if (!CONTA || !CONTA.disponivel()) { AUTH.indisponivel = true; return entrarNoApp(); }
    // primeiro descobre se o Google já está ligado: com a regra 'google', é isso que torna o login obrigatório
    CONTA.googleLigado().then(function (g) {
      AUTH.googleLigado = g;
      CONTA.exigirLogin = CONTA.regraLogin === true || (CONTA.regraLogin === 'google' && g);
      return CONTA.iniciar();
    }).then(function (r) {
      if (!r.ok) { AUTH.indisponivel = !CONTA.exigirLogin; if (CONTA.exigirLogin) return telaEntrada({ msg: r.msg, erro: true }); return entrarNoApp(); }
      if (r.recuperacao) { AUTH.usuario = r.usuario; return telaEntrada({ modo: 'nova-senha', msg: r.convite ? 'Convite aceito. Boas-vindas! Crie a sua senha para entrar sempre que quiser.' : 'Link aceito. Agora crie a sua senha nova.' }); }
      if (r.usuario) return aposEntrar(r.usuario, r.recado);
      if (r.erroLink) return telaEntrada({ modo: 'esqueci', msg: r.recado, erro: true, podeVoltar: !CONTA.exigirLogin });
      if (CONTA.exigirLogin) return telaEntrada({});
      entrarNoApp();
    }, function () { AUTH.indisponivel = true; entrarNoApp(); });
    // sessão encerrada em outra aba ou expirada: volta para a entrada
    CONTA.aoMudar(function (ev) {
      if (ev === 'SIGNED_OUT' && AUTH.usuario && !saindo) depoisDeSair('Sua sessão terminou. Entre de novo para continuar.');
    });
  }
  iniciar();
})();
