# Site "Assentar" da Rumëyart Criação: documento de design

Data: 29/11/2026. Método: skill Site de 10K (fases, leis e gates) com o brainstorm do superpowers por cima.
Este documento é também o **pacote de design** da Fase 5 da skill: cada linha de texto voltada ao visitante embarca ao pé da letra.

## 1. Intenção e o porquê

A Rumëyart Criação cria apps, sistemas e documentos inteligentes. O site atual (versão 2, no ar desde 29/09/2026, pasta `site/`) fala com qualquer pessoa que tenha uma ideia. O site novo fala com quem mais sofre com app pronto: **pessoas com TDAH e pessoas que empreendem com uma rotina única e cheia de detalhes**. A promessa, nas palavras do Caio: facilitar a vida de quem mais precisa, usando as ferramentas que já existem e criando as funções que o usuário sente mais falta.

Sucesso (proposta minha, ainda não confirmada pelo Caio): mais pedidos desse público chegando ao CRM pelo formulário, com o visitante entendendo em poucos segundos que ali alguém entende como a cabeça dele funciona.

Sensação escolhida pelo Caio: **calma e clareza**. Referência escolhida pelo Caio: **abtc.com** (American Bitcoin, premiado no Awwwards por animação 3D no scroll).

## 2. Objetivos, não objetivos e antiobjetivos

**Objetivos**
- Um site cinematográfico de uma página, com vídeo de topo controlado pelo scroll (Nível 1: uma tomada de 6 segundos).
- Texto nas palavras do público, vindo da pesquisa (seção 5).
- Tudo afunila para UMA ação: **Contar minha rotina** (formulário curto que cai no CRM existente).
- Página bonita e completa mesmo sem o vídeo; celular recebe o topo como imagem parada desenhada.

**Não objetivos**
- Não substitui o site atual agora. O site novo nasce em pasta separada; a troca é uma decisão do Caio na fase de publicação.
- Não mostra telas de projetos (o Caio escolheu usar só o logo como material próprio).
- Não cria depoimentos. Sem depoimento real fornecido, não existe seção de depoimentos.

**Antiobjetivos (falha mesmo funcionando)**
- Uma página agitada, com muita coisa se mexendo ao mesmo tempo. Para este público isso contradiz a promessa.
- Formulário comprido. O formulário atual tem 9 perguntas; aqui são 3 passos.
- Cara de site feito por IA (creme, serifa e terracota; preto com verde-ácido; preto com âmbar).
- Promessas de recursos que a Rumëyart não entrega.

## 3. Restrições

- Arquitetura da skill: um `index.html` mais `assets/`, HTML, CSS e JavaScript puros. Sem framework, sem build, sem npm.
- Geração de imagem e vídeo pelo **Creative Claw** (desvio da skill, que foi calibrada no Higgsfield: o conector do Higgsfield nesta sessão só lê saldo e catálogo). Saldo verificado: 38 créditos.
- Preços conferidos: imagem inicial (Nano Banana 2, 16:9, 2K) custa 12 créditos. Vídeo de 6 s: preço confirmado só no cartão de aprovação (a estimativa indicou primeiro vídeo a 0 crédito, a checagem de saldo indicou falta; nada renderiza antes do clique do Caio em Gerar).
- Hospedagem atual: Cloudflare Pages publicando a pasta `site/` a partir do GitHub (desvio da skill, que publica na HostGator por FTP; aqui a hospedagem já existe e publica sozinha).
- Formulário: função pública `rumeyart_novo_pedido(p_nome, p_whatsapp, p_ideia, p_respostas)` no Supabase, com a chave pública já usada em `site/novo.js`. Valida nome com 2 letras ou mais, WhatsApp com 10 dígitos ou mais e ideia com 10 caracteres ou mais; bloqueia envio repetido do mesmo WhatsApp por 2 minutos (`pedido_repetido`); `p_respostas` aceita qualquer objeto jsonb até 12000 caracteres.
- Escrita: zero travessões e zero palavras de estoque em qualquer texto (gate da Fase 9).

## 4. Abordagens consideradas

