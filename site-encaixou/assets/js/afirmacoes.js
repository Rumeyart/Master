/* encaixou.ia: afirmacoes.js. Card "Para quem": os cartões das afirmações rolam um por vez.
   Arrastar com o mouse, deslizar com o dedo, setas só com ícone ou teclado. Sem JS, tudo fica empilhado. */
(function () {
  'use strict';
  var lista = document.querySelector('#p3 .afirma');
  if (!lista) return;
  var cartoes = [].slice.call(lista.children);
  var cima = document.querySelector('#p3 .seta-cima');
  var baixo = document.querySelector('#p3 .seta-baixo');
  var reduz = window.matchMedia('(prefers-reduced-motion: reduce)');
  var atual = -1;

  /* todos do tamanho da maior frase: mede cada cartão solto, pega o maior e aplica em todos */
  function ajusta() {
    lista.classList.add('medindo');
    var maior = 0;
    cartoes.forEach(function (c) { maior = Math.max(maior, c.getBoundingClientRect().height); });
    lista.classList.remove('medindo');
    if (maior > 0) lista.style.setProperty('--afirma-h', Math.ceil(maior) + 'px');
  }
  ajusta();
  if ('ResizeObserver' in window) {
    var larg = 0;
    new ResizeObserver(function () { var w = lista.clientWidth; if (w && w !== larg) { larg = w; ajusta(); } }).observe(lista);
  }
  window.addEventListener('resize', ajusta);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(ajusta);

  lista.setAttribute('tabindex', '0');

  function passo() { return cartoes.length > 1 ? cartoes[1].offsetTop - cartoes[0].offsetTop : 0; }
  function indice() { var p = passo(); return p ? Math.max(0, Math.min(cartoes.length - 1, Math.round(lista.scrollTop / p))) : 0; }
  function marca() {
    var i = indice();
    if (i === atual) return;
    atual = i;
    cartoes.forEach(function (c, j) { if (j === i) c.setAttribute('aria-current', 'true'); else c.removeAttribute('aria-current'); });
    cima.dataset.fim = String(i === 0);
    baixo.dataset.fim = String(i === cartoes.length - 1);
  }
  function ir(i) {
    i = Math.max(0, Math.min(cartoes.length - 1, i));
    lista.scrollTo({ top: i * passo(), behavior: reduz.matches ? 'auto' : 'smooth' });
  }

  var tick = false;
  lista.addEventListener('scroll', function () {
    if (tick) return;
    tick = true;
    requestAnimationFrame(function () { tick = false; marca(); });
  }, { passive: true });
  marca();

  cima.addEventListener('click', function () { ir(indice() - 1); });
  baixo.addEventListener('click', function () { ir(indice() + 1); });
  lista.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); ir(indice() + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); ir(indice() - 1); }
  });

  /* arrastar com o mouse: clicar, segurar e puxar para cima ou para baixo; o dedo já rola sozinho */
  /* inclina o cartão para o lado do mouse (só com mouse e sem pedido de movimento reduzido) */
  cartoes.forEach(function (c) {
    c.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse' || reduz.matches || arrasto) return;
      var r = c.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      c.style.setProperty('--giro-x', (-y * 6).toFixed(2) + 'deg');
      c.style.setProperty('--giro-y', (x * 8).toFixed(2) + 'deg');
      c.classList.add('inclina');
    });
    c.addEventListener('pointerleave', function () { c.classList.remove('inclina'); });
  });

  var arrasto = null;
  lista.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    arrasto = { y: e.clientY, topo: lista.scrollTop, de: indice(), moveu: false };
    lista.style.scrollSnapType = 'none';
    lista.setPointerCapture(e.pointerId);
  });
  lista.addEventListener('pointermove', function (e) {
    if (!arrasto) return;
    arrasto.moveu = true;
    lista.scrollTop = arrasto.topo - (e.clientY - arrasto.y);
  });
  function solta(e) {
    if (!arrasto) return;
    var a = arrasto, p = passo(), d = lista.scrollTop - a.topo;
    arrasto = null;
    lista.style.scrollSnapType = '';
    try { lista.releasePointerCapture(e.pointerId); } catch (x) { /* já solto */ }
    ir(Math.abs(d) > p * 0.2 ? a.de + (d > 0 ? 1 : -1) : a.de);
  }
  lista.addEventListener('pointerup', solta);
  lista.addEventListener('pointercancel', solta);
})();
