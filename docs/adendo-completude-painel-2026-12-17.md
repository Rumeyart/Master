> Cópia do adendo (17/12/2026). Única mudança: travessões trocados (regra do projeto). Vence o brief onde houver conflito.

# Adendo da madrugada: completude máxima + painel de controle

Data: 17/12/2026, madrugada. Complementa
`orquestracao-reestruturacao-2026-12-16.md`. Em caso de conflito, este adendo
vence no ponto específico.

## Nova ordem do Caio (vale para toda a construção)

O Caio quer gastar o máximo de tokens fazendo o máximo possível: completude,
qualidade e precisão acima de economia. Economia continua valendo só contra
desperdício (reler tudo, refazer fase pronta, pesquisar o que já foi
pesquisado). Se durante a construção aparecer oportunidade clara de melhora
dentro do escopo: comunicação, posicionamento da informação, UX/UI, motion,
painel: implemente e registre no bastão, sem esperar aprovação. Amanhã ele
quer ser surpreendido pela completude da construção. Manter a qualidade
visual que o site já tem; organizar melhor a casa, não trocar a casa.

Limites que continuam: não inventar clientes, números, depoimentos, preços ou
prazos; não gastar dinheiro nem assinar plano pago; não mudar domínio/DNS;
não apagar conteúdo com uso real sem listar antes.

## Oportunidades pesquisadas nesta madrugada (implementar as que couberem)

### Comunicação e posicionamento

1. **Teste dos 5 segundos no hero:** quem chega precisa responder sem rolar :
   para quem é, o que ganha, por que confiar, onde clica. Headline com
   resultado + público, subtítulo com o mecanismo (modular, sob medida,
   começa pelo módulo que resolve), um CTA primário dominante e a comunidade
   como caminho secundário visível, sem competir em peso visual.
2. **Microcopy sob o CTA:** uma linha que reduz o medo do clique, só com
   verdade: conversa no WhatsApp, sem compromisso, diagnóstico antes de
   qualquer proposta.
3. **Benefício antes de funcionalidade, frase a frase:** cada afirmação
   responde "e daí para o meu negócio?" dentro da própria frase. Linguagem
   do cliente (rotina, pedido, estoque, cobrança), jargão técnico só onde
   ele é o assunto (comunidade).
4. **Prova honesta no lugar de prova inventada:** demonstração interativa do
   produto, comunidade viva com Novidades diárias e biblioteca de
   Skills/Ferramentas como prova de atividade, processo transparente em
   etapas, e o rosto/nome de quem faz (Caio) na seção de confiança.
   Projetos próprios (Sandevistan, Grana a Dois, Acervo dos Rezos, CRM)
   podem aparecer como demonstrações rotuladas como projetos/demonstrações,
   nunca como clientes.
5. **Diagnóstico interativo "Onde a sua rotina trava?":** 3 a 5 perguntas
   curtas (área que trava, como controla hoje, tamanho da equipe) que
   terminam em recomendação de módulo + botão de WhatsApp já preenchido com
   as respostas. É a ponte entre ler e conversar.
6. **Mensagem casada com a origem:** links de Instagram, QR da rua (janeiro)
   e indicações chegam com origem identificada; o WhatsApp e o formulário
   registram de onde veio o contato, e a página pode destacar a seção
   correspondente sem duplicar páginas.
7. **FAQ como tratamento de objeção,** não rodapé burocrático: custo, prazo,
   integração, troca de sistema, suporte, dados e contas, o que acontece se
   eu quiser parar. Perto dos CTAs, não só no fim.
8. **Confiança e legalidade visíveis:** contato real, privacidade e termos
   que existirem, como os dados do formulário são usados, rodapé completo.
   Nada de CNPJ, endereço ou selo que não exista.

### Estrutura e descoberta

9. **Cada página é uma porta de entrada:** título, descrição e imagem de
   compartilhamento próprios por página; sitemap, dados estruturados de FAQ
   e serviço onde fizer sentido, e arquivo para buscadores de IA
   (llms.txt) descrevendo o que a Encaixou faz e onde está cada coisa.
10. **Páginas por serviço e por dor** (gestão, automação, app/portal,
    documentos) ligadas da home, cada uma respondendo uma pergunta e
    terminando no mesmo CTA. Sem página fina duplicada para encher menu.
11. **Performance como conversão:** metas de Core Web Vitals, imagem e
    Spline com carregamento preguiçoso e reserva visual, fonte sem salto de
    layout, nada pesado bloqueando a primeira tela no celular.
12. **Medição desde o primeiro dia:** eventos de clique nos CTAs, envio de
    formulário, clique de WhatsApp, entrada na comunidade e conclusão do
    diagnóstico, respeitando privacidade/LGPD. Se ainda não houver
    analytics conectado, deixar a instrumentação pronta e o card do painel
    mostrando o estado "conectar", sem fingir número.

### Comunidade que retém

13. **"Comece aqui" como trilha,** não como texto: primeiros passos em ordem
    (novidade do dia, uma skill, uma ferramenta, mostrar o projeto), com
    progresso marcado localmente.
