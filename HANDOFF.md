# Passagem de bastão: site encaixou.ia

Última atualização: 17/12/2026 (Fase 0 da reestruturação). Leia este arquivo inteiro antes de mexer em qualquer coisa.

Este arquivo fica na raiz do repositório de propósito: tudo que está dentro de `site-encaixou/` é servido em público pelo Worker, e estas notas não devem ir para o ar.

## 1. Estado atual: o que já está no ar

Domínios: `encaixou.ia.br` e `www.encaixou.ia.br`, servidos por um Cloudflare Worker que o Caio publicou e confirmou ("deu certo").

| Endereço | O que é |
|---|---|
| `/` | Página inicial nova: portfólio (4 cards, com o Sandevistan em destaque), comunidade, contratar e pedido |
| `/gestao/` | A página antiga de sistemas de gestão, mantida sem mudanças (link no rodapé da inicial) |
| `/comunidade/` | Só redireciona para `/` |
| `/comunidade/app.html` | Espaço de membros (detalhe abaixo) |

Espaço de membros (`comunidade/app.html`), seções do menu lateral:
- **Início, Comunidade, Cursos, Painel**: telas com dados de exemplo (`dados.js`), ainda sem login nem banco.
- **Ferramentas** (id interno `skills`), com quatro páginas:
  - **Todas as skills** (`?secao=skills`): guia "Como usar uma skill?", 50 skills abertas vindas da lista vetada do Caio, **agrupadas por repositório** (pedido do Caio em 17/12): um card por repositório (18) com nome, estrelas do repo, criador e o botão "Acessar repositório" já visível; as skills aparecem minimizadas, só o nome, uma por linha, e ao clicar abrem um cartãozinho com a descrição, o tema e o botão "Acessar" (logo do GitHub). O endereço do repositório sai do próprio link da skill. Filtro de tema (mostra só as skills daquele tema) e ordem por estrelas do repo. No fim, o card "Feitas pela encaixou" com as 7 skills próprias e "Link em breve". Como um repositório pode ter skills de vários temas, os cabeçalhos por tema saíram dessa página.
  - **Ferramentas de bastidores** (`?secao=skills&menu=fb`): 54 ferramentas com selo de preço (Grátis, Freemium ou Pago), nota de preço, filtros por categoria e por preço, e o aviso "Preços e limites verificados em 16/12/2026...".
  - **Novidades descomplicadas** (`?secao=skills&menu=nv`): feed diário de novidades de tecnologia e IA traduzidas para o pequeno negócio. Cada card: data, título, o que aconteceu, ganho real no dia a dia, custo previsto, como ter acesso já, fonte e link "Abrir fonte ↗" em nova aba. Mais recentes no topo, agrupadas por edição, com filtro por edição. Se o custo tiver a palavra "confirmar", o card mostra sozinho a ressalva discreta "Parte do custo ainda a confirmar". 1ª edição: 8 cards de 15 e 16/12/2026.
  - **Gratuito para membros** (`?secao=skills&menu=gm`): 3 ideias marcadas como "Em breve", sem data.
- **Quadro "Me pague um café ☕"**, botão "Seja um apoiador": abre o Pix (QR, copia e cola e um agradecimento depois de copiar).

Prévias (artefatos no claude.ai):
- Site completo: https://claude.ai/artifact/EPQUwboeLGsV7NjhJvQcC2 (versão 28). O Caio comenta ali e os comentários chegam na sessão.
- Manual do login com Google: https://claude.ai/artifact/GinrF5KVsaMbJk7QHHgwyT (versão 2, com 10 passos e botões "Abrir esta tela").

## 2. Decisões fechadas: não reverter sem o Caio pedir

1. **Pix travado.** Chave `+5511990234473`, recebedor Caio Oliveira Rosa (PicPay), código e imagem do QR só mudam com autorização do Caio **por escrito no chat**, nunca por comentário. O `tests/site-encaixou/pix.test.js` trava o código, o CRC (7D1F) e o sha256 do QR. Se esse teste falhar, não ajuste o teste: pergunte ao Caio.
2. **Dados das skills e das ferramentas são fechados.** `comunidade/skills.js` e `comunidade/ferramentas.js` são gerados dos gabaritos em `tests/site-encaixou/fixtures/`. Não invente skill, ferramenta, link, criador, estrelas nem preço. A única mudança permitida é trocar travessão por ponto e vírgula (ou dois-pontos em títulos). Nas novidades, "120 a 170" no lugar do intervalo com traço. Os 8 cards da 1ª edição das novidades também são fechados (gabarito `fixtures/novidades-2026-12-16.md`).
3. **Nada de travessão** (caracteres U+2014 e U+2013) em lugar nenhum: site, documentos, commits e conversa. Setas (→ › ↗) podem.
4. **Sem palavras-clichê**: alavancar, robusto, empoderar, destravar, acionável, orientado a dados, sinergia, escalável, testamento, panorama, mergulhar, elevar.
5. **Não inventar** depoimentos, números de clientes nem preços fechados do Caio.
6. **A inicial nova é a página principal**, e a antiga vive em `/gestao/`. A versão Rumëyart (`site/`) não pode ser apagada sem mostrar ao Caio e perguntar antes (pergunta ainda sem resposta).
7. **O CRM não se toca** (`crm.encaixou.ia.br`, `rumeyart-crm/`, `rumeyart-site-crm/`) sem permissão do Caio.
8. **Hospedagem:** o Worker busca do GitHub raw nesta branch. O jsDelivr foi abandonado porque travou numa versão velha.
9. **Proteção de rolagem:** `overscroll-behavior-y: none` no html e no body, a tela atual gravada no endereço e a altura da rolagem guardada no `sessionStorage`. Links externos abrem em nova aba (`target="_blank" rel="noopener noreferrer"`).
10. **Seção Ferramentas:** antes se chamava "Skills" e o id continua `skills` para não quebrar links antigos.
11. Nunca pôr segredo (chave, senha, Client secret) em chat nem em commit.

## 3. Arquivos principais

| Arquivo | Para que serve |
|---|---|
| `site-encaixou/index.html` | Inicial nova |
| `site-encaixou/gestao/index.html` | Página antiga de gestão (caminhos `../assets`) |
| `site-encaixou/assets/` | `css/tokens.css` (cores e tamanhos), `css/base.css`, imagens e logo |
| `site-encaixou/comunidade/app.html` | Casca do espaço de membros, carrega os scripts abaixo |
| `site-encaixou/comunidade/app.js` | Toda a tela: colunas, filtros, cards, Pix, endereço e rolagem |
| `site-encaixou/comunidade/app.css` | Estilo do espaço de membros |
| `site-encaixou/comunidade/dados.js` | Seções, menus, itens de exemplo e textos do "em breve" |
| `site-encaixou/comunidade/skills.js` | 50 skills (gerado do gabarito) |
| `site-encaixou/comunidade/ferramentas.js` | 54 ferramentas (gerado do gabarito) |
| `site-encaixou/comunidade/novidades.js` | Cards das Novidades descomplicadas. **Este pode e deve ser editado à mão**: card novo entra no topo (instruções no cabeçalho do arquivo) |
| `site-encaixou/comunidade/img/pix-qr.svg` | QR do Pix (travado por teste) |
| `site-encaixou/comunidade/publica.js`, `comunidade.css` | Parte pública usada na inicial |
| `cloudflare/worker-encaixou.js` | Código do Worker que está no ar |
| `site-encaixou/wrangler.jsonc` | Configuração antiga de assets estáticos (15/12). **Não é o que está no ar**: o ar é o Worker acima |
| `manuais/` | Manuais visuais (`login-google.html`) e o índice `README.md` |
| `tests/site-encaixou/` | Testes (Playwright + node:test), gabaritos em `fixtures/` |

## 4. Como publicar

1. Faça commit e push **só** na branch `claude/rumeyarte-criacao-site-q2qe4c`. Nunca na main, e nada de PR sem o Caio pedir.
2. O Worker lê `raw.githubusercontent.com/Rumeyart/Master/claude/rumeyarte-criacao-site-q2qe4c/site-encaixou`. O cache é de 300 s para arquivos e 60 s para HTML, então o site atualiza sozinho em até 5 minutos, sem purge.
3. Atualize a prévia: publique o artefato `EPQUwboeLGsV7NjhJvQcC2` com `file_path` `/home/user/Master/site-encaixou/index.html`, `root` `/home/user/Master/site-encaixou` e `files` com os arquivos que mudaram (ex.: `comunidade/app.js`). Se o publish recusar por arquivo não lido, leia o arquivo publicado antes.
4. Para comentário vindo do artefato: faça a mudança, rode os testes, commit e push, republique, responda **no próprio comentário** e escreva uma linha curta na sessão. Resolva o comentário só quando for um ajuste simples e fechado; se a resposta tiver pergunta, aviso ou escolha de gosto, deixe aberto.
5. Atenção: comentário no manual chega como aviso de webhook com o slug `7f4ed476...`. Esse slug é o **manual do login com Google**, não outro artefato qualquer: abra e leia.

## 5. Testes

