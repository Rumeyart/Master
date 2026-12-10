/* Rumëyart Assentar: hero.js. O vídeo do topo toca sozinho em câmera lenta (60 fps, vai e volta
   sem corte), sem som e em repetição. Celular recebe a versão leve; quem pede menos movimento
   vê a imagem calma parada e não baixa vídeo nenhum; fora da tela o vídeo pausa. */
(function () {
  'use strict';
  var RY = window.RY;
  var hero = document.querySelector('#hero');
  if (!hero) return;
  var stage = hero.querySelector('.stage');
  var video = hero.querySelector('#hero-video');

  var LEVE = window.matchMedia('(max-width: 720px), (pointer: coarse) and (max-width: 1024px)');
  var naTela = true;

  function arquivo() { return LEVE.matches ? 'assets/hero-loop-m.mp4' : 'assets/hero-loop.mp4'; }

  function tocar() {
    if (RY.rm.matches || !naTela) return;
    var p = video.play();
    if (p && p.catch) p.catch(function () { /* sem autoplay: fica a imagem de capa */ });
  }

  function ligar() {
    if (RY.rm.matches) return;
    var alvo = arquivo();
    if (video.getAttribute('src') !== alvo) {
      stage.classList.remove('video-ready');
      video.preload = 'auto';
      video.src = alvo;
    }
    tocar();
  }

  function desligar() {
    video.pause();
    stage.classList.remove('video-ready');
  }

  video.addEventListener('playing', function () { stage.classList.add('video-ready'); });
  video.addEventListener('error', function () { stage.classList.add('video-failed'); });

  RY.rm.addEventListener('change', function (e) { if (e.matches) desligar(); else ligar(); });
  LEVE.addEventListener('change', function () { if (!RY.rm.matches) ligar(); });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      naTela = es[es.length - 1].isIntersecting;
      if (naTela) tocar(); else video.pause();
    }).observe(hero);
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) video.pause(); else tocar();
  });

  ligar();
})();
