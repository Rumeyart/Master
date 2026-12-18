# Site Assentar (Rumëyart) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Construir o site cinematográfico "Assentar" da Rumëyart Criação em `site-tdah/`, com vídeo de topo controlado pelo scroll, página completa abaixo e formulário de 3 passos que cai no CRM existente.

**Architecture:** Um `site-tdah/index.html` com todo o texto e os SVGs inline, um CSS e cinco scripts clássicos (`defer`, sem módulos, para o duplo clique em `file://` continuar mostrando o topo parado) que conversam por um namespace `window.RY`. Testes com Playwright pré-instalado e `node --test`, num servidor estático próprio **sem suporte a Range** (prova o carregamento por Blob). Mídia gerada no Creative Claw, processada com ffmpeg.

**Tech Stack:** HTML, CSS, JavaScript puro; Node 22 (`node:test`, `http`); Playwright/Chromium pré-instalados (`require('playwright')`); ffmpeg 6.1; Python 3 com Pillow para a auditoria de contraste; Creative Claw (imagem e vídeo).

**Spec:** `docs/superpowers/specs/2026-11-29-site-tdah-assentar-design.md` (o documento de design aprovado, que é também o pacote de design da skill Site de 10K). Método da skill: `/tmp/claude-0/-home-user-Master/03e70268-f9f2-547e-aaec-9977ec40a83b/scratchpad/skill10k/site-de-10k/` (`SKILL.md` e `references/`). Quem executa lê os dois.

## Global Constraints

- Sem framework, sem build, sem npm, sem `package.json`. Scripts clássicos com `defer`, nunca `type="module"`.
- Só `site-tdah/` publica. Brutos, revisões, quadros de auditoria e scripts de teste ficam fora dela: brutos em `$REVIEW=/tmp/claude-0/-home-user-Master/03e70268-f9f2-547e-aaec-9977ec40a83b/scratchpad/review/`, testes em `tests/site-tdah/`.
- Todo texto voltado ao visitante vem **ao pé da letra** das seções 9, 10 e 11 do spec. Nada parafraseado.
- Zero travessões (`—`, `–`) e zero palavras de estoque (alavancar, robusto, empoderar, destravar, acionável, orientado a dados, soluções, sinergia, escalável, testamento, panorama, mergulhar, elevar) em `site-tdah/`.
- Fontes: Lexend Exa 400 e 500 (display, caixa normal), Atkinson Hyperlegible Next 400 e 500 (texto), Atkinson Hyperlegible Mono 400 e 500 (rótulos), pelo Google Fonts com `preconnect`.
- Tokens iniciais do spec §7 (`--canvas:#EEF1F6` … `--flake-blue:#2566A8`); valores finais só depois do gate do vídeo (Task 4).
- Os cinco portões do hero estático, idênticos no CSS e no JS, caractere por caractere: `(max-width: 720px)`, `(orientation: portrait) and (max-width: 1024px)`, `(orientation: portrait) and (pointer: coarse)`, `(orientation: landscape) and (pointer: coarse) and (max-height: 560px)`, `(prefers-reduced-motion: reduce)`.
- Hero com 400vh; faixas `[0,0.22]`, `[0.26,0.48]`, `[0.52,0.74]`, `[0.78,1]`.
- CRM: `POST https://uotxnchfvrgpxwimmefd.supabase.co/rest/v1/rpc/rumeyart_novo_pedido` com os cabeçalhos e a chave pública de `site/novo.js:457-458`. Sem migração, sem tocar em `site/` nem em `/crm/` antes da Task 12.
- WhatsApp de apoio: `5511990234473`.
- Prompts de geração em inglês, sempre com "No text, no logos, no lettering anywhere."
- Nenhum crédito gasto sem o preço dito ao Caio antes. A imagem calma (12 créditos) já está aprovada; qualquer outro gasto pede confirmação.
- Testes nunca mandam pedido real: o harness intercepta `**/rest/v1/rpc/**` por padrão. O único pedido real é o "TESTE Rumëyart" da Task 10.
- Commits no branch `claude/rumeyarte-criacao-site-q2qe4c`; tentar `git push -u origin claude/rumeyarte-criacao-site-q2qe4c` a cada commit. Um 403 é falta de acesso do app do Claude no GitHub, não erro do trabalho: segue sem push.

## Review Focus

1. **WhatsApp em qualquer formato** (`+55 (11) 99023-4473`, `11990234473`, com espaços e traços, 10 ou 11 dígitos, já com 55 na frente): valida por dígitos e o link `wa.me` nunca duplica o 55. Teste na Task 5.
2. **Clique duplo ou impaciente em "Enviar minha rotina"**: sai uma única requisição; resposta `pedido_repetido` mostra a mensagem de já enviado. Teste na Task 5.
3. **CRM fora do ar ou rede bloqueada** (inclusive a prévia do claude.ai, que pode barrar a chamada): estado de erro com botão de WhatsApp levando o texto digitado. Teste na Task 5.
4. **Janela redimensionada ou aparelho girado atravessando o portão de 720px** no meio da visita: o topo troca de modo sem ficar em branco. Teste na Task 9.
5. **Quem usa só teclado ou leitor de tela**: link de pular, foco que acompanha os passos do formulário, interação de segurar com Espaço. Testes nas Tasks 1, 5 e 8.

---

## File Structure

