# encaixou.ia: página de apresentação (spec curta)

Data: 15/12/2026. Pasta nova `site-encaixou/`, ao lado de `site-tdah/` (a versão Rumëyart fica intacta até o Caio decidir).

## Pedido

1. Aplicar três skills de design com licença aberta, lidas direto dos repositórios oficiais:
   Hallmark (MIT, Together AI), Unslop (CC BY 4.0, Damir Sokolovsky) e Hairline (MIT, Lucas Marques).
2. Trocar a marca de Rumëyart Criação para **encaixou.ia, gestão inteligente sob medida**.
   Manter a estrutura: topo em tela cheia, trilha de 5 etapas em botões que abrem cards, pouco texto, chamada final para o WhatsApp (mesmo número).

Respostas do Caio nas perguntas clicáveis: movimento só o que explica; topo com a figura do encaixe; logo desenhado em SVG agora.

## Direção (Unslop)

- Produto: sistemas de gestão modulares, com a marca do próprio cliente, para quem empreende (do autônomo a empresas com até 70 funcionários e até 20 pessoas usando ao mesmo tempo).
- Caráter: exato, calmo, sob medida.
- Mundo: a gestão do dia a dia vista como peças que se encaixam. Instrumento silencioso em azul-marinho.
- Momento: a figura de linhas finas do topo, em que a peça que faltava desce e encaixa quando o cursor chega perto.
- Assinatura: o encaixe. O E do logo é uma peça com nós ligados por linhas finas, e o braço do meio termina no pino que encaixa.

## Escolhas (Hallmark)

- Redesenho: restyle com troca de marca a pedido; estrutura mantida.
- Antes (página Rumëyart, sloplint com render): 86 FAIL, 42 REFLEX, 13 WARN.
- Gênero: modern-minimal. Tema: Vantage (fundo azul-escuro, Geologica, molduras finas com cantos marcados, sem sombra).
  Troca pedida: o acento limão vira turquesa; entra um azul de apoio e um laranja suave só em detalhe pequeno.
- Topo: postura "palco" (texto à esquerda, figura à direita). Navegação: marca e um link. Rodapé: uma linha.
- Movimento: só transform e opacity; uma entrada suave por página; o card vira para a frente ou para trás ao trocar de ponto da trilha; a figura reage ao cursor e faz uma demonstração única ao aparecer. Sem estrelas, folhas, órbita, parallax ou loops.
- Copy: título até 7 palavras, frase de apoio até 12, títulos de seção até 6, cerca de 450 palavras na página.
- Arquivos: cria `site-encaixou/*` e `tests/site-encaixou/*`; não apaga nada.

## Regras que valem para o código

- Toda cor e fonte em tokens no `:root`; espaçamento só pelos tokens `--space-*` (grade de 4px).
- `overflow-x: clip` em html e body; topo em `svh`/`dvh`; nada de `#000` ou `#fff` puros.
- `:focus-visible` instantâneo em tudo que é clicável, anel com 3:1; botões de 44 a 52px; rótulos de botão sem quebrar de 320 a 1920.
- Contraste 4.5:1 no texto e 3:1 em texto grande; sem eyebrow, sem setas coladas no texto, sem ponto do meio, sem travessão.
- Sem JS, todo o conteúdo aparece (os 5 cards em sequência); o que fica escondido em repouso fica sob `.js`.
- Movimento reduzido: tudo assenta no estado final.
- Nada de depoimentos, números de clientes ou preços fechados.

## Figura do encaixe (Hairline)

Base com uma grade 3 × 3 de módulos e uma vaga marcada com linha tracejada. A peça que faltava flutua acima da vaga.
Quando o cursor chega perto da vaga, ela desce numa mola e encaixa rente aos outros módulos; o traço claro passa para a peça.
A única marca clara é a própria peça, em laranja sinal, flutuando ou encaixada; o ponto da vaga fica em tom médio. Kernel do Hairline sem alteração (sha256 346b48bd…).
Validação com `validate.mjs` do repositório oficial.

## Segunda rodada (pedido do Caio, 15/12)

