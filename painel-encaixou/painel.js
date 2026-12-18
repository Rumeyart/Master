/* Painel da encaixou.ia.
   Lê window.PAINEL_DADOS (gerado por scripts/gerar-painel-dados.js a partir do git e dos
   arquivos do site) e window.PAINEL_PENDENCIAS (pendencias.js, editado à mão).
   Regra: só mostra número que tem fonte. Área sem fonte fica em "conectar", com o passo a passo.
   Preferências (ordem, fixos, ocultos, densidade, período, filtros) ficam no localStorage. */
(function () {
  'use strict';

  var CHAVE = 'encaixou-painel';
  var GITHUB = 'https://github.com/Rumeyart/Master';
  var BRANCH_URL = GITHUB + '/tree/claude/rumeyarte-criacao-site-q2qe4c';
  var CRM = 'https://crm.encaixou.ia.br';
  var SITE = 'https://encaixou.ia.br';
  var ZAP = 'https://wa.me/5511990234473';
  var D = window.PAINEL_DADOS || null;
  var PEND = [];
  var agora = new Date();

  /* ---------- utilidades ---------- */
  function el(tag, attrs, filhos) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === 'texto') e.textContent = attrs[k];
      else if (k === 'classe') e.className = attrs[k];
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] !== null && attrs[k] !== undefined && attrs[k] !== false) e.setAttribute(k, attrs[k] === true ? '' : attrs[k]);
    });
    (filhos || []).forEach(function (f) { if (f) e.appendChild(typeof f === 'string' ? document.createTextNode(f) : f); });
    return e;
  }
  function svg(tag, attrs) {
    var e = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    return e;
  }
  function dois(n) { return (n < 10 ? '0' : '') + n; }
  function dataBR(v) { var d = new Date(v.length === 10 ? v + 'T12:00:00' : v); return dois(d.getDate()) + '/' + dois(d.getMonth() + 1) + '/' + d.getFullYear(); }
  function horaBR(v) { var d = new Date(v); return dois(d.getHours()) + ':' + dois(d.getMinutes()); }
  function meiaNoite(d) { var x = new Date(d); x.setHours(0, 0, 0, 0); return x; }
  // dias de calendário (ontem às 23h e hoje às 8h dão 1 dia, não 0)
  function diasDesde(v) { var d = new Date(v.length === 10 ? v + 'T00:00:00' : v); return Math.round((meiaNoite(agora) - meiaNoite(d)) / 864e5); }
  function haQuanto(v) {
    var m = Math.round((agora - new Date(v)) / 6e4);
    if (m < 60) return 'há ' + Math.max(m, 1) + ' min';
    var h = Math.round(m / 60); if (h < 48) return 'há ' + h + ' h';
    return 'há ' + Math.round(h / 24) + ' dias';
  }
  function plural(n, um, varios) { return n + ' ' + (n === 1 ? um : varios); }
  function lerPrefs() {
    var p = null;
    try { p = JSON.parse(localStorage.getItem(CHAVE)); } catch (e) { p = null; }
    p = p || {};
    return { ordem: p.ordem || [], fixos: p.fixos || [], ocultos: p.ocultos || [], densidade: p.densidade || 'confortavel', periodo: p.periodo || 28, filtros: p.filtros || {} };
  }
  var prefs = lerPrefs();
  function salvar() { try { localStorage.setItem(CHAVE, JSON.stringify(prefs)); } catch (e) { /* navegação privada: vale só nesta visita */ } }
  var aviso = el('p', { classe: 'sr', 'aria-live': 'polite' });
  document.body.appendChild(aviso);
  function anunciar(t) { aviso.textContent = ''; setTimeout(function () { aviso.textContent = t; }, 30); }
  function copiar(texto, ok) {
    function fallback() { var t = el('textarea'); t.value = texto; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch (e) {} t.remove(); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(texto).catch(fallback); else fallback();
    anunciar(ok || 'Copiado.');
  }
  function link(href, texto, classe) { return el('a', { href: href, target: '_blank', rel: 'noopener noreferrer', classe: classe || null, texto: texto }); }

  /* ---------- séries ---------- */
  function serie(n) { var s = D.git.commits_por_dia; return s.slice(-n); }
  function serieAnterior(n) { var s = D.git.commits_por_dia; return s.slice(-2 * n, -n); }
  function soma(s) { return s.reduce(function (a, b) { return a + b.n; }, 0); }

  /* ---------- dados fixos e verdadeiros (sem número inventado) ---------- */
  var PROJETOS = [
    { nome: 'Site encaixou.ia (Para meu negócio)', estado: 'No ar', ok: true, prox: 'Revisar textos com o Caio; ligar estatística se ele decidir.' },
    { nome: 'Comunidade (Comece aqui, Novidades, Skills, Ferramentas)', estado: 'No ar', ok: true, prox: 'Coleções por objetivo, quando a lista chegar.' },
    { nome: 'Páginas por solução (4)', estado: 'No ar', ok: true, prox: 'Ajustar textos depois da leitura do Caio.' },
    { nome: 'Painel de controle (esta tela)', estado: 'Local, fora do site', ok: true, prox: 'Ligar ao CRM depois da permissão.' },
    { nome: 'Painel dentro do CRM', estado: 'Aguardando você', ok: false, prox: 'Precisa da sua permissão no chat.' },
    { nome: 'Login com Google', estado: 'Aguardando você', ok: false, prox: 'Terminar o manual no Google e no Supabase.' }
  ];
  var EVENTOS = [
    ['cta_clique', 'clique em botão de contato (diz em qual: topo, oferta, perguntas, rodapé)'],
    ['porta_comunidade', 'clique em "Comunidade" no cabeçalho'],
    ['portfolio_abrir', 'abriu a tela de um projeto próprio'],
    ['diagnostico_resposta', 'respondeu uma pergunta do diagnóstico'],
    ['diagnostico_concluido', 'respondeu as três perguntas'],
    ['whatsapp_clique', 'abriu o WhatsApp com a mensagem pronta']
  ];
  var INTEGRACOES = function () {
    return [
      { nome: 'GitHub', est: 'ok', txt: 'ok · último commit ' + haQuanto(D.git.ultimo.data) },
      { nome: 'Cloudflare Worker', est: 'ok', txt: 'configurado' },
      { nome: 'CRM (Supabase)', est: 'conectar', txt: 'não lido daqui' },
      { nome: 'Login com Google', est: 'atencao', txt: 'pendente' },
      { nome: 'Estatística de visitas', est: 'conectar', txt: 'não ligada' },
      { nome: 'Google Agenda', est: 'conectar', txt: 'não ligada' }
    ];
  };

  /* ---------- pequenos desenhos ---------- */
  function mini(s) {
    var w = 120, h = 28, n = s.length, max = Math.max.apply(null, s.map(function (x) { return x.n; }).concat([1]));
    var g = svg('svg', { viewBox: '0 0 ' + w + ' ' + h, preserveAspectRatio: 'none', 'aria-hidden': 'true', 'class': 'cartao-mini' });
    s.forEach(function (x, i) { var bh = Math.max(1, (x.n / max) * h); g.appendChild(svg('rect', { x: (i * w / n).toFixed(2), y: (h - bh).toFixed(2), width: Math.max(1, w / n - 1).toFixed(2), height: bh.toFixed(2), rx: 1 })); });
    return g;
  }
  function graficoBarras(s, rotulo) {
    var w = 640, h = 180, base = 150, n = s.length, max = Math.max.apply(null, s.map(function (x) { return x.n; }).concat([1]));
    var g = svg('svg', { viewBox: '-18 0 ' + (w + 36) + ' ' + h, role: 'img', 'aria-label': rotulo });
    g.appendChild(svg('line', { x1: 0, x2: w, y1: base + 0.5, y2: base + 0.5, 'class': 'eixo' }));
    var passo = w / n;
    s.forEach(function (x, i) {
      var bh = x.n ? Math.max(3, (x.n / max) * (base - 14)) : 2;
      var r = svg('rect', { x: (i * passo + passo * 0.15).toFixed(2), y: (base - bh).toFixed(2), width: (passo * 0.7).toFixed(2), height: bh.toFixed(2), rx: 2, 'class': 'barra' + (x.n ? '' : ' zero') });
      var t = svg('title', {}); t.textContent = dataBR(x.dia) + ': ' + plural(x.n, 'commit', 'commits'); r.appendChild(t);
      g.appendChild(r);
      if (x.n) { var v = svg('text', { x: (i * passo + passo / 2).toFixed(2), y: (base - bh - 4).toFixed(2), 'text-anchor': 'middle' }); v.textContent = x.n; g.appendChild(v); }
      var marca = n <= 7 || i % 7 === 0 || i === n - 1;
      if (marca) { var d = svg('text', { x: (i * passo + passo / 2).toFixed(2), y: base + 16, 'text-anchor': 'middle' }); d.textContent = dataBR(x.dia).slice(0, 5); g.appendChild(d); }
    });
    return g;
  }
  function barrasH(pares, classeDe) {
    var max = Math.max.apply(null, pares.map(function (p) { return p[1]; }).concat([1]));
    var tot = pares.reduce(function (a, p) { return a + p[1]; }, 0);
    return el('div', { classe: 'p-hbar', role: 'list' }, pares.map(function (p) {
      var i = el('i'); i.style.width = (p[1] / max * 100).toFixed(1) + '%';
      return el('div', { classe: 'p-hbar-l ' + (classeDe ? classeDe(p[0]) : ''), role: 'listitem', title: p[0] + ': ' + p[1] + ' de ' + tot }, [el('span', { texto: p[0] }), el('span', { classe: 'p-hbar-t' }, [i]), el('b', { texto: String(p[1]) })]);
    }));
  }
  function seloClasse(s) { return s === 'Grátis' ? 'gratis' : s === 'Pago' ? 'pago' : ''; }
  function caixasNum(itens) { return el('div', { classe: 'det-num' }, itens.map(function (x) { return el('div', null, [el('b', { texto: String(x[0]) }), el('span', { texto: x[1] })]); })); }
  function bloco(titulo, filhos) { return el('section', null, [el('h3', { texto: titulo })].concat(filhos)); }
  function conectar(titulo, passos) {
    return el('div', { classe: 'det-conectar' }, [el('h3', { texto: titulo }), el('ol', null, passos.map(function (p) { return el('li', { texto: p }); }))]);
  }
  function filtros(chave, opcoes, aoMudar) {
    var atual = prefs.filtros[chave] || opcoes[0];
    var caixa = el('div', { classe: 'det-filtros', role: 'group', 'aria-label': 'Filtrar' });
    opcoes.forEach(function (o) {
      caixa.appendChild(el('button', { type: 'button', 'aria-pressed': String(o === atual), texto: o, onclick: function () {
        prefs.filtros[chave] = o; salvar();
        [].forEach.call(caixa.children, function (b) { b.setAttribute('aria-pressed', String(b.textContent === o)); });
        aoMudar(o);
      } }));
    });
    setTimeout(function () { aoMudar(atual); });
    return caixa;
  }
  function roteiro(n) {
    return 'Ideia de vídeo: ' + n.titulo + '\n\nGanho real: ' + n.ganho + '\nCusto: ' + n.custo + '\nFonte: ' + n.link + '\n\nRoteiro curto: 1) o que mudou, em uma frase; 2) um exemplo na rotina de um pequeno negócio; 3) quanto custa e como acessar hoje.';
  }

  /* ---------- pendências ---------- */
  var ORDEM_PRIO = { alta: 0, media: 1, baixa: 2 };
  function pendOrdenadas() { return PEND.slice().sort(function (a, b) { return (ORDEM_PRIO[a.prioridade] - ORDEM_PRIO[b.prioridade]) || (a.desde < b.desde ? -1 : 1); }); }
  var TIPO = { decisao: 'Decisão', conteudo: 'Conteúdo', verificar: 'Verificar' };
  function itemPend(p, destaque) {
    var acoes = el('span', { classe: 'l-acoes' });
    if (p.link) acoes.appendChild(link(p.link, 'Abrir ↗'));
    acoes.appendChild(el('button', { type: 'button', classe: 'l-acao p-btn-texto', texto: 'Copiar resposta para o chat', onclick: function () { copiar('Sobre "' + p.titulo + '": ', 'Começo da resposta copiado.'); } }));
    return el('li', { classe: destaque ? 'destaque' : null, id: 'pend-' + p.id }, [
      el('span', null, [el('span', { classe: 'tag' + (p.prioridade === 'alta' ? ' alta' : ''), texto: TIPO[p.tipo] + ' · ' + p.prioridade }), ' ', el('strong', { texto: p.titulo })]),
      el('small', { texto: p.porque }), el('small', { texto: 'O que fazer: ' + p.acao }),
      el('small', { texto: 'Aberta desde ' + dataBR(p.desde) + '.' }), acoes
    ]);
  }

  /* ---------- cartões ---------- */
  var CARTOES = [
    {
      id: 'pendencias', grupo: 'ind', titulo: 'Esperando você', fonte: 'pendencias.js (do bastão)',
      montar: function () {
        var altas = PEND.filter(function (p) { return p.prioridade === 'alta'; }).length;
        return { estado: altas ? 'atencao' : 'ok', valor: String(PEND.length), comp: altas ? plural(altas, 'de prioridade alta', 'de prioridade alta') : 'nenhuma urgente' };
      },
      detalhe: function (corpo, extra) {
        corpo.appendChild(el('p', { texto: 'Tudo o que está parado porque só você pode decidir, mandar ou conferir. Quando resolver, me avise no chat e eu tiro daqui.' }));
        var lista = el('ul', { classe: 'det-lista' });
        corpo.appendChild(filtros('pendencias', ['Todas', 'Decisão', 'Conteúdo', 'Verificar'], function (f) {
          lista.textContent = '';
          pendOrdenadas().filter(function (p) { return f === 'Todas' || TIPO[p.tipo] === f; }).forEach(function (p) { lista.appendChild(itemPend(p, extra === p.id)); });
          if (!lista.children.length) lista.appendChild(el('li', { texto: 'Nada deste tipo agora.' }));
          var alvo = extra && document.getElementById('pend-' + extra); if (alvo) alvo.scrollIntoView({ block: 'center' });
        }));
        corpo.appendChild(lista);
      }
    },
    {
      id: 'novidades', grupo: 'ind', titulo: 'Novidades publicadas', fonte: 'comunidade/novidades.js',
      montar: function () {
        var n = D.conteudo.novidades, d = n.ultima_data ? diasDesde(n.ultima_data) : null;
        return { estado: d === null || d > 1 ? 'atencao' : 'ok', valor: String(n.total), comp: n.ultima_data ? 'última edição ' + dataBR(n.ultima_data) + (d === 0 ? ' (hoje)' : d === 1 ? ' (ontem)' : ' (há ' + d + ' dias)') : 'nenhuma edição' };
      },
      detalhe: function (corpo, extra) {
        var n = D.conteudo.novidades;
        corpo.appendChild(caixasNum([[n.total, 'cards publicados'], [n.edicoes.length, n.edicoes.length === 1 ? 'edição' : 'edições'], [n.ultima_data ? dataBR(n.ultima_data) : '...', 'última edição']]));
        corpo.appendChild(bloco('Cards por edição', [barrasH(n.edicoes.map(function (e) { return [dataBR(e.data).slice(0, 5), e.n]; }))]));
        var lista = el('ul', { classe: 'det-lista' });
        var eds = ['Todas'].concat(n.edicoes.map(function (e) { return dataBR(e.data); }).reverse());
        corpo.appendChild(bloco('Cards', [filtros('novidades', eds, function (f) {
          lista.textContent = '';
          n.itens.filter(function (x) { return f === 'Todas' || dataBR(x.data) === f; }).forEach(function (x) {
            lista.appendChild(el('li', { classe: extra === x.link ? 'destaque' : null }, [el('strong', { texto: x.titulo }), el('small', { texto: x.ganho }), el('small', { texto: 'Custo: ' + x.custo }),
              el('span', { classe: 'l-acoes' }, [link(x.link, 'Abrir fonte ↗'), el('button', { type: 'button', classe: 'l-acao p-btn-texto', texto: 'Copiar ideia de vídeo', onclick: function () { copiar(roteiro(x), 'Ideia de vídeo copiada.'); } })])]));
          });
        }), lista]));
        corpo.appendChild(bloco('Como publicar uma novidade', [el('ol', { classe: 'det-conectar' }, [
          el('li', { texto: 'Acrescente o card no topo de site-encaixou/comunidade/novidades.js (o comentário no arquivo mostra o formato).' }),
          el('li', { texto: 'Rode os testes, faça commit e push no branch do site.' }),
          el('li', { texto: 'Rode node scripts/gerar-painel-dados.js para este painel contar o card novo.' })
        ])]));
      }
    },
    {
      id: 'atividade', grupo: 'ind', titulo: 'Mudanças no site', fonte: 'histórico do Git',
      montar: function () {
        var p = prefs.periodo, a = soma(serie(p)), b = soma(serieAnterior(p)), dif = a - b;
        return { estado: 'ok', valor: String(a), comp: (dif === 0 ? 'igual aos ' : (dif > 0 ? '<span class="sobe">▲ ' + dif + '</span> sobre os ' : '<span class="desce">▼ ' + Math.abs(dif) + '</span> sobre os ')) + p + ' dias anteriores (' + b + ')', mini: serie(p) };
      },
      detalhe: function (corpo) {
        var p = prefs.periodo;
        corpo.appendChild(el('p', { texto: 'Cada commit é uma mudança salva no site, na comunidade ou nos testes. Serve para ver se o projeto está andando, não para medir esforço.' }));
        corpo.appendChild(caixasNum([[soma(serie(p)), 'commits nos últimos ' + p + ' dias'], [soma(serieAnterior(p)), 'nos ' + p + ' dias anteriores'], [serie(p).filter(function (x) { return x.n; }).length, 'dias com mudança']]));
        corpo.appendChild(bloco('Por dia', [graficoBarras(serie(p), 'Commits por dia nos últimos ' + p + ' dias')]));
        corpo.appendChild(bloco('Últimas mudanças', [el('ul', { classe: 'det-lista' }, D.git.recentes.map(function (c) {
          return el('li', null, [el('strong', { texto: c.assunto }), el('small', { texto: dataBR(c.data) + ' às ' + horaBR(c.data) + ' · ' + c.hash }), el('span', { classe: 'l-acoes' }, [link(GITHUB + '/commit/' + c.hash, 'Ver no GitHub ↗')])]);
        }))]));
      }
    },
    {
      id: 'biblioteca', grupo: 'ind', titulo: 'Biblioteca da comunidade', fonte: 'skills.js e ferramentas.js',
      palavras: 'skills ferramentas selo grátis freemium pago',
      montar: function () {
        var c = D.conteudo;
        return { estado: 'ok', valor: String(c.skills.abertas + c.ferramentas.total), comp: c.skills.abertas + ' skills em ' + c.skills.repositorios + ' repositórios · ' + c.ferramentas.total + ' ferramentas' };
      },
      detalhe: function (corpo) {
        var c = D.conteudo, f = c.ferramentas;
        corpo.appendChild(caixasNum([[c.skills.abertas, 'skills abertas'], [c.skills.repositorios, 'repositórios'], [f.total, 'ferramentas']]));
        corpo.appendChild(bloco('Ferramentas por preço', [barrasH(Object.keys(f.por_selo).map(function (k) { return [k, f.por_selo[k]]; }), seloClasse)]));
        corpo.appendChild(bloco('Ferramentas por categoria', [barrasH(Object.keys(f.por_categoria).map(function (k) { return [k, f.por_categoria[k]]; }).sort(function (a, b) { return b[1] - a[1]; }))]));
        corpo.appendChild(el('div', { classe: 'det-acoes' }, [link(SITE + '/comunidade/app.html?secao=skills', 'Abrir Skills ↗', 'p-btn'), link(SITE + '/comunidade/app.html?secao=skills&menu=fb', 'Abrir Ferramentas ↗', 'p-btn')]));
      }
    },
    {
      id: 'testes', grupo: 'ind', titulo: 'Testes automáticos', fonte: 'pastas tests/',
      montar: function () { return { estado: 'ok', valor: String(D.testes.casos), comp: 'casos em ' + D.testes.arquivos + ' arquivos' }; },
      detalhe: function (corpo) {
        corpo.appendChild(el('p', { texto: 'Cada caso abre o site num navegador de verdade e confere uma regra: textos sem número inventado, chave Pix travada, diagnóstico montando a mensagem certa, nada vazando no celular. O painel conta os casos escritos; quem garante que passaram é a rodada antes de cada publicação.' }));
        corpo.appendChild(caixasNum([[D.testes.casos, 'casos escritos'], [D.testes.arquivos, 'arquivos de teste']]));
        corpo.appendChild(bloco('Como rodar', [el('p', { texto: 'node --test tests/site-encaixou/*.test.js tests/painel/*.test.js' })]));
      }
    },
    {
      id: 'comercial', grupo: 'area', titulo: 'Comercial', fonte: 'CRM (não conectado)', palavras: 'pedidos funil propostas clientes contratos crm',
      montar: function () { return { estado: 'conectar', valor: 'Conectar o CRM', comp: 'pedidos, funil e propostas aparecem aqui' }; },
      detalhe: function (corpo) {
        corpo.appendChild(el('p', { texto: 'Aqui vão aparecer os pedidos do site aguardando resposta, o funil por etapa, as propostas abertas e o valor em aberto, os clientes ativos e o tempo da primeira resposta. Esses dados vivem no CRM, e o CRM só é mexido com a sua permissão.' }));
        corpo.appendChild(el('p', { texto: 'Hoje, sem o CRM: todo contato do site chega no seu WhatsApp com a mensagem do diagnóstico e uma linha "(origem: ...)" dizendo de onde a pessoa veio.' }));
        corpo.appendChild(conectar('Para ligar', ['Autorize no chat mexer no painel do CRM.', 'Diga qual pasta publica o crm.encaixou.ia.br.', 'Eu ligo a leitura do CRM com o seu login, sem expor dado no site público.']));
        corpo.appendChild(el('div', { classe: 'det-acoes' }, [link(CRM, 'Abrir o CRM ↗', 'p-btn'), el('button', { type: 'button', classe: 'p-btn', texto: 'Ver a pendência', onclick: function () { abrirDetalhe('pendencias', null, 'crm-painel'); } })]));
      }
    },
    {
      id: 'financeiro', grupo: 'area', titulo: 'Financeiro', fonte: 'CRM (não conectado)', palavras: 'receber pagar atrasado mensalidade saldo',
      montar: function () { return { estado: 'conectar', valor: 'Conectar o CRM', comp: 'a receber, atrasado, recebido e a pagar' }; },
      detalhe: function (corpo) {
        corpo.appendChild(el('p', { texto: 'Aqui vão aparecer: a receber hoje e na semana, atrasado, recebido no mês, a pagar, mensalidades e implantações em andamento. O que é fato (já recebido) fica sempre separado do que é previsão (vai vencer).' }));
        corpo.appendChild(conectar('Para ligar', ['Mesma permissão do Comercial: o financeiro também vive no CRM.', 'Depois de ligado, cada número mostra de onde veio e quando foi lido.']));
        corpo.appendChild(el('div', { classe: 'det-acoes' }, [link(CRM, 'Abrir o CRM ↗', 'p-btn')]));
      }
    },
    {
      id: 'operacao', grupo: 'area', titulo: 'Operação', fonte: 'bastão (HANDOFF.md)', palavras: 'projetos tarefas entregas',
      montar: function () {
        var esp = PROJETOS.filter(function (p) { return !p.ok; }).length;
        return { estado: esp ? 'atencao' : 'ok', valor: plural(PROJETOS.length, 'frente', 'frentes'), comp: esp + ' aguardando você' };
      },
      detalhe: function (corpo) {
        corpo.appendChild(el('p', { texto: 'As frentes de trabalho da encaixou.ia e o próximo passo de cada uma. Prazos não aparecem porque nenhum foi combinado.' }));
        corpo.appendChild(el('ul', { classe: 'det-lista' }, PROJETOS.map(function (p) {
          return el('li', { classe: p.ok ? null : 'destaque' }, [el('span', null, [el('span', { classe: 'tag' + (p.ok ? '' : ' alta'), texto: p.estado }), ' ', el('strong', { texto: p.nome })]), el('small', { texto: 'Próximo: ' + p.prox })]);
        })));
        corpo.appendChild(el('p', { texto: 'Tarefas e chamados de clientes aparecem aqui quando o CRM for ligado.' }));
      }
    },
    {
      id: 'site', grupo: 'area', titulo: 'Site', fonte: 'sitemap.xml', palavras: 'páginas rotas solucoes privacidade',
      montar: function () { return { estado: 'ok', valor: plural(D.site.rotas.length, 'página', 'páginas'), comp: 'no mapa do site · ' + D.site.dominio }; },
      detalhe: function (corpo) {
        corpo.appendChild(el('p', { texto: 'As páginas que os buscadores conhecem. O site é servido do GitHub pelo Worker da Cloudflare, com cache curto: uma mudança publicada aparece em poucos minutos.' }));
        corpo.appendChild(el('ul', { classe: 'det-lista' }, D.site.rotas.map(function (r) { return el('li', null, [el('strong', { texto: r.replace('https://', '') }), el('span', { classe: 'l-acoes' }, [link(r, 'Abrir ↗')])]); })));
        corpo.appendChild(bloco('Última conferência registrada', [el('p', { texto: 'QA de 17/12/2026: 12 rotas em desktop, tablet na horizontal e celular, sem erro no console, sem rolagem lateral e sem link interno quebrado. Checagem automática contínua de links ainda não existe.' })]));
      }
    },
    {
      id: 'visitas', grupo: 'area', titulo: 'Visitas e cliques', fonte: 'estatística (não ligada)', palavras: 'analytics visitas cliques cta whatsapp',
      montar: function () { return { estado: 'conectar', valor: 'Ligar estatística', comp: 'os cliques já são anotados no navegador' }; },
      detalhe: function (corpo) {
        corpo.appendChild(el('p', { texto: 'O site já anota estes cliques, sem nome, telefone ou texto da pessoa. Hoje nada sai do navegador, então não há número para mostrar.' }));
        corpo.appendChild(el('ul', { classe: 'det-lista' }, EVENTOS.map(function (e) { return el('li', null, [el('strong', { texto: e[0] }), el('small', { texto: e[1] })]); })));
        corpo.appendChild(conectar('Para ligar', ['Escolher um serviço de estatística (de preferência gratuito e sem cookie).', 'Atualizar a página de privacidade antes de ligar.', 'Ligar o serviço lendo os eventos acima; este cartão passa a mostrar visitas e cliques por origem.']));
        corpo.appendChild(el('div', { classe: 'det-acoes' }, [el('button', { type: 'button', classe: 'p-btn', texto: 'Ver a pendência', onclick: function () { abrirDetalhe('pendencias', null, 'analytics'); } })]));
      }
    },
    {
      id: 'conteudo', grupo: 'area', titulo: 'Conteúdo', fonte: 'comunidade/novidades.js', palavras: 'vídeo roteiro ideias instagram',
      montar: function () { return { estado: 'ok', valor: plural(D.conteudo.novidades.total, 'ideia', 'ideias'), comp: 'novidades prontas para virar vídeo' }; },
      detalhe: function (corpo) {
        corpo.appendChild(el('p', { texto: 'Cada novidade já traz o ganho real e o custo: é meio roteiro pronto. Copie a ideia e ajuste para o seu jeito de falar.' }));
        corpo.appendChild(el('ul', { classe: 'det-lista' }, D.conteudo.novidades.itens.map(function (x) {
          return el('li', null, [el('strong', { texto: x.titulo }), el('small', { texto: x.ganho }), el('span', { classe: 'l-acoes' }, [el('button', { type: 'button', classe: 'l-acao p-btn-texto', texto: 'Copiar ideia de vídeo', onclick: function () { copiar(roteiro(x), 'Ideia de vídeo copiada.'); } }), link(x.link, 'Fonte ↗')])]);
        })));
        corpo.appendChild(el('p', { texto: 'Encontros da comunidade ainda não existem, por isso não há "próximo encontro" aqui.' }));
      }
    },
    {
      id: 'sistema', grupo: 'area', titulo: 'Sistema', fonte: 'Git e configuração do projeto', palavras: 'github cloudflare worker deploy backup integrações domínio',
      montar: function () {
        var velho = (agora - new Date(D.gerado_em)) > 864e5;
        return { estado: velho ? 'atencao' : 'ok', valor: D.git.ultimo.hash, comp: 'último commit ' + haQuanto(D.git.ultimo.data) + (velho ? ' · dados do painel com mais de 1 dia' : '') };
      },
      detalhe: function (corpo) {
        corpo.appendChild(caixasNum([[D.git.ultimo.hash, 'último commit'], [dataBR(D.git.ultimo.data), 'data'], [D.git.branch.replace('claude/', ''), 'branch publicado']]));
        corpo.appendChild(el('p', { texto: D.git.ultimo.assunto }));
        corpo.appendChild(bloco('Integrações', [el('ul', { classe: 'det-lista' }, INTEGRACOES().map(function (i) { return el('li', null, [el('strong', { texto: i.nome }), el('small', { texto: i.txt })]); }))]));
        corpo.appendChild(bloco('O que este painel ainda não vê', [el('p', { texto: 'Vencimento do domínio e do certificado, e o backup do banco do CRM, não são lidos daqui. O código tem cópia completa no GitHub a cada commit.' })]));
        corpo.appendChild(el('div', { classe: 'det-acoes' }, [link(BRANCH_URL, 'Abrir o branch no GitHub ↗', 'p-btn'), link(GITHUB + '/blob/claude/rumeyarte-criacao-site-q2qe4c/HANDOFF.md', 'Abrir o bastão ↗', 'p-btn')]));
      }
    },
    {
      id: 'agenda', grupo: 'area', titulo: 'Agenda de hoje', fonte: 'Google Agenda (não ligada)', palavras: 'compromissos calendário reuniões',
      montar: function () { return { estado: 'conectar', valor: 'Ligar a agenda', comp: 'compromissos do dia aparecem aqui' }; },
      detalhe: function (corpo) {
        corpo.appendChild(el('p', { texto: 'Os seus compromissos do dia, quando houver uma fonte. Esta tela é estática e não lê a sua conta do Google sozinha.' }));
        corpo.appendChild(conectar('Para ligar', ['Junto com o login do Google: depois que ele estiver configurado, a agenda pode ser lida com a sua permissão.', 'Até lá, peça no chat "minha agenda de hoje" e eu leio pelo conector do Google Agenda.']));
      }
    }
  ];
  var POR_ID = {}; CARTOES.forEach(function (c) { POR_ID[c.id] = c; });

  /* ---------- desenho dos cartões ---------- */
  function ordemAreas() {
    var ids = CARTOES.filter(function (c) { return c.grupo === 'area'; }).map(function (c) { return c.id; });
    var ord = prefs.ordem.filter(function (i) { return ids.indexOf(i) > -1; });
    ids.forEach(function (i) { if (ord.indexOf(i) < 0) ord.push(i); });
    var fixos = ord.filter(function (i) { return prefs.fixos.indexOf(i) > -1; });
    return fixos.concat(ord.filter(function (i) { return prefs.fixos.indexOf(i) < 0; })).filter(function (i) { return prefs.ocultos.indexOf(i) < 0; });
  }
  function cartaoEl(c, esqueleto) {
    var art = el('article', { classe: 'cartao' + (esqueleto ? ' esqueleto' : ''), 'data-id': c.id, 'data-estado': 'carregando' });
    var r;
    if (esqueleto) r = { estado: 'carregando', valor: '00', comp: 'carregando' };
    else {
      try { if (!D) throw new Error('sem dados'); r = c.montar(); }
      catch (e) { r = { estado: 'erro', valor: 'Erro ao ler', comp: D ? 'não consegui montar este cartão' : 'não consegui ler dados.js: rode o script do painel' }; }
    }
    art.setAttribute('data-estado', r.estado);
    var comp = el('span', { classe: 'cartao-comp' }); comp.innerHTML = r.comp; // texto montado aqui, sem dado de fora
    var abrir = el('button', { type: 'button', classe: 'cartao-abrir', 'aria-label': c.titulo + ': ' + r.valor + '. Abrir detalhe', onclick: function () { abrirDetalhe(c.id, abrir); } }, [
      el('span', { classe: 'cartao-tit', texto: c.titulo }), el('span', { classe: 'cartao-valor', texto: r.valor }), comp,
      r.mini ? mini(r.mini) : null,
      el('span', { classe: 'cartao-fonte', texto: 'Fonte: ' + c.fonte + (D ? ' · ' + dataBR(D.gerado_em) + ' ' + horaBR(D.gerado_em) : '') }),
      el('span', { classe: 'cartao-ver', 'aria-hidden': 'true', texto: 'Ver detalhe →' })
    ]);
    art.appendChild(abrir);
    if (c.grupo === 'area' && !esqueleto) montarMenu(art, c);
    return art;
  }
  function montarMenu(art, c) {
    var fixo = prefs.fixos.indexOf(c.id) > -1;
    if (fixo) art.setAttribute('data-fixo', '');
    var btn = el('button', { type: 'button', classe: 'cartao-menu', 'aria-haspopup': 'true', 'aria-expanded': 'false', 'aria-label': 'Opções do cartão ' + c.titulo, texto: '⋯' });
    var menu = el('div', { classe: 'cartao-acoes', hidden: true, role: 'menu' });
    var ord = ordemAreas(), pos = ord.indexOf(c.id);
    [['fixar', fixo ? 'Desafixar' : 'Fixar no começo'], ['antes', 'Mover para antes', pos <= 0], ['depois', 'Mover para depois', pos >= ord.length - 1], ['ocultar', 'Ocultar']].forEach(function (a) {
      menu.appendChild(el('button', { type: 'button', role: 'menuitem', 'data-acao': a[0], texto: a[1], disabled: !!a[2], onclick: function () { acaoCartao(c.id, a[0]); } }));
    });
    btn.addEventListener('click', function (e) { e.stopPropagation(); var abre = menu.hidden; fecharMenus(); menu.hidden = !abre; btn.setAttribute('aria-expanded', String(abre)); if (abre) menu.querySelector('button:not([disabled])').focus(); });
    art.appendChild(btn); art.appendChild(menu);
    // arrastar no computador
    art.draggable = true;
    art.addEventListener('dragstart', function (e) { e.dataTransfer.setData('text/plain', c.id); art.classList.add('arrastando'); });
    art.addEventListener('dragend', function () { art.classList.remove('arrastando'); });
    art.addEventListener('dragover', function (e) { e.preventDefault(); art.classList.add('alvo'); });
    art.addEventListener('dragleave', function () { art.classList.remove('alvo'); });
    art.addEventListener('drop', function (e) {
      e.preventDefault(); art.classList.remove('alvo');
      var de = e.dataTransfer.getData('text/plain'); if (!de || de === c.id) return;
      var o = ordemAreas().filter(function (i) { return i !== de; }); o.splice(o.indexOf(c.id), 0, de);
      prefs.ordem = o; salvar(); desenharAreas(); anunciar('Cartão movido.');
    });
  }
  function fecharMenus() {
    [].forEach.call(document.querySelectorAll('.cartao-acoes'), function (m) { m.hidden = true; });
    [].forEach.call(document.querySelectorAll('.cartao-menu'), function (b) { b.setAttribute('aria-expanded', 'false'); });
  }
  function acaoCartao(id, acao) {
    var o = ordemAreas(), i = o.indexOf(id);
    if (acao === 'fixar') { var k = prefs.fixos.indexOf(id); if (k > -1) prefs.fixos.splice(k, 1); else prefs.fixos.push(id); }
    if (acao === 'antes' && i > 0) { o.splice(i, 1); o.splice(i - 1, 0, id); prefs.ordem = o; }
    if (acao === 'depois' && i < o.length - 1) { o.splice(i, 1); o.splice(i + 1, 0, id); prefs.ordem = o; }
    if (acao === 'ocultar') prefs.ocultos.push(id);
    salvar(); desenharAreas();
    var alvo = document.querySelector('.cartao[data-id="' + id + '"] .cartao-abrir');
    if (alvo) alvo.focus();
    anunciar({ fixar: 'Preferência de fixar salva.', antes: 'Cartão movido.', depois: 'Cartão movido.', ocultar: POR_ID[id].titulo + ' oculto. Dá para mostrar de novo embaixo dos cartões.' }[acao]);
  }
  function desenharAreas() {
    var box = document.getElementById('areas'); box.textContent = '';
    ordemAreas().forEach(function (id) { box.appendChild(cartaoEl(POR_ID[id])); });
    var oc = document.getElementById('ocultos'); oc.textContent = '';
    if (prefs.ocultos.length) {
      oc.appendChild(document.createTextNode('Ocultos:'));
      prefs.ocultos.forEach(function (id) { oc.appendChild(el('button', { type: 'button', texto: POR_ID[id].titulo + ' ✕', 'aria-label': 'Mostrar ' + POR_ID[id].titulo, onclick: function () { prefs.ocultos.splice(prefs.ocultos.indexOf(id), 1); salvar(); desenharAreas(); } })); });
    }
  }
  function desenharIndicadores(esqueleto) {
    var box = document.getElementById('indicadores'); box.textContent = '';
    CARTOES.filter(function (c) { return c.grupo === 'ind'; }).forEach(function (c) { box.appendChild(cartaoEl(c, esqueleto)); });
  }

  /* ---------- detalhe sobre a tela ---------- */
  var det = document.getElementById('detalhe'), voltaFoco = null;
  function abrirDetalhe(id, de, extra) {
    var c = POR_ID[id]; if (!c) return;
    fecharMenus(); fecharBusca();
    voltaFoco = de || document.querySelector('.cartao[data-id="' + id + '"] .cartao-abrir') || document.activeElement;
    document.getElementById('det-tit').textContent = c.titulo;
    det.querySelector('.det-fonte').textContent = 'Fonte: ' + c.fonte + (D ? ' · atualizado em ' + dataBR(D.gerado_em) + ' às ' + horaBR(D.gerado_em) : '');
    var corpo = det.querySelector('.det-corpo'); corpo.textContent = '';
    try { if (!D) throw new Error('sem dados'); c.detalhe(corpo, extra); }
    catch (e) { corpo.appendChild(el('p', { classe: 'p-aviso', texto: 'Não consegui montar este detalhe. Os outros cartões continuam funcionando. Rode node scripts/gerar-painel-dados.js e recarregue.' })); }
    det.hidden = false; document.body.style.overflow = 'hidden';
    if (location.hash !== '#' + id) history.pushState(null, '', '#' + id);
    det.querySelector('.p-det-caixa').focus();
  }
  function fecharDetalhe(semHistorico) {
    if (det.hidden) return;
    det.hidden = true; document.body.style.overflow = '';
    if (!semHistorico && location.hash) history.replaceState(null, '', location.pathname + location.search);
    var alvo = voltaFoco;
    if (alvo && !document.body.contains(alvo) && alvo.closest) alvo = null;
    if (alvo && alvo.focus) alvo.focus();
  }
  det.addEventListener('click', function (e) { if (e.target.closest('[data-fechar]')) fecharDetalhe(); });
  window.addEventListener('popstate', function () { var id = location.hash.slice(1); if (POR_ID[id]) abrirDetalhe(id); else fecharDetalhe(true); });
  // foco preso dentro do detalhe enquanto ele está aberto
  det.addEventListener('keydown', function (e) {
    if (e.key !== 'Tab') return;
    var f = [].filter.call(det.querySelectorAll('button, a[href], select, input'), function (x) { return x.offsetParent !== null; });
    if (!f.length) return;
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
  });

  /* ---------- busca rápida ---------- */
  var busca = document.getElementById('busca'), res = document.getElementById('busca-res'), selecionado = 0, achados = [];
  function indice() {
    var itens = CARTOES.map(function (c) { return { tipo: 'Cartão', texto: c.titulo, chave: (c.titulo + ' ' + (c.palavras || '') + ' ' + c.fonte).toLowerCase(), ir: function () { abrirDetalhe(c.id); } }; });
    PEND.forEach(function (p) { itens.push({ tipo: 'Pendência', texto: p.titulo, chave: (p.titulo + ' ' + p.porque + ' ' + p.acao).toLowerCase(), ir: function () { abrirDetalhe('pendencias', null, p.id); } }); });
    if (D) {
      D.conteudo.novidades.itens.forEach(function (n) { itens.push({ tipo: 'Novidade', texto: n.titulo, chave: (n.titulo + ' ' + n.ganho).toLowerCase(), ir: function () { abrirDetalhe('novidades', null, n.link); } }); });
      D.site.rotas.forEach(function (r) { itens.push({ tipo: 'Página', texto: r.replace('https://', ''), chave: r.toLowerCase(), ir: function () { window.open(r, '_blank', 'noopener'); } }); });
    }
    return itens;
  }
  function semAcento(s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function fecharBusca() { res.hidden = true; busca.setAttribute('aria-expanded', 'false'); busca.removeAttribute('aria-activedescendant'); }
  function mostrarBusca() {
    var q = semAcento(busca.value.trim().toLowerCase());
    if (!q) { fecharBusca(); return; }
    var termos = q.split(/\s+/);
    achados = indice().filter(function (i) { var k = semAcento(i.chave); return termos.every(function (t) { return k.indexOf(t) > -1; }); }).slice(0, 12);
    res.textContent = ''; selecionado = 0;
    if (!achados.length) res.appendChild(el('p', { classe: 'p-busca-vazio', texto: 'Nada encontrado para "' + busca.value.trim() + '".' }));
    achados.forEach(function (a, i) {
      res.appendChild(el('div', { role: 'option', id: 'opc-' + i, 'aria-selected': String(i === 0), onmousedown: function (e) { e.preventDefault(); a.ir(); }, onmousemove: function () { marcar(i); } }, [el('span', { texto: a.texto }), el('span', { classe: 'tipo', texto: a.tipo })]));
    });
    res.hidden = false; busca.setAttribute('aria-expanded', 'true');
    if (achados.length) busca.setAttribute('aria-activedescendant', 'opc-0');
  }
  function marcar(i) {
    selecionado = i;
    [].forEach.call(res.querySelectorAll('[role=option]'), function (o, k) { o.setAttribute('aria-selected', String(k === i)); });
    busca.setAttribute('aria-activedescendant', 'opc-' + i);
    var o = document.getElementById('opc-' + i); if (o) o.scrollIntoView({ block: 'nearest' });
  }
  busca.addEventListener('input', mostrarBusca);
  busca.addEventListener('focus', function () { if (busca.value.trim()) mostrarBusca(); });
  busca.addEventListener('blur', function () { setTimeout(fecharBusca, 120); });
  busca.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown' && achados.length) { e.preventDefault(); marcar((selecionado + 1) % achados.length); }
    else if (e.key === 'ArrowUp' && achados.length) { e.preventDefault(); marcar((selecionado - 1 + achados.length) % achados.length); }
    else if (e.key === 'Enter' && achados[selecionado]) { e.preventDefault(); var a = achados[selecionado]; busca.blur(); a.ir(); }
  });

  /* ---------- teclado geral ---------- */
  document.addEventListener('keydown', function (e) {
    var digitando = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
    if ((e.key === 'k' || e.key === 'K') && (e.ctrlKey || e.metaKey)) { e.preventDefault(); fecharDetalhe(); busca.focus(); busca.select(); return; }
    if (e.key === '/' && !digitando && det.hidden) { e.preventDefault(); busca.focus(); return; }
    if (e.key === 'Escape') {
      if (!det.hidden) { e.preventDefault(); fecharDetalhe(); return; }
      if (!res.hidden) { fecharBusca(); return; }
      var m = document.querySelector('.cartao-acoes:not([hidden])');
      if (m) { var b = m.parentNode.querySelector('.cartao-menu'); fecharMenus(); b.focus(); }
      var nm = document.getElementById('novo-menu'); if (!nm.hidden) { nm.hidden = true; document.getElementById('novo').setAttribute('aria-expanded', 'false'); document.getElementById('novo').focus(); }
    }
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.cartao-acoes, .cartao-menu')) fecharMenus();
    if (!e.target.closest('.p-novo')) { document.getElementById('novo-menu').hidden = true; document.getElementById('novo').setAttribute('aria-expanded', 'false'); }
  });

  /* ---------- topo: novo, período, atualizar, densidade, saúde ---------- */
  function montarNovo() {
    var m = document.getElementById('novo-menu'), b = document.getElementById('novo');
    m.textContent = '';
    [['+ Cliente', 'abre o CRM em nova aba'], ['+ Oportunidade no funil', 'abre o CRM em nova aba'], ['+ Proposta', 'abre o CRM em nova aba'], ['+ Receita ou despesa', 'abre o CRM em nova aba']].forEach(function (x) {
      m.appendChild(el('a', { href: CRM, target: '_blank', rel: 'noopener noreferrer' }, [x[0], el('small', { texto: x[1] })]));
    });
    m.appendChild(el('button', { type: 'button', onclick: function () { m.hidden = true; abrirDetalhe('novidades', b); } }, ['+ Novidade', el('small', { texto: 'mostra como publicar' })]));
    b.addEventListener('click', function (e) { e.stopPropagation(); m.hidden = !m.hidden; b.setAttribute('aria-expanded', String(!m.hidden)); if (!m.hidden) m.querySelector('a, button').focus(); });
  }
  function desenharGraficos() {
    var ga = document.getElementById('grafico-atividade'), gb = document.getElementById('grafico-biblioteca');
    ga.textContent = ''; gb.textContent = '';
    try { ga.appendChild(graficoBarras(serie(prefs.periodo), 'Commits por dia nos últimos ' + prefs.periodo + ' dias')); }
    catch (e) { ga.appendChild(el('p', { classe: 'p-aviso', texto: 'Sem dados do Git para o gráfico.' })); }
    try { var f = D.conteudo.ferramentas.por_selo; gb.appendChild(barrasH(Object.keys(f).map(function (k) { return [k, f[k]]; }), seloClasse)); }
    catch (e) { gb.appendChild(el('p', { classe: 'p-aviso', texto: 'Sem dados das ferramentas.' })); }
  }
  function avisos() {
    var a = [];
    if (!D) return [{ txt: 'Os dados do painel não carregaram', sub: 'Rode node scripts/gerar-painel-dados.js', ir: 'sistema' }];
    if ((agora - new Date(D.gerado_em)) > 864e5) a.push({ txt: 'Dados do painel de ' + dataBR(D.gerado_em), sub: 'Rode o script para atualizar', ir: 'sistema' });
    var u = D.conteudo.novidades.ultima_data;
    if (u && diasDesde(u) > 1) a.push({ txt: 'Novidades sem edição nova desde ' + dataBR(u), sub: 'Confira a automação diária', ir: 'novidades' });
    return a;
  }
  function desenharAtencao() {
    var sec = document.getElementById('atencao'), lista = sec.querySelector('.atencao-lista'); lista.textContent = '';
    var itens = avisos().map(function (a) { return { t: a.txt, s: a.sub, ir: function (b) { abrirDetalhe(a.ir, b); } }; });
    pendOrdenadas().filter(function (p) { return p.prioridade === 'alta'; }).forEach(function (p) { itens.push({ t: p.titulo, s: p.acao, ir: function (b) { abrirDetalhe('pendencias', b, p.id); } }); });
    if (!itens.length) { sec.setAttribute('data-calmo', ''); lista.appendChild(el('p', { texto: 'Nada urgente agora. Tudo o que depende de você está em dia.' })); return; }
    sec.removeAttribute('data-calmo');
    itens.forEach(function (i) { var b = el('button', { type: 'button', classe: 'atencao-item', onclick: function () { i.ir(b); } }, [el('strong', { texto: i.t }), el('span', { texto: i.s })]); lista.appendChild(b); });
  }
  function desenharTopo() {
    var t = document.querySelector('.topo-atualizado'), s = document.getElementById('saude');
    if (!D) { t.textContent = 'Sem dados: rode node scripts/gerar-painel-dados.js'; s.textContent = 'Saúde: sem leitura'; s.setAttribute('data-estado', 'erro'); return; }
    t.textContent = 'Dados de ' + dataBR(D.gerado_em) + ' às ' + horaBR(D.gerado_em) + ' (' + haQuanto(D.gerado_em) + ') · para atualizar, rode node scripts/gerar-painel-dados.js';
    var a = avisos();
    s.textContent = a.length ? 'Saúde: ' + plural(a.length, 'aviso', 'avisos') : 'Saúde: tudo em ordem';
    s.setAttribute('data-estado', a.length ? 'atencao' : 'ok');
  }
  function desenharLateral() {
    var hoje = document.getElementById('hoje'); hoje.textContent = '';
    pendOrdenadas().slice(0, 4).forEach(function (p) {
      var b = el('button', { type: 'button', onclick: function () { abrirDetalhe('pendencias', b, p.id); } }, [p.titulo, el('small', { texto: p.acao })]);
      hoje.appendChild(el('li', null, [b]));
    });
    hoje.appendChild(el('li', null, [el('span', { texto: 'Próxima edição das Novidades: amanhã de manhã, se a automação diária estiver rodando.' })]));
    var at = document.getElementById('atalhos'); at.textContent = '';
    [['Abrir o site', SITE], ['Comunidade', SITE + '/comunidade/app.html'], ['Novidades', SITE + '/comunidade/app.html?secao=skills&menu=nv'], ['WhatsApp', ZAP], ['CRM', CRM], ['GitHub do site', BRANCH_URL]].forEach(function (x) { at.appendChild(link(x[1], x[0] + ' ↗')); });
    var ig = document.getElementById('integracoes'); ig.textContent = '';
    if (D) INTEGRACOES().forEach(function (i) { ig.appendChild(el('li', null, [el('span', { texto: i.nome }), el('span', { classe: 'est ' + i.est, texto: i.txt })])); });
  }
  function desenharListas() {
    var ln = document.getElementById('lista-novidades'), lc = document.getElementById('lista-commits'); ln.textContent = ''; lc.textContent = '';
    if (!D) return;
    D.conteudo.novidades.itens.slice(0, 5).forEach(function (n) {
      ln.appendChild(el('li', null, [el('span', { classe: 'l-tit', texto: n.titulo }), el('span', { classe: 'l-meta', texto: dataBR(n.data) }), el('span', { classe: 'l-acoes' }, [link(n.link, 'Fonte ↗'), el('button', { type: 'button', classe: 'l-acao', texto: 'Virar vídeo', onclick: function () { copiar(roteiro(n), 'Ideia de vídeo copiada.'); } })])]));
    });
    D.git.recentes.slice(0, 6).forEach(function (c) {
      lc.appendChild(el('li', null, [el('span', { classe: 'l-tit', texto: c.assunto }), el('span', { classe: 'l-meta', texto: dataBR(c.data) + ' ' + horaBR(c.data) }), el('span', { classe: 'l-acoes' }, [link(GITHUB + '/commit/' + c.hash, c.hash + ' ↗')])]));
    });
  }
  function aplicarDensidade() {
    document.body.setAttribute('data-densidade', prefs.densidade);
    document.getElementById('densidade').setAttribute('aria-pressed', String(prefs.densidade === 'compacta'));
  }
  function tudo() {
    agora = new Date();
    PEND = (window.PAINEL_PENDENCIAS || []).filter(function (p) { return !p.feita; });
    desenharTopo(); desenharAtencao(); desenharIndicadores(); desenharGraficos(); desenharAreas(); desenharListas(); desenharLateral();
    document.body.setAttribute('data-pronto', '');
  }

  /* ---------- início ---------- */
  aplicarDensidade();
  var sel = document.getElementById('periodo'); sel.value = String(prefs.periodo);
  sel.addEventListener('change', function () { prefs.periodo = Number(sel.value); salvar(); desenharIndicadores(); desenharGraficos(); anunciar('Período: últimos ' + prefs.periodo + ' dias.'); });
  document.getElementById('densidade').addEventListener('click', function () { prefs.densidade = prefs.densidade === 'compacta' ? 'confortavel' : 'compacta'; salvar(); aplicarDensidade(); });
  document.getElementById('voltar-padrao').addEventListener('click', function () { prefs.ordem = []; prefs.fixos = []; prefs.ocultos = []; prefs.filtros = {}; salvar(); desenharAreas(); anunciar('Cartões de volta ao padrão.'); });
  document.getElementById('atualizar').addEventListener('click', function () {
    var b = this; b.disabled = true; b.textContent = 'Atualizando…';
    var s = document.createElement('script'); s.src = 'dados.js?t=' + Date.now();
    s.onload = function () { D = window.PAINEL_DADOS; tudo(); b.disabled = false; b.textContent = 'Atualizar'; anunciar('Dados recarregados.'); };
    s.onerror = function () { b.disabled = false; b.textContent = 'Atualizar'; anunciar('Não consegui recarregar os dados.'); };
    document.head.appendChild(s);
  });
  montarNovo();
  // esqueleto primeiro, conteúdo no quadro seguinte: nenhum cartão espera outro
  desenharIndicadores(true);
  requestAnimationFrame(function () {
    tudo();
    var id = location.hash.slice(1);
    if (POR_ID[id]) abrirDetalhe(id);
  });
})();
