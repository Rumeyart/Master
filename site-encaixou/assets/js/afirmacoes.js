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
    cartoes.forEach(function (c) { maior = Math.max(maior, c.offsetHeight + 1); });
    lista.classList.remove('medindo');
    if (maior > 2) {
      lista.style.setProperty('--afirma-h', Math.ceil(maior) + 'px');
      lista.style.setProperty('--afirma-peek', Math.max(8, Math.round(maior * 0.06)) + 'px');
    }
    baralho();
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
  /* baralho: cada cartão recebe a sua posição p na pilha (0 = o de cima, 1 = o de baixo dele, negativo = já passou) */
  function baralho() {
    var pa = passo(), pk = parseFloat(lista.style.getPropertyValue('--afirma-peek')) || 8;
    if (!pa) return;
    var base = cartoes[0].offsetTop;
    cartoes.forEach(function (c) {
      var p = (c.offsetTop - base) / pa - lista.scrollTop / pa;
      var ty = 0, sc = 1, rx = 0, op = 1, z;
      if (p >= 0) {
        var q = Math.min(p, 3);
        ty = -pa * q + pk * q;
        sc = 1 - 0.05 * q;
        op = q <= 1 ? 1 - 0.45 * q : Math.max(0, 0.55 - 0.3 * (q - 1) - (q > 2 ? (q - 2) * 0.25 : 0));
        z = 60 - Math.round(q * 10);
      } else {
        var n = Math.max(p, -1);
        rx = -n * 16;
        sc = 1 + n * 0.04;
        op = Math.max(0, 1 + n);
        z = 70;
      }
      c.style.setProperty('--ty', ty.toFixed(1) + 'px');
      c.style.setProperty('--sc', sc.toFixed(3));
      c.style.setProperty('--rx', rx.toFixed(2) + 'deg');
      c.style.opacity = op.toFixed(3);
      c.style.zIndex = z;
      c.style.visibility = op <= 0.01 ? 'hidden' : '';
    });
  }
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

  var tick = false, assenta = 0;
  lista.addEventListener('scroll', function () {
    if (tick) return;
    tick = true;
    requestAnimationFrame(function () { tick = false; baralho(); marca(); });
    /* sem encaixe do CSS (as transformações do baralho mexem nele): ao parar de rolar, assenta no cartão mais próximo */
    clearTimeout(assenta);
    assenta = setTimeout(function () { if (!arrasto) ir(indice()); }, 140);
  }, { passive: true });
  baralho();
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
      c.classList.remove('solta'); c.classList.add('inclina');
    });
    c.addEventListener('pointerleave', function () {
      c.classList.add('solta'); c.classList.remove('inclina');
      c.style.removeProperty('--giro-x'); c.style.removeProperty('--giro-y');
      setTimeout(function () { c.classList.remove('solta'); }, 300);
    });
  });

  var arrasto = null;
  lista.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    arrasto = { y: e.clientY, topo: lista.scrollTop, de: indice(), moveu: false };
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
    try { lista.releasePointerCapture(e.pointerId); } catch (x) { /* já solto */ }
    ir(Math.abs(d) > p * 0.2 ? a.de + (d > 0 ? 1 : -1) : a.de);
  }
  lista.addEventListener('pointerup', solta);
  lista.addEventListener('pointercancel', solta);
})();