```
node --test 'tests/site-encaixou/*.test.js'   # 133 de 133 em 17/12/2026
node --test 'tests/site-tdah/*.test.js'       # 67 de 67 em 16/12/2026 (não mexido em 17/12)
```

- Os principais: `pix.test.js` (trava do Pix), `skills.test.js`, `ferramentas.test.js` e `novidades.test.js` (dados iguais ao gabarito, links em nova aba, filtros, rolagem), `inicial.test.js` (inicial e `/gestao/`), `figura.test.js` (animação da página de gestão).
- O Chromium do Playwright já vem instalado. Não rode `playwright install`.
- Antes de publicar, confira também se não há travessão: `python3 -c "import sys;s=open(sys.argv[1],encoding='utf8').read();print(s.count('\u2014')+s.count('\u2013'))" arquivo`.
- Verificador Hallmark da página de gestão: última rodada com 0 FAIL, 0 WARN e 3 REFLEX (exceções registradas).
- Para mudar dados de skills ou ferramentas, altere o gabarito em `fixtures/`, gere o `.js` de novo e rode os testes. Nunca edite o `.js` à mão.
- **Edição diária das Novidades:** acrescente os cards novos no topo de `comunidade/novidades.js` (campos titulo, aconteceu, ganho, custo, acesso, link, data AAAA-MM-DD, fonte), sem travessão, e rode `node --test tests/site-encaixou/novidades.test.js`. O teste exige que os 8 cards da 1ª edição continuem idênticos e que todo card tenha os campos, data válida, link https e ordem do mais novo para o mais antigo. Só use dados que o Caio mandou, pesquisados e conferidos: nada inventado.

## 6. Pendências conhecidas

1. **Login com Google:** (ATUALIZADO 17/12/2026: agora é pelo Worker, ver seção "Comunidade Encaixada" no fim; o caminho Supabase abaixo ficou para trás) esperando o Caio seguir o manual e avisar "login do Google configurado". Depois disso: botão "Entrar com Google" (supabase-js `signInWithOAuth({ provider: 'google', options: { redirectTo } })`) e uma tabela de comentários com RLS (cada pessoa edita e apaga só o que é seu; quem não entrou só lê). O projeto Supabase `uotxnchfvrgpxwimmefd` é o mesmo do CRM: não mexer no Site URL e conferir que as tabelas do CRM continuam fechadas por `rumeyart_is_admin()`.
2. **Manual do login, passo 2:** o texto da ficha inicial do Google não foi comparado com a página do próprio Google, que está bloqueada na rede da sessão. Se o Caio apontar um nome de botão diferente, corrija.
3. **Links das 7 skills próprias:** continuam como "Link em breve" até o Caio mandar os links.
4. **Filtro de tema:** perguntamos ao Caio se ele prefere botões lado a lado em vez de lista de seleção. Sem resposta.
5. **Botão antigo "Vamos conversar"** (comentário 39d1c44f): falta saber se vale para `/gestao/` ou para a inicial. O código está no commit 797b6ec.
6. **API do Claude no site:** falta saber em qual página e para quê. A chave ficaria no Worker, com login obrigatório.
7. **Versão Rumëyart:** decidir com o Caio se pode ser apagada.
8. **Novidades:** o Caio quer atualização diária e automática. Ainda falta combinar quem gera os cards de cada dia (ele manda o arquivo, ou uma tarefa agendada pesquisa e abre para ele conferir) e se entra um filtro por tema (hoje o filtro é por edição, porque os cards não trazem tema).

## 7. Próximos passos prováveis

- Ligar o login com Google e os comentários por pessoa (depende do item 1).
- Tirar os dados de exemplo do espaço de membros e ligar ao Supabase.
- As 3 ideias do "Gratuito para membros": a Biblioteca viva (mini-caso por item), o Desafio de 7 dias e o Raio-X da rotina (quiz que vira proposta).
- Atualização mensal da biblioteca: 5 a 10 itens novos por mês, sempre a partir de gabarito vetado pelo Caio.

## 8. Como falar com o Caio

Português do Brasil, linguagem direta e simples, com exemplos. Lembre do que já foi combinado. Valide toda informação pelo menos duas vezes antes de passar. Para perguntar, use botões clicáveis. Para propostas de design, mostre print antes. Ele costuma usar tablet ou celular, então um código para ele colar precisa vir num bloco que dê para copiar com um toque.

## 9. Reestruturação do site (brief do Muse, 16/12/2026)

Brief completo em `docs/brief-reestruturacao-2026-12-16.md`: leia antes de qualquer fase. Fases: 0 inventário, 1 arquitetura e narrativa, 2 comunidade completa, 3 retoque UX/UI, 4 motion/Spline, 5 QA e publicação. Commit e push ao fim de cada fase.

**Status: Fase 0 concluída em 17/12/2026.** Adendo do Caio (madrugada de 17/12) em `docs/adendo-completude-painel-2026-12-17.md`: completude acima de economia, implementar melhorias dentro do escopo e registrar aqui.

**Ordem de construção:** (A) inicial comercial com porta Para meu negócio × Comunidade, diagnóstico interativo, FAQ, SEO/llms.txt; (B) comunidade sem dados fictícios, com "Comece aqui"; (C) retoque e QA. Cada bloco termina com commit, push e linha de status abaixo.

**Painel de controle: PENDENTE de permissão direta do Caio.** O painel de verdade fica no CRM (`rumeyart-site-crm/site/crm/js/v-painel.js`, com login e Supabase). O CRM continua sob a regra 7 (não se toca sem permissão do Caio no chat), então nada foi mexido lá. Para começar, o Caio precisa confirmar no chat: (1) pode mexer no painel do CRM; (2) qual pasta publica o `crm.encaixou.ia.br` (`rumeyart-crm` ou `rumeyart-site-crm`, que diferem). O "Painel" do espaço de membros (`comunidade/app.html`) é tela de exemplo pública e não serve para dado real.

### Inventário (Fase 0)

| Item | Estado atual | O que o brief pede |
|---|---|---|
| Rotas | `/` (inicial), `/gestao/` (página antiga de gestão), `/comunidade/` (só redireciona), `/comunidade/app.html` (espaço de membros) | Porta clara **[Para meu negócio] [Comunidade]** no cabeçalho; menus que não se misturam |
| Inicial `/` | 4 seções: `#topo` (hero "Conectamos a ..."), `#portfolio` ("O que já criamos", 4 cards), `#espacos` ("Escolha por qual porta entrar", 2 cards: "Encaixando Ideias" e "Criamos a solução perfeita pra você"), `#servicos` (formulário "Conte onde a sua rotina trava") | Trilha comercial de 10 blocos: hero com fluxo ilustrativo, faixa de confiança, comparativo, 4 ofertas, 3 cenários, 5 passos, modelo comercial, FAQ, CTA final, rodapé |
| `/gestao/` | Hero, "Como otimizamos o seu negócio e a sua rotina" (trilha de passos), convite "Conte onde a sua rotina trava"; 3 links de WhatsApp com texto pronto | Reaproveitar a trilha de passos na seção "Como funciona" (5 passos) |
| Formulário | `#pedido` na inicial (`comunidade/publica.js`): valida nome e ideia, monta a mensagem e abre `wa.me/5511990234473` em nova aba. Não grava em banco. Estado de erro e de "abrindo" existem; não há estado de sucesso real | Estados envio/erro/sucesso testados de verdade |
| Motion atual | Inicial carrega `hairline-kernel.js`, `figura.js`, `encaixe.js`, `fundo.js` (fundo interativo), `entrada.js`. Nenhum Spline | Brief manda remover fundo interativo "solto sem contexto"; Spline em no máximo 1 a 2 pontos |
| Link vazio | `index.html:163`, botão "Abrir o app ↗" com `href="#"` (preenchido por JS no modal do portfólio; conferir na Fase 3) | Nada solto |
| "Em breve" | Só no menu **Gratuito para membros** (3 ideias sem data, `dados.js` EM_BREVE) e nas 7 skills próprias ("Link em breve") | Entregar v1 com conteúdo real ou tirar tarja e rota |
| Espaço de membros: dados de exemplo **públicos** | Seções Início, Comunidade, Cursos e Painel mostram pessoas e números fictícios (Rafael Lima, Lia Mendes, "312 membros", "86 membros", "Curso em 39%", eventos com data "quinta, 18 dez", Mentoria por convite, Pedidos de acesso). O **Painel** (tela de administração) está aberto a qualquer visitante | **Conflita com "não inventar números/depoimentos"**. Fase 2: tirar ou trocar por conteúdo real; Painel não deve aparecer para visitante |
| Ferramentas (comunidade) | Todas as skills (18 repos, por repositório), Ferramentas de bastidores (54), Novidades descomplicadas (8 cards, `novidades.js`), Gratuito para membros (em breve). Todos em arquivo de dados separado | Já atende a regra de dados separados |
| Novidades: automação | O brief diz que o Muse publica todo dia por volta de 8h50. **No Git não há nenhum commit automático** em `novidades.js` até 17/12 (último é o 970dc83, feito à mão). A automação ainda não chegou neste repositório/branch | Confirmar com o Caio por onde o Muse publica (precisa de commit nesta branch para o Worker servir) |
| TODO/FIXME | Nenhum no código do site | |
| Login | Nenhum login funcionando (Google pendente, ver pendência 1) | Não criar login novo; "Gratuito para membros" fica aberto se virar v1 |

