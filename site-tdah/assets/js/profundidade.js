/* Rumëyart: profundidade.js. O 3D em CSS da página: liga a classe p3d no html, inclina o card
   da trilha seguindo o mouse ou o dedo, dá paralaxe ao topo conforme a rolagem e faz as seções
   subirem do fundo ao chegar na tela. Com movimento reduzido nada disso liga e tudo fica parado. */
(function () {
  'use strict';
  var RY = window.RY;
  var html = document.documentElement;
  var MAX = 3.5;
  var card = document.querySelector('#trilha .card');
  var hero = document.querySelector('#hero');
  var revelas = [].slice.call(document.querySelectorAll('.revela'));
  var ligado = false, io = null, heroNaTela = true, rafTopo = 0, rafCard = 0, ponto = null;

  /* card: inclina até MAX graus para o lado do ponteiro, com um brilho que acompanha.
     A área do card é medida sem a inclinação (centro da caixa e tamanho sem transform),
     senão a borda que afunda sai de baixo do mouse e o card treme. */
  var tocando = false;
  function areaReta() {
    var r = card.getBoundingClientRect();
    var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    var w = card.offsetWidth, h = card.offsetHeight;
    return { left: cx - w / 2, top: cy - h / 2, width: w, height: h };
  }
  function inclinar() {
    rafCard = 0;
    if (!ligado || !ponto || !card.classList.contains('aberto')) return;
    var r = areaReta();
    var nx = (ponto.x - r.left) / r.width, ny = (ponto.y - r.top) / r.height;
    if (nx < 0 || nx > 1 || ny < 0 || ny > 1) { zerar(); return; }
    card.style.setProperty('--rx', ((0.5 - ny) * 2 * MAX).toFixed(2) + 'deg');
    card.style.setProperty('--ry', ((nx - 0.5) * 2 * MAX).toFixed(2) + 'deg');
    card.style.setProperty('--gx', (nx * 100).toFixed(1) + '%');
    card.style.setProperty('--gy', (ny * 100).toFixed(1) + '%');
    card.classList.add('inclinado');
  }
  function pedirInclinar(e) {
    if (!ligado || (e.pointerType === 'touch' && !tocando)) return;
    ponto = { x: e.clientX, y: e.clientY };
    if (!rafCard) rafCard = requestAnimationFrame(inclinar);
  }
  function zerar() {
    ponto = null;
    if (rafCard) { cancelAnimationFrame(rafCard); rafCard = 0; }
    if (!ligado || !card) return;
    card.style.setProperty('--rx', '0deg');
    card.style.setProperty('--ry', '0deg');
    card.classList.remove('inclinado');
  }
  function soltar(e) { if (e.pointerType === 'touch') { tocando = false; zerar(); } }
  if (card) {
    card.addEventListener('pointerdown', function (e) { if (e.pointerType === 'touch') tocando = true; pedirInclinar(e); });
    document.addEventListener('pointermove', pedirInclinar, { passive: true });
    document.addEventListener('pointerup', soltar);
    document.addEventListener('pointercancel', soltar);
    document.documentElement.addEventListener('pointerleave', zerar);
    /* rolar com o mouse parado tira o card de baixo dele: confere de novo com o último ponto */
    window.addEventListener('scroll', function () { if (ligado && ponto && !rafCard) rafCard = requestAnimationFrame(inclinar); }, { passive: true });
  }

  /* topo: --s vai de 0 a 1 enquanto o topo sai da tela */
  function topo() {
    rafTopo = 0;
    if (!ligado || !hero) return;
    hero.style.setProperty('--s', RY.clamp(window.scrollY / hero.offsetHeight, 0, 1).toFixed(3));
  }
  function pedirTopo() { if (ligado && heroNaTela && !rafTopo) rafTopo = requestAnimationFrame(topo); }
  window.addEventListener('scroll', pedirTopo, { passive: true });
  if (hero && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { heroNaTela = es[es.length - 1].isIntersecting; if (heroNaTela) pedirTopo(); }).observe(hero);
  }

  /* seções: sobem do fundo uma vez, ao entrar na tela */
  function observar() {
    if (!('IntersectionObserver' in window)) { revelas.forEach(function (el) { el.classList.add('visivel'); }); return; }
    io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('visivel'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -10% 0px' });
    revelas.forEach(function (el) { if (!el.classList.contains('visivel')) io.observe(el); });
  }
  /* o foco do teclado nunca pode cair numa parte ainda escondida: ela aparece na hora */
  document.addEventListener('focusin', function (e) {
    var el = e.target.closest && e.target.closest('.revela');
    if (!el || el.classList.contains('visivel')) return;
    el.classList.add('visivel');
    if (io) io.unobserve(el);
  });

  function ligar() {
    ligado = true;
    html.classList.add('p3d');
    observar();
    topo();
  }
  function desligar() {
    zerar();
    ligado = false;
    html.classList.remove('p3d');
    if (io) { io.disconnect(); io = null; }
    revelas.forEach(function (el) { el.classList.add('visivel'); });
    if (card) ['--rx', '--ry', '--gx', '--gy'].forEach(function (n) { card.style.removeProperty(n); });
    if (hero) hero.style.removeProperty('--s');
  }

  RY.rm.addEventListener('change', function (e) { if (e.matches) desligar(); else ligar(); });
  if (RY.rm.matches) desligar(); else ligar();
})();