| Arquivo | Responsabilidade |
|---|---|
| `site-tdah/index.html` | Todo o texto, marcos semânticos, SVGs inline, meta e og tags |
| `site-tdah/assets/css/site.css` | Tokens, tipografia, layout das seções, entradas, portões do hero, movimento reduzido |
| `site-tdah/assets/js/core.js` | `window.RY`: utilitários e o registro de "fixar estado final" |
| `site-tdah/assets/js/motion.js` | Entradas por IntersectionObserver, letras que assentam, trilhas, pausa fora da tela e em aba escondida |
| `site-tdah/assets/js/hold.js` | O momento "Segure para assentar" |
| `site-tdah/assets/js/form.js` | Formulário de 3 passos e envio ao CRM |
| `site-tdah/assets/js/hero.js` | Motor do scrub: Blob, interpolação, seeks travados, faixas, portões vivos |
| `site-tdah/assets/img/` | `rumeyart-marca.png`, `rumeyart-marca-clara.png`, `marca-contorno.svg` |
| `site-tdah/assets/hero-scrub.mp4`, `hero-poster.jpg`, `hero-ending.jpg` | Mídia processada (Task 4) |
| `tests/site-tdah/_harness.js` | Servidor estático sem Range e abertura de página com interceptação |
| `tests/site-tdah/*.test.js` | Um arquivo de teste por task |
| `tests/site-tdah/audit/flick.js`, `audit/contrast.py` | Teste de flick e auditoria do pior quadro (Task 10) |

Interface compartilhada (`core.js`, carregado primeiro):

```js
window.RY = {
  GATES: [/* as cinco strings exatas */],
  rm: matchMedia('(prefers-reduced-motion: reduce)'),
  clamp(v, lo, hi) -> number,
  smoothstep(p, e0, e1) -> number,
  rng(seed) -> () => number,                  // LCG da skill
  splitChars(el, seed, opts) -> HTMLElement[],   // envolve frase visualmente oculta + cópia aria-hidden de .w/.c com --th --jx --jy --jr
  registerPin({pin: () => void, unpin: () => void}) -> void,
  pinAll() -> void, unpinAll() -> void        // chamados na virada do movimento reduzido
};
```

---

### Task 1: Harness de testes e a página completa sem movimento

**Files:**
- Create: `tests/site-tdah/_harness.js`, `tests/site-tdah/shell.test.js`
- Create: `site-tdah/index.html`, `site-tdah/assets/css/site.css`, `site-tdah/assets/js/core.js`
- Create: `site-tdah/assets/img/rumeyart-marca.png`, `site-tdah/assets/img/rumeyart-marca-clara.png` (cópias de `site/img/`)

**Interfaces:**
- Produces: `ROOT = process.env.ROOT || 'site-tdah'` (pasta servida, relativa à raiz do repositório; a Task 12 roda a suíte com `ROOT=site`); `startServer(root: string) -> Promise<{url: string, close(): Promise<void>}>` (sem Range: ignora o cabeçalho `Range` e responde 200 com o arquivo inteiro; MIME para html, css, js, svg, png, jpg, mp4); `openPage({viewport, isMobile, hasTouch, reducedMotion, blockVideo, crm}) -> Promise<{browser, page, requests: string[], consoleErrors: string[]}>`, onde `crm` é `{status, body, delayMs}` (padrão `{status: 200, body: '777'}`) ou `'real'`; `window.RY` como acima.
- Produces (marcação usada por todas as tasks): seções `#hero`, `#familiar`, `#jeito`, `#assente`, `#cria`, `#como`, `#perguntas`, `#contar`; `main#main[tabindex="-1"]`; títulos de seção com a classe `.settle`; blocos de entrada com `.reveal` e filhos `.part`.

- [ ] **Step 1: Escrever `shell.test.js` (falha)**

Testes, todos em 1280×800 e em 375×812:
- `copia ao pé da letra`: cada linha visível das seções 9, 10 e 11.1 a 11.8 do spec (copiadas numa constante `REQUIRED_COPY`) aparece em `document.body.textContent` ou, para mensagens do formulário, em `assets/js/form.js` (esse grupo só passa depois da Task 5 e fica marcado com `{ todo: 'Task 5' }` até lá).
- `marcos`: existem `nav`, `main#main`, `footer`, um link `a[href="#main"]` como primeiro elemento focável, um único `h1`.
- `sem rolagem lateral`: `document.documentElement.scrollWidth <= innerWidth` nas duas larguras, inclusive depois de `location.hash = '#perguntas'`.
- `gate de texto`: lê `site-tdah/index.html` e `site-tdah/assets/**/*.{js,css}` e espera zero ocorrências de `/[—–]/` e de cada palavra de estoque das Global Constraints (sem diferenciar maiúsculas).
- `og pronto para publicar`: o HTML contém `<!-- DEPLOY STEP -->` logo antes de `og:url` e `og:image`.
- `console limpo`: `consoleErrors` vazio.

- [ ] **Step 2: Rodar e ver falhar**

Run: `node --test tests/site-tdah/shell.test.js`
Expected: FAIL (`site-tdah/index.html` não existe).

- [ ] **Step 3: Escrever `_harness.js`, `core.js` e a página**