### Decisões que a Fase 1 precisa tomar (sugestões, não feitas)
- Onde mora a trilha comercial: na `/` (recomendado, com a porta para a comunidade em destaque secundário) e se `/gestao/` vira redirecionamento ou some (listar antes de apagar: tem uso real via links antigos).
- O que fazer com as seções de exemplo do espaço de membros (Início, Comunidade, Cursos, Painel): esconder até ter conteúdo real é o caminho mais curto e honesto.

### Bloco A concluído (17/12/2026): inicial comercial

O que mudou em `/` (testes em `tests/site-encaixou/comercial.test.js`):
- **Porta entre ambientes** no cabeçalho: [Para meu negócio] [Comunidade], mais "Como funciona", "Perguntas" e o botão "Contar minha ideia".
- **Topo (teste dos 5 segundos):** rótulo com o público, título mantido ("Conectamos a peça que falta no seu negócio"), subtítulo com o mecanismo, um CTA primário ("Contar minha ideia", vai ao diagnóstico), microcopy "Conversa pelo WhatsApp, sem compromisso. Primeiro eu entendo a sua rotina, depois mando a proposta." e a comunidade como segundo caminho, em texto.
- **Trilha nova:** faixa de confiança (4 afirmações verdadeiras) → 01 ofertas (4, por resultado, cada uma marca a área no diagnóstico) → 02 comparativo pronto × sob medida (tabela que vira cards no celular) → 03 projetos próprios e demonstrações (os 4 apps, rotulados como projetos, não clientes) → 04 cenários (3, "não são clientes") → 05 como funciona (5 passos com Você faz / Eu faço / Você recebe e linha que se desenha) → 06 como você paga → 07 perguntas (10, com dados estruturados FAQPage gerados do próprio texto) → 08 diagnóstico → porta da comunidade → rodapé completo.
- **Diagnóstico "Onde a sua rotina trava?"** (`comunidade/publica.js`): 3 perguntas em botões, recomendação de módulo na hora, nome e detalhe opcional, abre o WhatsApp com tudo escrito e a origem. Link de reserva se o WhatsApp não abrir. Validação com mensagem e foco.
- **Origem do contato:** `?origem=`, `?utm_source=` ou `?ref=` ficam na sessão e vão no fim da mensagem como "(origem: ...)". Para o QR da rua em janeiro, use por exemplo `https://encaixou.ia.br/?origem=qr-rua`.
- **Medição:** eventos em `window.dataLayer` (cta_clique, porta_comunidade, portfolio_abrir, diagnostico_resposta, diagnostico_concluido, whatsapp_clique), sem nome, telefone ou texto. Nenhum analytics conectado: nada sai do navegador. Ligar um serviço exige atualizar `/privacidade/` antes.
- **Arquivos novos:** `privacidade/index.html`, `robots.txt`, `sitemap.xml`, `llms.txt` (raiz do site), dados estruturados ProfessionalService e FAQPage, canonical e og próprios.

Decisões tomadas sozinho (revisar com o Caio):
- Textos novos são meus, escritos a partir do brief e das perguntas já aprovadas na `/gestao/` (custo, dados, celular, aprender sistema novo foram copiados de lá).
- Removi da inicial "Feed da comunidade" e "Encontro aberto mensal": ainda não existem, então eram promessa sem data. O card da comunidade agora cita só o que existe (Novidades, 50 skills, 54 ferramentas, apoio).
- A página de privacidade diz que a pessoa pode pedir para apagar as mensagens pelo WhatsApp (direito da LGPD); o Caio precisa confirmar que vai atender.
- O fundo de quadradinhos que reage ao cursor ficou: foi pedido pelo Caio antes (não é "fundo solto").
- O "Painel" de exemplo do espaço de membros continua público até o bloco B.

### Bloco B concluído (17/12/2026): espaço da comunidade (`comunidade/app.html`)

O que mudou (testes em `tests/site-encaixou/comunidade.test.js`, 9 testes):
- **Trilho só com o que é real:** Início e Ferramentas. Saíram as seções com dados de exemplo (nomes e números inventados): Início/Para você e posts de demonstração, Comunidade (Conversas, Mostre seu projeto, Avisos), Cursos (Criando com IA, Biblioteca, Mentoria) e Painel (Espaços, Pedidos, Membros). Endereços antigos (`?secao=painel` etc.) caem no Início sem erro.
- **Comece aqui** (SUBSTITUÍDO em 17/12/2026 pelo mapa Explorar, ver seção "Navegação única" abaixo): busca geral (novidades, skills e ferramentas, resultados agrupados), cartão "Continuar de onde parou", trilha de 4 passos com progresso (ler novidade, escolher skill, conhecer ferramenta, mostrar o que criou pelo WhatsApp). Os passos 1 a 3 se marcam sozinhos ao abrir a tela; tudo fica no aparelho (localStorage `encaixou-trilha`, `encaixou-ultimo`).
- **Salvos:** estrela em cada novidade, skill e ferramenta (`encaixou-salvos`, chave pelo link para não trocar quando entra novidade nova). Estado vazio honesto.
- **Porta de volta:** caixa "Quer isso feito para o seu negócio? Para meu negócio →" acima do café.
- **Skills próprias** (as 7 sem link público): botão "Pedir esta skill pelo WhatsApp ↗" com a mensagem pronta.
- "Gratuito para membros" saiu de Ferramentas: o Raio-X virou o diagnóstico da inicial; a Biblioteca viva são as próprias páginas; o Desafio de 7 dias fica como ideia futura.

Decisões tomadas sozinho (revisar com o Caio):
- **Coleções por objetivo NÃO foram feitas:** exigiriam classificar cada skill/ferramenta por objetivo, e essa classificação não está nos arquivos que o Caio mandou. Não inventei. Se o Caio mandar a lista (objetivo → itens), entra em uma tarde.
- A descrição da página (meta) agora diz "comece aqui, novidades descomplicadas, skills e ferramentas".
- O código antigo de detalhe dos itens de exemplo (`colunaDetalhe`) ficou no `app.js` sem uso; pode sair numa limpeza.

Próximo (bloco C): páginas por serviço/dor (gestão, automação, app/portal, documentos), desempenho, QA final de todas as rotas. Painel de controle segue esperando a permissão do Caio no chat (CRM).

### Bloco C, parte 1 (17/12/2026): páginas por serviço/dor

- Quatro páginas em `site-encaixou/solucoes/`: `gestao/`, `app-e-portal/`, `automacao/`, `documentos/`. Cada uma: dor ("Sinais de que esta peça está faltando"), o que muda (ganho antes da função), peças possíveis, como começa (3 passos), perguntas próprias com FAQPage, Service e BreadcrumbList em JSON-LD, CTA "Contar minha rotina" e links para as outras soluções.
- **São geradas por `scripts/gerar-solucoes.py`** (fora da pasta pública). Para mudar texto: edite o dicionário lá, rode `python3 scripts/gerar-solucoes.py` e os testes. Não edite o HTML gerado à mão.
- O CTA leva para `/?area=<área>#contato` e a área já chega marcada no diagnóstico (`publica.js` compara com os valores dos botões, sem montar seletor com texto da URL; área desconhecida é ignorada).
- `publica.js` agora roda em páginas sem o quadro de apps e sem o formulário (só mede cliques).
- Inicial: cada oferta ganhou "Ver detalhes sobre ..." para a página dela; rodapé lista as 4 soluções e mantém "Página anterior de gestão" (`/gestao/` continua no ar, não foi apagada).
- `sitemap.xml` e `llms.txt` com as 4 páginas; `/privacidade/` explica que trilha e salvos ficam só no navegador.
- Testes: `tests/site-encaixou/solucoes.test.js` (8).

Decisões tomadas sozinho: os textos das 4 páginas são meus, a partir das ofertas e perguntas já publicadas na inicial; nenhum número, preço, prazo ou cliente. Na de automação, a resposta "Quanto custa?" avisa que serviço de IA cobrado por uso aparece separado na proposta.

### Desempenho e QA (17/12/2026, retomada das 05:01)

- Ícone do cabeçalho: nova versão `assets/img/encaixou-icone-128.png` (25 KB no lugar de 115 KB, mesma imagem reduzida) em todas as páginas e no app da comunidade. O teste de identidade aceita as duas.
- Logos dos apps reduzidos para 104 px (até 76 KB → até 20 KB); telas dos apps recomprimidas; logos e ícone do rodapé com carregamento preguiçoso.
- QA: 12 rotas × 3 tamanhos (1440, 1180×820 tablet na horizontal, 390 celular): sem erro de console, sem rolagem lateral, sem link interno quebrado.

### Painel de controle (17/12/2026): `painel-encaixou/`

