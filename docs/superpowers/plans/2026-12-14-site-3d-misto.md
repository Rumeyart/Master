# Site Rumëyart em 3D (Misto) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Levar a versão escura viva da prévia para `site-tdah/` e dar profundidade 3D a ela: estrelas em WebGL puro no fundo e CSS 3D no resto.

**Architecture:** Página estática; dois scripts novos com `defer` (`estrelas.js` para o WebGL, `profundidade.js` para inclinação, paralaxe, entrada das seções e anel do convite) que só ligam quando há JS e o aparelho não pede menos movimento. O CSS 3D vive em `minimal.css`, sob `html.p3d`. `trilha.js` ganha só a direção da troca de card.

**Tech Stack:** HTML, CSS, JS clássico (namespace `window.RY`), WebGL 1, testes `node:test` + Playwright (Chromium pré-instalado).

**Spec:** `docs/superpowers/specs/2026-12-14-site-3d-misto-design.md`

## Global Constraints

- Sem build, sem npm, sem biblioteca 3D; scripts clássicos com `defer`.
- `prefers-reduced-motion: reduce`: nada se mexe, sem canvas, sem inclinação; a foto do céu fica parada.
- Sem WebGL: fica a foto do céu, sem erro no console.
- WebGL: DPR até 1,5; 1600 estrelas acima de 760 px de largura, 800 abaixo; pausa com a aba escondida.
- Inclinação do card entre 2 e 4 graus no máximo (usar 3,5 como teto).
- Conteúdo visível sem JS; nenhuma rolagem lateral em 1280x800 e 375x812.
- Texto em português BR, zero travessões, zero palavras de estoque da skill. Exceção registrada: "solução" e
  "soluções" ficam porque são palavras ditadas pelo Caio nos comentários de 14/12.
- Base: versão viva da prévia 1797270008-5267 (WhatsApp direto no "Conversar" do topo e no rodapé).

## Review Focus

1. Pessoa com "reduzir movimento" ligado: nada gira, nada inclina, nada some esperando aparecer. (Task 2, 3)
2. Navegador sem WebGL ou com o contexto perdido: foto do céu no lugar, console limpo. (Task 2)
3. Celular estreito: elementos girados ou com perspectiva não criam rolagem lateral. (Task 1 shell, Task 4)
4. Texto do card nítido em repouso: ao sair o mouse ou soltar o dedo, a inclinação volta a zero. (Task 3)
5. Aba escondida: o WebGL para de desenhar e volta quando a aba reaparece. (Task 2)

---

### Task 1: Versão escura no repositório, com testes que batem com ela

**Files:**
- Replace: `site-tdah/index.html` (cópia da viva, sem o esqueleto da prévia no topo e no fim)
- Create: `site-tdah/assets/css/minimal.css`, `site-tdah/assets/js/trilha.js`, `site-tdah/assets/img/ceu-estrelado.jpg`
- Replace: `site-tdah/assets/js/core.js` (versão viva)
- Delete: `site-tdah/assets/css/site.css`, `site-tdah/assets/js/{form,hold,motion}.js`, `tests/site-tdah/{form,hold,motion}.test.js`
- Modify: `tests/site-tdah/shell.test.js`, `tests/site-tdah/media.test.js`, `tests/site-tdah/static-contrast.test.js`, `tests/site-tdah/svg.test.js` (só se depender de arquivo apagado), `tests/site-tdah/_harness.js` (opção `js`)
- Create: `tests/site-tdah/trilha.test.js`

**Interfaces:**
- Produces: `openPage({ js = true, ... })` passa `javaScriptEnabled: js` ao contexto.

- [ ] Step 1: Trocar `REQUIRED_COPY` de `shell.test.js` pelas linhas da versão viva (títulos do topo, 5 nomes da trilha, textos dos 5 cards, 4 perguntas e respostas, convite, rodapé "O vídeo do topo foi gerado com IA."); `REMOVED_COPY` ganha "Contar minha rotina", "Segure para assentar.", "Próximo:", "Etapa 3 de 5", "Para quem empreende."; tirar o teste de placeholders e o do `fieldset`; o teste de âncora usa `#trilha`; teste novo: o "Conversar" do topo e o link do rodapé apontam para `https://wa.me/5511990234473?text=` com `target="_blank"`; o gate de texto aceita "soluç".
- [ ] Step 2: `trilha.test.js`: ao clicar em "2 O que criamos" o `#p2` aparece e os outros painéis não; o botão fica `aria-expanded="true"` e o seguinte ganha `.proximo`; "Como funciona →" dentro do `#p3` abre o `#p4`; cada pergunta do `#p5` mostra só a sua resposta; sem JS (`js:false`) os 5 painéis estão visíveis.
- [ ] Step 3: `media.test.js` perde o teste de `#contar`; ganha "o céu estrelado existe e tem até 400 KB". `static-contrast.test.js` mede `.hero h1` (3:1) e `.hero .lede` (4.5:1), escondendo os glifos com `color:transparent` injetado pelo próprio teste.
- [ ] Step 4: Rodar `node --test 'tests/site-tdah/*.test.js'` e ver as falhas esperadas (arquivos ainda claros).
- [ ] Step 5: Copiar a versão viva para `site-tdah/`, apagar os arquivos que saíram, ajustar o harness.
- [ ] Step 6: Rodar a suíte inteira: tudo passa.
- [ ] Step 7: Commit "Site escuro da prévia salvo no GitHub, com testes da trilha".

