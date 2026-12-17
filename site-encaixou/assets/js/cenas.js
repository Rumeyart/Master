/* encaixou.ia: cenas.js. Uma pequena cena animada no topo de cada card de oferta
   (pedido do Caio nos comentários, 17/12/2026):
   - montagem: peças soltas que se encaixam e montam um bloco maior;
   - conversa: duas pessoas conversando, uma de cada vez;
   - robo: um robozinho levando fichas de uma pilha para outra.
   Interação: passar o mouse, focar ou tocar no card mexe na cena. Cada cena só anda
   quando está na tela; com movimento reduzido ela fica parada num quadro que já conta a história. */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var calmo = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

  function el(tag, attrs, pai) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (pai) pai.appendChild(n);
    return n;
  }
  function pts(lista) { return lista.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' '); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function suave(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }

  /* um laço por cena, que só roda enquanto ela está visível */
  function laco(palco, quadro) {
    var visivel = false, id = 0, antes = 0;
    function passo(agora) {
      var dt = antes ? Math.min(0.05, (agora - antes) / 1000) : 0;
      antes = agora;
      var segue = quadro(dt);
      id = (visivel && segue !== false && !document.hidden) ? requestAnimationFrame(passo) : 0;
      if (!id) antes = 0;
    }
    function acordar() { if (!id && visivel && !document.hidden) id = requestAnimationFrame(passo); }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        visivel = es.some(function (e) { return e.isIntersecting; });
        palco.dataset.visivel = visivel ? 'sim' : 'nao';
        acordar();
      }, { threshold: 0.2 }).observe(palco);
    } else { visivel = true; acordar(); }
    document.addEventListener('visibilitychange', acordar);
    return acordar;
  }

  /* o card inteiro conta como área de interação: mouse por cima, foco do teclado ou toque */
  function interacao(card, on) {
    var tm = 0;
    card.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') on(true, e); });
    card.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') on(true, e); });
    card.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') on(false, e); });
    card.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse') return;
      clearTimeout(tm);
      on(true, e);
      tm = setTimeout(function () { on(false, e); }, 2600);
    });
    card.addEventListener('focusin', function () { on(true, null); });
    card.addEventListener('focusout', function () { if (!card.contains(document.activeElement)) on(false, null); });
  }

  /* ---------- montagem: quatro módulos e a peça laranja que fecha o bloco ---------- */
  function montagem(palco, card) {
    var svg = el('svg', { viewBox: '0 0 320 150', class: 'cena-svg' }, palco);
    var S = 24, OX = 160, OY = 80;
    function iso(x, y, z) { return [OX + (x - y) * S * 0.866, OY + (x + y) * S * 0.5 - z * S]; }
    // posição montada e para onde cada peça se afasta quando solta
    var pecas = [
      { x: 0, y: 0, z: 0, h: 1, dx: -0.8, dy: -0.8, dz: 0.6, d: 0.00 },
      { x: 1, y: 0, z: 0, h: 1, dx: 1.05, dy: -0.4, dz: 0.35, d: 0.10 },
      { x: 0, y: 1, z: 0, h: 1, dx: -0.4, dy: 1.05, dz: 0.35, d: 0.20 },
      { x: 1, y: 1, z: 0, h: 1, dx: 0.7, dy: 0.7, dz: 0.0, d: 0.30 },
      { x: 0.5, y: 0.5, z: 1, h: 0.8, dx: 0, dy: 0, dz: 1.6, d: 0.45, hi: true }
    ];
    var chao = el('polygon', { class: 'cena-chao', points: pts([iso(-0.25, -0.25, 0), iso(2.25, -0.25, 0), iso(2.25, 2.25, 0), iso(-0.25, 2.25, 0)]) }, svg);
    pecas.forEach(function (p) {
      p.g = el('g', { class: 'cena-peca' + (p.hi ? ' cena-hi' : '') }, svg);
      p.topo = el('polygon', { class: 'cena-face-topo' }, p.g);
      p.esq = el('polygon', { class: 'cena-face-esq' }, p.g);
      p.dir = el('polygon', { class: 'cena-face-dir' }, p.g);
    });
    void chao;
    var v = 0, alvo = 0, demo = false;
    function desenhar() {
      var ordem = pecas.map(function (p) {
        var k = suave((v - p.d) / (1 - 0.45));
        var x = p.x + p.dx * (1 - k), y = p.y + p.dy * (1 - k), z = p.z + p.dz * (1 - k);
        p.pos = [x, y, z];
        return p;
      }).sort(function (a, b) { return (a.pos[0] + a.pos[1] + a.pos[2] * 0.5) - (b.pos[0] + b.pos[1] + b.pos[2] * 0.5); });
      ordem.forEach(function (p) {
        svg.appendChild(p.g);
        var x = p.pos[0], y = p.pos[1], z = p.pos[2], h = p.h, w = 1;
        p.topo.setAttribute('points', pts([iso(x, y, z + h), iso(x + w, y, z + h), iso(x + w, y + w, z + h), iso(x, y + w, z + h)]));
        p.esq.setAttribute('points', pts([iso(x, y + w, z), iso(x + w, y + w, z), iso(x + w, y + w, z + h), iso(x, y + w, z + h)]));
        p.dir.setAttribute('points', pts([iso(x + w, y, z), iso(x + w, y + w, z), iso(x + w, y + w, z + h), iso(x + w, y, z + h)]));
      });
      palco.dataset.estado = v > 0.99 ? 'montado' : v < 0.01 ? 'solto' : 'montando';
    }
    var acordar = laco(palco, function (dt) {
      var antes = v;
      v = calmo.matches ? alvo : v + (alvo - v) * Math.min(1, dt * 4.2);
      if (Math.abs(alvo - v) < 0.002) v = alvo;
      desenhar();
      return v !== alvo || antes !== v;
    });
    interacao(card, function (dentro) { alvo = dentro ? 1 : 0; acordar(); });
    // uma demonstração quando a cena aparece pela primeira vez: monta, segura e solta
    if ('IntersectionObserver' in window && !calmo.matches) {
      var io = new IntersectionObserver(function (es) {
        if (demo || !es.some(function (e) { return e.isIntersecting; })) return;
        demo = true; io.disconnect();
        alvo = 1; acordar();
        setTimeout(function () { if (!card.matches(':hover') && !card.contains(document.activeElement)) { alvo = 0; acordar(); } }, 2400);
      }, { threshold: 0.6 });
      io.observe(palco);
    }
    if (calmo.matches) { v = alvo = 1; }
    desenhar();
  }

  /* ---------- conversa: duas pessoas, uma fala e a outra responde ---------- */
  function conversa(palco, card) {
    var svg = el('svg', { viewBox: '0 0 320 150', class: 'cena-svg' }, palco);
    function pessoa(x, lado) {
      var g = el('g', { class: 'cena-pessoa' }, svg);
      var corpo = el('path', { class: 'cena-traco', d: 'M' + (x - 26) + ' 146 C' + (x - 26) + ' 118 ' + (x - 14) + ' 108 ' + x + ' 108 C' + (x + 14) + ' 108 ' + (x + 26) + ' 118 ' + (x + 26) + ' 146' }, g);
      var cabeca = el('g', {}, g);
      el('circle', { class: 'cena-traco', cx: x, cy: 88, r: 14 }, cabeca);
      var olho = el('circle', { class: 'cena-olho', cx: x + 6 * lado, cy: 86, r: 1.6 }, cabeca);
      var boca = el('path', { class: 'cena-boca', d: 'M' + (x + 4 * lado) + ' 94 l' + (5 * lado) + ' 0' }, cabeca);
      var som = el('path', { class: 'cena-som', d: 'M' + (x + 20 * lado) + ' 82 q' + (5 * lado) + ' 6 0 12 M' + (x + 26 * lado) + ' 78 q' + (8 * lado) + ' 10 0 20' }, g);
      void corpo; void olho;
      return { g: g, cabeca: cabeca, boca: boca, som: som, x: x, lado: lado };
    }
    function balao(x, y, lado, classe) {
      var g = el('g', { class: 'cena-balao ' + classe }, svg);
      var w = 86, h = 34;
      var bx = lado < 0 ? x : x - w;
      el('path', { class: 'cena-balao-fundo', d: 'M' + (bx + 10) + ' ' + y + ' h' + (w - 20) + ' a10 10 0 0 1 10 10 v' + (h - 20) + ' a10 10 0 0 1 -10 10 h' + (-(w - 20)) + ' a10 10 0 0 1 -10 -10 v' + (-(h - 20)) + ' a10 10 0 0 1 10 -10 z' }, g);
      var cauda = lado < 0 ? 'M' + (bx + 12) + ' ' + (y + h - 1) + ' l-6 10 l14 -10' : 'M' + (bx + w - 12) + ' ' + (y + h - 1) + ' l6 10 l-14 -10';
      el('path', { class: 'cena-balao-fundo', d: cauda }, g);
      var pontos = el('g', { class: 'cena-pontos' }, g);
      for (var i = 0; i < 3; i++) el('circle', { cx: bx + w / 2 - 12 + i * 12, cy: y + h / 2, r: 3 }, pontos);
      var linhas = el('g', { class: 'cena-linhas' }, g);
      el('path', { d: 'M' + (bx + 12) + ' ' + (y + 13) + ' h' + (w - 24) + ' M' + (bx + 12) + ' ' + (y + 22) + ' h' + (w - 44) }, linhas);
      return { g: g, pontos: pontos, linhas: linhas };
    }
    var A = pessoa(64, 1), B = pessoa(256, -1);
    var bA = balao(86, 20, -1, 'cena-balao-a'), bB = balao(234, 44, 1, 'cena-balao-b');
    // a fala: quem fala (0 = esquerda, 1 = direita) e em que fase (digitando, falando)
    var t = 0, vez = 0, forcado = null;
    var ROTEIRO = [0.9, 1.8]; // segundos digitando, segundos com a fala na tela
    if (calmo.matches) t = ROTEIRO[0] + 0.5; // parado, as duas falas ficam na tela
    function mostrar() {
      var fase = t < ROTEIRO[0] ? 'digitando' : 'falando';
      [[A, bA, 0], [B, bB, 1]].forEach(function (par) {
        var p = par[0], b = par[1], meu = vez === par[2];
        b.g.setAttribute('data-fase', meu ? fase : (calmo.matches ? 'falando' : 'antes'));
        p.g.classList.toggle('cena-falando', meu && fase === 'falando');
        var bob = meu && fase === 'falando' && !calmo.matches ? Math.sin(t * 14) * 1.2 : 0;
        p.cabeca.setAttribute('transform', 'translate(0 ' + bob.toFixed(2) + ')');
      });
      palco.dataset.estado = (vez === 0 ? 'esquerda' : 'direita') + '-' + fase;
    }
    var acordar = laco(palco, function (dt) {
      if (calmo.matches) { mostrar(); return false; }
      t += dt;
      if (t > ROTEIRO[0] + ROTEIRO[1]) {
        t = 0;
        vez = forcado == null ? 1 - vez : forcado;
      }
      mostrar();
      return true;
    });
    // o mouse escolhe quem fala: metade esquerda do card, a pessoa da esquerda; direita, a outra.
    interacao(card, function (dentro, e) {
      if (!dentro || !e) { forcado = null; return; }
      var r = palco.getBoundingClientRect();
      var lado = e.clientX < r.left + r.width / 2 ? 0 : 1;
      if (forcado !== lado) {
        forcado = lado;
        if (vez !== lado) { vez = lado; t = 0; }
      }
      acordar();
    });
    mostrar();
  }

  /* ---------- robô: leva fichas da pilha de entrada para a pilha de prontas ---------- */
  function robo(palco, card) {
    var svg = el('svg', { viewBox: '0 0 320 150', class: 'cena-svg' }, palco);
    el('path', { class: 'cena-traco cena-mesa', d: 'M30 128 H290' }, svg);
    function bandeja(x) { el('path', { class: 'cena-traco', d: 'M' + (x - 24) + ' 122 h48 v6 h-48 z' }, svg); }
    bandeja(70); bandeja(250);
    function ficha(pai) {
      var g = el('g', { class: 'cena-ficha' }, pai);
      el('rect', { x: -16, y: -6, width: 32, height: 12, rx: 2 }, g);
      el('path', { d: 'M-11 -1 h14 M-11 3 h8' }, g);
      return g;
    }
    var entrada = [], prontas = [];
    for (var i = 0; i < 3; i++) { var f = ficha(svg); f.setAttribute('transform', 'translate(70 ' + (116 - i * 13) + ')'); entrada.push(f); }
    for (var j = 0; j < 3; j++) { var p = ficha(svg); p.setAttribute('transform', 'translate(250 ' + (116 - j * 13) + ')'); p.classList.add('cena-feita'); prontas.push(p); }
    // o robô: rodas, corpo, cabeça com antena e olhos que seguem o mouse, e um braço
    var bot = el('g', { class: 'cena-robo' }, svg);
    el('circle', { class: 'cena-traco', cx: 148, cy: 122, r: 6 }, bot);
    el('circle', { class: 'cena-traco', cx: 172, cy: 122, r: 6 }, bot);
    el('rect', { class: 'cena-traco cena-corpo', x: 138, y: 82, width: 44, height: 34, rx: 6 }, bot);
    el('path', { class: 'cena-luz', d: 'M152 100 h16' }, bot);
    var cabeca = el('g', {}, bot);
    el('rect', { class: 'cena-traco cena-corpo', x: 142, y: 50, width: 36, height: 26, rx: 7 }, cabeca);
    el('path', { class: 'cena-traco', d: 'M160 50 V40' }, cabeca);
    var antena = el('circle', { class: 'cena-antena', cx: 160, cy: 37, r: 3.5 }, cabeca);
    var olhos = el('g', {}, cabeca);
    el('circle', { class: 'cena-olho-robo', cx: 152, cy: 63, r: 3 }, olhos);
    el('circle', { class: 'cena-olho-robo', cx: 168, cy: 63, r: 3 }, olhos);
    var braco = el('path', { class: 'cena-traco cena-braco', d: '' }, bot);
    var mao = ficha(svg); mao.classList.add('cena-carregando');
    var t = 0, rapido = false, n = 0, olhar = [0, 0];
    var CICLO = 2.6;
    function quadro() {
      // vai até a entrada, pega, leva até a saída e solta
      var k = (t % CICLO) / CICLO;
      // na primeira metade leva a ficha da entrada (x 84) até a saída (x 236); na segunda volta vazio
      var mx = k < 0.5 ? lerp(84, 236, suave(k / 0.45)) : lerp(236, 84, suave((k - 0.5) / 0.45));
      var my = 86 - Math.sin(Math.PI * (k < 0.5 ? suave(k / 0.45) : suave((k - 0.5) / 0.45))) * 18;
      braco.setAttribute('d', 'M' + (mx < 160 ? 142 : 178) + ' 92 Q160 ' + (my - 24).toFixed(1) + ' ' + mx.toFixed(1) + ' ' + my.toFixed(1));
      // a pilha de prontas cresce a cada volta; na quarta volta a mão vai vazia e tudo recomeça
      var feitas = n % 4;
      var carrega = k < 0.5 && feitas < 3;
      mao.style.display = carrega ? '' : 'none';
      mao.setAttribute('transform', 'translate(' + mx.toFixed(1) + ' ' + (my + 8).toFixed(1) + ')');
      prontas.forEach(function (f, i) { f.style.display = i < feitas ? '' : 'none'; });
      entrada.forEach(function (f, i) { f.style.display = i < 3 - feitas - (carrega ? 1 : 0) ? '' : 'none'; });
      olhos.setAttribute('transform', 'translate(' + olhar[0].toFixed(2) + ' ' + olhar[1].toFixed(2) + ')');
      cabeca.setAttribute('transform', 'rotate(' + ((mx - 160) / 40).toFixed(2) + ' 160 76)');
      antena.classList.toggle('cena-acesa', rapido || (k > 0.45 && k < 0.55));
      palco.dataset.estado = carrega ? 'levando' : 'voltando';
    }
    var acordar = laco(palco, function (dt) {
      if (calmo.matches) { t = CICLO * 0.25; n = 2; quadro(); return false; }
      var antes = Math.floor(t / CICLO);
      t += dt * (rapido ? 2 : 1);
      if (Math.floor(t / CICLO) !== antes) n++;
      quadro();
      return true;
    });
    // mouse por cima: o robô olha para o cursor e trabalha mais rápido
    interacao(card, function (dentro, e) {
      rapido = dentro;
      if (e && dentro) {
        var r = palco.getBoundingClientRect();
        var cx = r.left + r.width * 0.5, cy = r.top + r.height * 0.42;
        var dx = e.clientX - cx, dy = e.clientY - cy, d = Math.hypot(dx, dy) || 1;
        olhar = [dx / d * 2.4, dy / d * 1.8];
      } else olhar = [0, 0];
      palco.classList.toggle('cena-ativa', dentro);
      acordar();
    });
    quadro();
  }

  /* ---------- documentos: dois papéis flutuando, um passa as informações para o outro ---------- */
  function documentos(palco, card) {
    var svg = el('svg', { viewBox: '0 0 320 150', class: 'cena-svg' }, palco);
    function doc(x, classe) {
      var g = el('g', { class: 'cena-doc ' + classe }, svg);
      el('path', { class: 'cena-traco cena-corpo', d: 'M' + (x - 34) + ' 26 h50 l18 18 v80 h-68 z' }, g);
      el('path', { class: 'cena-traco', d: 'M' + (x + 16) + ' 26 v18 h18' }, g);
      var linhas = [];
      for (var i = 0; i < 6; i++) {
        var w = [44, 52, 36, 52, 46, 28][i];
        linhas.push(el('path', { class: 'cena-linha-doc', d: 'M' + (x - 24) + ' ' + (58 + i * 11) + ' h' + w }, g));
      }
      return { g: g, linhas: linhas, x: x };
    }
    var A = doc(78, 'cena-doc-a'), B = doc(242, 'cena-doc-b');
    var trilha = el('path', { class: 'cena-trilha', d: 'M118 78 C150 48 170 48 202 78' }, svg);
    var gotas = [];
    for (var i = 0; i < 3; i++) gotas.push(el('rect', { class: 'cena-gota', width: 14, height: 4, rx: 2, x: -7, y: -2 }, svg));
    var t = 0, rapido = false, incl = 0, alvoIncl = 0;
    var L = trilha.getTotalLength ? trilha.getTotalLength() : 0;
    var CICLO = 6 * 0.7 + 1.4; // seis linhas passando e uma pausa com o documento pronto
    function quadro() {
      var k = t % CICLO, prontas = Math.min(6, Math.floor(k / 0.7));
      B.linhas.forEach(function (l, i) { l.classList.toggle('cena-cheia', i < prontas); });
      A.linhas.forEach(function (l, i) { l.classList.toggle('cena-enviando', i === prontas && prontas < 6); });
      gotas.forEach(function (gt, i) {
        var f = ((k % 0.7) / 0.7) - i * 0.18;
        var vis = prontas < 6 && f > 0 && f < 1 && L;
        gt.style.display = vis ? '' : 'none';
        if (vis) {
          var p = trilha.getPointAtLength(L * f);
          gt.setAttribute('transform', 'translate(' + p.x.toFixed(1) + ' ' + p.y.toFixed(1) + ')');
        }
      });
      var bobA = calmo.matches ? 0 : Math.sin(t * 1.6) * 4, bobB = calmo.matches ? 0 : Math.sin(t * 1.6 + 1.8) * 4;
      A.g.setAttribute('transform', 'translate(0 ' + bobA.toFixed(2) + ') rotate(' + (-3 + incl).toFixed(2) + ' 78 75)');
      B.g.setAttribute('transform', 'translate(0 ' + bobB.toFixed(2) + ') rotate(' + (3 + incl).toFixed(2) + ' 242 75)');
      B.g.classList.toggle('cena-pronto', prontas >= 6);
      palco.dataset.estado = prontas >= 6 ? 'pronto' : 'passando';
    }
    var acordar = laco(palco, function (dt) {
      if (calmo.matches) { t = 0.7 * 4 + 0.35; quadro(); return false; }
      t += dt * (rapido ? 2.2 : 1);
      incl += (alvoIncl - incl) * Math.min(1, dt * 6);
      quadro();
      return true;
    });
    // mouse por cima: os documentos se inclinam para o cursor e a passagem acelera
    interacao(card, function (dentro, e) {
      rapido = dentro;
      if (dentro && e) {
        var r = palco.getBoundingClientRect();
        alvoIncl = clamp((e.clientX - (r.left + r.width / 2)) / (r.width / 2), -1, 1) * 4;
      } else alvoIncl = 0;
      acordar();
    });
    quadro();
  }

  var CENAS = { montagem: montagem, conversa: conversa, robo: robo, documentos: documentos };
  function iniciar() {
    document.querySelectorAll('[data-cena]').forEach(function (palco) {
      var f = CENAS[palco.dataset.cena];
      if (!f || palco.dataset.montada) return;
      palco.dataset.montada = 'sim';
      f(palco, palco.closest('.oferta') || palco);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
  window.encaixouCenas = { iniciar: iniciar };
})();
