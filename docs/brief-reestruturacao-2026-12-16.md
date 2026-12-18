> Cópia do brief do Muse (16/12/2026). Única mudança: travessões trocados por dois-pontos e intervalos "N a M" (regra do projeto).

# Encaixou.ia: reestruturação do site (brief único para o Claude)

Data: 16/12/2026. Autor da orquestração: Muse, a pedido do Caio.
Objetivo: tirar a sensação de estrutura bagunçada/inacabada. Site com narrativa
clara de empresa de software sob medida, porta clara entre **Contratar** e
**Comunidade**, espaços "em breve" terminados, UX/UI com retoque fino e motion
intencional (Spline quando fizer sentido). Tudo personalizado, nada solto.

## Regras de economia de tokens (obrigatórias)

1. Não reler o repositório inteiro. Fase 0 é inventário por busca (rotas,
   componentes, textos "em breve", TODOs), reaproveitando o que já existe.
2. Não pesquisar os concorrentes de novo: a síntese abaixo é a referência.
3. Não trocar de framework nem reescrever do zero sem provar necessidade.
4. Conteúdo recorrente (Novidades, Skills, Ferramentas) vive em arquivos de
   dados (JSON/MD) separados dos componentes, para atualização futura custar
   poucos tokens e não exigir redesign.
5. Commit + push ao fim de cada fase. Checkpoint do arquivo de bastão a 85%
   de contexto ou a cada fase concluída, o que vier primeiro. Se o contexto
   apertar, parar na fronteira da fase, atualizar o bastão e encerrar :
   a próxima sessão continua lendo o bastão + este brief.
6. **Política de modelos (autorizada pelo Caio em 16/12):** trocar de modelo
   quando for conveniente e viável, sempre em fronteira de fase, nunca no
   meio de uma tarefa. Modelo forte só para arquitetura da informação,
   narrativa e integração complexa de motion. Modelo intermediário para
   implementação das fases. Modelo econômico (ou subagentes econômicos, se
   disponíveis) para inventário, conteúdo repetitivo, checagem de links e
   QA. Conferir o resultado do modelo econômico antes de publicar.

## Verdades que não podem ser inventadas

- Sem clientes, números, depoimentos, prazos ou preços inventados. Nada de
  "+X empresas atendidas" sem base real.
- Público: microempreendedores, autônomos e empresas de até ~50 a 70 pessoas.
- Modelo: sistema modular personalizado, com a marca do cliente; implantação
  + mensalidade; começa por um módulo útil e evolui. Sem preço fixo no site;
  proposta depois do diagnóstico.
- Propriedade de código, contas e suporte: dizer que são alinhados na
  proposta/contrato antes de começar. Não prometer o que não foi decidido.
- Comunidade é gratuita e de estudo/compartilhamento. Não prometer data para
  nada que não exista; ou constrói a v1 funcional com conteúdo real, ou tira
  a tarja "em breve" e a rota.

## O que aprendemos dos três sites de referência (já pesquisados)

**Mind** (mindhouse.com.br/software-sob-medida): o mais bonito para o Caio.
Trilha: hero com promessa curta ("Software sob medida. Seu negócio, suas
regras") + interface ilustrativa mostrando o fluxo em 3 passos → 01 O que
construímos (4 ofertas) → 02 Feito para o seu contexto (3 resultados) →
03 Do escopo à entrega (4 passos) → 04 FAQ → CTA final. Uma ideia por seção,
seções numeradas, muito respiro, prova visual pelo mock do produto, não por
número inventado.

**PersonalizeIT** (personalizeit.com.br/desenvolvimento-de-sistemas): o Caio
gostou dos passos do onboarding à entrega, da descrição de cada produto e do
comparativo. Trilha: hero com painel ilustrativo → comparativo "software
genérico × sistema sob medida" → metodologia em 5 passos (levantamento,
prototipação, desenvolvimento, testes, entrega & suporte) → grade de 6
produtos descritos por resultado → CTA de proposta sem compromisso.

**Epicora** (epicora.com.br/blog/cluster/software-sob-medida): o Caio gostou
das animações ao passar o mouse sobre menu/botão. É um cluster de conteúdo
escrito para quem contrata, não para quem programa: decisões de compra
explicadas em linguagem simples. Borrow: microinterações de hover e tom de
conteúdo que ajuda a decidir; não copiar a estrutura de blog para a home.

