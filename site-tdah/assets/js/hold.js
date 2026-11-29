/* Rumëyart Assentar: hold.js. "Segure para assentar": enquanto a pessoa segura o botão,
   os flocos dentro da tela do celular desaceleram e assentam em camadas; ao completar,
   aparece o cartão "Hoje" e depois a legenda. Soltar cedo devolve o progresso com suavidade. */
(function () {
  'use strict';
  var RY = window.RY;
  var root = document.querySelector('#assente');
  if (!root) return;
  var btn = root.querySelector('.hold-btn');
  var cv = root.querySelector('.fone-tela');
  var leg = root.querySelector('.hold-leg');
  var ctx = cv.getContext('2d');

  var SOBE = 1 / 1.6;   // progresso por segundo segurando
  var DESCE = 1 / 0.9;  // progresso por segundo depois de soltar
  var CORES = ['#E0703A', '#7A4466', '#2566A8'];
  var N = 140;
  var p = 0, segurando = false, pronto = false, vivo = false, raf = null, ultimo = 0, escrito = '';
  var W = 0, H = 0, dpr = 1, flocos = [];

  function medir() {
    var r = cv.getBoundingClientRect();
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = r.width; H = r.height;
    cv.width = Math.max(1, Math.round(W * dpr));
    cv.height = Math.max(1, Math.round(H * dpr));
  }

  function criar() {
    var r = RY.rng(2026);
    flocos = [];
    for (var i = 0; i < N; i++) {
      var camada = i % 3;
      flocos.push({ a: r() * Math.PI * 2, raio: 0.12 + r() * 0.3, vel: 0.35 + r() * 0.9, y0: r(), fase: r() * 6.28,
        giro: r() * 6.28, tam: 3 + r() * 4, cor: CORES[camada], camada: camada, tx: r(), ty: r() });
    }
  }

  function desenhar(agora) {
    var e = RY.smoothstep(p, 0, 1);
    var t = agora / 1000;
    var cx = W / 2, cy = H * 0.4;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    for (var i = 0; i < flocos.length; i++) {
      var f = flocos[i];
      var ang = f.a + t * f.vel * 0.9;
      var raio = f.raio * W * (1 + 0.25 * Math.sin(t * 0.7 + f.fase));
      var sx = cx + Math.cos(ang) * raio;
      var sy = cy + Math.sin(ang) * raio * 1.25 + Math.sin(t * 0.9 + f.fase) * 10 + (f.y0 - 0.5) * H * 0.35;
      var alvoX = f.tx * W;
      var alvoY = H * (0.95 - f.camada * 0.05 - f.ty * 0.04);
      ctx.save();
      ctx.translate(sx + (alvoX - sx) * e, sy + (alvoY - sy) * e);
      ctx.rotate((f.giro + t * f.vel) * (1 - e));
      ctx.globalAlpha = 0.88;
      ctx.fillStyle = f.cor;
      ctx.fillRect(-f.tam / 2, -f.tam / 4, f.tam, f.tam / 2);
      ctx.restore();
    }
  }

  function escrever() {
    var s = p.toFixed(2);
    if (s === escrito) return;
    escrito = s;
    root.dataset.progress = s;
    btn.style.setProperty('--p', s);
  }

  function concluir() {
    pronto = true;
    segurando = false;
    root.classList.add('done');
    btn.hidden = true;
    leg.setAttribute('tabindex', '-1');
    leg.focus({ preventScroll: true });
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
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (ev) { btn.addEventListener(ev, soltar); });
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
      vivo = es[0].isIntersecting;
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
      escrever();
      desenhar(0);
    },
    unpin: function () {
      pronto = false; p = 0;
      root.classList.remove('done');
      btn.hidden = false;
      escrever();
      agendar();
    }
  });
})();
