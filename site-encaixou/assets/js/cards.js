/**
 * Cards: uma figura de linhas finas para cada card da trilha, todas no formato
 * do Hairline (MIT, Lucas Marques) e usando só o HL. Cada uma responde ao
 * cursor (ou ao toque) e volta ao repouso quando ele sai.
 *
 *   quem       a rotina em blocos, como dias de uma agenda: os blocos perto do cursor sobem
 *   criamos    um app, um painel e documentos: o mais perto do cursor se ergue (o painel vira gráfico)
 *   praquem    peças espalhadas em alturas diferentes: no centro, elas se juntam numa base só
 *   funciona   quatro passos em fila: sobem como escada até o passo do cursor
 *   perguntas  quatro camadas empilhadas: a mais perto do cursor sai como uma gaveta
 *
 * O motor é um só: grupos de blocos, uma mola de 0 a 1 por grupo, e uma pose
 * que diz onde cada bloco fica para os valores das molas.
 */
(function () {
  'use strict';
  const { Cam, clamp, lerp, fit, proj, facing, rings, prism, spring, stepS, mk, solid, put, register, pointer, disposer } = HL;

  // A câmera de cada figura sai da caixa de pontos que ela pode ocupar, em qualquer pose:
  // a escala é a maior que ainda cabe em 310 por 236 (o tamanho das figuras do Hairline), e fit centraliza.
  function camera(caixa) {
    const P1 = proj(Cam(45, 0.5, 1));
    const pts = caixa.map(([x, y, z]) => P1(x, y, z));
    const w = Math.max(...pts.map((p) => p[0])) - Math.min(...pts.map((p) => p[0]));
    const h = Math.max(...pts.map((p) => p[1])) - Math.min(...pts.map((p) => p[1]));
    const C = Cam(45, 0.5, Math.min(310 / w, 236 / h));
    fit(C, caixa, 200, 160);
    return { C, P: proj(C), front: facing(C) };
  }

  function bloco(x0, y0, x1, y1, z0, h, extra) {
    return Object.assign({ x0, y0, x1, y1, z0, h }, extra || {});
  }

  /**
   * cfg: {
   *   cam      { P, front }
   *   base     [x0, y0, x1, y1] ou null: a placa sob a figura
   *   grupos   quantas molas
   *   pose(ts) a lista de blocos para os valores das molas, já na ordem de pintura
   *   alvos(over, R) os valores que as molas buscam para o ponteiro em over (ou null)
   *   estado(ts) o texto legível do estado
   * }
   */
  function montar({ stage, svg, read }, value, cfg) {
    const bag = disposer();
    let R = value, over = null;
    const { P, front } = cfg.cam;
    const g = mk("g", {}, svg);
    if (cfg.base) {
      const [x0, y0, x1, y1] = cfg.base;
      const [br, bi] = rings(x0, y0, x1, y1, 7, 2);
      const sb = solid(g);
      put(sb, prism(P, front, br, bi, -4, 0));
      cfg.baseSolid = sb;
    }
    const camada = mk("g", {}, g);
    const sps = Array.from({ length: cfg.grupos }, () => spring(0, { eps: 0.004 }));
    const solids = [];
    let chave = "";

    function draw() {
      const ts = sps.map((s) => clamp(s.x, -0.2, 1.2));
      const pose = cfg.pose(ts);
      while (solids.length < pose.length) solids.push(solid(camada));
      const k = ts.map((t) => t.toFixed(4)).join();
      if (k === chave) return;
      chave = k;
      pose.forEach((b, n) => {
        const s = solids[n];
        const [r, ri] = rings(b.x0, b.y0, b.x1, b.y1, b.r == null ? 3 : b.r, b.b == null ? 1 : b.b);
        put(s, prism(P, front, r, ri, b.z0, b.z0 + b.h));
        s.sil.classList.toggle("hi", !!b.hi);
        s.sil.classList.toggle("lo", !!b.lo && !b.hi);
      });
      if (cfg.baseSolid) cfg.baseSolid.sil.classList.toggle("hi", !!cfg.baseHi && cfg.baseHi(ts));
      read.textContent = cfg.estado(ts);
    }
    draw();

    const B = register(stage, (dt) => {
      let anda = false;
      for (const s of sps) if (stepS(s, dt)) anda = true;
      draw();
      return anda;
    });
    bag.add(B.unregister);

    function retarget() {
      const alvos = cfg.alvos(over, R);
      sps.forEach((s, n) => { s.t = alvos[n]; });
      draw();
      B.wake();
    }

    bag.add(pointer(stage, {
      move: (p) => { over = p; retarget(); },
      leave: () => { over = null; retarget(); },
    }));
    bag.add(() => svg.replaceChildren());

    return { set: (v) => { R = v; retarget(); }, destroy: bag.dispose };
  }

  // o grupo mais perto do ponteiro, dentro do alcance, ou -1
  function maisPerto(over, centros, R) {
    if (!over) return -1;
    let m = -1, md = Infinity;
    centros.forEach((c, n) => {
      const d = Math.hypot(over[0] - c[0], over[1] - c[1]);
      if (d < md) { md = d; m = n; }
    });
    return md <= R ? m : -1;
  }

  const ordem = (a, b) => (a.x0 + a.x1 + a.y0 + a.y1) - (b.x0 + b.x1 + b.y0 + b.y1) || a.z0 - b.z0;

  /* ---------------------------------------------------------------- quem */
  (function () {
    const NI = 5, NJ = 3, CELL = 22, FOOT = 17, H0 = 3, LIFT = 26, PAD = 6;
    const EX = (NI - 1) * CELL + FOOT, EY = (NJ - 1) * CELL + FOOT;
    const cam = camera([[-PAD, -PAD, -4], [EX + PAD, EY + PAD, -4], [EX + PAD, -PAD, -4], [-PAD, EY + PAD, -4],
      [0, 0, H0 + LIFT], [EX, 0, H0 + LIFT], [0, EY, H0 + LIFT], [EX, EY, H0 + LIFT]]);
    const cel = [];
    for (let i = 0; i < NI; i++) for (let j = 0; j < NJ; j++) cel.push({ i, j, c: cam.P(i * CELL + FOOT / 2, j * CELL + FOOT / 2, 0) });
    const alvo = cel.find((q) => q.i === 3 && q.j === 1).c;

    function mount(ctx, value) {
      return montar(ctx, value, {
        cam, base: [-PAD, -PAD, EX + PAD, EY + PAD], grupos: cel.length,
        pose: (ts) => {
          let top = -1, tv = 0.5;
          ts.forEach((t, n) => { if (t > tv) { tv = t; top = n; } });
          return cel.map((q, n) => bloco(q.i * CELL, q.j * CELL, q.i * CELL + FOOT, q.j * CELL + FOOT, LIFT * Math.max(0, ts[n]) * 0.35, H0 + LIFT * Math.max(0, ts[n]) * 0.65, { hi: n === top }))
            .sort(ordem);
        },
        alvos: (over, R) => cel.map((q) => {
          if (!over) return 0;
          const f = clamp(1 - Math.hypot(over[0] - q.c[0], over[1] - q.c[1]) / R, 0, 1);
          return f * f;
        }),
        estado: (ts) => (ts.some((t) => t > 0.05) ? "dia" : "rest"),
      });
    }

    hairline({
      name: "quem",
      means: "A rotina em blocos, como os dias de uma agenda; os blocos perto do cursor sobem, como as tarefas que a encaixou.ia organiza.",
      rules: [1, 3, 4, 5, 6],
      range: [60, 85, 120],
      tour: [cel[0].c, cel[cel.length - 1].c, alvo, null],
      mount,
    });
  })();

  /* ------------------------------------------------------------- criamos */
  (function () {
    const PAD = 7, LIFT = 12;
    // app: um celular em pé; sistema: um painel com quatro módulos; documentos: três folhas
    const app = { x0: 0, y0: 6, x1: 14, y1: 14, h: 30 };
    const sis = [[22, 0], [36, 0], [22, 14], [36, 14]].map(([x, y]) => ({ x0: x, y0: y, x1: x + 12, y1: y + 12 }));
    const doc = { x0: 56, y0: 2, x1: 74, y1: 26 };
    const EX = 74, EY = 28;
    const cam = camera([[-PAD, -PAD, -4], [EX + PAD, EY + PAD, -4], [EX + PAD, -PAD, -4], [-PAD, EY + PAD, -4],
      [0, 0, 30 + LIFT], [EX, 0, 24 + LIFT], [0, EY, 30 + LIFT], [EX, EY, 24 + LIFT]]);
    const centros = [cam.P(7, 10, 16), cam.P(35, 13, 4), cam.P(65, 14, 4)];
    const nomes = ["app", "sistema", "documentos"];

    function mount(ctx, value) {
      return montar(ctx, value, {
        cam, base: [-PAD, -PAD, EX + PAD, EY + PAD], grupos: 3,
        pose: ([a, s, d]) => {
          const L = [];
          L.push(bloco(app.x0, app.y0, app.x1, app.y1, LIFT * a, app.h, { r: 3.5, hi: a > 0.5 }));
          sis.forEach((q, n) => L.push(bloco(q.x0, q.y0, q.x1, q.y1, 0, 4 + LIFT * Math.max(0, s) * (0.4 + 0.3 * n), { hi: s > 0.5 && n === 3 })));
          [0, 1, 2].forEach((n) => L.push(bloco(doc.x0, doc.y0, doc.x1, doc.y1, n * 2.2 + LIFT * d * n * 0.5, 1, { r: 1.5, b: 0.6, hi: d > 0.5 && n === 2 })));
          return L.sort(ordem);
        },
        alvos: (over, R) => {
          const m = maisPerto(over, centros, R);
          return [0, 1, 2].map((n) => (n === m ? 1 : 0));
        },
        estado: (ts) => {
          const m = ts.indexOf(Math.max(...ts));
          return ts[m] > 0.05 ? nomes[m] : "rest";
        },
      });
    }

    hairline({
      name: "criamos",
      means: "Um app, um painel de sistema e uma pilha de documentos; o que está mais perto do cursor se ergue.",
      rules: [1, 3, 4, 5, 6],
      range: [50, 75, 100],
      tour: [centros[0], centros[2], centros[1], null],
      mount,
    });
  })();

  /* ------------------------------------------------------------- praquem */
  (function () {
    const PAD = 6, T = 20, GAP = 6, LIFT = 26;
    const EX = 3 * T + 2 * GAP, EY = 2 * T + GAP;
    // onde cada peça fica junta, na base, e onde ela flutua espalhada
    const junto = [];
    for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) junto.push([i * (T + GAP), j * (T + GAP)]);
    const solto = [[-16, -8, 24], [30, -18, 34], [74, -4, 16], [-12, 40, 20], [40, 48, 30], [80, 38, 10]];
    const cam = camera([[-PAD - 16, -PAD - 18, -4], [EX + PAD + 14, EY + PAD + 14, -4], [EX + PAD + 14, -PAD - 18, -4], [-PAD - 16, EY + PAD + 14, -4],
      [-16, -18, 34 + 5 + LIFT * 0.2], [96, -18, 34 + 5], [-16, 68, 34 + 5], [96, 68, 34 + 5]]);
    const centro = cam.P(EX / 2, EY / 2, 0);

    function mount(ctx, value) {
      return montar(ctx, value, {
        cam, base: [-PAD, -PAD, EX + PAD, EY + PAD], grupos: 1,
        pose: ([t]) => {
          const u = clamp(t, 0, 1);
          return junto.map(([jx, jy], n) => {
            const [sx, sy, sz] = solto[n];
            const x = lerp(sx, jx, u), y = lerp(sy, jy, u), z = lerp(sz, 0, u);
            return bloco(x, y, x + T, y + T, z, 5, { lo: u < 0.5 });
          }).sort(ordem);
        },
        baseHi: ([t]) => t > 0.92,
        alvos: (over, R) => {
          if (!over) return [0];
          const d = Math.hypot(over[0] - centro[0], over[1] - centro[1]);
          return [clamp((R - d) / (R * 0.6), 0, 1)];
        },
        estado: ([t]) => (t > 0.92 ? "junto" : t > 0.05 ? "juntando" : "rest"),
      });
    }

    hairline({
      name: "praquem",
      means: "Peças espalhadas em alturas diferentes, como aplicativos que não conversam; com o cursor no centro, elas descem e se juntam numa base só.",
      rules: [1, 3, 4, 5, 6],
      range: [70, 100, 130],
      tour: [[60, 70], [340, 250], centro, null],
      mount,
    });
  })();

  /* ------------------------------------------------------------ funciona */
  (function () {
    const N = 4, CELL = 24, FOOT = 19, H0 = 4, STEP = 9, PAD = 6;
    const EX = (N - 1) * CELL + FOOT, EY = FOOT;
    const cam = camera([[-PAD, -PAD, -4], [EX + PAD, EY + PAD, -4], [EX + PAD, -PAD, -4], [-PAD, EY + PAD, -4],
      [0, 0, H0 + STEP], [EX, 0, H0 + STEP * N], [0, EY, H0 + STEP], [EX, EY, H0 + STEP * N]]);
    const centros = Array.from({ length: N }, (_, i) => cam.P(i * CELL + FOOT / 2, FOOT / 2, H0 + STEP * (i + 1) * 0.5));

    function mount(ctx, value) {
      return montar(ctx, value, {
        cam, base: [-PAD, -PAD, EX + PAD, EY + PAD], grupos: N,
        pose: (ts) => {
          const ult = ts.reduce((m, t, i) => (t > 0.5 ? i : m), -1);
          return ts.map((t, i) => bloco(i * CELL, 0, i * CELL + FOOT, FOOT, 0, H0 + STEP * (i + 1) * Math.max(0, t), { hi: i === ult }));
        },
        alvos: (over, R) => {
          const m = maisPerto(over, centros, R);
          return centros.map((_, i) => (m >= 0 && i <= m ? 1 : 0));
        },
        estado: (ts) => {
          const ult = ts.reduce((m, t, i) => (t > 0.5 ? i : m), -1);
          return ult >= 0 ? "passo " + (ult + 1) : ts.some((t) => t > 0.05) ? "subindo" : "rest";
        },
      });
    }

    hairline({
      name: "funciona",
      means: "Quatro blocos em fila, um para cada passo; eles sobem como uma escada até o passo em que o cursor está.",
      rules: [1, 3, 4, 5, 6],
      range: [40, 60, 80],
      tour: [centros[0], centros[1], centros[3], null],
      mount,
    });
  })();

  /* ----------------------------------------------------------- perguntas */
  (function () {
    const N = 4, W = 52, D = 36, H = 3, GAP = 7, PUXA = 30, PAD = 6;
    const cam = camera([[-PAD, -PAD, -4], [W + PUXA + PAD, D + PAD, -4], [W + PUXA + PAD, -PAD, -4], [-PAD, D + PAD, -4],
      [0, 0, N * (H + GAP)], [W + PUXA, 0, N * (H + GAP)], [0, D, N * (H + GAP)], [W + PUXA, D, N * (H + GAP)]]);
    const z = (i) => 4 + i * (H + GAP);
    // o ponto de pegar cada camada fica na borda da frente, onde ela sai
    const centros = Array.from({ length: N }, (_, i) => cam.P(W, D / 2, z(i) + H / 2));

    function mount(ctx, value) {
      return montar(ctx, value, {
        cam, base: [-PAD, -PAD, W + PAD, D + PAD], grupos: N,
        pose: (ts) => ts.map((t, i) => bloco(PUXA * Math.max(0, t), 0, W + PUXA * Math.max(0, t), D, z(i), H, { r: 4, hi: t > 0.5 })),
        alvos: (over, R) => {
          const m = maisPerto(over, centros, R);
          return centros.map((_, i) => (i === m ? 1 : 0));
        },
        estado: (ts) => {
          const m = ts.indexOf(Math.max(...ts));
          return ts[m] > 0.05 ? "pergunta " + (N - m) : "rest";
        },
      });
    }

    hairline({
      name: "perguntas",
      means: "Quatro camadas empilhadas, uma para cada pergunta; a que está mais perto do cursor sai da pilha como uma gaveta.",
      rules: [1, 3, 4, 5, 6],
      range: [26, 36, 50],
      tour: [centros[0], centros[3], centros[1], null],
      mount,
    });
  })();
})();
