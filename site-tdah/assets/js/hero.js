/* Rumëyart Assentar: hero.js. O vídeo do topo avança com o scroll e volta quando a pessoa sobe.
   Padrão da skill Site de 10K (references/pipeline-scrub.md): vídeo buscado como Blob (funciona
   em hospedagem sem Range), tempo interpolado num loop que descansa, seeks travados, escritas
   no DOM só na mudança, faixas ritmadas por distância de scroll e os cinco portões vivos. */
(function () {
  'use strict';
  var RY = window.RY;
  var hero = document.querySelector('#hero');
  if (!hero) return;

  /* idênticos, caractere por caractere, às media queries do site.css */
  RY.GATES = [
    '(max-width: 720px)',
    '(orientation: portrait) and (max-width: 1024px)',
    '(orientation: portrait) and (pointer: coarse)',
    '(orientation: landscape) and (pointer: coarse) and (max-height: 560px)',
    '(prefers-reduced-motion: reduce)'
  ];

  var VIDEO_URL = 'assets/hero-scrub.mp4';
  var POSTER_URL = 'assets/hero-poster.jpg';
  var stage = hero.querySelector('.stage');
  var video = hero.querySelector('#hero-video');
  var posterEl = hero.querySelector('.poster');

  var bands = [].slice.call(hero.querySelectorAll('.band')).map(function (el, i, all) {
    var t = el.querySelector('.band-t');
    var entrada = el.dataset.entry;
    RY.splitChars(t, 301 + i, { jitter: entrada === 'scatter' });
    if (entrada === 'blur') {
      var copia = t.querySelector('.sv').cloneNode(true);
      copia.classList.add('sv-blur');
      t.appendChild(copia);
    }
    return { el: el, a: Number(el.dataset.a), b: Number(el.dataset.b), ramp: el.dataset.ramp ? Number(el.dataset.ramp) : null,
      primeira: i === 0, ultima: i === all.length - 1, op: -1, k: -1 };
  });

  var alvo = 0, mostrado = 0, rafId = null, ultimoTick = 0, heroNaTela = true, scrubLigado = false, iniciado = false;
  var loadK = 0, loadInicio = 0;
  var seekOcupado = false, tempoPendente = null;

  function heroProgress() {
    var faixa = hero.offsetHeight - window.innerHeight;
    if (faixa <= 0) return 0;
    return RY.clamp(-hero.getBoundingClientRect().top / faixa, 0, 1);
  }

  /* seeks travados: nunca escrever currentTime com um seek no ar */
  function requestSeek(t) {
    if (!video.duration || !isFinite(video.duration)) return;
    if (seekOcupado) { tempoPendente = t; return; }
    seekOcupado = true;
    video.currentTime = t;
  }
  video.addEventListener('seeked', function () {
    seekOcupado = false;
    if (tempoPendente !== null) { var t = tempoPendente; tempoPendente = null; requestSeek(t); }
  });
  video.addEventListener('error', function () { seekOcupado = false; tempoPendente = null; falhou(); });

  function atualizarFaixas(p) {
    bands.forEach(function (b) {
      var f = Math.min(0.02, (b.b - b.a) / 3);
      var op = (b.primeira ? 1 : RY.smoothstep(p, b.a, b.a + f)) * (b.ultima ? 1 : 1 - RY.smoothstep(p, b.b - f, b.b));
      var ramp = b.ramp || Math.min(0.025, (b.b - b.a) * 0.35);
      var k = RY.clamp((p - b.a) / ramp, 0, 1);
      if (b.primeira) k = Math.max(k, loadK);
      if (Math.abs(op - b.op) > 0.004 || ((op === 0 || op === 1) && op !== b.op)) {
        b.op = op;
        b.el.style.opacity = op.toFixed(3);
        b.el.style.visibility = op <= 0.001 ? 'hidden' : 'visible';
      }
      if (Math.abs(k - b.k) > 0.008 || ((k === 0 || k === 1) && k !== b.k)) {
        b.k = k;
        b.el.style.setProperty('--k', k.toFixed(3));
      }
    });
  }

  /* tempo exibido interpolado, independente da taxa de quadros; o loop descansa ao convergir */
  function tick(agora) {
    var dt = Math.min(100, agora - (ultimoTick || agora));
    ultimoTick = agora;
    mostrado += (alvo - mostrado) * (1 - Math.pow(1 - 0.16, dt / 16.667));
    if (loadK < 1) loadK = Math.min(1, (agora - loadInicio) / 900);
    var convergiu = Math.abs(alvo - mostrado) < 0.0005;
    if (convergiu) mostrado = alvo;
    requestSeek(mostrado * video.duration);
    atualizarFaixas(mostrado);
    if (convergiu && loadK >= 1) { rafId = null; ultimoTick = 0; }
    else rafId = requestAnimationFrame(tick);
  }

  function onScroll() {
    alvo = heroProgress();
    if (rafId === null && heroNaTela && scrubLigado) rafId = requestAnimationFrame(tick);
  }

  function falhou() { stage.classList.add('video-failed'); }

  function carregarBlob() {
    var ctrl = new AbortController();
    var vigia = setTimeout(function () { ctrl.abort(); }, 20000);
    return fetch(VIDEO_URL, { priority: 'low', signal: ctrl.signal }).then(function (res) {
      if (!res.ok) throw new Error('vídeo ' + res.status);
      return res.blob();
    }).then(function (blob) {
      clearTimeout(vigia);
      video.addEventListener('canplay', function () {
        requestSeek(mostrado * video.duration);
        stage.classList.add('video-ready');
        onScroll();
      }, { once: true });
      /* Safari e iPad respeitam preload="none" até alguém chamar play(): com o Blob já em
         memória, liberar o preload e dar um play/pause mudo faz o canplay acontecer. */
      video.preload = 'auto';
      video.src = URL.createObjectURL(blob);
      video.load();
      var toque = video.play();
      if (toque && toque.then) {
        toque.then(function () { video.pause(); requestSeek(mostrado * video.duration); }).catch(function () { /* sem autoplay: o seek resolve */ });
      }
    });
  }

  /* pôster e vídeo só existem dentro do caminho com portão: celulares nunca baixam nenhum dos dois */
  function iniciarUmaVez() {
    if (iniciado) return;
    iniciado = true;
    posterEl.style.backgroundImage = "url('" + POSTER_URL + "')";
    var comecou = false;
    var comecar = function () { if (comecou) return; comecou = true; carregarBlob().catch(falhou); };
    var img = new Image();
    img.onload = comecar;
    img.onerror = comecar;
    img.src = POSTER_URL;
    setTimeout(comecar, 4000);
  }

  function ligarScrub() {
    if (scrubLigado) return;
    scrubLigado = true;
    loadInicio = performance.now();
    iniciarUmaVez();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    bands.forEach(function (b) { b.op = -1; b.k = -1; });
    mostrado = alvo = heroProgress();
    atualizarFaixas(mostrado);
    if (rafId === null) rafId = requestAnimationFrame(tick);
  }

  function desligarScrub() {
    if (!scrubLigado) return;
    scrubLigado = false;
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', onScroll);
    if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; ultimoTick = 0; }
  }

  var MQLS = RY.GATES.map(function (q) { return window.matchMedia(q); });
  function aplicarModo() {
    if (MQLS.some(function (m) { return m.matches; })) desligarScrub();
    else ligarScrub();
  }
  MQLS.forEach(function (m) { m.addEventListener('change', aplicarModo); });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      heroNaTela = es[0].isIntersecting;
      if (heroNaTela) onScroll();
    }).observe(hero);
  }

  RY.hero = { progress: heroProgress, scrubOn: function () { return scrubLigado; } };
  aplicarModo();
})();
