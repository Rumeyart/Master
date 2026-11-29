/* Rumëyart Assentar: core.js. Namespace compartilhado; os utilitários entram na task que os testa. */
(function () {
  'use strict';
  var RY = window.RY = window.RY || {};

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
