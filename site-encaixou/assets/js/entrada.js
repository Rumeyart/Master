/* encaixou.ia: entrada.js. A única entrada da página: cada bloco .entra sobe e aparece uma vez,
   quando chega na tela. Sem JS ou com movimento reduzido, tudo já está no lugar. */
(function () {
  'use strict';
  var blocos = [].slice.call(document.querySelectorAll('.entra'));
  var reduz = window.matchMedia('(prefers-reduced-motion: reduce)');
  function chegar(el) { el.classList.add('chegou'); }
  if (reduz.matches || !('IntersectionObserver' in window)) { blocos.forEach(chegar); return; }
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { chegar(e.target); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -10% 0px' });
  blocos.forEach(function (el) { io.observe(el); });
  reduz.addEventListener('change', function (e) { if (e.matches) blocos.forEach(chegar); });
})();