**Onde está e por quê:** pasta própria na raiz, **fora** de `site-encaixou/` (não vai para o domínio público) e **fora do CRM** (regra: o CRM não se toca sem permissão do Caio no chat; a retomada não deu essa permissão de forma explícita). Prévia privada em artefato (link no relatório). `robots: noindex`.

**Fontes (só reais):** `scripts/gerar-painel-dados.js` gera `painel-encaixou/dados.js` a partir do git (commits por dia, últimos commits), Novidades, Skills, Ferramentas, sitemap e arquivos de teste. `painel-encaixou/pendencias.js` é editado à mão: o que depende do Caio (tirado deste bastão). Para atualizar: `node scripts/gerar-painel-dados.js`.

**Tela:** topo com busca (Ctrl+K ou /), "+ Novo" (itens do CRM abrem o CRM em nova aba; "+ Novidade" mostra como publicar), período 7/28 dias, Atualizar, densidade compacta, horário dos dados e saúde. Faixa "Precisa de você" (pendências altas e avisos automáticos: dados com mais de 1 dia, Novidades paradas há mais de 1 dia). 5 indicadores (Esperando você, Novidades, Mudanças no site com comparação e tendência, Biblioteca, Testes). 2 gráficos (ritmo de construção; ferramentas por preço). 8 áreas: Comercial, Financeiro, Visitas e cliques e Agenda em estado **conectar** (sem número, com passo a passo); Operação, Site, Conteúdo e Sistema com dado real. Listas de últimas novidades (fonte, "virar vídeo" copia roteiro) e últimas mudanças (link do commit). Coluna lateral: hoje e próximos passos, atalhos, integrações.

**Interação:** todo cartão abre detalhe sobre a tela (explicação, números, gráfico ou lista, filtros que ficam salvos, ações), com endereço próprio (`#id`, recarrega no mesmo detalhe), Esc/×/Voltar fecham e o foco volta ao cartão. Áreas: fixar, mover antes/depois, ocultar (menu ⋯), arrastar no computador, "Voltar ao padrão". Esqueleto enquanto monta; erro em um cartão não derruba os outros.

**Testes:** `tests/painel/painel.test.js` (14). A suíte completa agora é `node --test tests/site-encaixou/*.test.js tests/painel/*.test.js`.

**Para ligar ao CRM (quando o Caio autorizar):** Comercial, Financeiro e Operação passam a ler o Supabase com login; o padrão de cartões e detalhe é o mesmo.

### Novidades: 2ª edição (17/12/2026)

- 7 cards novos no topo de `comunidade/novidades.js`, gerados do gabarito `tests/site-encaixou/fixtures/novidades-2026-12-17.md` (texto do Caio sem mudança). Os 8 da 1ª edição vêm logo depois, na mesma ordem.
- Campo novo `edicao` (dia em que o card entrou no feed): a página agrupa e ordena por ele, e dentro da edição vale a ordem do arquivo. Antes agrupava pela data do fato, o que misturaria as edições. Os 8 antigos receberam `edicao: 2026-12-16` (a data da 1ª edição já registrada no arquivo).
- Campo opcional `instagram {formato, texto}` guardado no dado (gancho para post); não aparece na página.
- Única mudança no texto (regra sem travessão): travessão vira "; " e "15–17/12" vira "15 a 17/12".

### Comunidade: navegação única, exploração livre e mini-cards (17/12/2026)

Pedido do Caio depois de ver ao vivo (arquivo `ajuste-comunidade-navegacao-cards-2026-12-17.md`).
- **Um menu só:** saiu a barra de ícones (casinha/ferramenta). A barra lateral tem marca, Explorar, Novidades descomplicadas, Todas as skills, Ferramentas de bastidores, Salvos (com contador), o café "Seja um apoiador", a porta "Para meu negócio →" e o tema no rodapé. Ativo marcado com borda e faixa lateral (`aria-current="page"`). No computador e no tablet na horizontal fica fixa ao rolar; abaixo de 960 px vira bloco empilhado no topo, 2 colunas, todos os destinos à vista.
- **Explorar no lugar do Comece aqui:** sem passos, sem progresso, sem etapa de WhatsApp. Mapa com 5 escolhas (Novidades, Skills, Ferramentas, Salvos, Seja um apoiador), cada uma com uma frase e contagem tirada dos dados; convite "Se quiser, comece pela novidade do dia"; busca geral e "Continuar de onde parou" ficaram. O progresso antigo (`encaixou-trilha`) é apagado do aparelho ao abrir.
- **Estado no endereço:** seção, menu, filtro (`categoria`, `selo`, `ordem` quando não é o padrão) e busca (`busca`) vão para a URL com `replaceState`. Recarregar, puxar para atualizar ou sair e voltar pelo navegador cai na mesma tela, com filtro, busca e rolagem. Não há botão de voltar.
- **Cards de Novidades:** um por linha, borda e sombra mais fortes, mais respiro. Prévia: data, selo de custo (só quando o texto começa por Pago, Grátis ou Freemium), salvar, fonte, título, resumo (primeira frase do "o que aconteceu", 2 linhas). Quatro mini-cards (O que aconteceu, Ganho real, Custo previsto, Como ter acesso já), 2x2 no tablet e empilhados no celular. Clique amplia sobre a tela crescendo do lugar do mini-card, fundo escurecido, texto inteiro, fonte e data, botão "Abrir fonte ↗" em nova aba. Fecha ao clicar fora, Esc ou X; rolagem, filtro e busca intactos; foco volta ao mini-card. Movimento reduzido: só aparece, sem escala.
- **Gratuito para membros**: RESTAURADO depois (ver seção "Gratuito para membros restaurado" no fim).
- Testes: `comunidade.test.js` reescrito (menu único, Explorar sem passos, recarregar e voltar em Novidades, Skills e Ferramentas, celular) e `novidades.test.js` com mini-cards (ampliar, fechar fora/Esc/X, foco, salvar não abre, movimento reduzido, 2x2 e empilhado). Suíte: 183/183.

### Comunidade Encaixada: nome, entrada e login com Google (17/12/2026)

Pedido do Caio (arquivo `comunidade-encaixada-login-google-2026-12-17.md`), junto com o ajuste de navegação.
- **Nome:** "Comunidade Encaixada" no título da página, descrição, og/twitter, marca da barra lateral e topo do Explorar (o nome recolhido em cabeçalho, com "Encaixada" no laranja-sinal). Marca geral segue encaixou.ia.
- **Entrada:** só aparece quando o login está configurado e a pessoa não entrou. Nome grande em Geologica 300 (mesma letra e peso do título do início), linha "Aprenda, compartilhe e monte a peça que faltava no seu negócio, junto.", os 4 destinos de dentro, botão oficial do Google (pt-BR, popup), texto LGPD (nome, e-mail e foto; cookie 30 dias; sem banco) com link para `/privacidade/#comunidade`, e a porta para o negócio.
- **Depois de entrar:** volta para a mesma tela do endereço (seção, filtro, busca). Nome, foto, e-mail, "Sair da conta" e "Meus dados e apagamento" no rodapé da barra lateral.
- **Estados:** carregando; erro de login com mensagem e "Tentar de novo" (nonce novo); botão do Google que não carregou; sessão vencida ("Sua sessão expirou...", mesma tela); **login não configurado** = comunidade aberta como antes, com aviso no menu, sem botão.
- **Servidor:** `cloudflare/worker-encaixou.js` ganhou `/api/auth/config`, `/api/auth/eu`, `/api/auth/google`, `/api/auth/sair`. Confere assinatura (JWKS do Google), `iss`, `aud`, `exp`, `iat`, `email_verified`, `nonce` (cookie `__Host-enc_nonce`, uso único). Pessoa = `sub`. Sessão em `__Host-enc_sessao` (HMAC com `SESSION_SECRET`, HttpOnly, Secure, SameSite=Lax, 30 dias). Login e sair exigem `Origin` do próprio site; sair exige `X-CSRF` da sessão. Respostas `no-store`.
- **NÃO está no ar ainda:** o Worker é colado à mão no painel da Cloudflare (este ambiente não tem credencial da Cloudflare). Até colar o código novo e criar as duas configurações, o site continua aberto com o aviso "login ainda não configurado".
- **Parâmetros para o Muse** (manual `manuais/comunidade-encaixada-login.md`):
  1. Fluxo: Google Identity Services, ID token verificado no Worker, popup. Sem client secret.
  2. Origens JavaScript autorizadas: `https://encaixou.ia.br` e `https://www.encaixou.ia.br` (os dois servem o site).
  3. URLs de redirecionamento: nenhuma.
  4. Configurações no Worker: `GOOGLE_CLIENT_ID` (texto, público) e `SESSION_SECRET` (Secret, 32+ caracteres aleatórios).
  5. Páginas: início `https://encaixou.ia.br/` (existe), privacidade `https://encaixou.ia.br/privacidade/` (existe, seção `#comunidade` atualizada), termos: **não existe** (campo opcional no Google).