14. **Continuar de onde parou, favoritos e busca** atravessando Novidades,
    Skills e Ferramentas; coleções por objetivo ("para vender", "para
    organizar", "para criar conteúdo") além das categorias técnicas.
15. **Cada card da comunidade ensina o próximo passo:** o que é, ganho real,
    custo, como acessar, link oficial e uma ação ("testar agora", "salvar",
    "virar conteúdo"). O padrão das Novidades vale para os outros módulos.

## Painel de controle: construir a tela completa

Identifique no inventário qual é o painel de controle ligado ao site/CRM e
construa nele. Se houver painel do site e painel do CRM em códigos
separados, priorize o do site/CRM que o Caio usa para operar a Encaixou e
aplique o mesmo padrão de cards no outro quando o código for compartilhado.
Não quebrar dado nem fluxo existente; card sem fonte de dados real mostra
estado vazio honesto com ação de configurar/conectar, nunca número fictício.

### Princípio de leitura

O painel responde em 5 segundos, nesta ordem: **o que precisa de mim hoje,
o que entrou de novo, o que está vencendo ou quebrado, como estão comercial
e dinheiro, como estão site e comunidade, como está o sistema.** Visão geral
primeiro, anomalia em destaque, detalhe ao clicar.

### Estrutura da tela

- **Topo:** busca global com atalho de teclado (comando rápido para achar
  cliente, tarefa, página, módulo), botão "+ Novo" com as criações que já
  existem, seletor de período, atualizar com horário da última atualização
  e indicador de saúde do sistema.
- **Faixa "Precisa de você":** só o que exige ação: pedidos do site novos,
  tarefas atrasadas, propostas paradas, contas vencendo, erro de formulário
  ou página, módulo desatualizado. Cada item clicável levando direto à
  origem. Sem alerta, a faixa some ou mostra estado calmo explícito.
- **Linha de indicadores:** 4 a 5 cards principais com valor, comparação com
  o período anterior, tendência pequena e estado por cor semântica.
- **Meio:** 1 a 2 gráficos grandes que explicam os indicadores (funil
  comercial, entradas × saídas, conteúdo publicado), escolhidos pela
  pergunta que respondem, não pelo enfeite.
- **Base:** listas e tabelas acionáveis (próximos prazos, últimos pedidos,
  últimas novidades) com ação rápida em cada linha.
- **Coluna lateral (desktop/tablet horizontal):** hoje e próximos passos,
  atalhos rápidos e estado das integrações. No celular, empilha sem perder
  a ordem de importância.

### Cards que devem existir (com dado real ou estado de conectar)

- **Comercial:** pedidos do site novos e aguardando resposta, funil por
  etapa, propostas abertas e valor em aberto, clientes ativos, contratos,
  tempo médio de primeira resposta quando houver dado.
- **Financeiro:** a receber hoje/na semana, atrasado, recebido no mês, a
  pagar, previsão de saldo, recorrência de mensalidades e implantações em
  andamento. Separar sempre o que é fato do que é previsão.
- **Operação:** tarefas de hoje e atrasadas, projetos por estado, próximas
  entregas, suporte/chamados abertos quando existirem.
- **Site e comunidade:** visitas e cliques de CTA/WhatsApp/formulário
  (analytics conectado ou card de conectar), membros da comunidade, última
  edição das Novidades e próxima programada, contagem e última revisão de
  Skills e Ferramentas, espaços ainda pendentes, links quebrados quando
  houver checagem.
- **Conteúdo:** ideias de vídeo prontas, novidades que viraram conteúdo,
  próximo encontro da comunidade.
- **Sistema:** estado do site, CRM e workers, último deploy/commit,
  vencimento de domínio e certificado, backup mais recente, integrações
  conectadas (Google, Cloudflare, GitHub, Spline) com estado de cada uma.
- **Agenda de hoje e atalhos:** compromissos do dia quando houver fonte, e
  ações rápidas (+ cliente, + oportunidade, + tarefa, + receita, + despesa,
  publicar novidade, abrir site, abrir comunidade).

### Todo card é interativo

- Card inteiro clicável, com hover, foco de teclado visível e indicação
  clara de que abre detalhe. Clicar abre o detalhe em painel sobre a tela
  (nunca preso dentro do card): explicação do número, gráfico do período,
  lista dos itens por trás dele, filtros e ações rápidas daquela área.
- Detalhe com caminho de volta óbvio, fechar com Esc/botão, endereço
  próprio para poder compartilhar/recarregar no mesmo detalhe, e filtros
  que persistem ao voltar.
- Cada card mostra fonte e horário de atualização; erro ou dado velho
  aparece no próprio card, sem derrubar o painel inteiro.
- Personalização: reordenar arrastando, fixar os importantes, ocultar os
  que não usa, densidade confortável/compacta, preferência salva e botão de
  voltar ao padrão.
- Rápido de verdade: esqueleto de carregamento por card, gráficos preguiçosos,
  cache curto com atualização manual, nenhum card bloqueando os outros.

## Critério de aceite da madrugada

- Nenhuma rota vazia, tarja "em breve" sem destino, campo solto ou botão sem
  ação nas áreas tocadas.
- Porta Contratar × Comunidade óbvia em qualquer página, nos dois sentidos.
- Hero passa no teste dos 5 segundos; um CTA primário por seção.
- Painel abre rápido, todo card clica e abre detalhe útil, estados vazio/
  erro/carregando tratados, tablet na horizontal impecável.
- Renderização conferida de verdade nas rotas publicadas (desktop, tablet,
  celular), console sem erro, formulário e WhatsApp testados.
- Bastão atualizado com: o que foi construído, decisões tomadas sozinho,
  oportunidades aproveitadas, o que ficou pendente e por quê.