## Arquitetura narrativa proposta

### A porta entre os dois ambientes (prioridade máxima)

- Cabeçalho persistente com seletor claro de ambiente, em linguagem de
  pessoa: **[Para meu negócio] [Comunidade]**. Trocar de ambiente muda
  contexto visual (cor de apoio/rótulo) e menu, sem o usuário se perder.
- Home comercial: CTA primário "Contar minha ideia" (contratar) e caminho
  visível, mas secundário, "Aprender e compartilhar na comunidade".
- Home da comunidade: porta de volta igualmente clara, "Quer isso feito
  para o seu negócio? → Para meu negócio".
- Páginas da comunidade podem ter convite discreto para contratar; páginas
  comerciais podem indicar a comunidade para quem quer fazer sozinho.
  Menus dos dois ambientes nunca se misturam.

### Trilha comercial (Para meu negócio)

1. **Hero:** promessa curta na linha "a peça que faltava" + subtítulo de uma
   frase (sistemas e apps sob medida para quem empreende) + 2 CTAs +
   interface ilustrativa contextual: um fluxo real (pedido → aprovação →
   estoque/financeiro) com a peça encaixando nos módulos. Nada de fundo
   interativo solto sem relação com o texto ao lado.
2. **Faixa de confiança honesta:** sob medida de verdade · implantação +
   mensalidade · você acompanha cada etapa · suporte direto no WhatsApp.
   (Só afirmações verdadeiras hoje.)
3. **Comparativo:** sistema pronto/genérico × Encaixou.ia, no espírito da
   PersonalizeIT, sem exagero: você se adapta ao sistema × o sistema se
   adapta à sua rotina; paga por módulo que não usa × começa pelo módulo
   que resolve; suporte distante × conversa direta; etc.
4. **O que construímos:** 4 ofertas descritas por resultado, cada uma com
   para quem é, exemplos de módulos e CTA: sistemas de gestão modulares;
   apps e portais; automações, integrações e IA quando fizer sentido;
   documentos e rotina automatizados.
5. **Feito para o seu contexto:** 3 cenários de resultado (operação
   organizada; atendimento ao cliente; ferramentas trabalhando juntas),
   com exemplos de segmentos sem fingir que são clientes.
6. **Como funciona, do onboarding à entrega:** 5 passos: conversa e
   diagnóstico; mapa e protótipo (você vê antes de construir); construção
   por etapas com demonstrações; testes, implantação e treinamento;
   suporte e evolução. Em cada passo: o que você faz, o que eu faço, o que
   você recebe.
7. **Modelo comercial transparente:** implantação + mensalidade, começa
   pequeno, evolui por módulo; proposta com etapas e valores depois do
   diagnóstico; código/contas/suporte alinhados em contrato antes de começar.
8. **FAQ de decisão** (tom Epicora, para quem contrata): quando vale sob
   medida; quanto custa e quanto tempo leva; integra com o que já uso;
   já tenho um sistema, preciso trocar; como é o suporte; meus dados e
   contas ficam com quem.
9. **CTA final:** "Conte onde a sua rotina trava" + formulário curto ou
   WhatsApp, com estados de envio/erro/sucesso testados de verdade.
10. **Rodapé completo:** ambientes, contato, páginas legais que existirem.

### Comunidade (estudo e compartilhamento)

- Home própria da comunidade: busca central + trilhas claras: Comece aqui;
  Novidades descomplicadas (diário); Skills; Ferramentas de bastidores;
  Gratuito para membros; cursos/trilhas e prompts/templates se já existirem
  como espaço; Mostre seu projeto; Encontro aberto mensal; Apoiador.
- **Terminar todos os espaços com tarja "em breve":** inventariar cada um;
  ou entregar v1 funcional com conteúdo real, ou remover tarja/rota. Nenhum
  card pode levar a página vazia, campo solto ou promessa sem data.
- Cada módulo responde na própria página: o que é, para quem, como usar,
  com que frequência atualiza, fonte/link oficial quando houver, próximo passo.
- Links externos abrem em nova aba sem perder a rolagem; voltar não pode
  recarregar a página para a home (proteção já pedida nas Skills vale para tudo).

## UX/UI: retoque fino

- Sistema visual consistente: tokens de cor/espaçamento/tipografia, hierarquia
  clara, um CTA primário por seção, respiro generoso (lição do Mind).