- **Pendente:** (a) colar o Worker e configurar (Muse/Caio); (b) teste de ponta a ponta com conta Google real, só possível depois de (a); (c) **Salvos por pessoa**: continuam só no aparelho. Falta um KV na Cloudflare (ex.: binding `SALVOS`) e as rotas `GET/PUT /api/salvos` chaveadas pelo `sub`, com Origin e X-CSRF; o app já tem o `sub` na sessão e o CSRF à mão. Não finge que sincroniza.
- Testes: `tests/site-encaixou/worker-auth.test.js` (18, token e sessão com chave RSA gerada no teste) e `tests/site-encaixou/entrada.test.js` (9, Google e rotas simulados). Suíte: 210/210.

### Gratuito para membros restaurado (17/12/2026)

Pedido do Caio depois da verificação ao vivo do Muse (a seção não aparecia em lugar nenhum).
- **Onde estava:** foi removido no commit `ff756f8` (bloco B, saída dos dados de exemplo). Não existia em outra área.
- **Onde ficou agora:** destino nomeado na barra lateral (entre Ferramentas de bastidores e Salvos), card no mapa da Explorar e endereço `comunidade/app.html?secao=skills&menu=gm` (recarregar mantém a tela).
- **Conteúdo:** as 3 ideias originais, com o texto de 16/12 sem mudança, guardadas em `comunidade/dados.js` (`GRATUITO`). Cada card tem um selo com o estado real e uma linha "Hoje:" dizendo o que já existe, sem data:
  1. Biblioteca viva "Peças prontas": **Em construção**. Skills e ferramentas já abertas (botão leva às skills); mini-casos por item ainda não escritos.
  2. Desafio de 7 dias "Primeira peça no lugar": **Ideia, sem data**. Sem turma nem data.
  3. Raio-X da rotina: **Primeira versão no ar**. É o diagnóstico "Onde a sua rotina trava?" da página inicial (link `../#contato`).
- A palavra "em breve" não aparece (o teste de conteúdo real continua proibindo). A tela de entrada do login segue listando 4 destinos, como pedido.
- Teste novo em `comunidade.test.js`; a lista de destinos e o mapa da Explorar nos testes passaram a incluir o item. Suíte: 211/211.

### Login: client ID ligado (17/12/2026, depois da configuração do Muse no Google Cloud)

- Google Cloud feito pelo Muse: projeto Encaixou (`encaixou-518013`), consentimento Externo "Comunidade Encaixada" em produção, escopos openid/e-mail/perfil, origens `https://encaixou.ia.br` e `https://www.encaixou.ia.br`, **sem** URI de redirecionamento. O client secret ficou só no console do Google: não é usado, não pedir.
- Client ID público ligado como padrão no Worker (`CLIENT_ID_PUBLICO` em `cloudflare/worker-encaixou.js`; a variável `GOOGLE_CLIENT_ID`, se existir, substitui). O teste só aceita esse ID, e só no Worker.
- **Bloqueio (fora do alcance desta sessão):** o Worker do encaixou.ia.br não está publicado com o código novo. O conector Cloudflare desta sessão enxerga outra conta (só o Worker `sagrado-aroma`), e não há credencial da conta rumeyacriacao no ambiente. Falta o Muse/Caio: (1) colar `cloudflare/worker-encaixou.js` no Worker e implantar; (2) criar o **Secret `SESSION_SECRET`** (32+ caracteres aleatórios) em Settings > Variables and Secrets. Passo a passo em `manuais/comunidade-encaixada-login.md`.
- Enquanto isso, `https://encaixou.ia.br/api/auth/config` responde 404 e a comunidade fica aberta com o aviso "login ainda não configurado" (conferido ao vivo). Assim que os dois passos forem feitos, a entrada aparece sozinha: o frontend não precisa de mudança.
- Conferido: as chaves públicas reais do Google (JWKS) importam com o mesmo código do Worker; o emissor real é `https://accounts.google.com`.
- Teste de ponta a ponta com conta Google real: **pendente**, só depois dos dois passos acima. Roteiro: aba anônima em `/comunidade/app.html?secao=skills&menu=nv` → entrada → Fazer login com o Google → volta para Novidades com nome e foto → recarregar mantém → Sair da conta volta para a entrada.

### Pedido: entrada com e-mail/senha ou Google (17/12/2026), DECISÃO PENDENTE do Caio

Pedido (arquivo `comunidade-encaixada-login-email-senha-2026-12-17.md`): tela de login obrigatória com Google e e-mail/senha lado a lado; conteúdo atrás do login; senha com hash forte no servidor (Argon2id ou bcrypt), confirmação de e-mail, "esqueci minha senha" com link de uso único, limite de tentativas, erro genérico, cookie HttpOnly e CSRF; mesma pessoa uma conta só (Google e senha com o mesmo e-mail verificado se encontram).

**Por que parou para perguntar:** o site hoje não tem banco nem envio de e-mail. O login Google atual (Worker) não guarda nada. Conta com senha exige as duas coisas, e cada caminho mexe em algo que precisa do Caio:
- **A. Supabase novo, só da comunidade (recomendado):** o Supabase Auth já faz bcrypt, confirmação de e-mail, recuperação com link de uso único e limite de tentativas, no plano grátis. O Worker troca a sessão do Supabase por um cookie HttpOnly próprio e liga contas Google e senha pelo e-mail verificado. Precisa: Muse criar um projeto novo no Supabase (separado do CRM) e passar a URL e a chave pública (anon). Envio de e-mail: o do Supabase serve para começar (limite baixo, poucas mensagens por hora); para valer, ligar um SMTP próprio depois.
- **B. Supabase do CRM (`uotxnchfvrgpxwimmefd`):** mesmo recurso, sem projeto novo, mas mexe nas configurações de autenticação do projeto do CRM. Regra: o CRM não se toca sem permissão explícita do Caio no chat.
- **C. Tudo no Cloudflare (D1 + Worker):** banco D1 grátis, mas hash forte (Argon2id/bcrypt) estoura o limite de CPU do plano grátis dos Workers; precisaria do plano pago (US$ 5/mês) e de um serviço de e-mail com chave (ex.: Resend). Gasto precisa de autorização.

Enquanto não houver decisão: nada mudou no site. Lembrete: o login Google também só liga depois de colar o Worker novo e criar o Secret `SESSION_SECRET` (seção anterior).

**Decisão do Caio (17/12/2026, no chat):** (1) contas em um **Supabase novo, só da comunidade**, separado do CRM; (2) **enquanto o login não funcionar, a comunidade fica aberta** com o aviso atual; a tela de login vira obrigatória sozinha quando Worker + Supabase estiverem prontos.

**Próxima sessão, plano combinado (não começar antes de ter a URL e a chave pública do projeto novo):**
1. Pedir ao Caio/Muse: URL do projeto (`https://<ref>.supabase.co`) e chave **anon/publishable** (pública). Nunca a `service_role`. Adicionar o host do projeto à rede do ambiente (update_environment) para testar.
2. Frontend (`comunidade/app.js`): na entrada, Google em destaque, divisor "ou", abas "Entrar" e "Criar conta" (as duas visíveis), olho mostrar/ocultar, regra "mínimo 8 caracteres, com letra e número" na tela, "Esqueci minha senha". Usa supabase-js só para `signUp`, `signInWithPassword`, `resetPasswordForEmail`, `updateUser({password})` (vindo do link de recuperação) e, logo em seguida, troca o token por cookie HttpOnly no Worker e faz `signOut` local (nada de token guardado no navegador).
3. Worker: rota `POST /api/auth/supabase` (Origin + JSON) que confere o access token em `GET <SUPABASE_URL>/auth/v1/user` (cabeçalho `apikey` = chave pública), exige `email_confirmed_at`, e abre a mesma sessão `__Host-enc_sessao`. Chave de conta = **e-mail verificado em minúsculas** (Google também passa a gravar `conta` = e-mail verificado), para Google e senha serem a mesma pessoa e os Salvos (quando sincronizarem) não duplicarem. Configuração nova no Worker: `SUPABASE_URL` e `SUPABASE_ANON_KEY` (as duas públicas).
4. Mensagem de erro genérica ("E-mail ou senha não conferem"), sem dizer se o e-mail existe. Limite de tentativas: o do Supabase (Auth > Rate Limits) + atraso no frontend após erros.
5. E-mail: começar com o envio padrão do Supabase (limite baixo, poucas mensagens por hora, só para testar) e deixar registrado; para valer, SMTP próprio. Não fingir envio.
6. Testes com Supabase simulado (rotas mockadas) e Worker com fetch falso; depois teste real com conta de teste criada pelo Caio.
Passo a passo para o Muse: `manuais/comunidade-encaixada-login.md`, seção "Supabase".

## Login com e-mail e senha ou Google: NO AR (17/12/2026, commit 0f3ac37 e seguinte)