- A palavra "etapa" sai da página. Título da trilha: "Como otimizamos o seu negócio e a sua rotina". Botão do topo: "Como otimizamos o seu negócio".
- Textos dos cinco cards copiados palavra por palavra da prévia da Rumëyart Criação (a outra aba), com a marca trocada e sem setas.
  "Quanto custa?" junta a resposta dele com as duas partes do valor (implantação e mensalidade). A lista de módulos da primeira versão saiu.
- Cada card ganha uma figura Hairline que responde ao cursor ou ao toque: agenda (quem), app, painel e documentos (criamos),
  peças que se juntam numa base (para quem), escada de quatro passos (como funciona) e gaveta de perguntas (perguntas). Arquivo `cards.js`.
- Fundo de módulos (`fundo.js`): placas rasas atrás da página inteira, numa caixa fixa e recortada, sem cliques; as perto do cursor crescem
  e a mais próxima acende em azul. Parado em repouso, sem laço, desligado com movimento reduzido. Vai contra a regra de pouco movimento
  do Hallmark e do Unslop, e fica registrado como pedido do Caio.
- O texto passou de 450 palavras (aviso 58 do Hallmark) porque os cards são do Caio, palavra por palavra.

## Terceira rodada: identidade do ícone aprovado

- Logo: a página usa o próprio ícone aprovado pelo Caio, sem redesenho. A primeira tentativa (um E refeito em SVG) foi recusada por não ser fiel.
  O original fica guardado em `docs/superpowers/assets/icone-aprovado-original.png`. Dele saem, só tirando o fundo escuro (vira transparência,
  com as cores, os brilhos e as faíscas intactos): `encaixou-icone.png` (320 px, topo e rodapé), `favicon.png`, `apple-touch-icon.png`,
  `encaixou-logo.png` (ícone com o nome) e `encaixou-og.png` (1200 × 630, ligada em og:image com o domínio https://encaixou.ia.br).
  Um teste compara o ícone da página com o original sobre o fundo dele (diferença média abaixo de 4 em 255) e exige cantos transparentes.
  "encaixou" em branco gelo e ".ia" em ciano. Limite: o original tem 520 px; para impressão ou cartaz grande é preciso o arquivo em alta resolução ou vetorial.
- Croma (60, 30, 10): fundo #050914 e cards #0A1633; violeta #7C3AED e azul #2563EB na estrutura; branco gelo #EAF6FF no texto.
  Destaque inesquecível: laranja sinal #FF5A0A, só no botão do WhatsApp (texto escuro, 6,4:1), na palavra "peça" do título
  e na peça da figura do topo, que fica laranja flutuando e encaixada. Ciano #22D3EE no ".ia", no ponto aberto da trilha e no foco.
  Turquesa #2FF5D2 no traço claro das figuras dos cards. Violeta no módulo aceso do fundo e nos cantos das molduras.
  Névoa quente #FFD9A0 só nas faíscas do ícone.
- O degradê vive só no ícone (a imagem aprovada). Em CSS há um único gradiente: o foco de luz azul atrás da figura do topo, contido na caixa dela.
- Exceções registradas no carimbo do Hallmark: 38iii (palavra colorida no título, aceita como assinatura, uma vez, no h1)
  e o foco de luz. Pedido do Caio que contrariava a primeira mensagem (laranja só como faísca): valeu o complemento,
  que é posterior e pede o laranja no WhatsApp.

## Pendências conhecidas

- Domínio encaixou.ia.br: `og:url` e `og:image` já apontam para https://encaixou.ia.br (feito no deploy). Falta apenas ligar a hospedagem no Cloudflare.
- O ícone é raster (520 px de origem): para impressão, pedir ao Caio o arquivo em alta resolução ou vetorial.

## Créditos

- Hallmark: MIT, Copyright (c) 2026 Hallmark contributors.
- unslop by Damir Sokolovsky (@heydamir), CC BY 4.0.
- Hairline: MIT, Copyright (c) 2026 Lucas Marques. O kernel vai na página com o aviso de licença.
