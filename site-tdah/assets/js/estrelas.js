/* Rumëyart: estrelas.js. Fundo em 3D: um campo de estrelas em WebGL puro, sem biblioteca.
   A câmera avança devagar pelas estrelas conforme a rolagem, o céu gira junto com a foto
   (1 volta a cada 6 minutos) e o mouse dá uma leve paralaxe. Sem WebGL, com movimento
   reduzido ou se o contexto se perde, fica só a foto do céu, como antes. */
(function () {
  'use strict';
  var RY = window.RY;
  var est = RY.estrelas = { ativo: false, quadros: 0, n: 0, cam: 0 };
  var html = document.documentElement;
  var estreito = window.matchMedia('(max-width: 760px)');
  var canvas = null, gl = null, prog = null, raf = 0, perdido = false;
  var u = {}, t0 = 0, alvoPar = [0, 0], par = [0, 0];
  /* relógio próprio: só anda enquanto desenha, para a aba escondida não virar um salto na volta */
  var tempo = 0, ultimo = 0;
  /* escala do céu: só muda quando a largura muda ou a altura muda muito. A barra do navegador
     do celular some e volta ao rolar; sem isso o céu inteiro dava um zoom de uns 13%. */
  var base = { w: 0, h: 0 }, escala = 0;

  var VS = [
    'attribute vec3 a; attribute vec4 c;',
    'uniform float uCam, uRot, uT, uPx; uniform vec2 uEsc, uPar;',
    'varying vec3 vC; varying float vA;',
    'void main(){',
    '  float d = fract(a.z - uCam);',
    '  float dist = 0.08 + d * 1.6;',
    '  float cr = cos(uRot), sr = sin(uRot);',
    '  vec2 p = vec2(a.x * cr - a.y * sr, a.x * sr + a.y * cr) + uPar * (1.0 - d);',
    '  gl_Position = vec4(p / dist * uEsc, 0.0, 1.0);',
    '  float perto = 1.0 - d;',
    '  gl_PointSize = uPx * (1.0 + perto * perto * 4.0);',
    '  float some = smoothstep(0.0, 0.08, d) * smoothstep(1.0, 0.72, d);',
    '  float pisca = 0.85 + 0.15 * sin(uT * (0.6 + c.w * 1.6) + c.w * 6.2831);',
    '  vA = some * pisca * (0.55 + 0.45 * perto);',
    '  vC = c.rgb;',
    '}'
  ].join('\n');
  var FS = [
    'precision mediump float;',
    'varying vec3 vC; varying float vA;',
    'void main(){',
    '  vec2 q = gl_PointCoord * 2.0 - 1.0;',
    '  float r = dot(q, q);',
    '  if (r > 1.0) discard;',
    '  float al = min(1.0, (exp(-r * 4.0) + 0.6 * exp(-r * 14.0)) * 1.25) * vA;',
    '  gl_FragColor = vec4(vC * al, al);',
    '}'
  ].join('\n');

  var CORES = [[1, 1, 1], [0.66, 0.71, 1], [0.79, 0.65, 0.75], [0.91, 0.58, 0.42]];

  function shader(tipo, fonte) {
    var sh = gl.createShader(tipo);
    gl.shaderSource(sh, fonte);
    gl.compileShader(sh);
    return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null;
  }

  function montar() {
    canvas = document.createElement('canvas');
    canvas.className = 'estrelas';
    canvas.setAttribute('aria-hidden', 'true');
    var op = { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'low-power' };
    gl = canvas.getContext('webgl', op) || canvas.getContext('experimental-webgl', op);
    if (!gl) { canvas = null; return false; }
    var vs = shader(gl.VERTEX_SHADER, VS), fs = shader(gl.FRAGMENT_SHADER, FS);
    if (!vs || !fs) { canvas = null; gl = null; return false; }
    prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { canvas = null; gl = null; return false; }
    gl.useProgram(prog);

    est.n = estreito.matches ? 800 : 1600;
    var r = RY.rng(7), pos = new Float32Array(est.n * 3), cor = new Float32Array(est.n * 4);
    for (var i = 0; i < est.n; i++) {
      var raio = 1.6 * Math.sqrt(r()), ang = r() * Math.PI * 2;
      pos[i * 3] = Math.cos(ang) * raio;
      pos[i * 3 + 1] = Math.sin(ang) * raio;
      pos[i * 3 + 2] = r();
      var x = r(), k = x < 0.06 ? 3 : x < 0.2 ? 2 : x < 0.45 ? 1 : 0;
      cor[i * 4] = CORES[k][0]; cor[i * 4 + 1] = CORES[k][1]; cor[i * 4 + 2] = CORES[k][2]; cor[i * 4 + 3] = r();
    }
    atributo('a', pos, 3);
    atributo('c', cor, 4);
    ['uCam', 'uRot', 'uT', 'uPx', 'uEsc', 'uPar'].forEach(function (nome) { u[nome] = gl.getUniformLocation(prog, nome); });
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);

    canvas.addEventListener('webglcontextlost', function () { perdido = true; desligar(); });
    document.body.insertBefore(canvas, document.body.firstChild);
    medir();
    return true;
  }

  function atributo(nome, dados, tam) {
    var b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, dados, gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog, nome);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, tam, gl.FLOAT, false, 0, 0);
  }

  function medir() {
    if (!canvas) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    var w = window.innerWidth, h = window.innerHeight;
    if (w !== base.w || Math.abs(h - base.h) > base.h * 0.25) { base.w = w; base.h = h; escala = Math.max(w, h); }
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(u.uEsc, escala / w, escala / h);
    gl.uniform1f(u.uPx, 2.2 * dpr);
  }

  function quadro(agora) {
    raf = 0;
    if (!est.ativo || document.hidden) return;
    /* o giro segue a hora de verdade, junto com a foto; o avanço e o brilho seguem o relógio
       próprio, e a suavização vale o mesmo em tela de 60 ou de 120 Hz */
    var t = (agora - t0) / 1000;
    var dt = ultimo ? Math.min(agora - ultimo, 100) : 16.7;
    ultimo = agora;
    tempo += dt / 1000;
    var alvo = window.scrollY * 0.00035 + tempo * 0.004;
    est.cam += (alvo - est.cam) * (1 - Math.pow(0.92, dt / 16.7));
    par[0] += (alvoPar[0] - par[0]) * 0.05;
    par[1] += (alvoPar[1] - par[1]) * 0.05;
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(u.uCam, est.cam);
    gl.uniform1f(u.uRot, t * Math.PI * 2 / 360);
    gl.uniform1f(u.uT, tempo);
    gl.uniform2f(u.uPar, par[0], par[1]);
    gl.drawArrays(gl.POINTS, 0, est.n);
    est.quadros++;
    raf = requestAnimationFrame(quadro);
  }

  function rodar() {
    if (est.ativo && !raf && !document.hidden) raf = requestAnimationFrame(quadro);
  }

  function ligar() {
    if (RY.rm.matches || perdido) return;
    if (!canvas && !montar()) return;
    canvas.style.display = '';
    if (!t0) t0 = performance.now();
    est.ativo = true;
    html.classList.add('gl');
    rodar();
  }

  function desligar() {
    est.ativo = false;
    ultimo = 0;
    html.classList.remove('gl');
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    if (canvas) canvas.style.display = 'none';
  }

  RY.rm.addEventListener('change', function (e) { if (e.matches) desligar(); else ligar(); });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { ultimo = 0; if (raf) { cancelAnimationFrame(raf); raf = 0; } } else rodar();
  });
  window.addEventListener('resize', medir);
  window.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse') return;
    alvoPar[0] = (e.clientX / window.innerWidth - 0.5) * -0.04;
    alvoPar[1] = (e.clientY / window.innerHeight - 0.5) * 0.04;
  }, { passive: true });

  ligar();
})();
