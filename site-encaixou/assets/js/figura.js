/* encaixou.ia: figura.js. Recebe a figura do Hairline (formato hairline({ ... })) e a monta no topo.
   O desenho e a mola ficam no kernel oficial (hairline-kernel.js, MIT, Lucas Marques), sem alteração.
   Aqui só: o palco, o estado legível para testes e uma demonstração única quando a figura aparece. */
(function () {
  'use strict';
  window.hairline = function (figure) {
    var stage = document.getElementById('figura');
    if (!stage || !window.HL) return;
    var HL = window.HL;
    HL.inject(document);
    stage.setAttribute('data-hairline', figure.name);
    stage.setAttribute('role', 'img');
    stage.setAttribute('aria-label', figure.means);
    var svg = HL.mk('svg', { viewBox: '0 0 400 320', 'aria-hidden': 'true' }, stage);
    var read = {};
    Object.defineProperty(read, 'textContent', {
      get: function () { return stage.dataset.estado || ''; },
      set: function (v) { stage.dataset.estado = v == null ? '' : String(v); }
    });
    var handle = figure.mount({ stage: stage, svg: svg, read: read }, figure.range[1]);
    if (!stage.dataset.estado) read.textContent = 'rest';
    window.hairline.figure = figure;
    window.hairline.handle = handle;

    /* uma volta só: um ponteiro invisível percorre os pontos da figura e para no repouso.
       Com movimento reduzido o kernel não anda o ponteiro, e a figura fica em repouso. */
    var demo = null;
    function comecar() {
      if (demo || stage.dataset.demo) return;
      stage.dataset.demo = 'andando';
      demo = HL.tour(stage, figure.tour, function (i) {
        if (figure.tour[i] === null) { demo.stop(); stage.dataset.demo = 'fim'; }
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
  };
})();