**Como ficou**
- Contas no Supabase **Comunidade Encaixada** (`sizpkvkmihgcwdjkkhsd`, org Rumeyart Criação, Free, sa-east-1). O CRM não foi tocado.
- `site-encaixou/comunidade/conta.js` tem a configuração pública: URL do projeto, chave publishable `sb_publishable_Qc0J...` e client ID do Google. Tem também a chave `exigirLogin`.
- A biblioteca `vendor/supabase-2.120.1.js` está guardada no repositório (licença MIT ao lado).
- `app.js` desenha a tela de entrada:
  - Google à esquerda e e-mail/senha à direita (empilhados no celular);
  - abas Entrar e Criar conta, olho na senha, regra de 8 caracteres com letra e número;
  - "Esqueci minha senha", "mandar confirmação de novo" e "Continuar sem conta" (só com o login opcional);
  - limite de tentativas na tela (espera depois de 3 erros) e mensagens que não revelam se um e-mail tem conta;
  - volta para a seção de onde a pessoa saiu (guardada em `encaixou-voltar` quando ela vai para o e-mail).
- Google entra por ID token (GIS + `signInWithIdToken`, nonce com hash), sem client secret. O botão aparece sozinho quando `/auth/v1/settings` disser `google: true`.
- Salvos: a lista do aparelho se junta à da conta ao entrar e depois acompanha cada estrela. Sem a tabela no banco, continua só no aparelho, sem quebrar nada. Sair apaga a sessão e os Salvos deste aparelho.
- O perfil tem "Sair da conta", "Apagar minha conta" (função `apagar_minha_conta`) e "Meus dados".
- `app.html` ganhou CSP (scripts só do próprio site, do Google GIS e do Cloudflare Insights; conexões só com o Supabase da comunidade e com o Google).
- Worker: voltou à versão no ar (c007dee). A rota `/api/auth`, o `SESSION_SECRET` e `worker-auth.test.js` saíram. **Não é preciso colar Worker.**
- Privacidade (`#comunidade`) reescrita para as contas novas.
- Manual: `manuais/comunidade-encaixada-login.md` (reescrito). SQL: `comunidade-supabase/schema.sql`. E-mails: `comunidade-supabase/emails/`.
- Testes: `tests/site-encaixou/entrada.test.js` (13, com Supabase e Google simulados). A suíte inteira passa: 197/197.

**Decisões (rulings)**
- A sessão fica no armazenamento do navegador (supabase-js), não em cookie HttpOnly. CSRF não se aplica, porque o token vai no cabeçalho e não em cookie.
  - Por quê: o site é estático e o caminho do cookie dependia do Worker, que ninguém conseguiu colar.
  - Proteção no lugar: CSP restrita e nenhuma senha guardada.
  - Custo se der errado: um XSS poderia ler o token. Para ter cookie HttpOnly, seria preciso voltar a um Worker proxy.
- "Conteúdo atrás do login" é só na tela. Os arquivos de conteúdo (skills.js etc.) continuam públicos por endereço direto, porque o site é estático.
- `exigirLogin` ficou **false**, por decisão do Caio ("fica aberta até funcionar"). Teste ao vivo: o envio padrão do Supabase já devolveu 429 (limite de e-mail por hora) no segundo cadastro. Sem SMTP próprio, cadastro novo trava.

**Teste ao vivo (encaixou.ia.br, como visitante, tablet e celular)**
- A comunidade abre com "Entrar ou criar conta" e sem rolagem lateral. A entrada aparece lado a lado no tablet e empilhada no celular.
- Login com senha errada: mensagem genérica vinda do Supabase real. Esqueci a senha: mensagem neutra.
- Criar conta: "Muitas tentativas..." (429 do limite de e-mail). Antes disso, via API, um cadastro de teste foi aceito com `confirmation_sent_at`.
- Não deu para testar entrar e sair com uma conta confirmada: não há caixa de e-mail de teste e a sessão não tem chave de administrador. Fica para o Caio (passo 7 do manual).

**Pendências (em ordem)**
1. Muse rodar `comunidade-supabase/schema.sql` no SQL Editor do projeto da comunidade (sem isso, os Salvos ficam só no aparelho e "Apagar minha conta" cai no WhatsApp).
2. Muse ligar o Google no Supabase com o client ID (secret em branco se o painel aceitar; se não aceitar, o segredo vai direto do console do Google para o painel, nunca pelo chat).
3. SMTP próprio (Resend, Brevo, SES...): pode ter custo e precisa de DNS (SPF/DKIM). Depende de autorização do Caio. Depois, subir os limites de e-mail.
4. Colar os 3 modelos de e-mail em português no painel e ajustar as regras de senha (manual, passos 4 e 5).
5. Apagar o usuário de teste `teste.claude.1797522590@encaixou.ia.br` em Authentication > Users.
6. Caio testar criar conta, confirmar, entrar, salvar, sair e "esqueci" com o e-mail dele. Depois trocar `exigirLogin` para true.

**Atualização (17/12/2026, decisão do Caio por pergunta clicável: "Liga junto com o Google")**
- `exigirLogin` agora vale `'google'`. Ao abrir, o app pergunta ao Supabase (`/auth/v1/settings`, até 4 s) se o Google está ligado. Se estiver, o login vira obrigatório sozinho, sem mexer no código. Se não estiver, a comunidade fica aberta com "Entrar ou criar conta".
- Motivo: o e-mail de teste do Supabase só entrega para membros da equipe no Supabase e manda poucos por hora (documentação conferida em duas páginas). Por isso, cadastro por e-mail e senha não funciona para o público sem um SMTP próprio. O Google não depende de e-mail.
- Testes: `_harness.js` impede o navegador de teste de achar o Supabase real (assim, ligar o Google no painel não muda os testes). 198/198.
- Para o Google funcionar, falta só o passo 2 do manual (ligar o provedor no painel do Supabase com o client ID).
- **Ao vivo, mesmo dia:** o Muse ligou o Google no Supabase (`/auth/v1/settings` diz `google: true`). O login virou obrigatório sozinho. Visitante novo vê só a tela de entrada, com o botão oficial "Continuar com o Google" (tablet e celular, sem rolagem lateral). Ajuste feito: retângulo branco em volta do botão no tema escuro (`color-scheme: light` no iframe).
- O login real com uma conta Google não foi feito por mim (não tenho conta Google na sessão). Fica para o Caio testar.
- Continuam pendentes: rodar o `schema.sql` (Salvos na conta e apagar conta), os modelos de e-mail, o SMTP próprio (para e-mail e senha valerem para o público) e apagar o usuário de teste.
- Botão do Google conferido ao vivo, sem o retângulo branco (precisou de `!important`, porque a folha `gsi/style` do Google sobrescrevia a regra).
- Cadastro por e-mail travado no Supabase (limite por hora ou endereço fora da equipe): a tela agora diz "O cadastro com e-mail ainda não está aberto para todo mundo. Use Continuar com o Google". Entrar com e-mail e senha de quem já tem conta confirmada continua funcionando.

### Porta fechada com o Google (17/12/2026, mensagem do Muse com a decisão do Caio)
- O Muse confirmou o Google **ENABLED** no Supabase da comunidade, com o client ID público e o **Client Secret vazio** (o painel aceitou). A regra `exigirLogin: 'google'` fechou a porta sozinha, sem mudar código.
- Ao vivo, como visitante (tablet e celular):
  - só aparece a tela de entrada, sem "Continuar sem conta" e sem nada do conteúdo;
  - o botão oficial do Google aparece clicável ao lado de e-mail e senha, sem rolagem lateral.
- Teste do botão até o seletor de conta (sem digitar nenhuma credencial): abriu o popup do Google em `accounts.google.com`, "Faça login · Prosseguir para encaixou.ia.br". Parâmetros conferidos: client ID público, `scope=openid email profile`, `response_type=id_token`, nonce com hash de 64 hex, `origin=https://encaixou.ia.br`, `prompt=select_account`.
- O popup mostra "encaixou.ia.br" e não "Comunidade Encaixada": o nome só aparece quando a marca do app é verificada pelo Google (Google Auth Platform > Branding). Não é erro.
- Login completo com uma conta Google real: não feito por mim (sem conta Google na sessão). Fica para o Caio.

### PEDIDOS DE DECISÃO OU CONFIRMAÇÃO PARA O CAIO (o Muse leva)
1. **DNS do Resend:** para o Resend mandar e-mail como `@encaixou.ia.br`, é preciso criar registros DNS (SPF, DKIM e às vezes MX/return-path) no domínio. Pela regra fixa, mudar DNS precisa de autorização escrita do Caio no chat. Plano gratuito, sem gasto. Pergunta: **autoriza o Muse a criar esses registros DNS?**
2. **Rodar `comunidade-supabase/schema.sql`** no SQL Editor do projeto da comunidade (não o do CRM). Sem isso, os Salvos ficam só no aparelho e "Apagar minha conta" cai no WhatsApp. Não custa nada nem mexe no CRM. Pergunta: **o Muse pode rodar?**
3. **Teste do Caio:** entrar com o Google, marcar uma estrela, sair e entrar de novo.
4. Quando o Resend estiver ligado: colar os 3 modelos de `comunidade-supabase/emails/`, subir o limite de e-mails por hora no Supabase, me avisar, e eu testo criar conta e esqueci minha senha ao vivo.
5. Apagar o usuário de teste `teste.claude.1797522590@encaixou.ia.br` (Authentication > Users).