`index.html`: `<title>Rumëyart Criação · Ferramentas que assentam a sua rotina</title>`, meta description com a linha do bloco estático, `theme-color` `#EEF1F6`, og tags com o marcador, scripts `core.js`, `motion.js`, `hold.js`, `form.js`, `hero.js` com `defer` (os quatro últimos podem ser arquivos vazios até a sua task). O hero entra já com a estrutura final da Task 9 (`#hero > .stage` com `.poster`, `video#hero-video[preload="none"][muted][playsinline][aria-hidden="true"][tabindex="-1"]`, `.scrim`, quatro `.band[data-a][data-b][data-entry]` e `.hero-static`), mas por enquanto o CSS mostra só `.hero-static` sobre `--canvas`. Seções 11.1 a 11.8 com o esqueleto descrito em cada uma; duas vizinhas nunca com o mesmo esqueleto. `html, body { overflow-x: hidden; overflow-x: clip }`. `:focus-visible` no `--accent`; alvos de 44px sob `(pointer: coarse)` como na skill.

- [ ] **Step 4: Rodar e ver passar**

Run: `node --test tests/site-tdah/shell.test.js`
Expected: PASS (com o grupo do formulário em todo).

- [ ] **Step 5: Commit**

```bash
git add tests/site-tdah site-tdah
git commit -m "Site Assentar: harness de testes e página completa sem movimento"
```

---

### Task 2: Imagem final calma do topo (GATE do Caio)

Sem código. Cada passo tem um resultado conferível.

- [ ] **Step 1:** `find_workflows` (meta: quadro inicial de um vídeo de site, mídia `image`), ler o workflow escolhido com `get_workflow`, depois `get_model_params` de `image/nano-banana-2`. Anotar os nomes exatos dos parâmetros de proporção e resolução.
- [ ] **Step 2:** `estimate_generation` com 16:9 e resolução 2K. Esperado: 12 créditos com saldo de 38. Se o preço diferir, avisar o Caio antes de gerar.
- [ ] **Step 3:** Gerar com este prompt, sem reescrita automática (`agentic_prompting` desligado):

```
Macro photograph inside perfectly clear, cool water, the scene filling the frame edge to edge.
Soft diffuse daylight from above, gentle caustic light ripples drifting across a pale blue-grey
depth. In the lower third, countless fine flakes have settled into calm, soft layered bands of
burnt orange, muted plum and deep cobalt blue, with a few tiny violet glints, their surface
lightly uneven like fresh sediment. The upper two thirds are clear, luminous, quiet water with
two or three suspended specks, the depth receding into soft pale haze, calmest on the left side.
Palette: cool white water, pale steel blue, burnt orange, plum, cobalt, a whisper of violet.
Calm, still, arrived. Cinematic, photorealistic, 16:9. No vessel walls, no glass edges.
No text, no logos, no lettering anywhere.
```

- [ ] **Step 4:** `check_job` até `completed`; baixar o PNG para `$REVIEW/final-calmo-v1.png`.
- [ ] **Step 5: Inspecionar** (abrir a imagem): sem texto, marca ou bordas de vidro; dois terços de cima calmos e claros; faixa assentada no terço de baixo; as três cores do símbolo presentes; nada de bege, terracota ou âmbar dominando. Simular o cabeçalho por cima numa janela larga e numa baixa (recorte 16:10 e 21:9).
- [ ] **Step 6: GATE.** `SendUserFile` da imagem com a crítica honesta em uma linha e o custo de refazer (12 créditos, sobram 26). `AskUserQuestion`: "Aprovar esta imagem" (Recomendado se passou na inspeção) ou "Refazer". Se refizer, o feedback do Caio vira ajuste no prompt; repetir os passos 3 a 6.

Resultado: URL permanente do Creative Claw da imagem aprovada, anotada para a Task 3.

---

### Task 3: Vídeo do topo (escolha do modelo e GATE do Caio)

- [ ] **Step 1:** `get_model_params` de `video/gemini-omni-flash`, `video/minimax-h3-max-turbo` e `video/minimax-h3-max`. `estimate_generation` da mesma tomada (imagem para vídeo, 6 s, 16:9, 1080p onde existir, imagem aprovada como `image_url`) nos três. Anotar preço, preço de primeiro vídeo e saldo.
- [ ] **Step 2:** `AskUserQuestion` com os três modelos, preço real de cada um, uma linha do que o preço compra e o saldo. Recomendar um. Se nenhum couber no saldo, a pergunta inclui "Comprar créditos" e "Seguir só com o topo parado".
- [ ] **Step 3:** `generate_video` com o modelo escolhido e este prompt. No modo Review aparece um cartão de aprovação: avisar o Caio que é 1 cartão e parar até ele apertar Gerar.

```
One continuous shot, no cuts. Starting from this calm frame, a slow, gentle current rises from
below and lifts the settled flakes off the bottom: burnt orange, plum and cobalt flakes swirl
upward and outward through the clear water, filling the center and the right of the frame in a
soft spiralling cloud, while the camera rises slowly and steadily upward. The flakes stay alive
throughout: tumbling, glinting, catching the light. The scene stays alive: caustic light ripples
shift, a few tiny bubbles drift. The left third stays calmer, receding into soft pale depth.
The shot ends with the flakes in full, lively swirl across the frame. No text or lettering anywhere.
```

