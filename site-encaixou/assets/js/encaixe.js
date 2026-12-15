/**
 * Encaixe: uma base com a grade 3 por 3 de módulos de um sistema e uma vaga.
 * A peça que faltava flutua acima da vaga. Quando o ponteiro chega perto da
 * vaga, ela desce numa mola e encaixa rente aos outros módulos. A única marca
 * clara é a própria peça, flutuando ou encaixada; o ponto no centro da vaga
 * fica em tom médio, só mostrando o lugar. O controle é o alcance, em unidades do viewBox.
 *
 * Figura escrita no formato do Hairline (MIT, Lucas Marques). Usa só o HL.
 */
const { Cam, clamp, fit, proj, facing, rings, prism, ringAt, poly, seg, spring, stepS, mk, solid, put, flatDot, place, register, pointer, disposer } = HL;

const N = 3, CELL = 34, FOOT = 28, BH = 9, PB = 5, LIFT = 52, PAD = 7;
const SI = 2, SJ = 1; // a vaga: coluna 2, linha 1
const EXT = (N - 1) * CELL + FOOT;
const SEAT = 0.3; // dentro de 30% do alcance, a peça já está encaixada

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let R = value, over = null;

  // A câmera enquadra a base e a peça no alto, para nada sair do quadro em pose nenhuma.
  const C = Cam(45, 0.5, 2);
  const x0 = SI * CELL, y0 = SJ * CELL, x1 = x0 + FOOT, y1 = y0 + FOOT;
  fit(C, [[-PAD, -PAD, -PB], [EXT + PAD, EXT + PAD, -PB], [EXT + PAD, -PAD, -PB], [-PAD, EXT + PAD, -PB], [-PAD, -PAD, 0],
    [x0, y0, LIFT + BH], [x1, y1, LIFT + BH], [x1, y0, LIFT + BH], [x0, y1, LIFT + BH]], 200, 166);
  const P = proj(C), front = facing(C);
  const alvo = P((x0 + x1) / 2, (y0 + y1) / 2, 0); // o centro da vaga na tela, na pose de repouso

  const g = mk("g", {}, svg);
  const [br, bi] = rings(-PAD, -PAD, EXT + PAD, EXT + PAD, 8, 2);
  put(solid(g), prism(P, front, br, bi, -PB, 0));

  // Diagonal por diagonal a partir do canto do fundo: acrescentar é pintar de trás para a frente.
  const [pr, pi] = rings(x0, y0, x1, y1, 4, 1.2);
  let peca = null, guias = null, ponto = null;
  for (let s = 0; s <= 2 * (N - 1); s++) for (let i = 0; i < N; i++) {
    const j = s - i;
    if (j < 0 || j >= N) continue;
    if (i === SI && j === SJ) {
      // a vaga: contorno tracejado no chão, o ponto médio, as guias e a peça, nesta ordem
      mk("path", { d: poly(ringAt(P, pr, 0)), class: "nf dash" }, g);
      ponto = flatDot(g, C, 1.6, "dot m");
      place(ponto, alvo);
      guias = mk("path", { class: "nf lo dash" }, g);
      peca = solid(g);
      continue;
    }
    const a = i * CELL, b = j * CELL;
    const [r, ri] = rings(a, b, a + FOOT, b + FOOT, 4, 1.2);
    put(solid(g), prism(P, front, r, ri, 0, BH));
  }

  const sp = spring(LIFT, { eps: 0.05 });
  let drawn = NaN;
  function draw() {
    const z = Math.max(0, sp.x);
    if (z === drawn) return;
    drawn = z;
    put(peca, prism(P, front, pr, pi, z, z + BH));
    const cantos = [[x0, y1], [x1, y1], [x1, y0]];
    guias.setAttribute("d", z > 1 ? cantos.map(([u, v]) => seg(P(u, v, 0), P(u, v, z))).join("") : "");
    const dentro = z < 0.5;
    peca.sil.classList.add("hi");
    read.textContent = dentro ? "encaixou" : z > LIFT - 0.5 ? "rest" : "peça";
  }
  draw();

  const B = register(stage, (dt) => {
    const m = stepS(sp, dt);
    draw();
    return m;
  });
  bag.add(B.unregister);

  // O alcance é medido até a vaga em repouso, que nunca se move: a peça descendo não muda a resposta.
  function retarget() {
    if (!over) sp.t = LIFT;
    else {
      const d = Math.hypot(over[0] - alvo[0], over[1] - alvo[1]);
      sp.t = LIFT * clamp((d - SEAT * R) / ((1 - SEAT) * R), 0, 1);
    }
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => { over = p; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { R = v; retarget(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "encaixe",
  means: "Módulos de um sistema sobre uma base; a peça que faltava desce e encaixa na vaga quando o cursor se aproxima.",
  rules: [1, 3, 4, 5, 6, 9],
  range: [70, 110, 150],
  tour: [[120, 214], [248, 124], [248, 198], null],
  mount,
});