| Ideia do vídeo | O que o visitante vê | Troca |
|---|---|---|
| **Assentar (escolhida pelo Caio)** | Close dentro de água clara: flocos nas cores do símbolo giram agitados e, conforme a pessoa rola, descem e assentam em camadas calmas | Movimento desce junto com o scroll (lei 1), assunto tolerante (partículas e líquido, lei 5), eixo vertical (lei 6), final de textura sangrada seguro para texto (lei 4). A mais segura de acertar de primeira |
| Fios que se ordenam | Tubos de luz do símbolo, embaraçados, relaxam em linhas paralelas e terminam num quadrado de luz | Conversa com os fios do site atual, mas desembaraçar é troca de estado e a IA erra mais |
| Névoa que abre | Câmera desce por névoa clara até um horizonte calmo | Segura, porém genérica e pouco ligada à marca |

Por que Assentar: a metáfora é a própria promessa. A cabeça agitada assenta quando a ferramenta encaixa. É o mesmo princípio do "pote da calma", conhecido por quem convive com TDAH, mostrado de forma adulta e abstrata.

## 5. A pesquisa (linguagem do público)

Fontes em português, quase todas blogs de empresas de apps; ficou só o que aparece em pelo menos duas fontes (ClickUp, Morgen, TabNews, Tua Saúde, Correio Braziliense, Forbes Brasil, Gazeta SP, TCC da UFPB):
- "Não é falta de força de vontade." O que derruba é manter o sistema: monta o app, cansa de alimentar, larga.
- Esquece que a lista existe. Fora da vista, fora da cabeça.
- Apps demais, cada um com um jeito de pensar (Notion, agenda, lista de tarefas).
- Fadiga de notificação: aviso demais vira barulho.
- Cegueira temporal: o futuro parece longe até virar hoje.
- Estrutura simples, pistas visuais e cores ajudam.

## 6. A premissa da marca

**Assentar.** Quando a ferramenta se encaixa no jeito da pessoa, a cabeça assenta. O site inteiro ensina e vende essa ideia: o vídeo assenta, as letras dos títulos assentam, o visitante assenta flocos com as próprias mãos no momento interativo, e a página termina na água já calma, onde está o formulário.

## 7. Direção visual

Inspirada no abtc.com, sem copiar: fundo claro e frio, muito espaço vazio, um título grande por vez, linhas finas que lembram trilhas de circuito com pequenos quadrados coloridos, uma cor forte usada pouco, rodapé escuro com a marca grande em contorno. Diferente do site atual (areia, serifa, laranja), que fica perto do visual padrão de IA que a skill proíbe.

### Paleta (pontos de partida; valores finais tirados da filmagem aprovada, depois do gate do vídeo)

```css
:root{
  --canvas:#EEF1F6;        /* fundo, branco frio tingido para a água clara do vídeo */
  --panel:#F8F9FC;         /* cartões e superfícies */
  --line:#D5DAE5;          /* trilhas decorativas */
  --accent:#3442C4;        /* CTA e foco: índigo do início do degradê "art" do logo */
  --accent-hover:#26319E;
  --accent-muted:#B7A9EC;  /* violeta em sussurro: brilhos e partículas */
  --text-secondary:#4A5470;
  --text-primary:#17203A;  /* azul-marinho do logo */
  --night:#121A30;         /* rodapé */
  --flake-orange:#E0703A;  /* cores do símbolo, só nos flocos e nos quadradinhos */
  --flake-plum:#7A4466;
  --flake-blue:#2566A8;
}
```

### Trio de fontes (todas verificadas no Google Fonts em 29/11/2026)

- **Display: Lexend Exa** 400 e 500. A família Lexend foi desenhada para facilitar a leitura; a variante Exa traz o respiro largo da referência. Títulos em caixa normal (não tudo maiúsculo), que lê melhor para este público.
- **Texto: Atkinson Hyperlegible Next** 400 e 500. Feita para máxima legibilidade.
- **Mono: Atkinson Hyperlegible Mono** 400 e 500, para rótulos pequenos e chips.

A escolha das fontes conta a mesma história do produto: feitas para quem lê de um jeito diferente.

### Elemento assinatura

**Letras que assentam.** Os caracteres de cada título de seção começam soltos, acima do lugar e em cinza claro, e caem até o lugar ganhando a cor da tinta conforme o scroll avança (reversível). Todo o resto da página fica quieto para essa assinatura ler.

## 8. O vídeo do topo

