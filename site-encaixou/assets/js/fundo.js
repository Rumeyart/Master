/**
 * Fundo: módulos soltos, de linhas finas, espalhados atrás da página inteira.
 * Em repouso são placas rasas e escuras. Perto do cursor elas crescem numa mola,
 * mais altas quanto mais perto, e a mais próxima ganha o traço claro. Longe do
 * cursor, ou com movimento reduzido, tudo volta a ficar parado.
 *
 * Figura escrita no formato do Hairline (MIT, Lucas Marques). Usa só o HL.
 * Fica dentro de uma função para não chocar nomes com as outras figuras.
 */
(function () {
  'use strict';
  const { Cam, clamp, fit, proj, unproj, facing, rings, prism, spring, stepS, mk, solid, put, register, pointer, disposer } = HL;

  const CELL = 22, FOOT = 11, H0 = 1.2, LIFT = 16, DENS = 0.3, R = 95;

  // sorteio fixo por célula: a mesma página desenha sempre o mesmo fundo
  function sorteio(i, j) {
    let h = (i * 374761393 + j * 668265263) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  function mount({ stage, svg, read }, value) {
    const bag = disposer();
    let raio = value, over = null;

    const C = Cam(45, 0.5, 1);
    fit(C, [[-1, -1, 0], [1, 1, 0]], 200, 160);
    const P = proj(C), front = facing(C);

    // as células cujo centro cai dentro do quadro, com folga para as que sobem na borda
    const cantos = [[-20, -20], [420, -20], [420, 340], [-20, 340]].map(([sx, sy]) => unproj(C, sx, sy, 0));
    const xs = cantos.map((c) => c[0]), ys = cantos.map((c) => c[1]);
    const i0 = Math.floor(Math.min(...xs) / CELL), i1 = Math.ceil(Math.max(...xs) / CELL);
    const j0 = Math.floor(Math.min(...ys) / CELL), j1 = Math.ceil(Math.max(...ys) / CELL);
    const lista = [];
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      if (sorteio(i, j) > DENS) continue;
      const x0 = i * CELL, y0 = j * CELL;
      const c = P(x0 + FOOT / 2, y0 + FOOT / 2, 0);
      if (c[0] < -16 || c[0] > 416 || c[1] < -16 || c[1] > 336) continue;
      lista.push({ x0, y0, c, k: i + j });
    }
    lista.sort((a, b) => a.k - b.k); // do fundo para a frente

    const g = mk("g", {}, svg);
    const pecas = lista.map((p) => {
      const [r, ri] = rings(p.x0, p.y0, p.x0 + FOOT, p.y0 + FOOT, 2.5, 0.8);
      return { ...p, r, ri, s: solid(g), sp: spring(0, { eps: 0.02 }), z: NaN };
    });

    let claro = null;
    function draw() {
      let algum = false, topo = null;
      for (const p of pecas) {
        const z = Math.max(0, p.sp.x);
        if (z > 0.3) algum = true;
        if (!topo || z > topo.sp.x) topo = p;
        if (z === p.z) continue;
        p.z = z;
        put(p.s, prism(P, front, p.r, p.ri, 0, H0 + z));
      }
      const novo = topo && topo.sp.x > LIFT * 0.4 ? topo : null;
      if (novo !== claro) {
        if (claro) claro.s.sil.classList.remove("hi");
        if (novo) novo.s.sil.classList.add("hi");
        claro = novo;
      }
      read.textContent = algum || pecas.some((p) => p.sp.t > 0.3) ? "módulo" : "rest";
    }
    draw();

    const B = register(stage, (dt) => {
      let anda = false;
      for (const p of pecas) if (stepS(p.sp, dt)) anda = true;
      draw();
      return anda;
    });
    bag.add(B.unregister);

    function retarget() {
      for (const p of pecas) {
        if (!over) { p.sp.t = 0; continue; }
        const d = Math.hypot(over[0] - p.c[0], over[1] - p.c[1]);
        const f = clamp(1 - d / raio, 0, 1);
        p.sp.t = LIFT * Math.pow(f, 1.4);
      }
      draw();
      B.wake();
    }

    bag.add(pointer(stage, {
      move: (p) => { over = p; retarget(); },
      leave: () => { over = null; retarget(); },
    }));
    bag.add(() => svg.replaceChildren());

    return {
      set: (v) => { raio = v; retarget(); },
      destroy: bag.dispose,
    };
  }

  hairline({
    name: "fundo",
    means: "Módulos soltos atrás da página; os que ficam perto do cursor sobem um pouco, e o mais próximo acende.",
    rules: [1, 3, 4, 6],
    range: [60, R, 130],
    tour: null,
    fundo: true,
    mount,
  });
})();
