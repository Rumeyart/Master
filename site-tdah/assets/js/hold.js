/* Rumëyart Assentar: hold.js. "Segure para assentar", na história que o Caio desenhou:
   folhas (assuntos, compromissos, tarefas) voam em volta de uma raposa que representa a pessoa.
   Enquanto ela segura o botão, as folhas se organizam em fileiras exatamente onde ficam as
   barras do app, a raposa sobe até o lugar do avatar e a legenda troca com suavidade.
   No fim aparece a tela do app. Soltar cedo devolve o progresso com suavidade. */
(function () {
  'use strict';
  var RY = window.RY;
  var root = document.querySelector('#assente');
  if (!root) return;
  var btn = root.querySelector('.hold-btn');
  var fone = root.querySelector('.fone');
  var cv = root.querySelector('.fone-tela');
  var app = root.querySelector('.app');
  var raposa = root.querySelector('.raposa');
  var avatar = root.querySelector('.app-avatar');
  var barras = [].slice.call(root.querySelectorAll('.barra'));
  var voz = root.querySelector('#hold-voz');
  var LEG_A = root.querySelector('.leg-a').textContent.replace(/\s+/g, ' ').trim();
  var LEG_B = root.querySelector('.leg-b').textContent.replace(/\s+/g, ' ').trim();
  var ctx = cv.getContext('2d');

  var SOBE = 1 / 1.6;   // progresso por segundo segurando
  var DESCE = 1 / 0.9;  // progresso por segundo depois de soltar
  var CORES = ['#E0703A', '#7A4466', '#2566A8', '#E0703A', '#7A4466', '#2566A8', '#B7A9EC'];
  var N = 56;
  var p = 0, segurando = false, pronto = false, vivo = false, raf = null, ultimo = 0;
  var escrito = { p: '', e: '', c: '' };
  var W = 0, H = 0, dpr = 1, centro = { x: 0, y: 0 }, fileiras = [], folhas = [];

  function medir() {
    var rc = cv.getBoundingClientRect();
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = rc.width; H = rc.height;
    cv.width = Math.max(1, Math.round(W * dpr));
    cv.height = Math.max(1, Math.round(H * dpr));
    /* posição de repouso da raposa (sem o deslocamento de --e) e o lugar do avatar */
    var rf = fone.getBoundingClientRect();
    var base = { x: rf.left + rf.width * 0.5, y: rf.top + rf.height * 0.4, w: rf.width * 0.34 };
    var ra = avatar.getBoundingClientRect();
    centro = { x: base.x - rc.left, y: base.y - rc.top };
    fone.style.setProperty('--rx', (ra.left + ra.width / 2 - base.x).toFixed(1) + 'px');
    fone.style.setProperty('--ry', (ra.top + ra.height / 2 - base.y).toFixed(1) + 'px');
    fone.style.setProperty('--rs', (ra.width / base.w).toFixed(3));
    fileiras = barras.map(function (b) {
      var r = b.getBoundingClientRect();
      return { x0: r.left - rc.left, x1: r.right - rc.left, y: r.top + r.height / 2 - rc.top, v: Number(b.style.getPropertyValue('--v')) || 1 };
    });
  }

  function criar() {
    var r = RY.rng(2026);
    folhas = [];
    for (var i = 0; i < N; i++) {
      folhas.push({ a: r() * Math.PI * 2, raio: 0.3 + r() * 0.2, vel: 0.35 + r() * 0.55, fase: r() * 6.28,
        giro: r() * 6.28, comp: 11 + r() * 6, larg: 3.5 + r() * 2.5, cor: CORES[i % CORES.length],
        atraso: r() * 0.3, fileira: i % 4, ordem: Math.floor(i / 4) });
    }
  }

  function folha(x, y, ang, comp, larg, cor) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.fillStyle = cor;
    ctx.beginPath();
    ctx.moveTo(-comp / 2, 0);
    ctx.quadraticCurveTo(0, -larg, comp / 2, 0);
    ctx.quadraticCurveTo(0, larg, -comp / 2, 0);
    ctx.fill();
    ctx.restore();
  }

  function desenhar(agora) {
    var t = agora / 1000;
    var porFileira = Math.ceil(N / 4);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.globalAlpha = 0.9;
    for (var i = 0; i < folhas.length; i++) {
      var f = folhas[i];
      /* cada folha se organiza no seu tempo, e todas chegam juntas em p = 1 */
      var e = RY.smoothstep(RY.clamp((p - f.atraso) / (1 - f.atraso), 0, 1), 0, 1);
      var ang = f.a + t * f.vel * (1 - e);
      var raio = f.raio * W * (1 + 0.12 * Math.sin(t * 0.8 + f.fase));
      var ox = centro.x + Math.cos(ang) * raio;
      var oy = centro.y + Math.sin(ang) * raio * 1.15 + Math.sin(t * 1.1 + f.fase) * 6;
      var row = fileiras[f.fileira] || { x0: 0, x1: W, y: H * 0.6, v: 1 };
      var tx = row.x0 + ((f.ordem + 0.5) / porFileira) * (row.x1 - row.x0) * row.v;
      var ty = row.y;
      var giro = (f.giro + t * f.vel * 2) * (1 - e);
      folha(ox + (tx - ox) * e, oy + (ty - oy) * e, giro, f.comp - 3 * e, f.larg - 1 * e, f.cor);
    }
  }

  function escrever() {
    var sp = p.toFixed(2);
    if (sp !== escrito.p) { escrito.p = sp; root.dataset.progress = sp; btn.style.setProperty('--p', sp); }
    var se = RY.smoothstep(p, 0.05, 0.95).toFixed(3);
    if (se !== escrito.e) { escrito.e = se; fone.style.setProperty('--e', se); }
    var c = RY.smoothstep(p, 0.15, 0.45);
    var sc = c.toFixed(3);
    if (sc !== escrito.c) { escrito.c = sc; root.style.setProperty('--c', sc); }
    var fala = c > 0.5 ? LEG_B : (p === 0 ? LEG_A : voz.textContent);
    if (fala !== voz.textContent) voz.textContent = fala;
  }

  function concluir() {
    pronto = true;
    segurando = false;
    root.classList.add('done');
    btn.hidden = true;
    app.removeAttribute('aria-hidden');
    app.focus({ preventScroll: true });
  }

  function quadro(agora) {
    raf = null;
    var dt = Math.min(0.1, (agora - (ultimo || agora)) / 1000);
    ultimo = agora;
    if (!pronto) p = segurando ? Math.min(1, p + SOBE * dt) : Math.max(0, p - DESCE * dt);
    escrever();
    desenhar(agora);
    if (!pronto && p >= 1) concluir();
    if (!pronto && (vivo || segurando || p > 0)) raf = requestAnimationFrame(quadro);
    else ultimo = 0;
  }
  function agendar() { if (raf === null) raf = requestAnimationFrame(quadro); }

  function comecar(e) { if (pronto) return; if (e) e.preventDefault(); segurando = true; agendar(); }
  function soltar() { segurando = false; agendar(); }

  btn.addEventListener('pointerdown', function (e) {
    comecar(e);
    try { btn.setPointerCapture(e.pointerId); } catch (_) { /* sem captura */ }
  });
  ['pointerup', 'pointercancel', 'lostpointercapture', 'blur'].forEach(function (ev) { btn.addEventListener(ev, soltar); });
  window.addEventListener('blur', soltar);
  btn.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  btn.addEventListener('keydown', function (e) {
    if (e.key !== ' ' && e.key !== 'Enter') return;
    e.preventDefault();
    if (!e.repeat) comecar();
  });
  btn.addEventListener('keyup', function (e) {
    if (e.key !== ' ' && e.key !== 'Enter') return;
    e.preventDefault();
    soltar();
  });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      vivo = es[es.length - 1].isIntersecting;
      if (vivo) agendar();
    }).observe(root);
  }
  window.addEventListener('resize', function () { medir(); desenhar(performance.now()); });

  root.classList.add('armed');
  medir();
  criar();
  escrever();
  desenhar(0);

  RY.registerPin({
    pin: function () {
      pronto = true; segurando = false; p = 1;
      root.classList.add('done');
      btn.hidden = true;
      app.removeAttribute('aria-hidden');
      escrever();
      desenhar(0);
    },
    unpin: function () {
      pronto = false; p = 0;
      root.classList.remove('done');
      btn.hidden = false;
      app.setAttribute('aria-hidden', 'true');
      escrever();
      agendar();
    }
  });
})();