- Mundo: close dentro de um líquido claro e frio, luz de dia suave, flocos finos nas cores do símbolo (laranja, ameixa, azul) e pontos de brilho violeta.
- Composição: a ação (flocos girando) ocupa o centro e a direita; o terço esquerdo é profundidade calma dentro da mesma água, onde vivem as legendas. Descrever como mundo contínuo de borda a borda, nunca como "espaço vazio" (armadilha da skill).
- Movimento: os flocos giram agitados, perdem velocidade, descem pelo centro do quadro e assentam em camadas suaves na parte de baixo. A câmera desce lentamente junto.
- Final em repouso: água limpa e luminosa nos dois terços de cima, faixa de camadas coloridas assentadas no terço de baixo. Esse quadro final vira fundo da seção do formulário.
- Guardas: "no text, no logos, no lettering anywhere" em todo prompt. Prompts em inglês.
- **Gerar o final primeiro, depois inverter (decisão minha, desvio da skill dito em voz alta).** A imagem gerada e aprovada é o quadro final calmo (água limpa, flocos assentados). O vídeo é gerado a partir dela com os flocos sendo levantados por uma corrente suave e a câmera subindo devagar; o ffmpeg inverte o clipe. Resultado: o vídeo invertido termina exatamente na imagem aprovada (lei 4 garantida ao pixel) e a câmera desce junto com o scroll (lei 1). E o quadro calmo existe mesmo se nenhum vídeo passar: ele é o topo parado do celular e o fundo do formulário, sem gastar mais créditos. Risco a checar no gate: turbulência invertida pode parecer estranha; se parecer, o recuo é gerar de novo no sentido normal a partir da mesma imagem, com o prompt pedindo o assentamento.
- Ordem: imagem final calma (12 créditos) → inspeção → aprovação do Caio → escolha do modelo com o preço real na tela → vídeo → inversão e inspeção de quadros → GATE do vídeo (o Caio assiste antes de qualquer construção final).
- Dinheiro: depois da imagem sobram 26 créditos, e o vídeo mais barato listado custa 30 se a oferta de primeiro vídeo grátis não valer. A decisão de comprar créditos fica para o momento do cartão de aprovação, com o preço real na tela.
- Se nenhum vídeo passar: o site publica com o topo parado em todos os aparelhos, usando o quadro calmo. Por isso a ordem de construção é **página completa sem vídeo primeiro**, motor de scroll depois (a skill exige a página completa sem vídeo de qualquer jeito).
- Imagens de apoio: **nenhuma gerada**. As seções usam quadros tirados do próprio vídeo (de graça e no mesmo mundo) e desenhos SVG feitos à mão.

### Sistema de legibilidade (adaptado para filmagem clara)

A skill descreve texto claro sobre filmagem escura. Aqui é o inverso, e o desvio é deliberado: **texto azul-marinho sobre filmagem clara**, com véus claros (cor do `--canvas` em transparência) em vez de véus escuros. Mesmas quatro camadas: véu base global, véu por faixa que aprofunda com `--k`, sombra de texto clara em três camadas (desligada nos botões), e chip com fundo desfocado claro para rótulos pequenos. Auditoria do pior quadro: para texto escuro o pior pixel é o **mais escuro** sob o texto, com o véu aplicado; mínimo 3.5:1 em cada faixa. Resultado em 29/11/2026 (capturas reais com os glifos escondidos, caixas justas em cada palavra e linha): pior contraste 4,03:1 (faixa 3, subtítulo); véu por faixa com pico de 0,82 e fade até zero na borda (`closest-side`).

## 9. Mapa de faixas do hero (520vh, validado pelo teste de flick em 29/11/2026: cada faixa fica cheia por 5 a 6 flicks de 120 px e nenhuma é pulada a 360 px)