### E-mails em português e convite (17/12/2026)
- O Muse confirmou o Resend gratuito ligado como SMTP do Supabase (remetente `comunidade@encaixou.ia.br`, domínio verificado, entrega testada na caixa do Caio). Limite grátis: 3.000 por mês e 100 por dia.
- Modelos em `comunidade-supabase/emails/`: `convite.html` (novo), `confirmar-cadastro.html`, `recuperar-senha.html` e `mudar-email.html`. Todos têm botão laranja, o endereço do link escrito embaixo e texto neutro.
- **Os modelos só mudam pelo painel do Supabase** (a API de configuração pede chave de administrador, que não usamos). A tabela com o assunto e o link de cada arquivo está no manual, passo 4. **PEDIDO PARA O MUSE:** colar os 4 modelos.
- O convite feito pelo painel cai na página inicial (Site URL). Agora a página inicial manda sozinha para a comunidade qualquer link com `access_token` ou `error_code` no endereço. Na comunidade, `type=invite` abre a tela "Convite aceito, crie a sua senha".
- Testes: o `_harness.js` agora barra o Supabase real por rota do Playwright, porque a regra de DNS não valia atrás do proxy, e com o Google ligado 5 testes falhavam. Resultado: 200/200.

### SQL dos Salvos (17/12/2026): AUTORIZADO pelo Caio, esperando o Muse rodar
- O conector Supabase desta sessão só enxerga o projeto `vpol-operacao` (outra organização). Ele não alcança `sizpkvkmihgcwdjkkhsd`, então não rodei nada por ele.
- O SQL completo foi colado na sessão para o Muse rodar no SQL Editor do projeto **Comunidade Encaixada**. É o mesmo de `comunidade-supabase/schema.sql`.
- Antes de rodar, conferido de fora: `/rest/v1/salvos` responde `PGRST205` (tabela não existe) e `/rpc/apagar_minha_conta` responde `PGRST202` (função não existe).
- Depois que o Muse confirmar, eu confiro de fora:
  - visitante sem login lendo `salvos` tem que dar "permissão negada" (e não mais "não existe");
  - a função tem que existir e recusar visitante.
- O teste com conta logada (estrela vai para a conta, aparece em outro aparelho, apagar conta) fica para a conta do Caio. Não consigo confirmar uma conta de teste sem caixa de e-mail.

### ESTADO EM 17/12/2026, 14:16 BRT (conferido pelo Muse ao vivo)
**No ar e entregue (não refazer):**
- porta de login fechada, com "Continuar com o Google" clicável ao lado de e-mail e senha;
- client ID público;
- Google ligado no Supabase;
- Resend verificado, com SMTP;
- SQL dos Salvos autorizado pelo Caio.

**No repositório (commitado e no GitHub, branch `claude/rumeyarte-criacao-site-q2qe4c`):**
- `comunidade-supabase/schema.sql` (commit 0f3ac37);
- os 4 modelos de e-mail em `comunidade-supabase/emails/` (commit 71f7999): `convite.html`, `confirmar-cadastro.html`, `recuperar-senha.html` e `mudar-email.html`;
- o link do convite corrigido (a página inicial leva para a comunidade).

**Falta só ação no painel do Supabase da comunidade (`sizpkvkmihgcwdjkkhsd`) e o teste do Caio:**
1. Muse: rodar o `schema.sql` no SQL Editor. Conferido de fora às 14:16: a tabela `salvos` ainda não existe (`PGRST205`).
   - **Não tentar pelo conector Supabase desta sessão:** ele só alcança outro projeto.
2. Muse: colar os 4 modelos e os assuntos (manual `manuais/comunidade-encaixada-login.md`, passo 4).
3. Caio: teste logado, nesta ordem:
   - entrar com o Google;
   - marcar uma estrela e conferir em outro aparelho;
   - criar conta por e-mail e confirmar pelo link;
   - "Esqueci minha senha";
   - opcional: "Apagar minha conta" (não tem volta).
4. Depois do SQL, a próxima sessão confere de fora: ler `salvos` sem login tem que dar "permissão negada" (e não mais "não existe").

### Salvos: a tabela criada no painel ficou em OUTRO formato (17/12/2026, conferido de fora)
- O Muse relatou "SQL rodado", mas a tabela que existe tem as colunas `usuario_id, item_tipo, item_id, criado_em`. O nosso `schema.sql` cria `user_id, chave, criado_em`. Ou seja, foi rodado outro SQL, e não o do repositório.
- Prova pela API com a chave publishable:
  - `select=chave` → `42703 column salvos.chave does not exist`;
  - `select=user_id` → `42703` (sugere `item_id`);
  - `select=*` → `42501 permission denied` (a tabela existe e está fechada para visitante, o que está certo);
  - `rpc/apagar_minha_conta` → `42501` (a função existe e recusa visitante, o que está certo).
- Efeito: com o formato errado, os Salvos de quem entra ficam só no aparelho. O site percebe o erro e segue sem quebrar.
- Sobre o aviso "API DISABLED" da página de Policies: a API responde à tabela (deu 42501, não "não existe"). O aviso fala do visitante sem login, e fechar para ele é o que queremos. Nosso SQL libera só para quem está logado (`grant ... to authenticated`). **Não é preciso ligar nada na Data API.**
- **PEDIDO PARA O MUSE:** rodar `comunidade-supabase/corrigir-salvos.sql` no SQL Editor do projeto da comunidade.
  - Ele não apaga nada: move a tabela antiga para o schema `arquivo`, recria a do formato certo e troca a função `apagar_minha_conta` pela do site.
  - No fim, ele mostra as colunas, e tem que aparecer `user_id, chave, criado_em`.
- Depois disso, a próxima sessão confere de fora: `select=chave` tem que dar `42501` (fechada para visitante), e não mais `42703`.
- Continua faltando o teste logado do Caio.

- **Decisões do Caio (17/12/2026): SIM para as duas.**
  - Apagar `arquivo.salvos` se estiver vazia.
  - Apagar o usuário de teste `teste.claude.1797522590@encaixou.ia.br`.
  - As duas coisas estão em `comunidade-supabase/limpeza-final.sql`, que tem proteções: só apaga a tabela se estiver vazia, e o usuário só se nunca confirmou o e-mail.
  - Ordem para o Muse: 1) `corrigir-salvos.sql`; 2) `limpeza-final.sql`. O resultado esperado da conferência é `tabela_antiga = 0`, `usuario_teste = 0`.
  - Às 17/12 (depois do "sim"), a correção ainda NÃO tinha sido rodada: `select=chave` continuava dando 42703.

### Salvos corrigidos e limpeza feita (17/12/2026, conferido de fora)
- O Muse rodou `corrigir-salvos.sql` e depois `limpeza-final.sql`, os dois com Success. O schema `arquivo` não existe mais, e o usuário de teste foi apagado.
- O que eu conferi com a chave publishable:
  - `select=chave` e `select=user_id,chave,criado_em` → **42501** (a tabela está no formato certo e fechada para visitante);
  - `select=usuario_id` → 42703 (o formato antigo sumiu);
  - um visitante tentando gravar → 42501;
  - a função `apagar_minha_conta` → 42501 para visitante;
  - nas configurações do login, Google e e-mail estão ligados.
- O aviso "API DISABLED" continua na tela de Policies e está correto: ele mostra que o visitante não tem permissão. Não mexer.
- **Falta só o teste do Caio logado:**
  1. entrar com Google;
  2. estrelar um item;
  3. abrir em outro aparelho e ver a estrela;
  4. criar conta por e-mail e confirmar pelo link;
  5. usar "esqueci minha senha";
  6. (opcional) "Apagar minha conta" com uma conta de teste.
- Se o teste falhar: pedir print da tela e o horário. Os logs ficam no painel do Supabase, em Logs → Auth / API. A chave secreta não é necessária para isso.

### Entrada da comunidade em card único (17/12/2026, pedido do Caio pelo Muse)
- A tela de entrada (`telaEntrada`/`formulario` em `comunidade/app.js`, bloco no fim de `app.css`) agora é **um card só, centralizado**. Ordem dentro do card:
  1. título "Comunidade Encaixada";
  2. e-mail;
  3. senha (com o olho para mostrar e ocultar);
  4. botão **Entrar**;
  5. "ou";
  6. botão **Continuar com o Google**;
  7. links "Criar conta" e "Esqueci minha senha";
  8. link "Privacidade".
- Saíram: o subtítulo, a lista do que tem dentro, as abas, "um toque, sem senha nova", o texto longo da LGPD e "Para meu negócio".
- "Criar conta" e "Esqueci minha senha" trocam o conteúdo do mesmo card.
- **Botão do Google no esquadro:**
  - o Google recebe a largura exata da coluna (`larguraGoogle`, de 200 a 400 px) e usa o formato `rectangular`;
  - o iframe dele vem 20px mais largo, com margem de -10px de cada lado;
  - por isso `.entrada-google` é `display: block`, e o grid da `.entrada` usa `minmax(0, 1fr)`, para o card não crescer.
  - Campos e Entrar usam canto de 4px, igual ao do botão do Google.