### Task 2: Estrelas em WebGL

**Files:**
- Create: `site-tdah/assets/js/estrelas.js`
- Modify: `site-tdah/index.html` (script `defer` depois de `core.js`), `site-tdah/assets/css/minimal.css`
- Test: `tests/site-tdah/estrelas.test.js`

**Interfaces:**
- Consumes: `RY.rm` (media query de movimento reduzido, de `core.js`).
- Produces: `RY.estrelas = { ativo: boolean, quadros: number, n: number }`; `<canvas class="estrelas" aria-hidden="true">` como primeiro filho do `body`, `position:fixed; inset:0; z-index:-1`; classe `gl` no `html` enquanto desenha (CSS: `html.gl body::before{opacity:.5}`).

- [ ] Step 1: Testes: (a) 1280x800: depois de 800 ms `RY.estrelas.ativo === true`, `quadros > 10`, `n === 1600`, e uma screenshot só do canvas tem pelo menos 200 pixels com brilho acima de 120; (b) 375x812: `n === 800`; (c) movimento reduzido: nenhum `canvas.estrelas`, `html` sem `gl`; (d) `getContext` forçado a `null` por `addInitScript`: sem canvas no DOM, sem `gl`, console limpo; (e) aba escondida (`Object.defineProperty(document,'hidden',{value:true})` + evento `visibilitychange`): `quadros` para de subir por 500 ms e volta a subir quando reaparece; (f) rolar 1500 px muda a posição da câmera (`RY.estrelas.cam` maior que antes).
- [ ] Step 2: Rodar `node --test tests/site-tdah/estrelas.test.js`: falha (sem `RY.estrelas`).
- [ ] Step 3: Implementar `estrelas.js`: posições aleatórias com `RY.rng(7)` num cilindro de raio 1 e profundidade 0 a 1; vertex shader aplica rotação lenta (1 volta a cada 360 s), avanço da câmera `cam = scrollY * 0.00035 + t * 0.004` com `fract` para repetir, paralaxe do mouse até 0.03, perspectiva simples; tamanho do ponto cresce perto da câmera; fragment shader faz disco suave e piscar leve (amplitude 0.15); cores da paleta (`#FFFFFF`, `#A9B6FF`, `#C9A6BE`, `#E8936A` em 6%); `requestAnimationFrame` só com a aba visível; `webglcontextlost` remove `gl` do `html`.
- [ ] Step 4: Rodar o teste: passa. Rodar a suíte inteira: passa.
- [ ] Step 5: Commit "Site 3D: céu de estrelas em WebGL".

### Task 3: Profundidade na trilha, no card, no topo, nas seções e nas folhas

**Files:**
- Create: `site-tdah/assets/js/profundidade.js`
- Modify: `site-tdah/assets/js/trilha.js` (direção), `site-tdah/assets/css/minimal.css`, `site-tdah/index.html` (folhas em `div.folhas` com 3 `svg.folha3d`; classe `revela` no cabeçalho da trilha, na lista `.nos` e no `.convite-card`)
- Test: `tests/site-tdah/profundidade.test.js`

**Interfaces:**
- Consumes: `RY.rm`.
- Produces: `html.p3d` quando há JS e movimento permitido; no `.card`: classe `vai` (etapa maior que a anterior) ou `volta` (menor), e variáveis `--rx`, `--ry` (graus, |valor| ≤ 3.5), `--gx`, `--gy` (0 a 100, posição do brilho); no `#hero`: `--s` de 0 a 1 conforme a rolagem do topo; `.revela` ganha `.visivel` ao entrar na tela.

