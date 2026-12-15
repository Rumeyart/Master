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
Em repouso, a única marca clara é o ponto no centro da vaga. Kernel do Hairline sem alteração (sha256 346b48bd…).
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

## Pendências conhecidas

- Domínio encaixou.ia.br não publicado: `og:url` e `og:image` ficam como passo de deploy.
- Logo em SVG é primeira versão; para impressão, converter o texto em contornos.

## Créditos

- Hallmark: MIT, Copyright (c) 2026 Hallmark contributors.
- unslop by Damir Sokolovsky (@heydamir), CC BY 4.0.
- Hairline: MIT, Copyright (c) 2026 Lucas Marques. O kernel vai na página com o aviso de licença.
