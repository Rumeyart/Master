/* encaixou.ia: figura.js. Recebe cada figura do Hairline (formato hairline({ ... })) e a monta no
   palco que tem o mesmo nome em data-figura: o encaixe no topo, uma figura em cada card e o fundo.
   O desenho e a mola ficam no kernel oficial (hairline-kernel.js, MIT, Lucas Marques), sem alteração.
   Aqui só: o palco, o estado legível para testes, uma demonstração única quando a figura aparece
   e, para o fundo, o cursor da página inteira repassado ao palco que fica atrás de tudo. */
(function () {
  'use strict';
  var figuras = {}, maos = {};

  function hairline(figure) {
    var HL = window.HL;
    var stage = document.querySelector('[data-figura="' + figure.name + '"]');
    if (!stage || !HL) return;
    HL.inject(document);
    stage.setAttribute('data-hairline', figure.name);
    if (!stage.closest('[aria-hidden="true"]')) {
      stage.setAttribute('role', 'img');
      stage.setAttribute('aria-label', figure.means);
    }
    var svg = HL.mk('svg', { viewBox: '0 0 400 320', 'aria-hidden': 'true' }, stage);
    var read = {};
    Object.defineProperty(read, 'textContent', {
      get: function () { return stage.dataset.estado || ''; },
      set: function (v) { stage.dataset.estado = v == null ? '' : String(v); }
    });
    var handle = figure.mount({ stage: stage, svg: svg, read: read }, figure.range[1]);
    if (!stage.dataset.estado) read.textContent = 'rest';
    figuras[figure.name] = figure;
    maos[figure.name] = handle;
    if (figure.name === 'encaixe') { hairline.figure = figure; hairline.handle = handle; }
    if (figure.fundo) repassar(stage);
    if (figure.tour) demonstrar(HL, stage, figure.tour);
  }

  /* uma volta só: um ponteiro invisível percorre os pontos da figura e para no repouso.
     Com movimento reduzido o kernel não anda o ponteiro, e a figura fica em repouso. */
  function demonstrar(HL, stage, tour) {
    var demo = null;
    function comecar() {
      if (demo || stage.dataset.demo) return;
      stage.dataset.demo = 'andando';
      demo = HL.tour(stage, tour, function (i) {
        if (tour[i] === null) { demo.stop(); stage.dataset.demo = 'fim'; }
      });
    }
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); comecar(); }
      }, { threshold: 0.5 });
      io.observe(stage);
    } else {
      comecar();
    }
  }

  /* O fundo não recebe cliques (pointer-events: none), então o cursor da página é copiado para ele.
     Só eventos reais do leitor, e nada com movimento reduzido. */
  function repassar(stage) {
    var calmo = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
    function enviar(tipo, e) {
      stage.dispatchEvent(new PointerEvent(tipo, {
        clientX: e.clientX, clientY: e.clientY, pointerId: e.pointerId, pointerType: e.pointerType, isPrimary: e.isPrimary
      }));
    }
    function ok(e) { return e.isTrusted && e.target !== stage && !calmo.matches; }
    window.addEventListener('pointermove', function (e) {
      if (ok(e) && e.pointerType !== 'touch') enviar('pointermove', e);
    }, { passive: true });
    window.addEventListener('pointerdown', function (e) {
      if (ok(e) && e.pointerType === 'touch') enviar('pointermove', e);
    }, { passive: true });
    ['pointerup', 'pointercancel'].forEach(function (t) {
      window.addEventListener(t, function (e) {
        if (ok(e) && e.pointerType === 'touch') enviar('pointerleave', e);
      }, { passive: true });
    });
    document.addEventListener('pointerout', function (e) {
      if (ok(e) && !e.relatedTarget && e.pointerType === 'mouse') enviar('pointerleave', e);
    }, { passive: true });
  }

  hairline.figuras = figuras;
  hairline.maos = maos;
  window.hairline = hairline;
})();