- [ ] Step 1: Testes: (a) abrir a etapa 3 e depois a 2 deixa `.card.volta`; depois a 4 deixa `.card.vai`; (b) mover o mouse até o canto superior esquerdo do card deixa `--rx` e `--ry` diferentes de 0 e ambos com |valor| ≤ 3.5; `mouseleave` volta os dois a 0; (c) no 375x812 com toque, `pointerdown` no card inclina e `pointerup` volta a 0; (d) movimento reduzido: sem `html.p3d`, mover o mouse deixa `--rx` vazio, e todo `.revela` tem `opacity` 1; (e) sem JS: todo `.revela` tem `opacity` 1; (f) rolar até a trilha deixa os `.revela` dela com `.visivel`; (g) no meio do topo `--s` fica entre 0.3 e 0.7; (h) a moeda da etapa ativa tem `transform` diferente de `none` e as outras não.
- [ ] Step 2: Rodar `node --test tests/site-tdah/profundidade.test.js`: falha.
- [ ] Step 3: Em `trilha.js`, `abrir(i)` marca `vai`/`volta` comparando com a etapa anterior antes de trocar o painel.
- [ ] Step 4: Implementar `profundidade.js` (inclinação com `pointermove`/`pointerdown`/`pointerup`/`pointerleave` em `requestAnimationFrame`, paralaxe do topo só com o topo na tela via `IntersectionObserver`, `IntersectionObserver` para `.revela` com `rootMargin: '0px 0px -10% 0px'`).
- [ ] Step 5: CSS sob `html.p3d`: moeda com face de trás (`::before` em `translateZ(-4px)`, cor `#0B0E1A`) e a ativa em `rotateY(360deg) translateZ(18px) scale(1.08)` com 0,9 s; card com `perspective(1200px) rotateX(var(--rx)) rotateY(var(--ry))` e brilho `radial-gradient` em `--gx --gy` com opacidade até 0.08; painel entra com `@keyframes vira-vai` (de `rotateY(-14deg) translateZ(-60px)`, opacidade 0) ou `vira-volta` (14 graus), 0,7 s; filhos de `.grade3`, `.passos`, `.afirma` sobem de `translateZ(-60px)` com atraso de 80 ms cada; topo: `.stage` em `scale(calc(1 + var(--s) * .06))` e `.hero-txt` em `translateY(calc(var(--s) * -40px))`; `.revela` começa em `translateY(28px) rotateX(10deg)`, opacidade 0, e vai a zero em 0,9 s ao ganhar `.visivel`; folhas giram em `rotateY`/`rotateX` de 0 a 35 graus em 24 a 30 s alternados, com `filter: brightness` acompanhando.
- [ ] Step 6: Rodar o teste: passa. Rodar a suíte inteira: passa.
- [ ] Step 7: Commit "Site 3D: moedas na trilha, card que vira e inclina, topo e seções com profundidade".

### Task 4: Anel do convite

**Files:**
- Modify: `site-tdah/index.html` (div `.anel` dentro de `#conversar .wrap`, antes do card, com `svg.anel-tras`, `svg.anel-frente` e `span.astro3d`), `site-tdah/assets/css/minimal.css`
- Test: `tests/site-tdah/profundidade.test.js` (bloco novo)

**Interfaces:**
- Consumes: `html.p3d` da Task 3.
- Produces: nada para outras tasks.

- [ ] Step 1: Testes: (a) 1280x800: `.anel` visível, `.convite-orbita` escondida; durante 12 s de animação (`page.clock` não serve para CSS; ler `getComputedStyle(astro).zIndex` 8 vezes, 1,5 s de intervalo) o astro aparece ao menos uma vez com `z-index` 3 (na frente) e uma com 0 (atrás); (b) 375x812: `.anel` com `display:none` e `.convite-orbita` com `transform` que inclui perspectiva; (c) os dois tamanhos: sem rolagem lateral; o botão "Chamar no WhatsApp" continua clicável no centro (`elementFromPoint` no centro do botão devolve o próprio botão ou um filho).
- [ ] Step 2: Rodar: falha.
- [ ] Step 3: Implementar: anel elíptico com `rx` = 54% da largura do card e `ry` = 62% da altura, arco de cima em `.anel-tras` (z-index 0, atrás do card), arco de baixo em `.anel-frente` (z-index 2, `pointer-events:none`); astro com duas animações (`x` e `y` em `ease-in-out alternate`, metade do período, `y` atrasada um quarto) e `z-index` animado em degraus (0 a 25% atrás, 25 a 75% na frente, 75 a 100% atrás), período 18 s; escala maior na frente. Abaixo de 761 px: `.anel` some e a órbita de dentro do card deita com `perspective(700px) rotateX(64deg)`.
- [ ] Step 4: Rodar o teste e a suíte inteira: passa.
- [ ] Step 5: Commit "Site 3D: anel em volta do convite".

### Task 5: Conferir com os olhos, prévia e GitHub

- [ ] Step 1: Screenshots em 1280x800 e 390x844 (topo, trilha com etapa 3 aberta, convite) e leitura delas: texto nítido, nada cortado, nada piscando.
- [ ] Step 2: Medir: quadros por segundo com o Chromium sem limitação (`RY.estrelas.quadros` em 3 s) acima de 50 no 1280x800.
- [ ] Step 3: Publicar na mesma prévia (build sem os arquivos que saíram, enviando `null` para eles), responder e resolver os comentários já atendidos.
- [ ] Step 4: `git push -u origin claude/rumeyarte-criacao-site-q2qe4c`.