- Estados completos em tudo que é clicável: hover (microinteração sutil no
  espírito da Epicora: elevação leve, borda/brilho, sublinhado que desliza no
  menu), foco visível para teclado, ativo, desabilitado. Sem exagero.
- Responsivo de verdade: celular, tablet na horizontal (uso principal do
  Caio) e desktop. Alvos de toque confortáveis, nada cortado ou sobreposto.
- Acessibilidade: contraste, `prefers-reduced-motion` respeitado, textos
  alternativos, navegação por teclado nos menus e cards.
- Estados de carregando/vazio/erro onde houver dado dinâmico; formulário com
  validação e mensagens claras. Nenhum campo inacabado ou solto no ar.

## Motion e Spline: intencional ou não entra

- Cada movimento precisa explicar algo: a peça encaixando nos módulos no
  hero; a linha do processo desenhando conforme os 5 passos; o comparativo
  reagindo ao passar o mouse; a porta entre ambientes respondendo ao hover.
- Spline (conector já ligado pelo Caio no Claude): usar no máximo em 1 a 2
  pontos de alto contexto: hero comercial (peça/módulos) e, se fizer
  sentido, a porta da comunidade. Elemento personalizado para a Encaixou,
  não objeto genérico de biblioteca.
- Performance é critério de aceite: carregamento preguiçoso, pausa fora da
  tela, imagem de reserva (poster) e fallback estático no celular fraco e
  com reduced-motion. Motion que pesa e não explica é removido, inclusive
  os elementos interativos atuais que estiverem soltos sem contexto.

## Fases de execução (nesta ordem, parando em fronteira de fase)

- **Fase 0: Inventário (modelo econômico):** rotas, componentes, todos os
  "em breve", TODOs, destino atual do formulário/WhatsApp, estado da página
  Novidades. Saída: tabela curta no arquivo de bastão. Sem mexer em layout.
- **Fase 1: Arquitetura e narrativa (modelo forte):** porta entre ambientes,
  menus, ordem das seções comerciais e da comunidade, textos-base. Reaproveitar
  seções existentes; criar só o que falta (comparativo, modelo comercial, FAQ
  de decisão se não existirem).
- **Fase 2: Comunidade completa (modelo intermediário):** home da comunidade,
  busca/trilhas, terminar os "em breve" em v1 funcional ou remover, módulos
  em arquivos de dados.
- **Fase 3: Retoque fino UX/UI (modelo intermediário):** tokens, estados,
  hover/foco, responsivo, acessibilidade, estados vazios/erro.
- **Fase 4: Motion/Spline (modelo forte na integração):** só os pontos do
  mapa acima, com fallback e orçamento de performance.
- **Fase 5: QA e publicação (modelo econômico + conferência):** build e
  testes, links e formulário testados, renderização conferida de verdade em
  cada rota publicada (desktop/tablet/celular), console sem erro, publicar,
  verificar as URLs ao vivo e atualizar o bastão com o que ficou pronto e o
  que ficou para depois.

## Módulos recorrentes: delegação ao Muse

O Caio delegou ao Muse a atualização recorrente dos módulos e autorizou as
alterações necessárias para nada travar por falta de permissão. Na prática:
o Muse pesquisa e entrega conteúdo pronto em arquivo de dados; o Claude só
publica. Novidades descomplicadas já roda todo dia de manhã (~8h50) e publica
automático, sem aprovação prévia. Skills e Ferramentas entram em revisão
periódica pelo Muse. Por isso a exigência de conteúdo em dados separados:
atualizar card não pode custar uma sessão inteira.

## Autorizações e limites (antecipados a pedido do Caio)

- Autorizado: reorganizar estrutura/textos/menus, terminar ou remover espaços
  "em breve", gerar elementos no Spline pelo conector, commit/push, publicar
  no domínio atual após QA, trocar de modelo em fronteira de fase.
- Pode aparecer pedido de aprovação dentro do Claude para conectores
  (Spline, GitHub, Cloudflare): aprovar em bloco quando surgir; o Caio já
  autorizou o trabalho.
- Não autorizado sem perguntar: gastar dinheiro ou assinar plano pago,
  mudar domínio/DNS, apagar conteúdo ou rota com uso real sem listar antes,
  inventar cliente/número/preço, criar área de membros paga ou login novo
  (se "Gratuito para membros" exigir autenticação que ainda não funciona,
  entregar v1 aberta e registrar a decisão no bastão).