- [ ] **Step 4:** `check_job` até `completed`; baixar para `$REVIEW/subida-v1.mp4`; inverter para `$REVIEW/assentar-v1.mp4` com `ffmpeg -i subida-v1.mp4 -vf reverse -an -c:v libx264 -crf 16 -pix_fmt yuv420p assentar-v1.mp4`.
- [ ] **Step 5: Inspecionar:** quadros em 0 s, 3 s e no fim de `assentar-v1.mp4` (`receitas-ffmpeg.md`, extração para inspeção); curva de movimento com `tblend` (mesmo arquivo de receitas) e a cauda precisa voltar perto do nível inicial; o último quadro precisa bater com a imagem aprovada; a turbulência invertida precisa parecer física (flocos caindo, nunca "sugados").
- [ ] **Step 6: GATE.** `SendUserFile` de `assentar-v1.mp4` com a crítica honesta e o preço de refazer no modelo escolhido. `AskUserQuestion`: "Aprovar o vídeo" ou "Refazer" (com o feedback dele). Recuos já decididos no spec §8: se a inversão parecer estranha, gerar no sentido normal a partir da mesma imagem, pedindo o assentamento; três vídeos reprovados mudam o plano para topo parado em todos os aparelhos (pular a Task 9 e seguir).

---

### Task 4: Processar a mídia e fechar a paleta

**Files:**
- Create: `site-tdah/assets/hero-scrub.mp4`, `site-tdah/assets/hero-poster.jpg`, `site-tdah/assets/hero-ending.jpg`
- Modify: `site-tdah/assets/css/site.css` (tokens finais)
- Test: `tests/site-tdah/media.test.js`

**Interfaces:**
- Produces: os três arquivos acima nos caminhos exatos, mais `VIDEO_BYTES` (tamanho em bytes de `hero-scrub.mp4`) para a Task 9.

- [ ] **Step 1: Escrever `media.test.js` (falha)**

Na página: em 375×812, o `background-image` computado de `.hero-static` contém `hero-ending.jpg`; em 1280×800, o de `#contar` contém `hero-ending.jpg` e nenhuma requisição a `hero-ending.jpg` acontece antes de rolar perto de `#contar` (o fundo entra por uma classe ligada por IntersectionObserver). Com `ffprobe`: `hero-scrub.mp4` sem fluxo de áudio; duração entre 4 e 7 s; nenhum intervalo entre keyframes acima de 8 quadros (`ffprobe -select_streams v -skip_frame nokey -show_entries frame=pts_time`, comparado com a taxa de quadros); tamanho entre 2 e 9 MB. `hero-poster.jpg` e `hero-ending.jpg` existem com largura de 1920.

- [ ] **Step 2:** Run `node --test tests/site-tdah/media.test.js`. Expected: FAIL.
- [ ] **Step 3: Encode** a partir de `$REVIEW/assentar-vN.mp4` aprovado: o encode de scrub de `receitas-ffmpeg.md` com `-crf 20` como partida (partículas toleram até 24; conferir os quadros calmos de água por degraus de cor, fazendo scrub e não pausando). Pôster: primeiro quadro do encode, `scale=1920:-2`. Final: a imagem aprovada da Task 2 em 2K, `scale=1920:-2 -q:v 2` (mais limpa que um quadro do vídeo).
- [ ] **Step 4: Paleta final:** amostrar com Pillow a mediana da água no terço superior esquerdo do final e a mediana das três cores na faixa assentada. `--canvas` vira a cor da água puxada para claro (luminância pelo menos 0.85, nunca `#fff`); `--panel` um passo mais claro. Conferir 4.5:1 de `--text-primary` e `--text-secondary` sobre `--canvas` e 3:1 de `--accent` em bordas. Registrar os valores finais no topo do `site.css` num comentário. Ligar `hero-ending.jpg` como fundo de `.hero-static` (dentro das media queries dos cinco portões, para o computador com scrub nunca baixar) e de `#contar` (pela classe `.near` que o IntersectionObserver liga com `rootMargin: '600px'`), com o véu claro por cima para o painel do formulário.
- [ ] **Step 5:** Run `node --test tests/site-tdah/`. Expected: PASS em tudo que existe.
- [ ] **Step 6: Commit**

```bash
git add site-tdah/assets tests/site-tdah/media.test.js
git commit -m "Site Assentar: mídia do topo processada e paleta final"
```

---

### Task 5: Formulário "Conta como é o seu dia"

**Files:**
- Create: `site-tdah/assets/js/form.js`, `tests/site-tdah/form.test.js`
- Modify: `site-tdah/index.html` (marcação dos 3 passos em `#contar`), `site-tdah/assets/css/site.css`