| Faixa | Intervalo | Momento da filmagem | Texto (ao pé da letra) | Entrada |
|---|---|---|---|---|
| 1 | 0.00 a 0.22 | flocos girando agitados | Chip: "RUMËYART CRIAÇÃO". Título: "Mil abas abertas na cabeça." Linha: "Cliente, prazo, ideia nova, boleto. Tudo ao mesmo tempo." | Dispersão (caracteres chegam de posições bagunçadas), com rampa de carregamento única |
| 2 | 0.26 a 0.48 | flocos começam a cair e perdem velocidade | Título: "E cada app pede que você mude." Linha: "Mais uma lista para alimentar. Mais um aviso para ignorar. Mais uma senha." | Deriva para baixo (palavras descem até o lugar) |
| 3 | 0.52 a 0.74 | flocos quase assentados, água clareando | Título: "E se o app se adaptasse a você?" Linha: "A gente cria a ferramenta a partir da sua rotina. Com as suas palavras, no seu ritmo." | Desfoque para nítido |
| 4 | 0.78 a 1.00 | repouso: água limpa, camadas assentadas embaixo | Rótulo: "Apps, sistemas e documentos sob medida". Título: "Ferramentas que assentam a sua rotina." Linha: "Para quem tem TDAH e para quem empreende com um dia que não cabe em app pronto." Botões: "Contar minha rotina" e "Ver como funciona" | Subida palavra por palavra em etapas (título, depois linha, depois botões), centralizado na água limpa |

## 10. Bloco do hero estático (celular e movimento reduzido)

Sobre o quadro final do vídeo:
- Rótulo: "Rumëyart Criação"
- Título: "Ferramentas que assentam a sua rotina."
- Linha: "Apps, sistemas e documentos feitos sob medida para quem tem TDAH e para quem empreende com um dia que não cabe em app pronto."
- Botão: "Contar minha rotina"

## 11. A página abaixo do hero (em ordem; duas vizinhas nunca dividem o mesmo esqueleto)

**Navegação** (cartão branco flutuante, como na referência): logo à esquerda; links "Como funciona" e "Perguntas"; botão "Contar minha rotina".

### 11.1 Parece familiar? (`#familiar`) · esqueleto: lista grande de frases, uma por linha
- Rótulo: "Parece familiar?"
- Título: "Não é falta de força de vontade."
- Frases (cada uma ganha tinta letra por letra no scroll):
  1. "Monto o app perfeito no domingo. Na quarta, já larguei."
  2. "Se não está na minha frente, eu esqueço que existe."
  3. "Cinco apps. Cinco jeitos de pensar."
  4. "Tanto aviso que eu não leio nenhum."
  5. "Semana que vem parece longe. Até virar hoje."
- Fecho: "A sua cabeça funciona. Falta uma ferramenta que acompanhe."
- Elemento vivo: um quadradinho laranja pulsando devagar ao lado da frase ativa.

### 11.2 Como a gente desenha (`#jeito`) · esqueleto: título fixo à esquerda, linhas de princípio à direita com ícones SVG de traço
- Rótulo: "Como a gente desenha"
- Título: "Menos coisa na tela. Mais coisa resolvida."
- Princípios (cinco, todos com ícone):
  1. "Uma tela, uma coisa." / "Você vê o que importa agora. O resto espera a vez, guardado."
  2. "Fica à vista." / "Instala na tela inicial como qualquer app e aparece quando precisa de você."
  3. "Poucos avisos, os certos." / "Você escolhe o que merece aviso. O resto fica quieto."
  4. "O tempo à vista." / "Prazo aparece como \"faltam 2 dias\", e não só como uma data perdida no calendário."
  5. "Tudo num lugar só." / "O que hoje está em cinco apps e num caderno vira uma ferramenta, com os nomes que você já usa."

### 11.3 Segure para assentar (`#assente`) · esqueleto: palco central de largura cheia · o momento interativo
Refeito em 07/12/2026 a partir de um comentário do Caio na prévia.
- Rótulo: "Experimente"
- Título: "Segure para assentar."
- Uma tela no formato de celular. Antes de segurar: folhas nas cores do símbolo voam em volta de uma raposa desenhada em vetor, que representa a pessoa. Legenda: "Esses são os seus assuntos, compromissos e tarefas."
- Botão "Segure aqui" (mouse, toque, ou espaço e Enter no teclado). Segurando: as folhas se organizam em fileiras exatamente onde ficam as barras do app, a raposa sobe até o lugar do avatar, e a legenda troca com suavidade para "Nós escutamos, planejamos e criamos o seu app, do seu jeito." ("seu" em destaque de cor, no lugar das maiúsculas do comentário). Soltar cedo: o progresso desce suave.
- Completo: a tela do app "Sua semana" / "Do seu jeito", com a raposa de avatar e quatro barras que se enchem: "Metas batidas" (4 de 5), "Índice de bem-estar" (Elevado), "Tempo de qualidade" (+5 h livres) e "Facilidade" (Tudo num lugar). Os números são de exemplo, de uma tela ilustrativa.
- Leitor de tela: a legenda que vale é anunciada numa região viva; a tela do app fica legível depois de completar.
- Movimento reduzido: estado final direto (app, raposa no avatar, segunda legenda), sem botão.