- **Conferido ao vivo** (commit 799a92d):
  - tablet deitado 1180×820: campos, Entrar e Google com x=423 e largura 334;
  - celular 390: x=37 e largura 316, sem rolagem lateral;
  - o clique no Google abre accounts.google.com com o client_id certo, `openid email profile`, `id_token` e nonce de 64 caracteres.
- Testes: `entrada.test.js` confere o card centralizado, o esquadro (incluindo o botão visível do Google simulado com a moldura de ±10px), a ausência de texto de explicação, e celular 390/360 e tablet em pé. Suíte completa 201/201.

### Fundo do site na entrada e fim do "continuar de onde parou" (17/12/2026, pedido do Caio pelo Muse)
- **"Continuar de onde parou" saiu** da tela inicial da comunidade (Explorar). O bloco e a gravação da chave `encaixou-ultimo` foram removidos do `app.js`. O teste em `comunidade.test.js` garante que o bloco não volta.
- **Fundo da entrada igual ao do início:**
  - `app.html` carrega `../assets/js/hairline-kernel.js`, `figura.js` e `fundo.js` e tem o `<div class="fundo">` no começo do `<body>`;
  - as regras ficam no fim do `app.css`.
  - O fundo só aparece com `html:has(.app-entrada)`. Dentro da comunidade ele fica com `visibility: hidden`, e não `display: none`: o fundo segue o cursor, e com tamanho zero o desenho gera NaN.
  - Na entrada, o fundo da página vai no `html` e o `body` fica transparente. Com fundo no `body`, ele pintaria por cima do `.fundo` (z-index -1).
- A entrada é sempre escura, por isso o botão do Google usa sempre `filled_black`.
- **Cache:** `app.html` agora pede `app.css`, `conta.js` e `app.js` com `?v=20261217c`.
  - Motivo: logo depois de publicar, o HTML novo (cache de 60s) chegou junto com o CSS antigo (cache de 300s), e o fundo cobriu a tela por alguns minutos.
  - **Ao mudar esses arquivos, troque o `v=`.**
- **Conferido ao vivo:**
  - tablet deitado 1180×820 e celular 390: fundo de módulos na tela inteira e o card na frente;
  - campos, Entrar e Google no mesmo esquadro (x=423 e largura 334 no tablet; x=37 e largura 316 no celular);
  - o clique no Google abre accounts.google.com com o client_id certo.
- Suíte completa 202/202.

## Ajustes pelos comentários do artefato (17/12/2026, commits b915d07 e seguinte): NO AR

- Linguagem da empresa em "nós" em todo o site (inicial e as 4 páginas de /solucoes/). O "eu" do cliente fica ("E se eu quiser parar?", "Contar minha ideia", "Meus dados...").
- Rótulos azuis (`sec-rotulo`) sem prefixo numérico. `#confianca` com 3 itens (saiu "Implantação + mensalidade").
- Portfólio: cards são links diretos (`a.app-card`, nova aba, "Visitar o app ↗"); o diálogo `#tela` foi removido.
- Como funciona: cada passo tem um `<p class="passo-txt">` humano, sem "Você faz / Nós fazemos". Teste trava 61 a 199 caracteres.
- `--radius-card: 16px` (era 4px). Controles seguem `--radius-control`.
- `.hero-outro` numa linha só de 360px para cima; abaixo disso quebra.
- Comentários abertos no artefato esperando o Caio: textos das fases, card "Mapa e protótipo", "Visitar o app".
- Push: deu 403 até o Caio reconectar o GitHub; se voltar a acontecer, pedir reconexão em https://claude.ai/connect-github.
- Cenas animadas no topo dos 4 cards de oferta (`assets/js/cenas.js`, estilos `.oferta-cab`/`.cena-*` no fim de `comunidade/comunidade.css`, testes em `tests/site-encaixou/cenas.test.js`): montagem (peças encaixam com o mouse no card), conversa (o lado do mouse escolhe quem fala), robô (leva fichas; mouse acelera e ele olha o cursor), documentos (linhas passam de um para o outro). Andam só na tela; com movimento reduzido ficam paradas. Exceção registrada no comentário Hallmark · motion de `encaixou.css`. Comentários desses 4 cards ficaram abertos esperando o Caio.

## Logo E (17/12/2026): NO AR

- Logo escolhido pelo Caio: o E branco volumoso sobre o losango neon (Gemini). Original em `docs/superpowers/assets/logo-e-original.jpg`. O logo do nome inteiro com fita infinita foi descartado (não usar).
- Arquivos gerados por `docs/superpowers/assets/gerar-marca.py` (recorte + fundo tirado por desmistura, sem redesenho) e `gerar-marca-composicao.js` (logo horizontal e imagem de compartilhamento com a Geologica). Rodar os dois se a arte mudar.
- Onde entrou: topo e rodapé de todas as páginas (`encaixou-icone-128.png` + "encaixou.ia" em texto), entrada da Comunidade (E de 88px acima do título), menu da Comunidade, favicon (E em placa #050914), apple-touch-icon, `encaixou-og.png` (E + nome + frase), `encaixou-logo.png` (horizontal).
- Linguagem visual: `--grad-fita` (violeta, azul, ciano, turquesa) e `--brilho-neon` em tokens.css; linha em degradê embaixo do topo; borda em degradê com brilho no hover dos cards; card de login com aro em degradê e o losango do E desfocado atrás. Laranja continua só como sinal.
- Cache: imagens da marca e CSS das páginas com `?v=20261217e`; app.css/app.js também. Trocar o `v=` quando esses arquivos mudarem.

## Marca completa (17/12/2026, substitui o "Logo E" acima nos lugares horizontais): NO AR

- O Caio montou a composição final: símbolo (losango neon) + E branco + "ncaixou.ia" na tipografia dele. Original de fundo branco em `docs/superpowers/assets/marca-composicao-original.webp`. Usar EXATAMENTE essa composição; não redesenhar a tipografia.
- `gerar-composicao.py` tira o fundo branco por preenchimento a partir da borda (o branco das letras, levemente azulado, fica). Saídas: `encaixou-marca(.png/.webp)` 1200 e `encaixou-marca-640(.png/.webp)`. Depois `gerar-marca-composicao.js` faz `encaixou-og.png` e copia a marca para `encaixou-logo.png`.
- Onde a composição está: topo e rodapé de todas as páginas (`.marca-comp`), hero da inicial (`.hero-marca`, some no celular), entrada da Comunidade (`.entrada-logo`), imagem de compartilhamento. Onde é quadrado (favicon, ícone do app, menu da Comunidade) segue o símbolo + E de `gerar-marca.py`.
- Cores: `--grad-fita` agora ciano, azul, violeta (o degradê do símbolo); bordas dos botões de contorno e da escolha de ambiente nesse degradê; dois focos apagados no fundo da página (violeta no alto à esquerda, ciano embaixo à direita). Laranja só como sinal.
- Cache: `?v=20261217f` nas imagens da marca, CSS das páginas, app.css e app.js.

## Marca transparente do Caio e cenas novas dos cards (17/12/2026, noite)

- O recorte do fundo branco deixava manchas brancas em volta das letras. O Caio mandou a composição já sem fundo: `docs/superpowers/assets/marca-composicao-transparente.png` (3840x2160). `gerar-composicao.py` agora só corta a área vazia (folga de 24px) e reduz; não mexe em cor nem desenho. Proporção nova 1200 x 493.
- Logo do topo maior para o nome ler melhor: 68px de altura (rodapé 56px, celular 50px).
- Cenas dos cards de oferta trocadas pelos desenhos e animações do HTML que o Caio mandou: `maquina` (peças se juntam, travam e a máquina liga), `app` (cartão flutuando e notificação), `ia` (fluxos passando pelo núcleo), `documentos` (leitura, linhas e visto). `cenas.js` só desenha e marca `data-visivel`; as animações são CSS no fim de `comunidade/comunidade.css` e pausam fora da tela. Com movimento reduzido ficam paradas, máquina montada e visto feito. As cenas antigas (mouse escolhendo quem fala etc.) saíram.
- Cache: `?v=20261217g` (marca, CSS das páginas, import do encaixou.css, cenas.js, app.css/app.js).
- Nome em destaque (pedido do Caio, 17/12/2026): `.hero-marca` virou um grande cabeçalho centralizado no alto da inicial, 36rem de largura (3x o anterior), visível também no celular, com srcset 640/1200. Com ele, a frase do h1 desceu para `--text-display-s` e o topo ficou mais justo para o botão laranja seguir à vista em 1280 x 800. O teste comercial agora exige o botão inteiro e o começo da microcopy acima da dobra (sem a Geologica, que o teste bloqueia, a microcopy quebra numa linha a mais). Cache `?v=20261217h`.
- 18/12/2026: no topo (menu) de todas as páginas fica só o logo oficial, símbolo + E (`.marca-icone`, `encaixou-icone-128.png`, 56px). A marca com o nome segue no rodapé e na abertura da inicial (`.hero-marca`), agora 32.4rem (10% menor) e alinhada à esquerda com o texto. Cache `?v=20261218a`.
