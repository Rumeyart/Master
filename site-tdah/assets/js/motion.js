/* Rumëyart Assentar: motion.js. Entradas, letras que assentam, trilhas, frase ativa,
   seções vivas e pausa em aba escondida. Tudo só com transform e opacity.
   O destaque das letras e as trilhas deslizam até a posição da rolagem com uma suavização
   no tempo (independente da taxa de quadros), para nada pular junto com a roda do mouse. */
(function () {
  'use strict';
  var RY = window.RY;
  var $$ = function (s) { return [].slice.call(document.querySelectorAll(s)); };

  var SUAVE = 0.14;    // fração do caminho percorrida por quadro de 60 fps
  var CHEGOU = 0.004;  // abaixo disso, assenta no alvo e o loop descansa

  var titulos = $$('.settle').map(function (t, i) {
    RY.splitChars(t, 101 + i);
    return { el: t, alvo: 0, mostrado: 0, escrito: -1 };
  });
  var trilhas = $$('.trilha').map(function (svg) {
    return { svg: svg, path: svg.querySelector('path'), nos: [].slice.call(svg.querySelectorAll('.no')), alvo: 0, mostrado: 0, escrito: -1 };
  });

  var frases = $$('.frases li');
  var ativa = null;
  var reveals = $$('.reveal');
  var fixado = false;
  var raf = null, ultimo = 0, medirPendente = true, primeiraMedida = true;

  function escreveTitulo(t) {
    var k = t.mostrado;
    if (Math.abs(k - t.escrito) > 0.004 || ((k === 0 || k === 1) && k !== t.escrito)) {
      t.escrito = k;
      t.el.style.setProperty('--k', k.toFixed(3));
    }
  }
  function escreveTrilha(tr) {
    var p = tr.mostrado;
    if (Math.abs(p - tr.escrito) > 0.004 || ((p === 0 || p === 1) && p !== tr.escrito)) {
      tr.escrito = p;
      tr.path.style.strokeDashoffset = (1 - p).toFixed(3);
      var cheio = p > 0.98;
      tr.nos.forEach(function (n) { n.classList.toggle('aceso', cheio); });
    }
  }

  /* lê todas as posições primeiro e só depois escreve (sem leitura e escrita intercaladas) */
  function medir() {
    var H = window.innerHeight;
    var topos = titulos.map(function (t) { return t.el.getBoundingClientRect().top; });
    var toposT = trilhas.map(function (tr) { return tr.svg.getBoundingClientRect().top; });
    var melhor = null, dist = Infinity;
    frases.forEach(function (li) {
      var r = li.getBoundingClientRect();
      var d = Math.abs(r.top + r.height / 2 - H / 2);
      if (r.bottom > 0 && r.top < H && d < dist) { dist = d; melhor = li; }
    });
    titulos.forEach(function (t, i) { t.alvo = RY.clamp((0.9 * H - topos[i]) / (0.5 * H), 0, 1); });
    trilhas.forEach(function (tr, i) { tr.alvo = RY.clamp((0.85 * H - toposT[i]) / (0.7 * H), 0, 1); });
    if (primeiraMedida) {
      primeiraMedida = false;
      titulos.forEach(function (t) { t.mostrado = t.alvo; });
      trilhas.forEach(function (tr) { tr.mostrado = tr.alvo; });
    }
    if (melhor !== ativa) {
      if (ativa) ativa.classList.remove('ativa');
      if (melhor) melhor.classList.add('ativa');
      ativa = melhor;
    }
  }

  function aproximar(item, fator) {
    var d = item.alvo - item.mostrado;
    if (Math.abs(d) < CHEGOU) { item.mostrado = item.alvo; return false; }
    item.mostrado += d * fator;
    return true;
  }

  function quadro(agora) {
    raf = null;
    if (medirPendente) { medirPendente = false; medir(); }
    if (fixado) { ultimo = 0; return; }
    var dt = Math.min(100, agora - (ultimo || agora));
    ultimo = agora;
    var fator = 1 - Math.pow(1 - SUAVE, dt / 16.667);
    var mexendo = false;
    titulos.forEach(function (t) { if (aproximar(t, fator)) mexendo = true; escreveTitulo(t); });
    trilhas.forEach(function (tr) { if (aproximar(tr, fator)) mexendo = true; escreveTrilha(tr); });
    if (mexendo) raf = requestAnimationFrame(quadro);
    else ultimo = 0;
  }

  function agendar() { medirPendente = true; if (raf === null) raf = requestAnimationFrame(quadro); }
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
      titulos.forEach(function (t) { t.alvo = t.mostrado = 1; escreveTitulo(t); });
      trilhas.forEach(function (tr) { tr.alvo = tr.mostrado = 1; escreveTrilha(tr); });
      reveals.forEach(function (r) { r.classList.add('in', 'idle'); });
    },
    unpin: function () {
      fixado = false;
      medir();
      titulos.forEach(function (t) { t.mostrado = t.alvo; escreveTitulo(t); });
      trilhas.forEach(function (tr) { tr.mostrado = tr.alvo; escreveTrilha(tr); });
    }
  });

  agendar();
})();