### 11.4 O que a gente cria (`#cria`) · esqueleto: três faixas horizontais largas, desenho SVG de um lado e texto do outro, alternando
- Rótulo: "O que a gente cria"
- Título: "Do jeito que a sua rotina já funciona."
- Itens (os três com desenho SVG de traço, tratamento igual):
  1. "Apps" / "Seu dia num app com as suas cores e os seus nomes. Abre e mostra só o que é de hoje."
  2. "Sistemas" / "Clientes, pedidos e cobranças num painel só. Sem planilha paralela, sem caderno escondido."
  3. "Documentos inteligentes" / "Proposta, contrato ou checklist que se preenche com o que você já informou uma vez."
- Fecho: "Aproveita as ferramentas que você já usa e cria as funções que fazem falta."

### 11.5 Como funciona (`#como`) · esqueleto: linha do tempo horizontal (vertical no celular) com uma trilha que se desenha sozinha e quadradinhos nos passos
- Rótulo: "Do primeiro papo ao app no seu celular"
- Título: "Quatro passos. Você decide em cada um."
- Passos:
  1. "Escuta" / "Uma conversa sobre o seu dia real, não o dia ideal."
  2. "Protótipo" / "Telas para tocar antes de construir. O que não encaixar, muda ali."
  3. "Construção" / "Funciona no celular e no computador, com login e dados protegidos."
  4. "Evolução" / "Você usa, conta o que sentiu e a ferramenta muda junto."

### 11.6 Perguntas (`#perguntas`) · esqueleto: título à esquerda, sanfona à direita
- Título: "Antes de você perguntar."
- Em 07/12/2026 o Caio pediu, num comentário na prévia, para tirar a pergunta sobre diagnóstico de TDAH: ela ficou estranha e sem contexto. A seção fica com cinco perguntas.
- Perguntas e respostas:
  1. "Já tentei vários apps e larguei todos. Por que esse seria diferente?" / "Porque ele nasce da sua rotina, e não o contrário. Você testa as telas antes de tudo ficar pronto, e o que não encaixar a gente muda."
  2. "Vou ter que aprender a mexer num sistema complicado?" / "Não. A ferramenta usa as suas palavras e mostra pouca coisa por vez. Se precisar de manual, a gente errou."
  3. "Quanto custa?" / "Depende do tamanho do que você precisa. Depois da primeira conversa você recebe uma proposta com escopo, prazo e valor. Nada começa sem a sua aprovação."
  4. "Meus dados ficam seguros?" / "Cada pessoa entra com o próprio login e vê só o que é dela. Os dados ficam num banco com regras de acesso e cópia de segurança diária."
  5. "Funciona no celular?" / "Funciona no celular e no computador, e instala na tela inicial como qualquer app."

