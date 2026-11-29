/* Rumëyart Assentar: motion.js. Entradas, letras que assentam, trilhas, frase ativa,
   seções vivas e pausa em aba escondida. Tudo só com transform e opacity. */
(function () {
  'use strict';
  var RY = window.RY;
  var $$ = function (s) { return [].slice.call(document.querySelectorAll(s)); };

  var titulos = $$('.settle');
  titulos.forEach(function (t, i) { RY.splitChars(t, 101 + i); });
  var kAnterior = new Map();

  var trilhas = $$('.trilha').map(function (svg) {
    return { svg: svg, path: svg.querySelector('path'), nos: [].slice.call(svg.querySelectorAll('.no')), ultimo: -1 };
  });

  var frases = $$('.frases li');
  var ativa = null;
  var reveals = $$('.reveal');
  var fixado = false;
  var raf = null;

  function escreveK(t, k) {
    var antes = kAnterior.get(t);
    if (antes === undefined || Math.abs(k - antes) > 0.008 || (k !== antes && (k === 0 || k === 1))) {
      kAnterior.set(t, k);
      t.style.setProperty('--k', k.toFixed(3));
    }
  }

  function escreveTrilha(tr, p) {
    if (Math.abs(p - tr.ultimo) > 0.004 || ((p === 0 || p === 1) && p !== tr.ultimo)) {
      tr.ultimo = p;
      tr.path.style.strokeDashoffset = (1 - p).toFixed(3);
      var cheio = p > 0.98;
      tr.nos.forEach(function (n) { n.classList.toggle('aceso', cheio); });
    }
  }

  function atualizar() {
    raf = null;
    var H = window.innerHeight;
    if (!fixado) {
      titulos.forEach(function (t) {
        escreveK(t, RY.clamp((0.9 * H - t.getBoundingClientRect().top) / (0.5 * H), 0, 1));
      });
      trilhas.forEach(function (tr) {
        escreveTrilha(tr, RY.clamp((0.85 * H - tr.svg.getBoundingClientRect().top) / (0.7 * H), 0, 1));
      });
    }
    /* frase ativa: a mais perto do meio da tela */
    var melhor = null, dist = Infinity;
    frases.forEach(function (li) {
      var r = li.getBoundingClientRect();
      var d = Math.abs(r.top + r.height / 2 - H / 2);
      if (r.bottom > 0 && r.top < H && d < dist) { dist = d; melhor = li; }
    });
    if (melhor !== ativa) {
      if (ativa) ativa.classList.remove('ativa');
      if (melhor) melhor.classList.add('ativa');
      ativa = melhor;
    }
  }

  function agendar() { if (raf === null) raf = requestAnimationFrame(atualizar); }
  window.addEventListener('scroll', agendar, { passive: true });
  window.addEventListener('resize', agendar);

  /* entradas: uma vez, com escalonamento que se aposenta depois */
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target;
        el.classList.add('in');
        io.unobserve(el);
        setTimeout(function () { el.classList.add('idle'); }, 1600);
      });
    }, { threshold: 0.15 });
    reveals.forEach(function (r) { io.observe(r); });

    var vivo = new IntersectionObserver(function (es) {
      es.forEach(function (e) { e.target.classList.toggle('live', e.isIntersecting); });
    });
    $$('.sec, .rodape').forEach(function (s) { vivo.observe(s); });
  } else {
    reveals.forEach(function (r) { r.classList.add('in', 'idle'); });
  }

  document.addEventListener('visibilitychange', function () {
    document.body.classList.toggle('paused', document.hidden);
  });

  RY.registerPin({
    pin: function () {
      fixado = true;
      titulos.forEach(function (t) { kAnterior.set(t, 1); t.style.setProperty('--k', '1'); });
      trilhas.forEach(function (tr) { tr.ultimo = 1; tr.path.style.strokeDashoffset = '0'; tr.nos.forEach(function (n) { n.classList.add('aceso'); }); });
      reveals.forEach(function (r) { r.classList.add('in', 'idle'); });
    },
    unpin: function () {
      fixado = false;
      kAnterior.clear();
      trilhas.forEach(function (tr) { tr.ultimo = -1; });
      atualizar();
    }
  });

  atualizar();
})();
