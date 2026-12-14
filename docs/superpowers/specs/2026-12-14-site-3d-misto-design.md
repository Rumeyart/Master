# Site Rumëyart em 3D (opção Misto): design curto

Data: 14/12/2026. Pedido do Caio: "deixe o site todo 3d com animações sofisticadas e sutis".
Aprovado pelo Caio ao escolher a opção "Misto" na pergunta clicável (fundo de estrelas em 3D de verdade, leve,
e o resto com a profundidade da opção "Profundidade").

## Intenção e porquê
O site escuro minimalista (versão viva na prévia, 1797270008-5267) é todo plano. O Caio quer que ele pareça
mais caprichado e vivo logo de cara, sem perder a calma e a clareza escolhidas no começo do projeto.

## Metas
- Fundo: campo de estrelas em 3D de verdade (WebGL puro, sem biblioteca). A câmera avança devagar pelas
  estrelas conforme a rolagem, com leve paralaxe do mouse. O giro lento do céu (1 volta a cada 6 min,
  pedido anterior do Caio) continua. A foto do céu fica atrás, mais apagada, como camada distante.
- Folhas do fundo giram devagar no espaço (CSS 3D), com a luz mudando de lado.
- Topo: o vídeo afunda de leve e o texto sobe um pouco mais rápido ao rolar (paralaxe em profundidade).
- Trilha: as 5 bolinhas viram moedas com espessura; a escolhida gira e vem para a frente.
- Card: entra subindo do fundo; ao trocar de etapa vira como página (para a frente ou para trás conforme a
  direção); inclina de 2 a 4 graus seguindo o mouse ou o dedo, com um brilho que acompanha.
- Itens de dentro do card (ícones, passos, afirmações) sobem do fundo em sequência curta.
- Convite: a órbita fica deitada em perspectiva; no computador ela vira um anel em volta do card e o astro
  passa na frente e atrás dele.
- Seções aparecem subindo do fundo ao entrar na tela.

## Não metas e anti metas
- Nada de biblioteca 3D pesada (three.js etc.), nada de losango da marca em 3D (ficou na opção descartada).
- Falha se: o texto ficar borrado ou difícil de ler, o celular travar, algo piscar, o conteúdo sumir sem JS,
  ou quem pede menos movimento ver algo se mexendo.
- Não mudar textos, ordem da trilha nem links (WhatsApp direto no topo e no rodapé fica como está).

## Restrições
- HTML, CSS e JS clássico com `defer`, sem build, namespace `window.RY`.
- `prefers-reduced-motion`: sem WebGL animado, sem inclinação, sem giros; a foto do céu fica parada (como hoje).
- Sem WebGL disponível: fica a foto do céu, como hoje.
- WebGL: pausa com a aba escondida, resolução limitada (DPR até 1,5), menos estrelas no celular.
- Português BR, sem travessões, sem as palavras proibidas da skill.

## Abordagens consideradas
1. Profundidade: só CSS 3D. Mais leve, mas o fundo continua sendo uma foto.
2. Cena 3D de verdade: motor 3D (~600 KB), câmera atravessando estrelas e losango em vidro. Mais pesado no celular.
3. Misto (escolhida pelo Caio): fundo de estrelas em WebGL puro de poucos KB, e o resto da página em CSS 3D.

## Decisões de quem constrói (calls meus)
- Estrelas em WebGL puro, um único `drawArrays(POINTS)`, ~1600 estrelas no computador e ~800 no celular,
  cores da paleta (branco, azul, lilás, um pouco de laranja), brilho piscando bem de leve.
- Novo arquivo `assets/js/profundidade.js` para inclinação do card, paralaxe do topo, entrada das seções e anel do
  convite; novo `assets/js/estrelas.js` para o WebGL. CSS 3D em `minimal.css`.
- No celular o anel do convite volta a ser a órbita dentro do card, deitada em perspectiva (o anel por fora
  cruzaria o texto numa tela estreita).
- O `site-tdah/` do GitHub passa a guardar esta versão escura (a clara fica no histórico do git), e os testes
  antigos de partes que saíram (formulário, Segure para assentar, destaque de palavras) dão lugar a testes da trilha
  e do 3D.
