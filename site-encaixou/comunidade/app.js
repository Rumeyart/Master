/* encaixou.ia: espaço da comunidade em cards essenciais com sidebar liquid glass.
   Só conteúdo real (dados.js). Contas e Salvos por pessoa: conta.js (Supabase).
   Endereço aceita: ?secao=skills&menu=nv&categoria=...&selo=...&ordem=...&busca=...&abrir=...&tema=claro
   O endereço guarda a tela, o filtro, a busca e o card aberto: recarregar ou voltar mantém o lugar. */
(function () {
  'use strict';
  var C = window.COMUNIDADE, P = C.P, DADOS = C.DADOS;
  var raiz = document.getElementById('app');
  var q = new URLSearchParams(location.search);

  var SB_RECOLHIDA_K = 'encaixou-sb-recolhida';
  var SALVOS_K = 'encaixou-salvos';
  // a trilha de passos saiu (17/12/2026): apaga o progresso antigo guardado neste aparelho
  try { localStorage.removeItem('encaixou-trilha'); } catch (e) { /* sem armazenamento */ }

  var _secaoQ = q.get('secao') || 'inicio';
  var _menuQ = q.get('menu') || null;
  if (_secaoQ === 'atualizacoes') { _secaoQ = 'skills'; _menuQ = 'nv'; }
  if (_menuQ === 'at') _menuQ = 'nv';

  var estado = {
    secao: _secaoQ,
    menu: _menuQ,
    item: q.get('abrir') || '',
    tema: q.get('tema') === 'claro' ? 'claro' : 'escuro',
    busca: q.get('busca') || '',
    sbRecolhida: lerLocalBool(SB_RECOLHIDA_K, false),
    mobMenuAberto: false,
    filtros: {},
    catsAbertas: null,
    modalAtivo: null,
    abrirInicialFeito: false
  };

  function lerLocalBool(k, padrao) {
    try { var v = localStorage.getItem(k); return v == null ? padrao : v === '1'; } catch (e) { return padrao; }
  }
  function lerLocal(k, padrao) {
    try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? padrao : v; } catch (e) { return padrao; }
  }
  function gravarLocal(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sem armazenamento: segue sem lembrar */ }
  }

  // filtros vindos do endereço valem para o menu aberto
  (function () {
    var f = {}, tem = false;
    ['categoria', 'selo', 'ordem'].forEach(function (k) { if (q.get(k)) { f[k] = q.get(k); tem = true; } });
    if (tem) estado.filtros[estado.menu || (estado.secao === 'skills' ? 'sk' : 'ca')] = f;
  })();
  var ORDEM_PADRAO = { sk: 'mais' };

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
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('class', 'ico' + (cls ? ' ' + cls : ''));
    s.setAttribute('aria-hidden', 'true');
    var p = document.createElementNS(SVG, 'path');
    p.setAttribute('d', d);
    s.appendChild(p);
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
    b.type = 'button';
    b.title = rotulo;
    b.setAttribute('aria-label', rotulo);
    b.appendChild(ico(d));
    if (fn) b.addEventListener('click', fn);
    return b;
  }
  function novaAba(a) { a.target = '_blank'; a.rel = 'noopener noreferrer'; return a; }
  function semMovimento() { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
  function ehMac() { try { return /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent || ''); } catch (e) { return false; } }

  // ícone oficial do GitHub (Octicons mark-github, licença MIT)
  var GH = 'M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z';
  function iconeGitHub() {
    var sv = document.createElementNS(SVG, 'svg');
    sv.setAttribute('viewBox', '0 0 16 16');
    sv.setAttribute('class', 'gh');
    sv.setAttribute('aria-hidden', 'true');
    var pa = document.createElementNS(SVG, 'path');
    pa.setAttribute('d', GH);
    sv.appendChild(pa);
    return sv;
  }

  function set(parte) {
    var mudouTela = ['secao', 'menu'].some(function (k) { return k in parte && parte[k] !== estado[k]; });
    for (var k in parte) estado[k] = parte[k];
    if (mudouTela) {
      estado.mobMenuAberto = false;
      fecharPainelConta();
      fecharModalAtivo(true);
    }
    desenhar();
    if (mudouTela) window.scrollTo(0, 0);
  }

  function gravarEndereco(secao, menu, itemId) {
    estado.atual = [secao, menu, itemId || ''];
    var u = new URLSearchParams();
    if (secao.id !== 'inicio') u.set('secao', secao.id);
    if (secao.menus.length > 1 && menu.id !== secao.menus[0].id) u.set('menu', menu.id);
    if (itemId) u.set('abrir', itemId);
    var f = estado.filtros[menu.id] || {};
    if (f.categoria) u.set('categoria', f.categoria);
    if (f.selo) u.set('selo', f.selo);
    if (f.ordem && f.ordem !== (ORDEM_PADRAO[menu.id] || 'categoria')) u.set('ordem', f.ordem);
    if (estado.busca.trim() && secao.id !== 'inicio') u.set('busca', estado.busca);
    if (estado.tema === 'claro') u.set('tema', 'claro');
    var novo = location.pathname + (u.toString() ? '?' + u.toString() : '') + location.hash;
    try { if (novo !== location.pathname + location.search + location.hash) history.replaceState(null, '', novo); } catch (e) { /* prévia sem histórico */ }
  }
  function gravarAtual() { if (estado.atual) gravarEndereco(estado.atual[0], estado.atual[1], estado.atual[2]); }

  function urlCompartilhar(secaoId, menuId, itemId) {
    var u = new URLSearchParams();
    if (secaoId && secaoId !== 'inicio') u.set('secao', secaoId);
    if (menuId && !(secaoId === 'inicio' && menuId === 'ca') && !(secaoId === 'skills' && menuId === 'sk')) u.set('menu', menuId);
    if (itemId) u.set('abrir', itemId);
    return location.origin + location.pathname + (u.toString() ? '?' + u.toString() : '');
  }

  // Salvos
  function salvo(chave) { return lerLocal(SALVOS_K, []).indexOf(chave) >= 0; }
  function alternarSalvo(chave) {
    var l = lerLocal(SALVOS_K, []), i = l.indexOf(chave);
    if (i >= 0) l.splice(i, 1); else l.unshift(chave);
    gravarLocal(SALVOS_K, l);
    salvoMudou(chave, i < 0);
    atualizarBadgeSalvos();
    return i < 0;
  }
  function atualizarBadgeSalvos() {
    var ns = lerLocal(SALVOS_K, []).length;
    var btn = raiz.querySelector('.menu-b[data-menu-id="sv"]');
    if (!btn) return;
    var old = btn.querySelector('.qtd');
    if (old) old.remove();
    if (ns > 0) {
      var qd = el('span', 'qtd', String(ns));
      qd.setAttribute('aria-label', ns === 1 ? '1 salvo' : ns + ' salvos');
      btn.appendChild(qd);
    }
  }
  function botaoSalvar(chave, nome, aoMudar) {
    var b = el('button', 'salvar');
    b.type = 'button';
    function pintar() {
      var on = salvo(chave);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.setAttribute('aria-label', (on ? 'Tirar dos salvos: ' : 'Salvar: ') + nome);
      b.title = on ? 'Tirar dos salvos' : 'Salvar para depois';
    }
    b.appendChild(ico(P.bookmark));
    pintar();
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      alternarSalvo(chave);
      pintar();
      if (aoMudar) aoMudar();
    });
    return b;
  }
  function aoMudarSalvo() {
    if (estado.secao === 'inicio' && estado.menu === 'sv') desenhar();
  }

  // Rolagem por URL
  var CHAVE_ROLAGEM = 'encaixou-rolagem';
  function lerRolagens() { try { return JSON.parse(sessionStorage.getItem(CHAVE_ROLAGEM) || '{}'); } catch (e) { return {}; } }
  function guardarRolagem() {
    try { var r = lerRolagens(); r[location.search || '?'] = window.scrollY; sessionStorage.setItem(CHAVE_ROLAGEM, JSON.stringify(r)); } catch (e) { /* sem armazenamento */ }
  }
  try { if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; } catch (e) { /* ok */ }
  var esperaRolagem = 0;
  window.addEventListener('scroll', function () { clearTimeout(esperaRolagem); esperaRolagem = setTimeout(guardarRolagem, 120); }, { passive: true });
  window.addEventListener('pagehide', guardarRolagem);

  // Copiar texto com fallback
  function copiarTexto(texto, aoOk) {
    function fallback() {
      var ta = el('textarea');
      ta.value = texto;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch (e) { /* ok */ }
      ta.remove();
      aoOk();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(texto).then(aoOk, fallback);
    } else fallback();
  }

  // Liquid Copy real do ZeroWing Prism (<encaixada-copy>, vendor/prism/copy.js)
  function textoChipCurto(url) {
    try {
      var u = new URL(url, location.href);
      var h = u.hostname.replace(/^www\./, '');
      return h.length > 15 ? h.slice(0, 14) + '…' : h;
    } catch (e) {
      return 'encaixou.ia.br';
    }
  }
  function botaoLiquidCopy(texto, rotulo, cls) {
    var wrap = el('span', 'prism-copy-slot ' + (cls || ''));
    var comp = document.createElement('encaixada-copy');
    comp.setAttribute('value', texto);
    comp.setAttribute('label', rotulo || 'Copiar link');
    comp.setAttribute('copied-label', 'Copiado');
    comp.setAttribute('chip-text', textoChipCurto(texto));
    wrap.appendChild(comp);
    return wrap;
  }

  // Share Bloom real do ZeroWing Prism (<encaixada-share>, vendor/prism/share.js, só links reais)
  function controleShareBloom(titulo, linkInterno, linkExterno) {
    var wrap = el('span', 'prism-share-slot share-bloom');
    var comp = document.createElement('encaixada-share');
    comp.setAttribute('title-text', titulo || 'Comunidade Encaixada');
    if (linkInterno) comp.setAttribute('internal-url', linkInterno);
    if (linkExterno) comp.setAttribute('external-url', linkExterno);
    if (typeof comp.setConfig === 'function') {
      comp.setConfig({ titulo: titulo, interno: linkInterno, externo: linkExterno });
    }
    wrap.appendChild(comp);
    return wrap;
  }

  // Navegação: uma lista única nomeada
  var DESTINOS = [
    { sid: 'inicio', mid: 'ca', nome: 'Explorar' },
    { sid: 'skills', mid: 'nv', nome: 'Atualizações' },
    { sid: 'skills', mid: 'sk', nome: 'Skills' },
    { sid: 'skills', mid: 'fb', nome: 'Ferramentas' },
    { sid: 'skills', mid: 'gm', nome: 'Gratuito para membros' },
    { sid: 'inicio', mid: 'sv', nome: 'Salvos' }
  ];
  function acharDestino(sid, mid) {
    var sec = DADOS.filter(function (x) { return x.id === sid; })[0];
    return { secao: sec, menu: sec.menus.filter(function (m) { return m.id === mid; })[0] };
  }
  function irPara(sid, mid, busca, filtrosExtras) {
    var next = { secao: sid, menu: mid, item: '', busca: busca || '' };
    if (filtrosExtras) estado.filtros[mid] = Object.assign({}, filtrosExtras);
    set(next);
  }

  // Índice único para busca viva e Salvos
  function indice() {
    var sec = DADOS.filter(function (x) { return x.id === 'skills'; })[0];
    var out = [];
    sec.menus.forEach(function (m) {
      m.itens.forEach(function (i) {
        if (m.id === 'nv') {
          out.push({ menu: m, i: i, chave: 'nov:' + i.link, tipoRotulo: 'Atualização', tit: i.titulo, sub: i.categoria, texto: (i.titulo + ' ' + i.aconteceu + ' ' + i.ganho + ' ' + i.fonte).toLowerCase() });
        } else if (m.id === 'fb') {
          out.push({ menu: m, i: i, chave: 'ferr:' + i.link, tipoRotulo: 'Ferramenta', tit: i.nome, sub: i.categoria + ' · ' + i.selo, texto: (i.nome + ' ' + i.descricao + ' ' + i.categoria + ' ' + i.selo).toLowerCase() });
        } else if (i.aberta) {
          var repo = (/github\.com\/([^/]+\/[^/#?]+)/.exec(i.link) || [, ''])[1];
          out.push({ menu: m, i: i, chave: 'skill:' + i.link, tipoRotulo: 'Skill', tit: i.nome, sub: repo + ' · ' + i.categoria, texto: (i.nome + ' ' + i.descricao + ' ' + i.categoria + ' ' + i.criador + ' ' + repo).toLowerCase() });
        }
      });
    });
    return out;
  }
  var GRUPO = { nv: 'Atualizações', sk: 'Skills', fb: 'Ferramentas' };

  function marcaDaAtualizacao(i) {
    var txt = ((i.titulo || '') + ' ' + (i.fonte || '') + ' ' + (i.link || '')).toLowerCase();
    if (/\bclaude\b|anthropic/.test(txt)) return { nome: 'Claude', src: 'img/marcas/claude.svg', claroBg: false };
    if (/chatgpt|\bopenai\b/.test(txt)) return { nome: 'ChatGPT', src: 'img/marcas/chatgpt.svg', claroBg: false };
    if (/\bgemini\b/.test(txt)) return { nome: 'Gemini', src: 'img/marcas/googlegemini.svg', claroBg: false };
    if (/\bgoogle\b|deepmind\.google|blog\.google/.test(txt)) return { nome: 'Google', src: 'img/marcas/google.svg', claroBg: true };
    if (/bigcommerce|commerce\.com/.test(txt)) return { nome: 'BigCommerce', src: 'img/marcas/bigcommerce.svg', claroBg: true };
    return null;
  }
  function badgeMarca(marca) {
    if (!marca) return null;
    var s = el('span', 'nov-marca' + (marca.claroBg ? ' is-claro' : ''));
    s.title = marca.nome;
    var img = el('img');
    img.src = marca.src;
    img.alt = marca.nome;
    img.width = 16;
    img.height = 16;
    img.loading = 'lazy';
    img.decoding = 'async';
    s.appendChild(img);
    s.appendChild(el('span', 'nov-marca-tx', marca.nome));
    return s;
  }

  function coresAurora(tema) {
    if (tema === 'claro') return { colors: '#bae6fd #93c5fd #c4b5fd #dbeafe', dim: '0.02' };
    return { colors: '#0ea5e9 #2563eb #4f46e5 #1e3a8a', dim: '0.52' };
  }

  function dataBR(iso) {
    if (!iso || iso.indexOf('-') < 0) return iso || '';
    var p = iso.split('-');
    return p[2] + '/' + p[1] + '/' + p[0];
  }
  function numeroEstrelas(i) { return i.estrelas ? Number(String(i.estrelas).replace(/[^0-9]/g, '')) : -1; }
  function partirResumo(t) {
    var m = /^(.{30,}?[.!?])\s+(?=["'(A-ZÁÉÍÓÚÂÊÔÃÕÇ0-9])/.exec(t);
    return m ? [m[1], t.slice(m[0].length)] : [t, t];
  }
  var SELO = { 'Grátis': 'gratis', 'Freemium': 'freemium', 'Pago': 'pago' };

  // ---------- Shell interno persistente (sidebar WebGL viva + aurora + pílula deslizante) ----------
  var shell = null;
  var obsHero = null;
  var _ultimaTelaKey = '';

  function criarAurora() {
    var au = el('div', 'ce-aurora');
    au.setAttribute('aria-hidden', 'true');
    ['a1', 'a2', 'a3', 'a4'].forEach(function (c) { au.appendChild(el('span', 'ce-orb ' + c)); });
    return au;
  }

  function atualizarVisibilidadeAnim() {
    var oculta = document.hidden;
    document.documentElement.classList.toggle('ce-pausado', oculta);
    if (shell && shell.lg) {
      if (oculta || semMovimento()) shell.lg.setAttribute('reduce-motion', '');
      else shell.lg.removeAttribute('reduce-motion');
    }
  }
  document.addEventListener('visibilitychange', atualizarVisibilidadeAnim);

  function ligarSpotlightCards(main) {
    if (!main || main._spotLigado) return;
    main._spotLigado = true;
    var podeHover = false;
    try { podeHover = matchMedia('(hover: hover) and (pointer: fine)').matches; } catch (e) { podeHover = false; }
    var cardAtivo = null, rafId = 0, px = 0, py = 0;

    function aplicar() {
      rafId = 0;
      if (!cardAtivo || !cardAtivo.isConnected) return;
      var r = cardAtivo.getBoundingClientRect();
      if (!r.width || !r.height) return;
      var x = px - r.left, y = py - r.top;
      cardAtivo.style.setProperty('--mx', x.toFixed(1) + 'px');
      cardAtivo.style.setProperty('--my', y.toFixed(1) + 'px');
      if (podeHover && !semMovimento()) {
        var nx = Math.max(-0.5, Math.min(0.5, x / r.width - 0.5));
        var ny = Math.max(-0.5, Math.min(0.5, y / r.height - 0.5));
        var max = cardAtivo.classList.contains('hero-card') ? 1.8 : 4.2;
        cardAtivo.style.setProperty('--rx', (-ny * max).toFixed(2) + 'deg');
        cardAtivo.style.setProperty('--ry', (nx * max).toFixed(2) + 'deg');
      }
    }
    function limpar(c) {
      if (!c) return;
      c.classList.remove('is-lit');
      c.style.removeProperty('--rx');
      c.style.removeProperty('--ry');
    }
    main.addEventListener('pointermove', function (e) {
      var alvo = e.target && e.target.closest ? e.target.closest('.exp-card, .ecard, .hero-card, .hero-mini') : null;
      if (alvo !== cardAtivo) {
        limpar(cardAtivo);
        cardAtivo = alvo;
        if (cardAtivo) cardAtivo.classList.add('is-lit');
      }
      if (!cardAtivo) return;
      px = e.clientX; py = e.clientY;
      if (!rafId) rafId = requestAnimationFrame(aplicar);
    }, { passive: true });
    main.addEventListener('pointerleave', function () {
      limpar(cardAtivo);
      cardAtivo = null;
    });
    main.addEventListener('pointerdown', function (e) {
      var alvo = e.target && e.target.closest ? e.target.closest('.exp-card, .ecard, .hero-mini') : null;
      if (!alvo) return;
      var r = alvo.getBoundingClientRect();
      alvo.style.setProperty('--mx', (e.clientX - r.left).toFixed(1) + 'px');
      alvo.style.setProperty('--my', (e.clientY - r.top).toFixed(1) + 'px');
      alvo.classList.add('is-lit');
    }, { passive: true });
  }

  function marcarStaggerCards(main) {
    var itens = main.querySelectorAll('.hero-card, .exp-card, .ecard');
    itens.forEach(function (node, idx) {
      node.style.setProperty('--i', String(Math.min(idx, 12)));
    });
  }

  function observarHeroOffscreen(main) {
    if (obsHero) { obsHero.disconnect(); obsHero = null; }
    var hero = main.querySelector('.hero-card');
    if (!hero || typeof IntersectionObserver === 'undefined') return;
    obsHero = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        hero.classList.toggle('is-offscreen', !en.isIntersecting);
      });
    }, { threshold: 0.05 });
    obsHero.observe(hero);
  }

  function posicionarPilulaAtiva(imediato) {
    if (!shell || !shell.pill || !shell.lista) return;
    var ativo = shell.lista.querySelector('.menu-b[aria-current="page"]');
    if (!ativo) {
      shell.pill.style.opacity = '0';
      return;
    }
    if (imediato || semMovimento()) shell.pill.classList.add('no-anim');
    var top = ativo.offsetTop;
    var left = ativo.offsetLeft;
    var w = ativo.offsetWidth;
    var h = ativo.offsetHeight;
    shell.pill.style.opacity = '1';
    shell.pill.style.width = w + 'px';
    shell.pill.style.height = h + 'px';
    shell.pill.style.transform = 'translate3d(' + left + 'px,' + top + 'px,0)';
    if (imediato || semMovimento()) {
      void shell.pill.offsetWidth;
      shell.pill.classList.remove('no-anim');
    }
  }

  var _resizeTmr = 0;
  window.addEventListener('resize', function () {
    clearTimeout(_resizeTmr);
    _resizeTmr = setTimeout(function () { posicionarPilulaAtiva(true); }, 60);
  });

  function atualizarRodapeConta(rod) {
    if (!rod) return;
    var antigo = rod.querySelector('.perfil-gatilho, .entrar-gatilho, .login-aviso');
    if (antigo) antigo.remove();
    var temaBtn = rod.querySelector('.tema-b');
    var novo = criarGatilhoConta();
    if (temaBtn) rod.insertBefore(novo, temaBtn);
    else rod.appendChild(novo);
  }

  function criarGatilhoConta() {
    if (AUTH.usuario) {
      var u = AUTH.usuario;
      var pg = el('button', 'perfil-gatilho');
      pg.type = 'button';
      pg.setAttribute('data-tooltip', u.nome);
      pg.setAttribute('aria-label', 'Abrir opções da conta de ' + u.nome);
      if (u.foto) {
        var av = el('img', 'perfil-foto');
        av.src = u.foto; av.alt = ''; av.width = 36; av.height = 36;
        av.referrerPolicy = 'no-referrer';
        av.setAttribute('referrerpolicy', 'no-referrer');
        pg.appendChild(av);
      } else pg.appendChild(el('span', 'eu', (u.nome || '?').charAt(0).toUpperCase()));
      var ptx = el('span', 'perfil-tx');
      ptx.appendChild(el('strong', '', u.nome.split(' ')[0]));
      ptx.appendChild(el('small', '', u.email));
      pg.appendChild(ptx);
      pg.addEventListener('click', function (e) { e.stopPropagation(); abrirPainelConta(pg); });
      return pg;
    }
    if (AUTH.indisponivel) {
      return el('p', 'login-aviso', 'Contas fora do ar. Salvos ficam neste aparelho.');
    }
    var eb = el('button', 'entrar-gatilho');
    eb.type = 'button';
    eb.setAttribute('data-tooltip', 'Entrar ou criar conta');
    eb.setAttribute('aria-label', 'Entrar ou criar conta');
    var ei = el('span', 'eu eu-visit'); ei.appendChild(ico(P.user)); eb.appendChild(ei);
    var etx = el('span', 'perfil-tx');
    etx.appendChild(el('strong', '', 'Entrar'));
    etx.appendChild(el('small', '', 'Sincronizar salvos'));
    eb.appendChild(etx);
    eb.addEventListener('click', function () { fecharMenuMobile(); abrirEntrada(); });
    return eb;
  }

  function atualizarTemaUI() {
    var claro = estado.tema === 'claro';
    document.documentElement.setAttribute('data-tema', estado.tema);
    if (shell && shell.lg) {
      var au = coresAurora(estado.tema);
      shell.lg.setAttribute('colors', au.colors);
      shell.lg.setAttribute('dim', au.dim);
    }
    raiz.querySelectorAll('button.tema-b').forEach(function (tb) {
      tb.setAttribute('aria-label', claro ? 'Trocar para o tema escuro' : 'Trocar para o tema claro');
      tb.setAttribute('aria-pressed', String(!claro));
      tb.title = claro ? 'Tema escuro' : 'Tema claro';
      var sw = tb.querySelector('encaixada-theme');
      if (sw && typeof sw.setDark === 'function') sw.setDark(!claro, true);
    });
    if (window.PRISM_ENCAIXADA && typeof window.PRISM_ENCAIXADA.syncTheme === 'function') {
      window.PRISM_ENCAIXADA.syncTheme(claro);
    }
  }

  function atualizarSidebarEstado(secao, menu, imediato) {
    if (!shell) return;
    raiz.className = 'app app-interna' + (estado.sbRecolhida ? ' sb-recolhida' : '') + (estado.mobMenuAberto ? ' mob-aberto' : '');
    var colBtn = shell.colBtn;
    if (colBtn) {
      colBtn.setAttribute('aria-expanded', String(!estado.sbRecolhida));
      colBtn.setAttribute('aria-label', estado.sbRecolhida ? 'Expandir barra lateral' : 'Recolher barra lateral');
      colBtn.title = estado.sbRecolhida ? 'Expandir barra lateral' : 'Recolher barra lateral';
    }
    var bm = raiz.querySelector('.mob-menu-btn');
    if (bm) bm.setAttribute('aria-expanded', String(estado.mobMenuAberto));
    shell.lista.querySelectorAll('.menu-b[data-menu-id]').forEach(function (b) {
      var ativo = b.getAttribute('data-menu-id') === menu.id;
      if (ativo) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
    atualizarBadgeSalvos();
    atualizarRodapeConta(shell.rod);
    atualizarTemaUI();
    requestAnimationFrame(function () { posicionarPilulaAtiva(imediato); });
  }

  function montarShellInterno(secao, menu) {
    raiz.textContent = '';
    raiz.className = 'app app-interna' + (estado.sbRecolhida ? ' sb-recolhida' : '') + (estado.mobMenuAberto ? ' mob-aberto' : '');
    raiz.appendChild(criarAurora());
    raiz.appendChild(barraMobile());
    var mobBackdrop = el('div', 'mob-backdrop');
    mobBackdrop.setAttribute('aria-hidden', 'true');
    mobBackdrop.addEventListener('click', function () { fecharMenuMobile(); });
    raiz.appendChild(mobBackdrop);

    var sb = sidebarLiquidGlass(secao, menu);
    raiz.appendChild(sb.wrap);

    var main = el('main', 'conteudo lista');
    main.id = 'lista';
    ligarSpotlightCards(main);
    raiz.appendChild(main);

    shell = {
      wrap: sb.wrap,
      lg: sb.lg,
      lista: sb.lista,
      pill: sb.pill,
      rod: sb.rod,
      colBtn: sb.colBtn,
      main: main
    };
    atualizarVisibilidadeAnim();
    return true;
  }

  // ---------- Render principal ----------
  function desenhar() {
    var foco = document.activeElement && document.activeElement.getAttribute && document.activeElement.getAttribute('data-foco');
    document.documentElement.setAttribute('data-tema', estado.tema);
    var secao = DADOS.filter(function (s) { return s.id === estado.secao; })[0] || DADOS[0];
    if (estado.item && !estado.menu) estado.menu = acharMenu(secao, estado.item);
    var menu = secao.menus.filter(function (m) { return m.id === estado.menu; })[0] || secao.menus[0];
    estado.secao = secao.id;
    estado.menu = menu.id;
    gravarEndereco(secao, menu, estado.item);

    var montouAgora = false;
    if (!shell || !shell.wrap || !shell.wrap.isConnected) {
      montouAgora = montarShellInterno(secao, menu);
    }

    var chaveTela = secao.id + ':' + menu.id;
    var mudouConteudo = montouAgora || _ultimaTelaKey !== chaveTela;
    var soTema = !montouAgora && _ultimaTelaKey === chaveTela && foco === 'tema';
    _ultimaTelaKey = chaveTela;

    atualizarSidebarEstado(secao, menu, montouAgora);

    if (!soTema) {
      var main = shell.main;
      main.setAttribute('aria-label', menu.nome);
      main.textContent = '';
      if (AUTH.recado) {
        var rc = el('p', 'conta-recado', AUTH.recado);
        rc.setAttribute('role', 'status');
        AUTH.recado = '';
        main.appendChild(rc);
      }

      if (secao.id === 'inicio') {
        if (menu.id === 'sv') paginaSalvos(main);
        else paginaExplorar(main);
      } else if (menu.id === 'nv') {
        paginaNovidades(main, menu);
      } else if (menu.id === 'sk') {
        paginaSkills(main, menu);
      } else if (menu.id === 'fb') {
        paginaFerramentas(main, menu);
      } else if (menu.id === 'gm') {
        paginaGratuito(main);
      }

      marcarStaggerCards(main);
      observarHeroOffscreen(main);

      if (mudouConteudo && !semMovimento()) {
        main.classList.remove('ce-view-in');
        void main.offsetWidth;
        main.classList.add('ce-view-in');
      }
    }

    if (foco) {
      var f = raiz.querySelector('[data-foco="' + foco + '"]');
      if (f) f.focus();
    }

    // Se a URL pediu para abrir um card (?abrir=...), abre o modal uma vez
    if (estado.item && !estado.abrirInicialFeito) {
      estado.abrirInicialFeito = true;
      var alvoItem = menu.itens.filter(function (x) { return x.id === estado.item; })[0];
      if (alvoItem) {
        setTimeout(function () {
          if (menu.id === 'nv') abrirModalNovidade(alvoItem, null);
          else if (menu.id === 'sk') abrirModalSkill(alvoItem, null);
          else if (menu.id === 'fb') abrirModalFerramenta(alvoItem, null);
        }, 0);
      }
    }
  }

  // Barra mobile compacta (<= 56rem)
  function barraMobile() {
    var b = el('header', 'mob-topo');
    var marca = el('a', 'mob-marca');
    marca.href = '../';
    marca.setAttribute('aria-label', 'encaixou.ia, página inicial');
    var im = el('img');
    im.src = 'img/logo-encaixou-simbolo.png?v=20261221a';
    im.alt = '';
    im.width = 28;
    im.height = 28;
    marca.appendChild(im);
    var mtx = el('span', 'mob-marca-tx');
    mtx.appendChild(el('strong', 'mob-marca-pre', 'Comunidade '));
    mtx.appendChild(el('span', 'sinal', 'Encaixada'));
    marca.appendChild(mtx);
    b.appendChild(marca);

    var acoes = el('div', 'mob-acoes');
    var bs = botaoIcone(P.search, 'Buscar na comunidade', 'mob-btn', function () { abrirBuscaViva(); });
    bs.setAttribute('data-foco', 'mob-busca');
    acoes.appendChild(bs);
    acoes.appendChild(botaoTema('mob-btn mob-tema-prism'));
    var bConta = botaoIcone(P.user, AUTH.usuario ? 'Sua conta' : 'Entrar na conta', 'mob-btn mob-conta-btn', function (e) {
      e.stopPropagation();
      if (AUTH.usuario) abrirPainelConta(bConta);
      else abrirEntrada();
    });
    acoes.appendChild(bConta);
    b.appendChild(acoes);
    return b;
  }
  function fecharMenuMobile() {
    estado.mobMenuAberto = false;
    raiz.classList.remove('mob-aberto');
    var bm = raiz.querySelector('.mob-menu-btn');
    if (bm) bm.setAttribute('aria-expanded', 'false');
  }

  // Botão de tema com Theme Switch oficial do ZeroWing Prism (<encaixada-theme>, vendor/prism/mode.js)
  function botaoTema(cls) {
    var claro = estado.tema === 'claro';
    var tb = el('button', 'tema-b ' + (cls || ''));
    tb.type = 'button';
    tb.setAttribute('data-foco', 'tema');
    tb.setAttribute('aria-label', claro ? 'Trocar para o tema escuro' : 'Trocar para o tema claro');
    tb.setAttribute('aria-pressed', String(!claro));
    tb.title = claro ? 'Tema escuro' : 'Tema claro';
    var sw = document.createElement('encaixada-theme');
    sw.className = 'prism-theme-el';
    sw.setAttribute('theme', estado.tema);
    tb.appendChild(sw);
    tb.addEventListener('click', function () {
      var novoTema = estado.tema === 'claro' ? 'escuro' : 'claro';
      set({ tema: novoTema });
    });
    return tb;
  }

  // Sidebar flutuante com Zerowing <liquid-glass> (MIT, vendor/liquid-glass.js)
  var painelConta = null;
  function fecharPainelConta() {
    if (painelConta) { painelConta.remove(); painelConta = null; }
  }
  function abrirPainelConta(origem) {
    if (painelConta) { fecharPainelConta(); return; }
    var u = AUTH.usuario;
    var p = el('div', 'conta-painel');
    p.setAttribute('role', 'dialog');
    p.setAttribute('aria-label', 'Sua conta');
    var cab = el('div', 'conta-painel-cab');
    if (u.foto) {
      var im = el('img', 'perfil-foto');
      im.src = u.foto; im.alt = ''; im.width = 40; im.height = 40;
      im.referrerPolicy = 'no-referrer';
      im.setAttribute('referrerpolicy', 'no-referrer');
      cab.appendChild(im);
    } else cab.appendChild(el('span', 'eu', (u.nome || '?').charAt(0).toUpperCase()));
    var tx = el('div', 'conta-painel-tx');
    tx.appendChild(el('strong', '', u.nome));
    tx.appendChild(el('small', '', u.email));
    cab.appendChild(tx);
    p.appendChild(cab);

    var ac = el('div', 'conta-painel-acoes');
    var claro = estado.tema === 'claro';
    var btTema = el('button', 'conta-acao');
    btTema.type = 'button';
    btTema.appendChild(ico(claro ? P.moon : P.sun));
    btTema.appendChild(el('span', '', claro ? 'Usar tema escuro' : 'Usar tema claro'));
    btTema.addEventListener('click', function () { fecharPainelConta(); set({ tema: claro ? 'escuro' : 'claro' }); });
    ac.appendChild(btTema);

    var dados = el('a', 'conta-acao');
    dados.href = '../privacidade/#comunidade';
    dados.appendChild(ico(P.shield));
    dados.appendChild(el('span', '', 'Privacidade e meus dados'));
    ac.appendChild(dados);

    var sair = el('button', 'conta-acao');
    sair.type = 'button';
    sair.appendChild(ico(P.logout));
    sair.appendChild(el('span', '', 'Sair da conta'));
    sair.addEventListener('click', function () { fecharPainelConta(); sairDaConta(); });
    ac.appendChild(sair);

    var ap = el('button', 'conta-acao conta-apagar');
    ap.type = 'button';
    ap.appendChild(ico(P.trash));
    ap.appendChild(el('span', '', 'Apagar minha conta'));
    ap.addEventListener('click', function () { fecharPainelConta(); apagarConta(); });
    ac.appendChild(ap);
    p.appendChild(ac);

    document.body.appendChild(p);
    painelConta = p;
    var r = origem.getBoundingClientRect();
    var left = Math.min(Math.max(12, r.left), Math.max(12, window.innerWidth - 280));
    var bottom = Math.max(12, window.innerHeight - r.top + 8);
    p.style.left = left + 'px';
    p.style.bottom = bottom + 'px';

    function fora(ev) { if (!p.contains(ev.target) && !origem.contains(ev.target)) fechar(); }
    function esc(ev) { if (ev.key === 'Escape') { fechar(); origem.focus(); } }
    function fechar() {
      document.removeEventListener('click', fora);
      document.removeEventListener('keydown', esc);
      fecharPainelConta();
    }
    setTimeout(function () { document.addEventListener('click', fora); }, 0);
    document.addEventListener('keydown', esc);
  }

  function sidebarLiquidGlass(secao, menu) {
    var wrap = el('aside', 'sb-wrap');
    var au = coresAurora(estado.tema);
    var lg = document.createElement('liquid-glass');
    lg.className = 'sidebar-glass';
    lg.setAttribute('backdrop', 'aurora');
    lg.setAttribute('colors', au.colors);
    lg.setAttribute('dim', au.dim);
    if (semMovimento()) lg.setAttribute('reduce-motion', '');

    var n = el('nav', 'menus');
    n.setAttribute('aria-label', 'Comunidade');
    n.setAttribute('glass', '');

    // Topo: marca oficial + botão recolher
    var topo = el('div', 'sb-topo');
    var m = el('a', 'menus-marca');
    m.href = '../';
    m.setAttribute('aria-label', 'encaixou.ia, página inicial');
    var im = el('img');
    im.src = 'img/logo-encaixou-simbolo.png?v=20261221a';
    im.alt = '';
    im.width = 34;
    im.height = 34;
    m.appendChild(im);
    var mt = el('span', 'menus-marca-tx');
    mt.appendChild(el('strong', '', 'Comunidade'));
    mt.appendChild(el('span', 'sb-marca-sub', 'Encaixada'));
    m.appendChild(mt);
    topo.appendChild(m);

    var colBtn = el('button', 'sb-colapsar');
    colBtn.type = 'button';
    colBtn.setAttribute('aria-label', estado.sbRecolhida ? 'Expandir barra lateral' : 'Recolher barra lateral');
    colBtn.title = estado.sbRecolhida ? 'Expandir barra lateral' : 'Recolher barra lateral';
    colBtn.setAttribute('aria-expanded', String(!estado.sbRecolhida));
    colBtn.appendChild(ico(P.panelLeft));
    colBtn.addEventListener('click', function () {
      estado.sbRecolhida = !estado.sbRecolhida;
      try { localStorage.setItem(SB_RECOLHIDA_K, estado.sbRecolhida ? '1' : '0'); } catch (e) { /* ok */ }
      raiz.classList.toggle('sb-recolhida', estado.sbRecolhida);
      colBtn.setAttribute('aria-expanded', String(!estado.sbRecolhida));
      colBtn.setAttribute('aria-label', estado.sbRecolhida ? 'Expandir barra lateral' : 'Recolher barra lateral');
      colBtn.title = estado.sbRecolhida ? 'Expandir barra lateral' : 'Recolher barra lateral';
      setTimeout(function () { posicionarPilulaAtiva(false); }, 60);
      setTimeout(function () { posicionarPilulaAtiva(true); }, 260);
    });
    topo.appendChild(colBtn);
    n.appendChild(topo);

    // Busca em pílula com atalho visível
    var sbBusca = el('button', 'sb-busca');
    sbBusca.type = 'button';
    sbBusca.setAttribute('aria-label', 'Buscar em atualizações, skills e ferramentas');
    sbBusca.setAttribute('data-tooltip', 'Buscar');
    sbBusca.appendChild(ico(P.search));
    sbBusca.appendChild(el('span', 'sb-busca-tx', 'Buscar'));
    var kbd = el('kbd', 'sb-busca-kbd', ehMac() ? '⌘K' : 'Ctrl K');
    sbBusca.appendChild(kbd);
    sbBusca.addEventListener('click', function () { fecharMenuMobile(); abrirBuscaViva(); });
    n.appendChild(sbBusca);

    // Lista única nomeada rolável com pílula luminosa deslizante
    var lista = el('div', 'menus-lista');
    var pill = el('span', 'sb-active-pill');
    pill.setAttribute('aria-hidden', 'true');
    lista.appendChild(pill);

    var nSalvos = lerLocal(SALVOS_K, []).length;
    DESTINOS.forEach(function (d) {
      var x = acharDestino(d.sid, d.mid);
      var b = el('button', 'menu-b');
      b.type = 'button';
      b.setAttribute('data-menu-id', d.mid);
      b.setAttribute('data-tooltip', d.nome);
      b.setAttribute('aria-label', d.nome);
      if (x.secao.id === secao.id && x.menu.id === menu.id) b.setAttribute('aria-current', 'page');
      var i = el('span', 'menu-i');
      i.appendChild(ico(x.menu.d));
      b.appendChild(i);
      b.appendChild(el('span', 'menu-t', d.nome));
      if (d.mid === 'sv' && nSalvos > 0) {
        var qd = el('span', 'qtd', String(nSalvos));
        qd.setAttribute('aria-label', nSalvos === 1 ? '1 salvo' : nSalvos + ' salvos');
        b.appendChild(qd);
      }
      b.addEventListener('click', function () { irPara(d.sid, d.mid); });
      lista.appendChild(b);
    });

    // Separador visual para ações extras
    lista.appendChild(el('div', 'menus-div'));

    var ap = el('button', 'menu-b menu-apoio');
    ap.type = 'button';
    ap.setAttribute('data-foco', 'apoiar');
    ap.setAttribute('data-tooltip', 'Seja um apoiador');
    ap.setAttribute('aria-label', 'Seja um apoiador');
    var api = el('span', 'menu-i'); api.appendChild(ico(P.heart)); ap.appendChild(api);
    ap.appendChild(el('span', 'menu-t', 'Seja um apoiador'));
    ap.addEventListener('click', function () { fecharMenuMobile(); abrirApoio(); });
    lista.appendChild(ap);

    var pv = el('a', 'menu-b porta-volta');
    pv.href = '../';
    pv.setAttribute('data-tooltip', 'Para meu negócio');
    pv.setAttribute('aria-label', 'Para meu negócio');
    var pvi = el('span', 'menu-i'); pvi.appendChild(ico(P.briefcase)); pv.appendChild(pvi);
    pv.appendChild(el('span', 'menu-t', 'Para meu negócio'));
    lista.appendChild(pv);
    n.appendChild(lista);

    // Rodapé fixo com avatar / entrar + Theme Switch oficial do Prism
    var rod = el('div', 'menus-rod');
    rod.appendChild(criarGatilhoConta());
    rod.appendChild(botaoTema('sb-tema'));
    n.appendChild(rod);

    lg.appendChild(n);
    wrap.appendChild(lg);
    return { wrap: wrap, lg: lg, lista: lista, pill: pill, rod: rod, colBtn: colBtn };
  }

  // ---------- Atalho global de busca (Ctrl/Cmd + K) ----------
  document.addEventListener('keydown', function (e) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      if (raiz.classList.contains('app-entrada')) return;
      e.preventDefault();
      abrirBuscaViva();
    }
  });

  var buscaDialog = null;
  function abrirBuscaViva() {
    if (buscaDialog) {
      var curInp = buscaDialog.querySelector('input');
      if (curInp) curInp.focus();
      return;
    }
    var origem = document.activeElement;
    var ov = el('div', 'frost-overlay busca-overlay');
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-label', 'Buscar na comunidade');

    var cx = el('div', 'busca-modal');

    // Palco óptico oficial do ZeroWing Prism (<encaixada-search>, vendor/prism/search.js)
    var prismShell = el('div', 'busca-prism-wrap');
    var prismEl = document.createElement('encaixada-search');
    prismEl.className = 'busca-prism-el';
    prismEl.setAttribute('aria-hidden', 'true');
    prismShell.appendChild(prismEl);

    var topo = el('div', 'busca-modal-topo');
    topo.appendChild(ico(P.search));
    var inp = el('input', 'busca-modal-inp');
    inp.type = 'search';
    inp.placeholder = 'Buscar novidades, skills ou ferramentas';
    inp.setAttribute('aria-label', 'Buscar em toda a comunidade');
    topo.appendChild(inp);
    var badge = el('span', 'busca-modal-qtd', '');
    badge.hidden = true;
    topo.appendChild(badge);
    var fx = botaoIcone(P.x, 'Fechar busca', 'p', fechar);
    topo.appendChild(fx);
    prismShell.appendChild(topo);
    cx.appendChild(prismShell);

    var res = el('div', 'busca-modal-res');
    res.setAttribute('aria-live', 'polite');
    cx.appendChild(res);

    var idx = indice();
    function renderizar() {
      var t = inp.value.trim().toLowerCase();
      res.textContent = '';
      if (!t) {
        badge.hidden = true;
        if (typeof prismEl.updateLive === 'function') prismEl.updateLive('', 0);
        var dica = el('div', 'busca-dica');
        dica.appendChild(el('p', '', 'Digite uma palavra, como "vídeo", "planilha", "n8n" ou "WhatsApp".'));
        var atalhos = el('div', 'busca-atalhos');
        ['vídeo', 'planilha', 'WhatsApp', 'n8n'].forEach(function (sug) {
          var p = el('button', 'pilula', sug);
          p.type = 'button';
          p.addEventListener('click', function () { inp.value = sug; renderizar(); inp.focus(); });
          atalhos.appendChild(p);
        });
        dica.appendChild(atalhos);
        res.appendChild(dica);
        return;
      }
      var achados = idx.filter(function (x) { return x.texto.indexOf(t) >= 0 || x.tit.toLowerCase().indexOf(t) >= 0; });
      badge.hidden = false;
      badge.textContent = achados.length === 1 ? '1 resultado' : achados.length + ' resultados';
      badge.classList.remove('pop');
      void badge.offsetWidth;
      badge.classList.add('pop');
      if (typeof prismEl.updateLive === 'function') prismEl.updateLive(t, achados.length);
      if (!achados.length) {
        res.appendChild(el('p', 'busca-vazio', 'Nada encontrado para "' + inp.value.trim() + '".'));
        return;
      }
      ['nv', 'sk', 'fb'].forEach(function (mid) {
        var g = achados.filter(function (x) { return x.menu.id === mid; });
        if (!g.length) return;
        var box = el('section', 'busca-grupo');
        box.appendChild(el('h2', '', GRUPO[mid] + ' · ' + g.length));
        g.slice(0, 6).forEach(function (x) {
          var b = el('button', 'busca-res');
          b.type = 'button';
          var esq = el('span', 'busca-res-tx');
          esq.appendChild(el('strong', '', x.tit));
          esq.appendChild(el('small', '', x.sub));
          b.appendChild(esq);
          b.appendChild(el('span', 'busca-res-selo', x.tipoRotulo));
          b.addEventListener('click', function () {
            fechar();
            irPara('skills', mid, inp.value.trim());
          });
          box.appendChild(b);
        });
        if (g.length > 6) {
          var mais = el('button', 'btn-mais', 'Ver todos os ' + g.length + ' em ' + GRUPO[mid] + ' →');
          mais.type = 'button';
          mais.addEventListener('click', function () { fechar(); irPara('skills', mid, inp.value.trim()); });
          box.appendChild(mais);
        }
        res.appendChild(box);
      });
    }
    inp.addEventListener('input', renderizar);
    renderizar();

    ov.appendChild(cx);
    ov.addEventListener('click', function (e) { if (e.target === ov) fechar(); });
    document.body.appendChild(ov);
    document.documentElement.classList.add('com-zoom');
    buscaDialog = ov;
    requestAnimationFrame(function () {
      if (typeof prismEl.openLive === 'function') prismEl.openLive();
    });
    setTimeout(function () { inp.focus(); }, 10);

    function esc(e) { if (e.key === 'Escape') { e.preventDefault(); fechar(); } }
    document.addEventListener('keydown', esc);
    function fechar() {
      document.removeEventListener('keydown', esc);
      if (buscaDialog) { buscaDialog.remove(); buscaDialog = null; }
      document.documentElement.classList.remove('com-zoom');
      if (origem && origem.isConnected && origem.focus) origem.focus({ preventScroll: true });
    }
  }

  // ---------- Tela Explorar (só cards essenciais!) ----------
  function paginaExplorar(main) {
    var cab = el('header', 'exp-cab');
    var saudacao = AUTH.usuario ? 'Olá, ' + AUTH.usuario.nome.split(' ')[0] : 'Comunidade Encaixada';
    var h = el('h1', 'exp-titulo', saudacao);
    cab.appendChild(h);
    cab.appendChild(el('p', 'exp-sub', AUTH.usuario ? 'O que você quer explorar hoje?' : 'Atualizações, skills e ferramentas de IA para o seu negócio.'));
    main.appendChild(cab);

    var nvMenu = acharDestino('skills', 'nv').menu;
    var skMenu = acharDestino('skills', 'sk').menu;
    var fbMenu = acharDestino('skills', 'fb').menu;
    var gmLista = C.GRATUITO || [];
    var salvosLista = lerLocal(SALVOS_K, []);
    var nGratis = fbMenu.itens.filter(function (x) { return x.selo === 'Grátis'; }).length;
    var nCasa = skMenu.itens.filter(function (x) { return !x.aberta; }).length;

    // Card grande: Atualização do dia (borda animada da marca + ações reais Prism Liquid Copy e Share Bloom)
    if (nvMenu.itens.length) {
      var primeira = nvMenu.itens[0];
      var edicao = primeira.categoria;
      var daEdicao = nvMenu.itens.filter(function (x) { return x.categoria === edicao; });
      var hero = el('section', 'hero-card');
      hero.setAttribute('aria-label', 'Atualização do dia');

      var heroArte = el('div', 'hero-arte');
      heroArte.setAttribute('aria-hidden', 'true');
      heroArte.appendChild(el('span', 'hero-camada c1'));
      heroArte.appendChild(el('span', 'hero-camada c2'));
      heroArte.appendChild(el('span', 'hero-camada c3'));
      hero.appendChild(heroArte);

      var heroCorpo = el('div', 'hero-corpo');
      var heroTopRow = el('div', 'hero-top-row');
      var topoPill = el('span', 'hero-pill');
      topoPill.appendChild(ico(P.spark));
      topoPill.appendChild(el('span', '', 'Atualização do dia'));
      heroTopRow.appendChild(topoPill);
      var heroMarca = badgeMarca(marcaDaAtualizacao(primeira));
      if (heroMarca) heroTopRow.appendChild(heroMarca);
      heroCorpo.appendChild(heroTopRow);

      heroCorpo.appendChild(el('h2', 'hero-tit', primeira.titulo));
      heroCorpo.appendChild(el('p', 'hero-meta', edicao + ' · ' + daEdicao.length + (daEdicao.length === 1 ? ' atualização' : ' atualizações')));

      // 3 assuntos reais da edição em mini-linhas clicáveis
      var trio = el('div', 'hero-trio');
      daEdicao.slice(0, 3).forEach(function (n, idx) {
        var b = el('button', 'hero-mini');
        b.type = 'button';
        var ic = el('span', 'hero-mini-i');
        ic.appendChild(ico(idx === 0 ? P.trending : idx === 1 ? P.zap : P.bell));
        b.appendChild(ic);
        b.appendChild(el('span', 'hero-mini-tx', n.titulo));
        b.addEventListener('click', function () { abrirModalNovidade(n, b); });
        trio.appendChild(b);
      });
      heroCorpo.appendChild(trio);

      var heroAcoes = el('div', 'hero-acoes');
      var cta = el('button', 'bt p hero-cta', 'Abrir edição');
      cta.type = 'button';
      cta.appendChild(ico(P.arrowRight));
      cta.addEventListener('click', function () {
        irPara('skills', 'nv', '', { categoria: edicao });
      });
      heroAcoes.appendChild(cta);

      var linkLead = urlCompartilhar('skills', 'nv', primeira.id);
      heroAcoes.appendChild(botaoLiquidCopy(linkLead, 'Copiar link', 'hero-prism-copy'));
      heroAcoes.appendChild(controleShareBloom(primeira.titulo, linkLead, primeira.link));
      heroCorpo.appendChild(heroAcoes);
      hero.appendChild(heroCorpo);
      main.appendChild(hero);
    }

    // Grade de cards pequenos essenciais (título, número real, 1 linha, 1 selo, 1 ação)
    var ultimoSalvoTxt = 'Seus conteúdos favoritos';
    if (salvosLista.length) {
      var mapaIdx = {};
      indice().forEach(function (x) { mapaIdx[x.chave] = x; });
      for (var sIdx = 0; sIdx < salvosLista.length; sIdx++) {
        if (mapaIdx[salvosLista[sIdx]]) { ultimoSalvoTxt = mapaIdx[salvosLista[sIdx]].tit; break; }
      }
    }

    var grade = el('div', 'exp-grade');
    var cards = [
      {
        cls: 'card-azul', ic: P.layers, tit: 'Skills', num: String(skMenu.itens.length), numLeg: 'skills prontas',
        linha: 'Instruções para seu agente', selo: nCasa + ' da casa',
        acao: function () { irPara('skills', 'sk'); }
      },
      {
        cls: 'card-violeta', ic: P.wrench, tit: 'Ferramentas', num: String(fbMenu.itens.length), numLeg: 'ferramentas úteis',
        linha: 'Bastidores para rodar', selo: nGratis + ' gratuitas', seloCls: 'selo-gratis',
        acao: function () { irPara('skills', 'fb'); }
      },
      {
        cls: 'card-ciano', ic: P.bookmark, tit: 'Salvos', num: String(salvosLista.length), numLeg: salvosLista.length === 1 ? 'item salvo' : 'itens salvos',
        linha: ultimoSalvoTxt, selo: AUTH.usuario && salvosNaConta ? 'Na sua conta' : 'Neste aparelho',
        acao: function () { irPara('inicio', 'sv'); }
      },
      {
        cls: 'card-ciano', ic: P.gift, tit: 'Gratuito para membros', num: String(gmLista.length), numLeg: 'iniciativas',
        linha: 'Ideias sem data marcada', selo: 'Para membros',
        acao: function () { irPara('skills', 'gm'); }
      },
      {
        cls: 'card-violeta', ic: P.heart, tit: 'Seja um apoiador',
        linha: 'Ajude a manter gratuita', selo: 'Pix livre', seloCls: 'selo-violeta',
        acao: abrirApoio
      },
      {
        cls: 'card-negocio', ic: P.briefcase, tit: 'Para meu negócio',
        linha: 'Sob medida encaixou.ia', selo: 'Sob medida', seloCls: 'selo-laranja',
        href: '../'
      }
    ];

    cards.forEach(function (c) {
      var tag = c.href ? 'a' : 'button';
      var b = el(tag, 'exp-card ' + c.cls);
      if (c.href) b.href = c.href;
      else { b.type = 'button'; b.addEventListener('click', c.acao); }

      var topo = el('div', 'exp-card-topo');
      var ic = el('span', 'exp-card-i');
      ic.appendChild(ico(c.ic));
      topo.appendChild(ic);
      if (c.num != null) {
        var nm = el('div', 'exp-card-num');
        nm.appendChild(el('strong', '', c.num));
        nm.appendChild(el('span', '', c.numLeg));
        topo.appendChild(nm);
      }
      b.appendChild(topo);

      var meio = el('div', 'exp-card-meio');
      meio.appendChild(el('h3', 'exp-card-tit', c.tit));
      meio.appendChild(el('p', 'exp-card-lin', c.linha));
      b.appendChild(meio);

      var rod = el('div', 'exp-card-rod');
      rod.appendChild(el('span', 'selo-pilula ' + (c.seloCls || ''), c.selo));
      var seta = el('span', 'exp-card-seta');
      seta.setAttribute('aria-hidden', 'true');
      seta.appendChild(ico(P.arrowRight));
      rod.appendChild(seta);
      b.appendChild(rod);
      grade.appendChild(b);
    });
    main.appendChild(grade);
  }

  // ---------- Tela Novidades (grade de cards compactos + filtros em pílula) ----------
  var _filtroCleanup = null;
  function limparListenersFiltro() {
    if (_filtroCleanup) { _filtroCleanup(); _filtroCleanup = null; }
  }

  function cabecalhoPagina(main, titulo, subtitulo, placeholderBusca, onInput, filtroDrop) {
    if (!filtroDrop) limparListenersFiltro();
    var cab = el('header', 'pag-cab');
    var esq = el('div', 'pag-cab-tx');
    esq.appendChild(el('h1', 'pag-tit', titulo));
    esq.appendChild(el('span', 'pag-sub', subtitulo));
    cab.appendChild(esq);
    if (placeholderBusca || filtroDrop) {
      var controles = el('div', 'pag-controles');
      if (placeholderBusca) {
        var bl = el('label', 'busca-inline');
        bl.appendChild(ico(P.search));
        var inp = el('input');
        inp.type = 'search';
        inp.value = estado.busca;
        inp.placeholder = placeholderBusca;
        inp.setAttribute('aria-label', placeholderBusca);
        inp.setAttribute('data-foco', 'busca');
        inp.addEventListener('input', function () {
          estado.busca = inp.value;
          gravarAtual();
          onInput();
        });
        bl.appendChild(inp);
        controles.appendChild(bl);
        cab._inp = inp;
      }
      if (filtroDrop) controles.appendChild(filtroDrop);
      cab.appendChild(controles);
    }
    main.appendChild(cab);
    return cab;
  }

  function criarFiltroSuspenso(idUnico, secoes, aoLimpar) {
    limparListenersFiltro();
    var wrap = el('div', 'filtro-drop');
    var painelId = 'filtro-painel-' + idUnico;
    var btn = el('button', 'filtro-btn');
    btn.type = 'button';
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-haspopup', 'dialog');
    btn.setAttribute('aria-controls', painelId);
    btn.appendChild(ico('M4 6h16M7 12h10M10 18h4', 'filtro-ico'));
    var btnTx = el('span', 'filtro-btn-tx', 'Filtros');
    btn.appendChild(btnTx);
    var badge = el('span', 'filtro-badge', '');
    badge.hidden = true;
    btn.appendChild(badge);
    btn.appendChild(ico(P.chevronDown, 'filtro-chev'));
    wrap.appendChild(btn);

    var painel = el('div', 'filtro-painel');
    painel.id = painelId;
    painel.setAttribute('role', 'dialog');
    painel.setAttribute('aria-label', 'Filtros');
    painel.hidden = true;

    var pCab = el('div', 'filtro-painel-cab');
    pCab.appendChild(el('span', 'filtro-painel-tit', 'Filtros'));
    var btLimpar = el('button', 'filtro-limpar', 'Limpar filtros');
    btLimpar.type = 'button';
    btLimpar.addEventListener('click', function () {
      aoLimpar();
      sincronizar();
    });
    pCab.appendChild(btLimpar);
    painel.appendChild(pCab);

    var pCorpo = el('div', 'filtro-painel-corpo');
    var gruposDom = [];
    secoes.forEach(function (sec) {
      var box = el('section', 'filtro-secao');
      box.appendChild(el('h3', 'filtro-secao-tit', sec.titulo));
      var ops = el('div', 'filtro-ops ' + (sec.cls || '') + (sec.opcoes.length > 5 ? ' filtro-ops-grade' : ''));
      ops.setAttribute('role', 'group');
      ops.setAttribute('aria-label', sec.ariaLabel || sec.titulo);
      var botoes = [];
      sec.opcoes.forEach(function (o) {
        var b = el('button', 'pilula filtro-op' + (o.cls ? ' ' + o.cls : ''));
        b.type = 'button';
        b.setAttribute('data-val', o.valor);
        var ativo = sec.get() === o.valor;
        b.setAttribute('aria-pressed', String(ativo));
        var lbl = el('span', 'filtro-op-tx', o.rotulo);
        b.appendChild(lbl);
        var ck = ico(P.check, 'filtro-op-ck');
        b.appendChild(ck);
        b.addEventListener('click', function () {
          sec.set(o.valor);
          sincronizar();
        });
        ops.appendChild(b);
        botoes.push({ el: b, val: o.valor, rotulo: o.rotulo });
      });
      box.appendChild(ops);
      pCorpo.appendChild(box);
      gruposDom.push({ sec: sec, botoes: botoes });
    });
    painel.appendChild(pCorpo);

    var pRod = el('div', 'filtro-painel-rod');
    var cont = el('span', 'filtro-cont', '');
    pRod.appendChild(cont);
    var btFechar = el('button', 'filtro-fechar', 'Ver resultados');
    btFechar.type = 'button';
    btFechar.addEventListener('click', function () { fechar(true); });
    pRod.appendChild(btFechar);
    painel.appendChild(pRod);

    wrap.appendChild(painel);

    var aberto = false;
    function sincronizar() {
      var ativos = [];
      gruposDom.forEach(function (g) {
        var val = g.sec.get();
        var padrao = g.sec.padrao || '';
        g.botoes.forEach(function (b) {
          b.el.setAttribute('aria-pressed', String(b.val === val));
        });
        if (val !== padrao) {
          var achado = g.botoes.filter(function (b) { return b.val === val; })[0];
          if (achado) ativos.push(g.sec.resumo ? g.sec.resumo(achado.rotulo) : achado.rotulo);
        }
      });
      var n = ativos.length;
      btn.setAttribute('data-ativo', String(n > 0));
      badge.hidden = n === 0;
      badge.textContent = n > 0 ? String(n) : '';
      btnTx.textContent = n > 0 ? ativos.join(' · ') : 'Filtros';
      btn.title = n > 0 ? 'Filtros ativos: ' + ativos.join(', ') : 'Abrir filtros';
      btLimpar.disabled = n === 0;
    }

    function abrir() {
      if (aberto) return;
      aberto = true;
      painel.hidden = false;
      btn.setAttribute('aria-expanded', 'true');
      wrap.classList.add('is-aberto');
      posicionar();
    }
    function fechar(devolverFoco) {
      if (!aberto) return;
      aberto = false;
      painel.hidden = true;
      btn.setAttribute('aria-expanded', 'false');
      wrap.classList.remove('is-aberto');
      if (devolverFoco && btn.isConnected) btn.focus({ preventScroll: true });
    }
    function posicionar() {
      if (window.innerWidth <= 896) {
        painel.style.maxHeight = '';
        return;
      }
      var r = btn.getBoundingClientRect();
      var espacoAbaixo = Math.max(280, window.innerHeight - r.bottom - 20);
      painel.style.maxHeight = Math.min(640, espacoAbaixo) + 'px';
    }

    btn.addEventListener('click', function (ev) {
      ev.stopPropagation();
      if (aberto) fechar(false);
      else abrir();
    });

    function aoClicarFora(ev) {
      if (!wrap.isConnected) { limparListenersFiltro(); return; }
      if (aberto && !wrap.contains(ev.target)) fechar(false);
    }
    function aoTecla(ev) {
      if (!wrap.isConnected) { limparListenersFiltro(); return; }
      if (ev.key === 'Escape' && aberto) {
        ev.preventDefault();
        ev.stopPropagation();
        fechar(true);
      }
    }
    function aoRedimensionar() {
      if (aberto) posicionar();
    }
    document.addEventListener('click', aoClicarFora);
    document.addEventListener('keydown', aoTecla, true);
    window.addEventListener('resize', aoRedimensionar);
    _filtroCleanup = function () {
      document.removeEventListener('click', aoClicarFora);
      document.removeEventListener('keydown', aoTecla, true);
      window.removeEventListener('resize', aoRedimensionar);
    };

    sincronizar();
    wrap._atualizarContagem = function (n, singular, plural) {
      cont.textContent = n === 0 ? 'Nenhum resultado' : (n + ' ' + (n === 1 ? singular : plural));
    };
    wrap._sincronizar = sincronizar;
    return wrap;
  }

  function paginaNovidades(main, menu) {
    var f = estado.filtros[menu.id] = estado.filtros[menu.id] || {};
    var edicoes = [];
    menu.itens.forEach(function (i) { if (edicoes.indexOf(i.categoria) < 0) edicoes.push(i.categoria); });
    var custos = ['Grátis', 'Freemium', 'Pago'].filter(function (c) {
      return menu.itens.some(function (i) { var m = /^(Pago|Grátis|Freemium)\b/.exec(i.custo); return m && m[1] === c; });
    });

    var secoesFiltro = [];
    if (custos.length) {
      secoesFiltro.push({
        titulo: 'Custo',
        ariaLabel: 'Filtrar por custo',
        cls: 'pilulas-custo',
        padrao: '',
        get: function () { return f.selo || ''; },
        set: function (v) { f.selo = v; gravarAtual(); montar(); },
        opcoes: [{ valor: '', rotulo: 'Todos os custos' }].concat(custos.map(function (c) { return { valor: c, rotulo: c, cls: 'pilula-' + (SELO[c] || '') }; }))
      });
    }
    secoesFiltro.push({
      titulo: 'Edição',
      ariaLabel: 'Filtrar por edição',
      cls: 'pilulas-edicao',
      padrao: '',
      get: function () { return f.categoria || ''; },
      set: function (v) { f.categoria = v; gravarAtual(); montar(); },
      opcoes: [{ valor: '', rotulo: 'Todas as edições' }].concat(edicoes.map(function (e) { return { valor: e, rotulo: e.replace(/^Edição de /, '') }; }))
    });

    var filtroDrop = criarFiltroSuspenso('nov', secoesFiltro, function () {
      f.categoria = '';
      f.selo = '';
      gravarAtual();
      montar();
    });

    var cab = cabecalhoPagina(main, 'Atualizações', menu.itens.length + ' atualizações em ' + edicoes.length + (edicoes.length === 1 ? ' edição' : ' edições'), 'Buscar em atualizações', montar, filtroDrop);

    var grade = el('div', 'cards-grade grade-nov');
    main.appendChild(grade);
    var vazio = el('p', 'vazio', 'Nenhuma atualização com esse filtro.');
    vazio.hidden = true;
    main.appendChild(vazio);
    main.appendChild(el('p', 'ferr-aviso', 'Preços e condições conforme a fonte na data de cada card e podem mudar; confira no link antes de assinar.'));

    var cards = menu.itens.map(function (i) {
      var seloM = /^(Pago|Grátis|Freemium)\b/.exec(i.custo);
      var seloVal = seloM ? seloM[1] : '';
      var card = el('article', 'ecard nov-ecard');
      card.setAttribute('data-edicao', i.categoria);
      var topo = el('div', 'ecard-topo');
      var marca = badgeMarca(marcaDaAtualizacao(i));
      if (marca) topo.appendChild(marca);
      if (seloVal) topo.appendChild(el('span', 'ferr-selo ' + (SELO[seloVal] || ''), seloVal));
      var dt = el('time', 'nov-data', dataBR(i.data));
      dt.dateTime = i.data;
      topo.appendChild(dt);
      topo.appendChild(botaoSalvar('nov:' + i.link, i.titulo, aoMudarSalvo));
      card.appendChild(topo);

      var btAbrir = el('button', 'ecard-corpo');
      btAbrir.type = 'button';
      btAbrir.appendChild(el('h2', 'ecard-tit', i.titulo));
      btAbrir.appendChild(el('p', 'ecard-res', partirResumo(i.aconteceu)[0]));
      var rod = el('div', 'ecard-rod');
      rod.appendChild(el('span', 'ecard-meta', i.fonte.split('(')[0].trim()));
      var ac = el('span', 'ecard-acao', 'Abrir card');
      ac.appendChild(ico(P.arrowRight));
      rod.appendChild(ac);
      btAbrir.appendChild(rod);
      btAbrir.addEventListener('click', function () { abrirModalNovidade(i, btAbrir); });
      card.appendChild(btAbrir);
      return { el: card, i: i, selo: seloVal, texto: (i.titulo + ' ' + i.aconteceu + ' ' + i.ganho + ' ' + i.custo + ' ' + i.acesso + ' ' + i.fonte).toLowerCase() };
    });

    function montar() {
      var t = estado.busca.trim().toLowerCase();
      var vis = cards.filter(function (c) {
        if (f.categoria && c.i.categoria !== f.categoria) return false;
        if (f.selo && c.selo !== f.selo) return false;
        return !t || c.texto.indexOf(t) >= 0;
      });
      grade.textContent = '';
      vis.forEach(function (c) { grade.appendChild(c.el); });
      vazio.hidden = vis.length > 0;
      filtroDrop._atualizarContagem(vis.length, 'atualização', 'atualizações');
    }
    montar();
    if (cab._inp) cab._inp.value = estado.busca;
  }

  // ---------- Tela Skills (guia fechado + faixa Da casa + filtro suspenso) ----------
  function paginaSkills(main, menu) {
    var f = estado.filtros[menu.id] = estado.filtros[menu.id] || {};
    if (f.ordem !== 'menos') f.ordem = 'mais';

    var temas = [];
    menu.itens.forEach(function (i) { if (i.aberta && temas.indexOf(i.categoria) < 0) temas.push(i.categoria); });

    var filtroDrop = criarFiltroSuspenso('sk', [
      {
        titulo: 'Ordenar',
        ariaLabel: 'Ordenar por estrelas',
        cls: 'pilulas-ord',
        padrao: 'mais',
        get: function () { return f.ordem; },
        set: function (v) { f.ordem = v; gravarAtual(); montar(); },
        opcoes: [{ valor: 'mais', rotulo: 'Mais estrelas' }, { valor: 'menos', rotulo: 'Menos estrelas' }]
      },
      {
        titulo: 'Categoria',
        ariaLabel: 'Filtrar skills por categoria',
        cls: 'pilulas-cat',
        padrao: '',
        get: function () { return f.categoria || ''; },
        set: function (v) { f.categoria = v; gravarAtual(); montar(); },
        opcoes: [{ valor: '', rotulo: 'Todas' }, { valor: 'Feitas pela encaixou', rotulo: 'Da casa (7)', cls: 'pilula-casa' }].concat(temas.map(function (t) { return { valor: t, rotulo: t }; }))
      }
    ], function () {
      f.categoria = '';
      f.ordem = 'mais';
      gravarAtual();
      montar();
    });

    cabecalhoPagina(main, 'Skills', menu.itens.length + ' skills prontas para agentes de IA', 'Buscar skill, tema ou criador', montar, filtroDrop);

    // Card grande fechado no topo: Como usar uma skill?
    var guia = el('details', 'guia-card');
    var sum = el('summary', 'guia-sum');
    var stx = el('div', 'guia-sum-tx');
    stx.appendChild(el('strong', '', 'Como usar uma skill?'));
    stx.appendChild(el('span', '', 'Passo a passo rápido em 6 etapas para instalar no seu agente.'));
    sum.appendChild(stx);
    sum.appendChild(ico(P.chevronDown, 'guia-chev'));
    guia.appendChild(sum);
    var corpoGuia = el('div', 'guia-corpo');
    corpoGuia.appendChild(el('p', 'skill-guia-intro', 'Skill é um pacote de instruções que ensina o seu agente de IA a fazer uma tarefa do jeito certo.'));
    var ol = el('ol');
    [
      ['Escolha pelo problema.', 'Pense no que você quer resolver e procure pela categoria ou pela busca.'],
      ['Leia antes de instalar.', 'Abra no GitHub pelo botão e leia o arquivo SKILL.md. Confira o que ela manda fazer.'],
      ['Instale.', 'Copie a pasta da skill para a pasta de skills do seu agente (por exemplo, .claude/skills) ou siga o README do repositório.'],
      ['Peça normalmente.', 'Descreva a tarefa como sempre: o agente reconhece quando a skill serve. Se preferir, chame pelo nome.'],
      ['Revise antes de usar.', 'Confira o resultado antes de publicar ou enviar, principalmente números e citações.'],
      ['Proteja seus dados.', 'Nunca cole senhas ou chaves numa skill e desconfie de skill que peça para rodar código sem explicar por quê.']
    ].forEach(function (p) {
      var li = el('li');
      li.appendChild(el('strong', '', p[0]));
      li.appendChild(document.createTextNode(' ' + p[1]));
      ol.appendChild(li);
    });
    corpoGuia.appendChild(ol);
    guia.appendChild(corpoGuia);
    main.appendChild(guia);

    // Faixa própria das 7 skills do Caio
    var faixaCasa = el('section', 'skills-faixa-casa');
    var casaCab = el('div', 'faixa-cab');
    casaCab.appendChild(el('h2', 'faixa-tit', 'Feitas pela encaixou'));
    casaCab.appendChild(el('span', 'selo-pilula selo-laranja', 'Da casa'));
    faixaCasa.appendChild(casaCab);
    var casaGrade = el('div', 'cards-grade grade-skills');
    faixaCasa.appendChild(casaGrade);
    main.appendChild(faixaCasa);

    // Grade de skills abertas
    var faixaAbertas = el('section', 'skills-faixa-abertas');
    var abCab = el('div', 'faixa-cab');
    var abTit = el('h2', 'faixa-tit', 'Skills abertas no GitHub');
    var abNota = el('span', 'faixa-nota', 'Estrelas do repositório em 16/12/2026');
    abCab.appendChild(abTit);
    abCab.appendChild(abNota);
    faixaAbertas.appendChild(abCab);
    var abGrade = el('div', 'cards-grade grade-skills');
    faixaAbertas.appendChild(abGrade);
    main.appendChild(faixaAbertas);

    var vazio = el('p', 'vazio', 'Nenhuma skill com esse filtro.');
    vazio.hidden = true;
    main.appendChild(vazio);

    var casaCards = [];
    var abertasCards = [];
    menu.itens.forEach(function (i) {
      if (!i.aberta) {
        var c = el('article', 'ecard skill-ecard is-casa');
        var topo = el('div', 'ecard-topo');
        topo.appendChild(el('span', 'selo-pilula selo-laranja', 'Da casa'));
        topo.appendChild(el('code', 'skill-slug-mini', i.meta));
        c.appendChild(topo);

        var bt = el('button', 'ecard-corpo');
        bt.type = 'button';
        bt.appendChild(el('h3', 'ecard-tit', i.titulo));
        bt.appendChild(el('p', 'ecard-res', i.resumo));
        var rod = el('div', 'ecard-rod');
        rod.appendChild(el('span', 'ecard-meta', 'encaixou.ia'));
        var ac = el('span', 'ecard-acao', 'Pedir skill');
        ac.appendChild(ico(P.arrowRight));
        rod.appendChild(ac);
        bt.appendChild(rod);
        bt.addEventListener('click', function () { abrirModalSkill(i, bt); });
        c.appendChild(bt);
        casaCards.push({ el: c, i: i, texto: (i.titulo + ' ' + i.resumo + ' ' + i.meta + ' feita pela encaixou casa').toLowerCase() });
      } else {
        var repo = (/github\.com\/([^/]+\/[^/#?]+)/.exec(i.link) || [, ''])[1];
        var ca = el('article', 'ecard skill-ecard');
        var tp = el('div', 'ecard-topo');
        tp.appendChild(el('span', 'skill-estrelas', '★ ' + i.estrelas));
        tp.appendChild(el('span', 'skill-chip', i.categoria));
        tp.appendChild(botaoSalvar('skill:' + i.link, i.nome, aoMudarSalvo));
        ca.appendChild(tp);

        var bt2 = el('button', 'ecard-corpo');
        bt2.type = 'button';
        bt2.appendChild(el('h3', 'ecard-tit skill-mono', i.nome));
        bt2.appendChild(el('p', 'ecard-res', i.descricao));
        bt2.addEventListener('click', function () { abrirModalSkill(i, bt2); });
        ca.appendChild(bt2);

        var rd = el('div', 'ecard-rod ecard-rod-links');
        rd.appendChild(el('span', 'ecard-meta', i.criador));
        var gh = novaAba(el('a', 'skill-gh-mini'));
        gh.href = i.link;
        gh.setAttribute('aria-label', 'Abrir ' + i.nome + ' no GitHub (nova aba)');
        gh.appendChild(iconeGitHub());
        gh.appendChild(el('span', '', 'GitHub'));
        rd.appendChild(gh);
        ca.appendChild(rd);

        abertasCards.push({ el: ca, i: i, est: numeroEstrelas(i), texto: (i.nome + ' ' + i.descricao + ' ' + i.categoria + ' ' + i.criador + ' ' + repo).toLowerCase() });
      }
    });

    function montar() {
      var t = estado.busca.trim().toLowerCase();
      var visCasa = casaCards.filter(function (c) {
        if (f.categoria && f.categoria !== c.i.categoria) return false;
        return !t || c.texto.indexOf(t) >= 0;
      });
      var dir = f.ordem === 'menos' ? 1 : -1;
      var visAb = abertasCards.filter(function (c) {
        if (f.categoria && f.categoria !== c.i.categoria) return false;
        return !t || c.texto.indexOf(t) >= 0;
      }).slice().sort(function (a, b) { return dir * (a.est - b.est); });

      casaGrade.textContent = '';
      visCasa.forEach(function (c) { casaGrade.appendChild(c.el); });
      faixaCasa.hidden = visCasa.length === 0;

      abGrade.textContent = '';
      visAb.forEach(function (c) { abGrade.appendChild(c.el); });
      faixaAbertas.hidden = visAb.length === 0;
      var tot = visCasa.length + visAb.length;
      vazio.hidden = tot > 0;
      filtroDrop._atualizarContagem(tot, 'skill', 'skills');
    }
    montar();
  }

  // ---------- Tela Ferramentas (categorias recolhíveis + filtro suspenso) ----------
  function paginaFerramentas(main, menu) {
    var f = estado.filtros[menu.id] = estado.filtros[menu.id] || {};
    var cats = [];
    menu.itens.forEach(function (i) { if (cats.indexOf(i.categoria) < 0) cats.push(i.categoria); });
    if (!estado.catsAbertas) {
      estado.catsAbertas = {};
      cats.slice(0, 3).forEach(function (c) { estado.catsAbertas[c] = true; });
    }

    var filtroDrop = criarFiltroSuspenso('fb', [
      {
        titulo: 'Preço',
        ariaLabel: 'Filtrar por preço',
        cls: 'pilulas-preco',
        padrao: '',
        get: function () { return f.selo || ''; },
        set: function (v) { f.selo = v; gravarAtual(); montar(); },
        opcoes: [
          { valor: '', rotulo: 'Todos os preços' },
          { valor: 'Grátis', rotulo: 'Só gratuitas', cls: 'pilula-gratis' },
          { valor: 'Freemium', rotulo: 'Freemium', cls: 'pilula-freemium' },
          { valor: 'Pago', rotulo: 'Pago', cls: 'pilula-pago' }
        ]
      },
      {
        titulo: 'Categoria',
        ariaLabel: 'Filtrar por categoria',
        cls: 'pilulas-cat',
        padrao: '',
        get: function () { return f.categoria || ''; },
        set: function (v) { f.categoria = v; gravarAtual(); montar(); },
        opcoes: [{ valor: '', rotulo: 'Todas as categorias' }].concat(cats.map(function (c) { return { valor: c, rotulo: c }; }))
      }
    ], function () {
      f.selo = '';
      f.categoria = '';
      gravarAtual();
      montar();
    });

    cabecalhoPagina(main, 'Ferramentas', menu.itens.length + ' ferramentas em ' + cats.length + ' categorias', 'Buscar ferramenta ou uso', montar, filtroDrop);

    var wrapCats = el('div', 'ferr-cats');
    main.appendChild(wrapCats);
    var vazio = el('p', 'vazio', 'Nenhuma ferramenta com esse filtro.');
    vazio.hidden = true;
    main.appendChild(vazio);
    main.appendChild(el('p', 'ferr-aviso', 'Preços e limites verificados em 16/12/2026 e podem mudar; confira na página oficial.'));

    var cards = menu.itens.map(function (i) {
      var c = el('article', 'ecard ferr-ecard');
      var topo = el('div', 'ecard-topo');
      topo.appendChild(el('span', 'ferr-selo ' + (SELO[i.selo] || ''), i.selo));
      topo.appendChild(botaoSalvar('ferr:' + i.link, i.nome, aoMudarSalvo));
      c.appendChild(topo);

      var bt = el('button', 'ecard-corpo');
      bt.type = 'button';
      bt.appendChild(el('h3', 'ecard-tit', i.nome));
      bt.appendChild(el('p', 'ecard-res', i.descricao));
      bt.addEventListener('click', function () { abrirModalFerramenta(i, bt); });
      c.appendChild(bt);

      var rd = el('div', 'ecard-rod ecard-rod-links');
      var ver = el('button', 'ecard-acao-btn', 'Detalhes');
      ver.type = 'button';
      ver.addEventListener('click', function () { abrirModalFerramenta(i, ver); });
      rd.appendChild(ver);
      var a = novaAba(el('a', 'ferr-link-mini', 'Site oficial ↗'));
      a.href = i.link;
      a.setAttribute('aria-label', 'Site oficial de ' + i.nome + ' (abre em nova aba)');
      rd.appendChild(a);
      c.appendChild(rd);

      return { el: c, i: i, texto: (i.nome + ' ' + i.descricao + ' ' + i.categoria + ' ' + i.selo + ' ' + i.preco).toLowerCase() };
    });

    function montar() {
      var t = estado.busca.trim().toLowerCase();
      var filtrando = !!(t || f.categoria || f.selo);
      var vis = cards.filter(function (c) {
        if (f.categoria && c.i.categoria !== f.categoria) return false;
        if (f.selo && c.i.selo !== f.selo) return false;
        return !t || c.texto.indexOf(t) >= 0;
      });
      wrapCats.textContent = '';
      var total = 0;
      cats.forEach(function (cat) {
        var itens = vis.filter(function (c) { return c.i.categoria === cat; });
        if (!itens.length) return;
        total += itens.length;
        var det = el('details', 'cat-grupo');
        det.open = filtrando || !!estado.catsAbertas[cat];
        det.addEventListener('toggle', function () {
          if (!filtrando) estado.catsAbertas[cat] = det.open;
        });
        var sum = el('summary', 'cat-sum');
        sum.appendChild(el('span', 'cat-tit', cat));
        sum.appendChild(el('span', 'cat-qtd', String(itens.length)));
        sum.appendChild(ico(P.chevronDown, 'cat-chev'));
        det.appendChild(sum);
        var gr = el('div', 'cards-grade grade-ferr');
        itens.forEach(function (c) { gr.appendChild(c.el); });
        det.appendChild(gr);
        wrapCats.appendChild(det);
      });
      vazio.hidden = total > 0;
      filtroDrop._atualizarContagem(total, 'ferramenta', 'ferramentas');
    }
    montar();
  }

  // ---------- Tela Gratuito para membros ----------
  function paginaGratuito(main) {
    var lista = C.GRATUITO || [];
    cabecalhoPagina(main, 'Gratuito para membros', lista.length + ' iniciativas abertas, sem data prometida', '', null);
    var gr = el('div', 'cards-grade grade-gratuito');
    lista.forEach(function (b) {
      var c = el('article', 'ecard gratuito-ecard');
      var topo = el('div', 'ecard-topo');
      topo.appendChild(el('span', 'selo-pilula', b.selo));
      c.appendChild(topo);

      var bt = el('button', 'ecard-corpo');
      bt.type = 'button';
      bt.appendChild(el('h2', 'ecard-tit', b.titulo));
      bt.appendChild(el('p', 'ecard-res', b.hoje));
      var rod = el('div', 'ecard-rod');
      var ac = el('span', 'ecard-acao', 'Ver detalhes');
      ac.appendChild(ico(P.arrowRight));
      rod.appendChild(ac);
      bt.appendChild(rod);
      bt.addEventListener('click', function () { abrirModalGratuito(b, bt); });
      c.appendChild(bt);
      gr.appendChild(c);
    });
    main.appendChild(gr);
  }

  // ---------- Tela Salvos ----------
  function paginaSalvos(main) {
    var chaves = lerLocal(SALVOS_K, []);
    var nota = AUTH.usuario && salvosNaConta ? 'Sincronizados na sua conta' : 'Guardados neste aparelho';
    cabecalhoPagina(main, 'Salvos', (chaves.length === 1 ? '1 item' : chaves.length + ' itens') + ' · ' + nota, '', null);

    if (!chaves.length) {
      var v = el('div', 'vazio-caixa');
      var vi = el('span', 'vazio-ico'); vi.appendChild(ico(P.bookmark)); v.appendChild(vi);
      v.appendChild(el('strong', '', 'Nada salvo ainda'));
      v.appendChild(el('p', '', 'Marque atualizações, skills ou ferramentas para guardar aqui.'));
      var b = el('button', 'bt p', 'Explorar');
      b.type = 'button';
      b.addEventListener('click', function () { irPara('inicio', 'ca'); });
      v.appendChild(b);
      main.appendChild(v);
      return;
    }

    var mapa = {};
    indice().forEach(function (x) { mapa[x.chave] = x; });
    var gr = el('div', 'cards-grade grade-salvos');
    var sumiram = 0;
    chaves.forEach(function (k) {
      var x = mapa[k];
      if (!x) { sumiram++; return; }
      var c = el('article', 'ecard salvo-ecard');
      var topo = el('div', 'ecard-topo');
      topo.appendChild(el('span', 'selo-pilula', x.tipoRotulo));
      topo.appendChild(botaoSalvar(k, x.tit, aoMudarSalvo));
      c.appendChild(topo);

      var bt = el('button', 'ecard-corpo');
      bt.type = 'button';
      bt.appendChild(el('h2', 'ecard-tit' + (x.menu.id === 'sk' ? ' skill-mono' : ''), x.tit));
      var res = x.menu.id === 'nv' ? partirResumo(x.i.aconteceu)[0] : x.i.descricao;
      bt.appendChild(el('p', 'ecard-res', res));
      var rod = el('div', 'ecard-rod');
      rod.appendChild(el('span', 'ecard-meta', x.sub));
      var ac = el('span', 'ecard-acao', 'Abrir');
      ac.appendChild(ico(P.arrowRight));
      rod.appendChild(ac);
      bt.appendChild(rod);
      bt.addEventListener('click', function () {
        if (x.menu.id === 'nv') abrirModalNovidade(x.i, bt);
        else if (x.menu.id === 'fb') abrirModalFerramenta(x.i, bt);
        else abrirModalSkill(x.i, bt);
      });
      c.appendChild(bt);
      gr.appendChild(c);
    });
    main.appendChild(gr);
    if (sumiram) main.appendChild(el('p', 'ferr-aviso', sumiram === 1 ? '1 item salvo saiu da comunidade e não aparece mais.' : sumiram + ' itens salvos saíram da comunidade e não aparecem mais.'));
  }

  // ---------- Modais de detalhe (Frost Veil backdrop, foco preso, Esc, restaura foco) ----------
  function fecharModalAtivo(semFoco) {
    if (estado.modalAtivo) {
      estado.modalAtivo.fechar(semFoco);
      estado.modalAtivo = null;
    }
  }
  function criarModal(origem, rotulo, montarCorpo, opts) {
    opts = opts || {};
    fecharModalAtivo(true);
    var antesItem = estado.item;
    if (opts.itemId) { estado.item = opts.itemId; gravarAtual(); }

    var ov = el('div', 'frost-overlay card-overlay');
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-label', rotulo);

    var cx = el('div', 'card-modal');
    var cab = el('div', 'card-modal-cab');
    var cabEsq = el('div', 'card-modal-meta');
    if (opts.cabEsq) opts.cabEsq(cabEsq);
    cab.appendChild(cabEsq);

    var cabDir = el('div', 'card-modal-acoes');
    if (opts.salvar) cabDir.appendChild(botaoSalvar(opts.salvar.chave, opts.salvar.nome, aoMudarSalvo));
    var fx = botaoIcone(P.x, 'Fechar', 'p modal-fechar', function () { fechar(false); });
    cabDir.appendChild(fx);
    cab.appendChild(cabDir);
    cx.appendChild(cab);

    var corpo = el('div', 'card-modal-corpo');
    montarCorpo(corpo);
    if (opts.copyUrl || opts.share) {
      var prismBar = el('div', 'card-modal-prism-bar');
      if (opts.copyUrl) prismBar.appendChild(botaoLiquidCopy(opts.copyUrl, 'Copiar link', 'modal-prism-copy'));
      if (opts.share) prismBar.appendChild(controleShareBloom(opts.share.titulo, opts.share.interno, opts.share.externo));
      corpo.appendChild(prismBar);
    }
    cx.appendChild(corpo);
    ov.appendChild(cx);

    function tecla(e) {
      if (zoom) return;
      if (e.key === 'Escape') { e.preventDefault(); fechar(false); return; }
      if (e.key === 'Tab') {
        var fs = cx.querySelectorAll('button:not([disabled]), a[href], summary, [tabindex="0"]');
        if (!fs.length) return;
        var pr = fs[0], ul = fs[fs.length - 1];
        if (e.shiftKey && document.activeElement === pr) { e.preventDefault(); ul.focus(); }
        else if (!e.shiftKey && document.activeElement === ul) { e.preventDefault(); pr.focus(); }
      }
    }
    function fechar(semFoco) {
      if (estado.modalAtivo && estado.modalAtivo.ov !== ov) return;
      estado.modalAtivo = null;
      document.removeEventListener('keydown', tecla);
      ov.remove();
      document.documentElement.classList.remove('com-zoom');
      if (opts.itemId) { estado.item = antesItem === opts.itemId ? '' : antesItem; gravarAtual(); }
      if (!semFoco && origem && origem.isConnected && origem.focus) origem.focus({ preventScroll: true });
    }
    ov.addEventListener('click', function (e) { if (e.target === ov) fechar(false); });
    document.addEventListener('keydown', tecla);
    document.body.appendChild(ov);
    document.documentElement.classList.add('com-zoom');
    estado.modalAtivo = { ov: ov, fechar: fechar };
    fx.focus({ preventScroll: true });
  }

  var ASSUNTOS = [['aconteceu', 'O que aconteceu'], ['ganho', 'Ganho real no dia a dia'], ['custo', 'Custo previsto'], ['acesso', 'Como ter acesso já']];
  function abrirModalNovidade(i, origem) {
    var seloM = /^(Pago|Grátis|Freemium)\b/.exec(i.custo);
    var shareLink = urlCompartilhar('skills', 'nv', i.id);
    criarModal(origem, i.titulo, function (corpo) {
      corpo.appendChild(el('h2', 'modal-tit', i.titulo));
      var partes = partirResumo(i.aconteceu);
      corpo.appendChild(el('p', 'modal-lead', partes[0]));

      // Grade 2x2 de mini-cards ampliáveis
      var grade = el('div', 'nov-minis');
      ASSUNTOS.forEach(function (as) {
        var b = el('button', 'nov-mini nov-mini-' + as[0]);
        b.type = 'button';
        b.setAttribute('aria-haspopup', 'dialog');
        b.appendChild(el('span', 'nov-mini-rot', as[1]));
        b.appendChild(el('span', 'nov-mini-tx', as[0] === 'aconteceu' ? partes[1] : i[as[0]]));
        if (as[0] === 'custo' && /confirmar/i.test(i.custo)) b.appendChild(el('span', 'nov-confirmar', 'ⓘ Parte do custo ainda a confirmar na página oficial.'));
        var mais = el('span', 'nov-mini-mais');
        mais.appendChild(ico('M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7'));
        mais.appendChild(el('span', '', 'Ampliar'));
        b.appendChild(mais);
        b.setAttribute('aria-label', as[1] + ': ampliar. ' + i.titulo);
        b.addEventListener('click', function () { ampliar(b, i, as); });
        grade.appendChild(b);
      });
      corpo.appendChild(grade);

      // Ideia de Instagram só quando existe no arquivo real
      if (i.instagram && i.instagram.texto) {
        var ig = el('details', 'ig-card');
        var isum = el('summary', 'ig-sum');
        isum.appendChild(el('strong', '', 'Ideia de Instagram'));
        if (i.instagram.formato) isum.appendChild(el('span', 'selo-pilula', i.instagram.formato));
        isum.appendChild(ico(P.chevronDown, 'cat-chev'));
        ig.appendChild(isum);
        ig.appendChild(el('p', 'ig-tx', i.instagram.texto));
        corpo.appendChild(ig);
      }

      var rod = el('div', 'modal-rod');
      rod.appendChild(el('span', 'modal-fonte', 'Fonte: ' + i.fonte));
      var a = novaAba(el('a', 'bt p', 'Abrir fonte ↗'));
      a.href = i.link;
      a.setAttribute('aria-label', 'Abrir a fonte de: ' + i.titulo + ' (abre em nova aba)');
      rod.appendChild(a);
      corpo.appendChild(rod);
    }, {
      itemId: i.id,
      copyUrl: shareLink,
      share: { titulo: i.titulo, interno: shareLink, externo: i.link },
      salvar: { chave: 'nov:' + i.link, nome: i.titulo },
      cabEsq: function (c) {
        var marca = badgeMarca(marcaDaAtualizacao(i));
        if (marca) c.appendChild(marca);
        var dt = el('time', 'nov-data', dataBR(i.data));
        dt.dateTime = i.data;
        c.appendChild(dt);
        c.appendChild(el('span', 'selo-pilula', i.categoria));
        if (seloM) c.appendChild(el('span', 'ferr-selo ' + (SELO[seloM[1]] || ''), seloM[1]));
      }
    });
  }

  function abrirModalSkill(i, origem) {
    var shareLink = i.aberta ? urlCompartilhar('skills', 'sk', i.id) : '';
    criarModal(origem, i.aberta ? i.nome : i.titulo, function (corpo) {
      if (i.aberta) {
        var repo = (/github\.com\/([^/]+\/[^/#?]+)/.exec(i.link) || [, ''])[1];
        corpo.appendChild(el('h2', 'modal-tit skill-mono', i.nome));
        corpo.appendChild(el('p', 'modal-texto', i.descricao));
        var info = el('div', 'modal-info-row');
        info.appendChild(el('span', 'skill-estrelas', '★ ' + i.estrelas + ' no repositório'));
        var por = el('span', 'modal-fonte', 'Criador: ');
        var cr = novaAba(el('a', 'skill-criador', i.criador));
        cr.href = i.perfil;
        por.appendChild(cr);
        info.appendChild(por);
        corpo.appendChild(info);
        corpo.appendChild(el('p', 'ferr-aviso', 'Estrelas contadas no repositório ' + repo + ' em 16/12/2026. Leia o SKILL.md antes de instalar.'));
        var rod = el('div', 'modal-rod');
        var rp = novaAba(el('a', 'bt', 'Repositório'));
        rp.href = 'https://github.com/' + repo;
        rod.appendChild(rp);
        var gh = novaAba(el('a', 'bt p', 'Abrir no GitHub ↗'));
        gh.href = i.link;
        gh.appendChild(iconeGitHub());
        rod.appendChild(gh);
        corpo.appendChild(rod);
      } else {
        corpo.appendChild(el('code', 'skill-slug-mini', i.meta));
        corpo.appendChild(el('h2', 'modal-tit', i.titulo));
        corpo.appendChild(el('p', 'modal-texto', i.resumo));
        var rod2 = el('div', 'modal-rod');
        rod2.appendChild(el('span', 'modal-fonte', 'Criada pela encaixou.ia'));
        var pe = novaAba(el('a', 'bt p', 'Pedir pelo WhatsApp ↗'));
        pe.href = WHATS + '?text=' + encodeURIComponent('Oi! Sou da comunidade encaixou.ia e quero a skill "' + i.titulo + '" (' + i.meta + ').');
        rod2.appendChild(pe);
        corpo.appendChild(rod2);
      }
    }, {
      itemId: i.id,
      copyUrl: i.aberta ? i.link : '',
      share: i.aberta ? { titulo: i.nome, interno: shareLink, externo: i.link } : null,
      salvar: i.aberta ? { chave: 'skill:' + i.link, nome: i.nome } : null,
      cabEsq: function (c) {
        if (i.aberta) c.appendChild(el('span', 'skill-chip', i.categoria));
        else c.appendChild(el('span', 'selo-pilula selo-laranja', 'Da casa'));
      }
    });
  }

  function abrirModalFerramenta(i, origem) {
    var shareLink = urlCompartilhar('skills', 'fb', i.id);
    criarModal(origem, i.nome, function (corpo) {
      corpo.appendChild(el('h2', 'modal-tit', i.nome));
      corpo.appendChild(el('p', 'modal-texto', i.descricao));
      var pr = el('div', 'ferr-preco-box');
      pr.appendChild(el('strong', '', 'Preço e limites'));
      pr.appendChild(el('p', '', i.preco));
      corpo.appendChild(pr);
      corpo.appendChild(el('p', 'ferr-aviso', 'Verificado em 16/12/2026. Pode mudar; confira na página oficial.'));
      var rod = el('div', 'modal-rod');
      rod.appendChild(el('span', 'modal-fonte', i.categoria));
      var a = novaAba(el('a', 'bt p', 'Site oficial ↗'));
      a.href = i.link;
      rod.appendChild(a);
      corpo.appendChild(rod);
    }, {
      itemId: i.id,
      copyUrl: i.link,
      share: { titulo: i.nome, interno: shareLink, externo: i.link },
      salvar: { chave: 'ferr:' + i.link, nome: i.nome },
      cabEsq: function (c) {
        c.appendChild(el('span', 'ferr-selo ' + (SELO[i.selo] || ''), i.selo));
        c.appendChild(el('span', 'skill-chip', i.categoria));
      }
    });
  }

  function abrirModalGratuito(b, origem) {
    criarModal(origem, b.titulo, function (corpo) {
      corpo.appendChild(el('h2', 'modal-tit', b.titulo));
      b.paragrafos.forEach(function (t) { corpo.appendChild(el('p', 'modal-texto', t)); });
      if (b.passos) {
        var ol = el('ol', 'modal-passos');
        b.passos.forEach(function (t) { ol.appendChild(el('li', '', t)); });
        corpo.appendChild(ol);
      }
      var h = el('p', 'breve-hoje');
      h.appendChild(el('strong', '', 'Hoje: '));
      h.appendChild(document.createTextNode(b.hoje));
      corpo.appendChild(h);
      if (b.ir || b.link) {
        var rod = el('div', 'modal-rod');
        if (b.ir) {
          var bi = el('button', 'bt p', b.ir.rotulo);
          bi.type = 'button';
          bi.addEventListener('click', function () { fecharModalAtivo(true); irPara('skills', b.ir.menu); });
          rod.appendChild(bi);
        }
        if (b.link) {
          var a = el('a', 'bt p', b.link.rotulo);
          a.href = b.link.href;
          rod.appendChild(a);
        }
        corpo.appendChild(rod);
      }
    }, {
      cabEsq: function (c) { c.appendChild(el('span', 'selo-pilula', b.selo)); }
    });
  }

  // Mini-card ampliado dentro de Novidades
  var zoom = null;
  function ampliar(origem, i, as) {
    if (zoom) return;
    var z = el('div', 'nov-zoom');
    z.setAttribute('role', 'dialog');
    z.setAttribute('aria-modal', 'true');
    z.setAttribute('aria-labelledby', 'nov-zoom-t');
    var fundo = el('div', 'nov-zoom-fundo');
    z.appendChild(fundo);
    var cx = el('div', 'nov-zoom-cx nov-zoom-' + as[0]);
    var cab = el('div', 'nov-zoom-cab');
    var h = el('h2', '', as[1]); h.id = 'nov-zoom-t'; cab.appendChild(h);
    var fx = botaoIcone(P.x, 'Fechar', 'p nov-zoom-fechar', function () { fechar(); });
    cab.appendChild(fx);
    cx.appendChild(cab);
    cx.appendChild(el('p', 'nov-zoom-de', i.titulo));
    cx.appendChild(el('p', 'nov-zoom-tx', i[as[0]]));
    if (as[0] === 'custo' && /confirmar/i.test(i.custo)) {
      cx.appendChild(el('p', 'nov-zoom-nota', 'ⓘ Parte do custo ainda a confirmar na página oficial. Preços e condições podem mudar; confira antes de assinar.'));
    }
    var rod = el('div', 'nov-zoom-rod');
    rod.appendChild(el('span', 'nov-zoom-fonte', 'Fonte: ' + i.fonte + ' · ' + dataBR(i.data)));
    var a = novaAba(el('a', 'bt p nov-zoom-link', (as[0] === 'acesso' ? 'Ir para a página oficial' : 'Abrir fonte') + ' ↗'));
    a.href = i.link;
    rod.appendChild(a);
    cx.appendChild(rod);
    z.appendChild(cx);
    document.body.appendChild(z);
    zoom = z;

    var r0 = origem.getBoundingClientRect(), r1 = cx.getBoundingClientRect();
    if (!semMovimento() && cx.animate && r1.width) {
      var dx = (r0.left + r0.width / 2) - (r1.left + r1.width / 2), dy = (r0.top + r0.height / 2) - (r1.top + r1.height / 2);
      cx.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + Math.max(r0.width / r1.width, 0.2) + ',' + Math.max(r0.height / r1.height, 0.1) + ')', opacity: 0.4 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' });
      fundo.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' });
    } else if (cx.animate) {
      cx.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120 });
    }
    fx.focus({ preventScroll: true });
    fundo.addEventListener('click', function () { fechar(); });
    z.addEventListener('click', function (e) { if (e.target === z) fechar(); });
    function tecla(e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fechar(); return; }
      if (e.key === 'Tab') {
        var fs = cx.querySelectorAll('button, a[href]'), pr = fs[0], ul = fs[fs.length - 1];
        if (e.shiftKey && document.activeElement === pr) { e.preventDefault(); ul.focus(); }
        else if (!e.shiftKey && document.activeElement === ul) { e.preventDefault(); pr.focus(); }
      }
    }
    document.addEventListener('keydown', tecla, true);
    function fechar() {
      if (zoom !== z) return;
      zoom = null;
      document.removeEventListener('keydown', tecla, true);
      var fim = function () { z.remove(); if (origem.isConnected) origem.focus({ preventScroll: true }); };
      if (!semMovimento() && cx.animate) {
        fundo.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' });
        cx.animate([{ transform: 'none', opacity: 1 }, { transform: 'scale(0.95)', opacity: 0 }], { duration: 160, easing: 'ease-in', fill: 'forwards' }).onfinish = fim;
      } else fim();
    }
  }

  // ---------- Modal de Apoio (Pix travado por pix.test.js) ----------
  var apoio = null;
  function abrirApoio() {
    if (apoio) return;
    var de = document.activeElement;
    apoio = el('div', 'apoio frost-overlay');
    apoio.setAttribute('role', 'dialog');
    apoio.setAttribute('aria-modal', 'true');
    apoio.setAttribute('aria-labelledby', 'apoio-t');
    var cx = el('div', 'apoio-cx');
    var cab = el('div', 'apoio-cab');
    var h = el('h2', '', 'Seja um apoiador'); h.id = 'apoio-t'; cab.appendChild(h);
    cab.appendChild(botaoIcone(P.x, 'Fechar', 'p', fechar));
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
        function feito() {
          copiar.textContent = 'Código copiado';
          copiar.classList.add('is-copied');
          obg.hidden = false;
          setTimeout(function () { copiar.textContent = 'Copiar código Pix'; copiar.classList.remove('is-copied'); }, 2500);
        }
        copiarTexto(PIX.codigo, feito);
      });
      var bt2 = el('div', 'botoes'); bt2.appendChild(copiar);
      var fim = el('button', 'bt', 'Fechar'); fim.type = 'button'; fim.addEventListener('click', fechar); bt2.appendChild(fim);
      pix.appendChild(bt2);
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
