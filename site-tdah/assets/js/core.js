/* Rumëyart Assentar: core.js. Namespace compartilhado por todos os scripts da página. */
(function () {
  'use strict';
  var RY = window.RY = window.RY || {};

  RY.rm = window.matchMedia('(prefers-reduced-motion: reduce)');
  RY.clamp = function (v, lo, hi) { return Math.min(hi, Math.max(lo, v)); };
  RY.smoothstep = function (p, e0, e1) {
    var t = RY.clamp((p - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };
  /* gerador com semente: os "aleatórios" das letras são os mesmos em todo carregamento */
  RY.rng = function (seed) {
    var s = seed >>> 0;
    return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  };

  /* Divide um título em palavras (.w) e caracteres (.c) para a assinatura "letras que assentam".
     Leitores de tela leem a frase inteira no .sr-only; a cópia visual fica aria-hidden. */
  RY.splitChars = function (el, seed, opts) {
    opts = opts || {};
    var texto = el.textContent.replace(/\s+/g, ' ').trim();
    var r = RY.rng(seed);
    var total = texto.replace(/ /g, '').length;
    var i = 0;
    var chars = [];
    el.textContent = '';
    var sr = document.createElement('span');
    sr.className = 'sr-only';
    sr.textContent = texto;
    var vis = document.createElement('span');
    vis.className = 'sv';
    vis.setAttribute('aria-hidden', 'true');
    texto.split(' ').forEach(function (palavra, wi, todas) {
      var w = document.createElement('span');
      w.className = 'w';
      w.style.setProperty('--wt', ((wi / Math.max(1, todas.length - 1)) * 0.4).toFixed(3));
      for (var ch of palavra) {
        var c = document.createElement('span');
        c.className = 'c';
        c.textContent = ch;
        /* limiar de cada letra: até 0.44, para todas terminarem em k = 1 com a curva de 1.8 */
        c.style.setProperty('--th', ((i / total) * 0.38 + r() * 0.06).toFixed(3));
        if (opts.jitter) {
          c.style.setProperty('--jx', ((r() - 0.5) * 80).toFixed(1) + 'px');
          c.style.setProperty('--jy', ((r() - 0.5) * 60).toFixed(1) + 'px');
          c.style.setProperty('--jr', ((r() - 0.5) * 50).toFixed(1) + 'deg');
        }
        w.appendChild(c);
        chars.push(c);
        i++;
      }
      vis.appendChild(w);
      if (wi < todas.length - 1) vis.appendChild(document.createTextNode(' '));
    });
    el.appendChild(sr);
    el.appendChild(vis);
    return chars;
  };

  /* Registro de "fixar estado final": movimento reduzido ligado fixa tudo; desligado devolve ao scroll. */
  var pins = [];
  RY.registerPin = function (p) { pins.push(p); if (RY.rm.matches) p.pin(); };
  RY.pinAll = function () { pins.forEach(function (p) { p.pin(); }); };
  RY.unpinAll = function () { pins.forEach(function (p) { p.unpin(); }); };
  RY.rm.addEventListener('change', function (e) { if (e.matches) RY.pinAll(); else RY.unpinAll(); });

  /* Liga a classe .near num elemento quando ele chega a `margin` da tela.
     Usado para só baixar o fundo pesado de #contar quando a pessoa se aproxima. */
  RY.observeNear = function (selector, margin) {
    var el = document.querySelector(selector);
    if (!el) return;
    if (!('IntersectionObserver' in window)) { el.classList.add('near'); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('near'); io.unobserve(e.target); }
      });
    }, { rootMargin: (margin || '600px') + ' 0px' });
    io.observe(el);
  };

  RY.observeNear('#contar', '600px');
})();