**Interfaces:**
- Consumes: `openPage({crm})` da Task 1.
- Produces: `RY.form.mapPara(choice: 'Mim'|'Meu negócio'|'Os dois'|'') -> string` (`'Para mim (uso pessoal)'`, `'Para minha empresa'`, `'Para minha empresa'`, `''`); `RY.form.digits(whats: string) -> string` (só dígitos, sem o 55 inicial quando sobrarem 12 ou 13 dígitos); `RY.form.readOrigem(search: string, storage: Storage) -> object|null` (lê `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, guarda em `sessionStorage['ry_origem']` com `em` em ISO e devolve o guardado quando a URL não traz utm); `RY.form.buildPayload(state: {ideia, nome, whats, para, tipos: string[]}, origem) -> {p_nome, p_whatsapp, p_ideia, p_respostas}`; `RY.form.waLink(state) -> string` (`https://wa.me/5511990234473?text=` com nome e o texto do dia).

- [ ] **Step 1: Escrever `form.test.js` (falha)**

```js
// funções puras, via page.evaluate
mapPara('Os dois') === 'Para minha empresa'
digits('+55 (11) 99023-4473') === '11990234473'
digits('11 9 9023 4473') === '11990234473'
buildPayload({ideia:'Atendo pelo WhatsApp e esqueço de cobrar', nome:' Ana  Paula ', whats:'(11) 99999-0000', para:'Mim', tipos:['App','Sistema']}, null)
  // => p_nome 'Ana Paula', p_ideia o texto, p_respostas {para:'Para mim (uso pessoal)', tipo:'App, Sistema', whats:'(11) 99999-0000', pagina:'assentar'} e sem a chave origem
buildPayload({...}, {source:'ig', medium:'cpc', campaign:'tdah1', content:'', em:'...'}).p_respostas.origem.campaign === 'tdah1'
waLink({...}).startsWith('https://wa.me/5511990234473?text=')
```

Fluxo na página (CRM interceptado):
- `passo a passo`: "Continuar" com menos de 10 caracteres mostra "Escreve pelo menos uma frase." e não avança; com texto válido mostra "Passo 2 de 3" e o foco vai para o campo do nome; WhatsApp com menos de 10 dígitos mostra "Confere o número com DDD."
- `sucesso`: resposta `'777'` mostra "Recebido, Ana. Seu pedido é o nº 777. A gente te chama no WhatsApp para continuar." e o link "Quer adiantar? Abrir o WhatsApp".
- `clique duplo`: dois cliques rápidos em "Enviar minha rotina" geram exatamente 1 requisição interceptada.
- `repetido`: resposta 400 com corpo contendo `pedido_repetido` mostra "Sua rotina já tinha chegado para nós há instantes."
- `fora do ar`: rota abortada mostra "Não conseguimos registrar agora. Manda pelo WhatsApp que chega do mesmo jeito." e o botão "Enviar pelo WhatsApp" com `href` vindo de `waLink`.
- `teclado`: o formulário inteiro funciona só com Tab, digitação e Enter.

- [ ] **Step 2:** Run `node --test tests/site-tdah/form.test.js`. Expected: FAIL.
- [ ] **Step 3: Implementar `form.js`** com as funções acima e o fluxo: `maxlength="1200"` no texto do dia; envio com `fetch` e `AbortController` de 9000 ms, cabeçalhos `Content-Type`, `apikey` e `Authorization: Bearer` com a chave de `site/novo.js:458`; trava de envio enquanto há requisição no ar e assinatura do último corpo enviado (o mesmo padrão de `site/novo.js:459-478`). Os estados de sucesso, repetido e erro trocam o painel por uma região `aria-live="polite"` e levam o foco ao título do estado.
- [ ] **Step 4:** Run `node --test tests/site-tdah/form.test.js tests/site-tdah/shell.test.js` (tirar o `todo` do grupo do formulário). Expected: PASS.
- [ ] **Step 5: Commit**

```bash
git add site-tdah tests/site-tdah/form.test.js tests/site-tdah/shell.test.js
git commit -m "Site Assentar: formulário de 3 passos ligado ao CRM"
```

---

### Task 6: Desenhos em SVG, logo em contorno e ícone da aba

**Files:**
- Create: `site-tdah/assets/img/marca-contorno.svg`
- Modify: `site-tdah/index.html` (5 ícones em `#jeito`, 3 desenhos em `#cria`, favicon, rodapé)
- Test: `tests/site-tdah/svg.test.js`

**Interfaces:**
- Produces: ícones `svg.ico` com `viewBox="0 0 48 48"`; desenhos `svg.draw` com `viewBox="0 0 320 220"`; todos com `fill="none"`, `stroke="currentColor"`, `stroke-width="1.5"`, `stroke-linecap="round"`, `aria-hidden="true"`, e cada traço com `pathLength="1"` (a Task 7 desenha por `stroke-dashoffset`).

- [ ] **Step 1: Escrever `svg.test.js` (falha):** 5 `svg.ico` em `#jeito` e 3 `svg.draw` em `#cria`, todos com `aria-hidden="true"` e todo `path` com `pathLength="1"`; `link[rel="icon"][type="image/svg+xml"]` existe; `marca-contorno.svg` carrega com 200 e tem um `viewBox`.
- [ ] **Step 2:** Run `node --test tests/site-tdah/svg.test.js`. Expected: FAIL.
- [ ] **Step 3: Logo em contorno:** refazer o vetor a partir de `site/img/rumeyart-marca.png` com o mesmo método testado em 29/11 (alfa ampliado 4 vezes com LANCZOS, desfoque 1.2, limiar 110, `vtracer` em modo binário e spline), agora com `filter_speckle=16` para fechar os furos do pincel; acrescentar `viewBox="0 0 2800 892"` e trocar o preenchimento por `fill="none" stroke="currentColor"` com `vector-effect="non-scaling-stroke"`. Rodar `vtracer` com `python3 -I` fora da pasta do upload.
- [ ] **Step 4: Desenhos:** ícones dos princípios (1 uma tela com um único item; 2 um ícone de app na tela inicial com um ponto de aviso; 3 um sino com um único traço de som; 4 uma régua de tempo com o marcador "agora" perto do fim; 5 cinco quadrados convergindo para um), desenhos dos itens (Apps: celular com a lista "Hoje" de 3 linhas; Sistemas: painel com três colunas e um cartão em destaque; Documentos inteligentes: folha com campos se preenchendo a partir de uma linha pontilhada). Favicon: data URI com um losango de traço `#17203A` envolvendo um quadrado com degradê `#E0703A` → `#7A4466` → `#2566A8`.
- [ ] **Step 5:** Run `node --test tests/site-tdah/`. Expected: PASS.
- [ ] **Step 6: Commit**

```bash
git add site-tdah tests/site-tdah/svg.test.js
git commit -m "Site Assentar: ícones, desenhos, logo em contorno e favicon"
```

---

### Task 7: Sistema de movimento da página

**Files:**
- Create: `site-tdah/assets/js/motion.js`, `tests/site-tdah/motion.test.js`
- Modify: `site-tdah/assets/css/site.css`, `site-tdah/index.html` (trilhas entre seções, camada de ambiente, quadradinhos do rodapé)

**Interfaces:**
- Consumes: `RY.splitChars`, `RY.registerPin`, `RY.rm`, classes `.settle`, `.reveal`, `.part` da Task 1; `svg[pathLength]` da Task 6.
- Produces: classe `.in` nos `.reveal` que entraram; classe `.idle` quando a entrada termina (zera `transition-delay` com especificidade que vence os `:nth-child`); propriedade `--k` em cada `.settle` (0 a 1, reversível com o scroll); classe `.live` nas seções na tela; classe `body.paused` em aba escondida.

- [ ] **Step 1: Escrever `motion.test.js` (falha)**
- `entrada`: rolar até `#como` deixa os `.part` com opacidade 1 e o `.reveal` com `.in`; depois da entrada, o segundo e o terceiro item têm `transition-delay` computado `0s`.
- `letras que assentam`: o título de `#familiar` tem `--k` 0 abaixo da tela, 1 quando chega a 40% da altura da janela, e volta a 0 ao rolar de volta.
- `trilhas`: o `stroke-dashoffset` de uma trilha diminui conforme o scroll avança.
- `aba escondida`: disparar `visibilitychange` com `document.hidden` simulado liga `body.paused`.
- `movimento reduzido ao vivo`: com a página aberta, `emulateMedia({reducedMotion: 'reduce'})` fixa tudo no estado final (`--k` 1, trilhas com offset 0, `.reveal` visíveis); `emulateMedia({reducedMotion: 'no-preference'})` devolve o controle ao scroll (`--k` volta a acompanhar a posição).
- [ ] **Step 2:** Run `node --test tests/site-tdah/motion.test.js`. Expected: FAIL.
- [ ] **Step 3: Implementar `motion.js` e o CSS:** entradas só com `transform` e `opacity`, escalonamento de 90 ms, duas curvas de easing como tokens (`--ease-out: cubic-bezier(.22,1,.36,1)`, `--ease-inout: cubic-bezier(.65,0,.35,1)`); assinatura com `--k = clamp((0.9·innerHeight − top) / (0.5·innerHeight), 0, 1)`, caracteres caindo de `-0.6em` acima em cinza `--line` até o lugar em `--text-primary`, gravado por delta de 0.008; trilhas com `stroke-dashoffset = 1 − progresso`; ambiente fixo só em CSS (12 flocos de 3 a 5 px nas cores do símbolo com opacidade de 0.06 a 0.12, descendo em ciclos de 60 a 90 s com atrasos negativos); um elemento vivo por seção restrito a `.live` (os de 11.1 e 11.8 vêm do spec; nas outras seções é escolha de quem constrói, sempre em nível de sussurro, ciclo de 4 s ou mais); `body.paused *, body.paused *::before, body.paused *::after { animation-play-state: paused !important }`; bloco de movimento reduzido completo como em `pipeline-scrub.md`. Registrar `pin`/`unpin` no `RY.registerPin`.
- [ ] **Step 4:** Run `node --test tests/site-tdah/`. Expected: PASS.
- [ ] **Step 5: Commit**

```bash
git add site-tdah tests/site-tdah/motion.test.js
git commit -m "Site Assentar: movimento da página, letras que assentam e trilhas"
```

---

### Task 8: "Segure para assentar"

**Files:**
- Create: `site-tdah/assets/js/hold.js`, `tests/site-tdah/hold.test.js`
- Modify: `site-tdah/index.html` (`#assente`), `site-tdah/assets/css/site.css`

**Interfaces:**
- Consumes: `RY.registerPin`, `RY.rm`.
- Produces: `#assente .hold-btn` (botão real, `aria-describedby` com a instrução); `#assente` ganha o atributo `data-progress` (0 a 1, duas casas) e a classe `.done` ao completar.

- [ ] **Step 1: Escrever `hold.test.js` (falha)**
- `segurar completa`: `mouse.down` no botão, esperar 2000 ms, `mouse.up`: `#assente` tem `.done` e mostra "Hoje · 3 coisas", "Responder a Ana", "Enviar a proposta", "Buscar as crianças às 17h" e a legenda "Uma ferramenta feita para você abre assim: só o que é de hoje."
- `soltar cedo desce suave`: segurar 600 ms e soltar; 150 ms depois `data-progress` é menor que no momento de soltar e maior que 0.
- `teclado`: foco no botão, `keyboard.down('Space')` por 2000 ms, `keyboard.up('Space')`: `.done`.
- `movimento reduzido`: carregar com `reducedMotion: 'reduce'`: `.done` já no carregamento e o botão escondido.
- [ ] **Step 2:** Run `node --test tests/site-tdah/hold.test.js`. Expected: FAIL.
- [ ] **Step 3: Implementar `hold.js`:** canvas dentro da moldura de celular com 140 flocos nas três cores do símbolo; progresso sobe à taxa de 1/1.6 s enquanto segura e desce à taxa de 1/0.9 s ao soltar, com easing; velocidade dos flocos interpolada de "girando" a "assentados" pelo progresso; loop rAF só enquanto o progresso muda ou a seção está `.live`; completar acende o cartão "Hoje" e depois a legenda, em sequência.
- [ ] **Step 4:** Run `node --test tests/site-tdah/`. Expected: PASS.
- [ ] **Step 5: Commit**

```bash
git add site-tdah tests/site-tdah/hold.test.js
git commit -m "Site Assentar: momento interativo Segure para assentar"
```

---

### Task 9: Motor do scrub no topo

**Files:**
- Create: `site-tdah/assets/js/hero.js`, `tests/site-tdah/hero.test.js`
- Modify: `site-tdah/assets/css/site.css`, `site-tdah/index.html` (faixas com as entradas)

**Interfaces:**
- Consumes: `RY.GATES`, `RY.splitChars`, `RY.smoothstep`, `RY.clamp`, `RY.registerPin`; `VIDEO_BYTES` da Task 4; marcação do hero da Task 1.
- Produces: `RY.hero.progress() -> number` (0 a 1) e `RY.hero.scrubOn() -> boolean`; classes `.video-ready` e `.video-failed` em `.stage`; `--k` e opacidade em cada `.band`.

- [ ] **Step 1: Escrever `hero.test.js` (falha)**
- `desktop liga o scrub`: 1280×800: `scrubOn()` true; uma requisição a `hero-scrub.mp4` e uma a `hero-poster.jpg`; depois de `canplay`, `video.src` começa com `blob:`.
- `celular não baixa o vídeo`: 375×812 com `isMobile` e `hasTouch`: nenhuma requisição a `hero-scrub.mp4` nem a `hero-poster.jpg`; `.hero-static` visível com "Ferramentas que assentam a sua rotina.".
- `tablet de pé e celular deitado`: 820×1180 com toque e 844×390 com toque: `scrubOn()` false.
- `movimento reduzido`: 1280×800 com `reducedMotion: 'reduce'`: nenhuma requisição ao vídeo.
- `atravessar o portão`: 1280×800, depois 375×812, depois 1280×800 na mesma página: `scrubOn()` segue false e depois true, e na volta `.band` da posição atual tem opacidade maior que 0 (nunca topo em branco).
- `faixas`: com o scroll em 0.11 do hero, a faixa 1 está com opacidade 1; em 0.37, a faixa 2; em 0.63, a faixa 3; em 1.0, a faixa 4 com os dois botões visíveis. Rolar de volta para 0.37 desmonta a faixa 4 (`--k` dela 0).
- `faixa 1 abre montada`: no scroll 0, 1500 ms depois de carregar, `--k` da faixa 1 é 1.
- `sem vídeo`: `blockVideo: true`: `.stage` ganha `.video-failed`, todas as faixas e seções continuam legíveis e o console fica limpo.
- `servidor sem Range`: o vídeo é buscado pelo harness (que nunca responde 206) e mesmo assim `video.currentTime` acompanha o scroll (em 0.5 do hero fica entre 40% e 60% da duração).
- [ ] **Step 2:** Run `node --test tests/site-tdah/hero.test.js`. Expected: FAIL.
- [ ] **Step 3: Implementar `hero.js`** exatamente no padrão de `pipeline-scrub.md`: Blob transmitido com anel e watchdog de 20 s se `VIDEO_BYTES` passar de 8 MB, senão a forma simples; pôster definido por JS só dentro de `initHeroOnce()`; `tick` com `k = 0.16` normalizado por `Math.pow` e repouso abaixo de 0.0005; `requestSeek` travado com o reset no `error`; `heroOnScreen` por IntersectionObserver; faixas com `f = Math.min(0.02, (b − a) / 3)`, faixa 1 sem rampa de entrada e com `k = max(scrollK, loadK)`, faixa 4 sem rampa de saída; entradas por `data-entry`: `scatter` (faixa 1), `drift` (faixa 2), `blur` (faixa 3), `rise` (faixa 4, título, depois linha em `--ks`, depois botões em `--kb`); portões vivos com `MQLS` e `applyHeroMode()`; virada do movimento reduzido chama `RY.pinAll()` e, na volta, `applyHeroMode()` mais `RY.unpinAll()`.
- [ ] **Step 4: Legibilidade em versão clara** (desvio do spec §8): véu base global `radial-gradient` com `rgba(238,241,245,0)` a 35% e `rgba(238,241,245,.55)` nas bordas; véu por faixa no `::before` com pico de alfa entre 0.55 e 0.70 em `rgba(238,241,245,α)`, morrendo aos 76%; `--tshadow: 0 1px 2px rgba(238,241,245,.95), 0 3px 12px rgba(238,241,245,.8), 0 10px 44px rgba(238,241,245,.75)`, desligada nos botões; chip claro `rgba(248,249,252,.6)` com `backdrop-filter: blur(10px)`. Os picos exatos são calibrados na Task 10.
- [ ] **Step 5:** Run `node --test tests/site-tdah/`. Expected: PASS.
- [ ] **Step 6: Commit**

```bash
git add site-tdah tests/site-tdah/hero.test.js
git commit -m "Site Assentar: vídeo do topo controlado pelo scroll"
```

---

### Task 10: Autoteste completo da skill e o pedido TESTE real

**Files:**
- Create: `tests/site-tdah/audit/flick.js`, `tests/site-tdah/audit/contrast.py`
- Modify: o que o autoteste mandar consertar

- [ ] **Step 1: Teste de flick** (`flick.js`, a bancada de `pipeline-scrub.md` rodada pelo Playwright em 1280×800): rodadas de 120 px × 12, 240 px × 8 e 360 px × 6, sempre do topo. Passa quando cada faixa fica com opacidade 1 em pelo menos 5 passos seguidos de 120 px e chega a 1 pelo menos uma vez na rodada de 360 px. Se uma faixa falhar, mexer nos intervalos `data-a`/`data-b` (nunca encolher rampas) e atualizar a tabela do spec §9.
- [ ] **Step 2: Auditoria do pior quadro** (`contrast.py`, Pillow, `python3 -I`): para cada faixa, 4 quadros pelo trecho dela tirados do `hero-scrub.mp4` com ffmpeg em `$REVIEW/audit/`; caixa do texto em pixels medida na página real; véu claro aplicado no pico; para texto escuro o pior pixel é o **mais escuro** sob a caixa. Assinatura: `audit(frame_path, box, veil_alpha, veil_rgb=(238,241,245), text_rgb) -> float`. Passa com 3.5 ou mais em todas as faixas; reprovada, aumentar o pico do véu daquela faixa e auditar de novo.
- [ ] **Step 3: Checklist de 12 itens de `pipeline-scrub.md`:** capturas com `deviceScaleFactor` 1 em 1280×800, 1440×900, 375×812 e 375×667 salvas em `$REVIEW/shots/`; os rabos de g, y e p nos textos com máscara; o passe de olhos frescos. Anotar cada coisa encontrada e consertada.
- [ ] **Step 4: Gate de texto:** `grep -nE "—|–" site-tdah -r` e `grep -niE "alavanc|robust|empoder|destrav|acionáve|orientado a dados|soluç|sinergia|escaláve|testamento|panorama|mergulh|elevar" site-tdah -r` precisam voltar vazios; depois a varredura por sinais de IA da Fase 9 da skill, preservando os dispositivos de marca listados no spec §17.
- [ ] **Step 5: Pedido TESTE real** (autorizado pelo Caio): `curl -sS -o /dev/null -w "%{http_code}" https://uotxnchfvrgpxwimmefd.supabase.co/rest/v1/` precisa responder (qualquer código HTTP). Se a rede recusar o host, propor com `update_environment` a inclusão de `uotxnchfvrgpxwimmefd.supabase.co` no ambiente `rumeyart-master` antes de seguir. Com `openPage({crm: 'real'})`, preencher "Atendo clientes pelo WhatsApp e testo o site novo da Rumëyart.", nome "TESTE Rumëyart" e WhatsApp "(11) 90000-0000", enviar uma vez e anotar o número do pedido devolvido. Avisar o Caio do número, pedir que confirme o aviso no celular e arquive o cliente "TESTE Rumëyart" no CRM.
- [ ] **Step 6:** Run `node --test tests/site-tdah/`. Expected: PASS.
- [ ] **Step 7: Commit**

```bash
git add site-tdah tests/site-tdah docs/superpowers/specs/2026-11-29-site-tdah-assentar-design.md
git commit -m "Site Assentar: autoteste completo, flick, contraste e gate de texto"
```

---

### Task 11: Prévia para o Caio e rodadas de ajuste

- [ ] **Step 1:** Carregar a skill `artifact-design`. Publicar com o Artifact tool: `file_path` `site-tdah/index.html`, `files` com cada arquivo de `site-tdah/assets/` no mesmo caminho relativo, `icon` "wave", descrição de uma frase. O vídeo precisa ter no máximo 15 MB.
- [ ] **Step 2:** Abrir o link publicado com o Playwright em 1280×800 e 375×812 e confirmar: vídeo de scroll no computador, topo parado no celular, console sem erro. Se a prévia barrar a chamada ao CRM, o formulário cai no estado de WhatsApp: dizer isso ao Caio em uma linha.
- [ ] **Step 3:** Entregar o link como convite: dizer qual caminho ele vê em cada aparelho, pedir que olhe o site inteiro e diga com as palavras dele o que mudar. Rodadas na ordem estrutura, depois acabamento, depois movimento; cada rodada volta a rodar `node --test tests/site-tdah/` e o gate de texto antes de republicar no mesmo `file_path`.
- [ ] **Step 4: Commit** de cada rodada com uma mensagem que diga o que mudou.

---

### Task 12: Colocar no ar (só quando o Caio pedir)

- [ ] **Step 1:** `AskUserQuestion` confirmando a troca da home e o endereço do site no ar.
- [ ] **Step 2:** `git mv site/index.html site/index-v2.html` e marcar `index-v2.html` com `<meta name="robots" content="noindex">`, como o `index-antigo.html`. Copiar `site-tdah/index.html` para `site/index.html` e `site-tdah/assets/` para `site/assets/`, conferindo antes que nenhum nome colide com arquivos de `site/`. Ajustar `og:url` e `og:image` no `<!-- DEPLOY STEP -->` com a ferramenta de edição, nunca com `sed`.
- [ ] **Step 3:** Rodar a suíte contra `site/` (`ROOT=site node --test tests/site-tdah/`) e confirmar que `/crm/` continua abrindo.
- [ ] **Step 4:** Commit e push no branch; o Caio decide o merge para `main`, que a Cloudflare publica sozinha.
- [ ] **Step 5:** Verificação no ar e recibos de velocidade do Passo 4 e do Passo 5 de `publicacao.md` (adaptados ao endereço da Cloudflare): `curl -sSI` da página e do vídeo, tempo e peso medidos, apresentados ao Caio. Pedir o teste no computador e no celular dele, na rede real. Avisar em uma linha que a próxima mudança está a uma frase de distância.