### 11.7 Conta como é o seu dia (`#contar`) · esqueleto: quadro final do vídeo de fundo em largura cheia, painel central · a ÚNICA chamada para ação
- Rótulo: "Leva uns 2 minutos"
- Título: "Conta como é o seu dia."
- Linha: "Três passos, sem formulário sem fim. A gente lê e te chama no WhatsApp para continuar."
- Indicador: "Passo 1 de 3" (2 de 3, 3 de 3)
- Passo 1: pergunta "Como é um dia seu? Escreve do jeito que vier." · exemplo no campo: "Ex.: Atendo clientes pelo WhatsApp, anoto os pedidos num caderno e sempre esqueço de cobrar alguém." · escolhas opcionais "É para:" Mim / Meu negócio / Os dois · "Formato:" App / Sistema / Documento / Ainda não sei · botão "Continuar" · aviso se curto: "Escreve pelo menos uma frase."
- Passo 2: pergunta "Como podemos te chamar?" · exemplo: "Seu nome" · botão "Continuar"
- Passo 3: pergunta "Qual WhatsApp usamos para continuar a conversa?" · exemplo: "(11) 9 9999-9999" · apoio: "Só para falar deste projeto." · botão "Enviar minha rotina" · aviso se inválido: "Confere o número com DDD."
- Sucesso: "Recebido, {nome}. Seu pedido é o nº {n}. A gente te chama no WhatsApp para continuar." · link secundário "Quer adiantar? Abrir o WhatsApp"
- Já enviado: "Sua rotina já tinha chegado para nós há instantes."
- Erro de envio: "Não conseguimos registrar agora. Manda pelo WhatsApp que chega do mesmo jeito." · botão "Enviar pelo WhatsApp"
- Destino (verdade dita ao Caio): o envio vai para o CRM da Rumëyart pela função `rumeyart_novo_pedido`, vira cliente, projeto em "Novo pedido", tarefa e aviso no celular, igual ao site atual. O WhatsApp de apoio é +55 11 99023-4473, o mesmo do rodapé atual. Sem migração no banco e sem mexer em `/crm/`.
- Campos enviados (decisões minhas, conferidas no código em 29/11/2026):
  - `p_ideia` = texto do passo 1; `p_nome` e `p_whatsapp` dos passos 2 e 3.
  - `p_respostas.para`: a página traduz para os valores que a função reconhece. "Mim" vira `Para mim (uso pessoal)`; "Meu negócio" e "Os dois" viram `Para minha empresa` (quem empreende é o caso que paga a ferramenta; o tipo do cliente fica `empresa`).
  - `p_respostas.tipo`: formatos marcados, separados por vírgula, como o site atual.
  - `p_respostas.whats`: o número digitado.
  - `p_respostas.origem`: `{source, medium, campaign, content, em}` só quando a visita chegou com `utm_`, guardado na sessão do navegador. É o formato que a tela de Marketing do CRM já lê. O site atual não envia isso hoje, apesar de `docs/ARQUITETURA.md` dizer que sim.
  - `p_respostas.pagina = "assentar"`: marca os pedidos do site novo para medir o sucesso depois. Fica guardado e sai na cópia completa em JSON; não aparece nas telas do CRM sem uma mudança no CRM, que fica fora deste trabalho.

### 11.8 Rodapé · esqueleto: faixa escura com a marca grande em contorno
- Logo claro (`site/img/rumeyart-marca-clara.png`).
- Linha: "Apps, sistemas e documentos sob medida para quem tem TDAH e para quem empreende."
- Links: "Como funciona", "Perguntas", "Contar minha rotina", "WhatsApp +55 11 99023-4473".
- "© 2026 Rumëyart Criação"
- Nota: "O vídeo e as imagens de fundo foram gerados com IA."
- Elemento vivo: quadradinhos nas cores do símbolo derivando devagar perto da marca em contorno (eco da animação de pixels da referência).

## 12. Camada vetorial e ambiente

- **Trilhas:** linhas de 1px com curvas em ângulo reto e quadradinhos de 6px nas cores do símbolo, ligando seções e se desenhando no scroll (`stroke-dashoffset`).
- **Ilustrações detalhadas** (refeitas em 07/12/2026 a pedido do Caio: "seja detalhista para que tudo seja muito bem acabado nos mínimos detalhes"): os três itens de "O que a gente cria" viram cenas em vetor com camadas preenchidas, sombras suaves e detalhes de interface (Apps: celular com a raposa no cabeçalho, anel de progresso, tarefas, barra de abas, lembrete e calendário flutuando; Sistemas: painel com menu lateral, indicadores com mini gráficos, colunas de pedidos e um cartão sendo arrastado; Documentos inteligentes: ficha do cliente preenchendo sozinha os campos do documento, assinatura e selo). Os cinco ícones dos princípios ganham duas camadas (preenchimento claro e traço) e ficam em placas suaves. Tudo feito à mão em SVG, nas cores da marca.
- **Ambiente fixo:** camada de fundo com poucos flocos muito suaves descendo devagar, ciclo de 60 s ou mais, parada fora da tela e em aba escondida.
- **Movimento reduzido:** linhas já desenhadas, letras já assentadas, interação já completa, ambiente parado.

## 13. Lista de engenharia (tudo de `references/pipeline-scrub.md` da skill, sem esquecer nada)

Busca do vídeo como Blob (com anel de carregamento se passar de 8 MB, com watchdog de 20 s); pôster definido por JS dentro do caminho com portão; interpolação do tempo com `Math.pow` normalizada por dt e loop rAF que descansa; seeks travados à prova de deadlock; escritas no DOM só na mudança; vídeo em camada própria; faixas com platô longo e rampas suavizadas, validadas pelo teste de flick (120, 240 e 360 px); sistema de legibilidade de quatro camadas (versão clara, seção 8) com auditoria do pior quadro; os cinco portões do hero estático idênticos no CSS e no JS, vivos com listeners de mudança; completo sem o vídeo; movimento reduzido honrado ao vivo nas duas direções; `overflow-x: clip` no `html` e no `body`; marcos semânticos, link de pular, foco visível no acento, alvos de toque de 44 px; `<title>`, meta description, `theme-color`, favicon SVG; og tags com comentário `<!-- DEPLOY STEP -->`; o padrão site-inteiro-animado da Fase 8.

Encode de scrub: `-g 8 -keyint_min 8`, crf pela bifurcação (partículas finas toleram crf mais alto; checar as faixas de gradiente da água para degraus).

## 14. Pastas, prévia e publicação

- **Pasta do site novo:** `site-tdah/` na raiz do repositório, com `index.html` e `assets/`. Nada que não deva publicar entra nela.
- **Brutos e revisão:** fora do repositório, na pasta de rascunho da sessão (`review/`). As gerações também ficam guardadas no Creative Claw.
- **Prévia:** link privado do claude.ai (Artifact) com a pasta inteira, para o Caio abrir no computador e no celular. O texto da entrega diz qual caminho ele está vendo (vídeo de scroll ou topo parado).
- **Publicação (Fase 10, só quando o Caio pedir):** a Cloudflare já publica `site/` sozinha a partir do GitHub. A troca é: `site/index.html` atual vira `site/index-v2.html` (fora do Google, como o `index-antigo.html`), o conteúdo de `site-tdah/` passa a ser a home, commit no branch de trabalho e o Caio decide o merge. O CRM em `/crm/` não é tocado.

## 15. Respostas da revisão independente (29/11/2026)

Um revisor leu este documento como quem vai construir e levantou quatro pontos. Os dois técnicos foram resolvidos acima (seção 8: dinheiro e topo sem vídeo; seção 11.7: campos do CRM). Os dois que só o Caio decide:

- **Pedidos de teste no CRM de verdade:** o Caio autorizou **um** pedido real, com o nome "TESTE Rumëyart". Ele recebe o aviso no celular e arquiva depois. Todos os outros testes interceptam o envio no navegador de testes, sem chegar ao CRM. A prévia envia de verdade.
- **Logo em vetor:** não existe arquivo em vetor. A conversão foi testada aqui em 29/11/2026: o PNG do logo (700×223) ampliado 4 vezes e convertido em vetor com vtracer ficou limpo nas letras "Rumëy" e "criação"; o "art" de pincel mantém a forma, com pequenos furos de textura que somem com um filtro de manchas maior. Esse vetor é usado no contorno grande do rodapé. O ícone da aba é um redesenho simples do quadrado central do símbolo, feito à mão em SVG. O Caio não precisa converter nada. Conferido depois: o PDF do logo exportado do Canva pelo Caio contém só o mesmo PNG de 700×223 (idêntico pixel a pixel ao do repositório), sem vetor.

**Aprovação:** o Caio aprovou este documento em 29/11/2026, incluindo a geração da imagem calma do topo (12 créditos).

## 16. O que fica com quem constrói

Valores exatos da paleta tirados da filmagem; números de faixa e platô depois do teste de flick; desenho exato dos SVGs; tamanhos tipográficos; crf final; escolha de entrada dos títulos de seção dentro da assinatura; detalhes da animação do rodapé.

## 17. Gate de texto

Cada linha voltada ao visitante neste documento embarca ao pé da letra. A página construída precisa passar o gate de grep da Fase 9 (zero travessões, zero palavras de estoque, mais a varredura por sinais de IA) antes de alguém ver. Os dispositivos de marca deliberados deste documento ficam: o staccato "Cinco apps. Cinco jeitos de pensar.", o trio "Mais uma lista... Mais um aviso... Mais uma senha." e os títulos curtos em frase única.
