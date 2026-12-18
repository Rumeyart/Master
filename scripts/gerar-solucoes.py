#!/usr/bin/env python3
"""Gera as páginas por serviço/dor em site-encaixou/solucoes/<slug>/index.html.

Para mudar um texto: edite o dicionário da página aqui embaixo e rode
    python3 scripts/gerar-solucoes.py
Depois rode os testes (node --test tests/site-encaixou/*.test.js).

Regras dos textos: benefício antes da função, nada de número, preço, prazo,
cliente ou depoimento inventado, e nenhum travessão.
"""
import html
import json
import os
from urllib.parse import quote

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'site-encaixou')
SITE = 'https://encaixou.ia.br'

CUSTO = ('Quanto custa?',
         'Depende do tamanho do projeto. O valor tem duas partes: a implantação, paga uma vez, e uma mensalidade. '
         'Depois da primeira conversa você recebe uma proposta com escopo, prazo e valor, e nada começa sem a sua aprovação.')

PAGINAS = [
    {
        'slug': 'gestao',
        'nome': 'Sistema de gestão por módulos',
        'curto': 'Gestão por módulos',
        'area': 'Clientes e vendas',
        'titulo': 'Sistema de gestão sob medida, por módulos',
        'descricao': 'Clientes, pedidos e dinheiro num lugar só, com a sua marca e login para cada pessoa da equipe. Começa pelo módulo que mais pesa hoje e cresce por etapas.',
        'h1': 'Clientes, pedidos e dinheiro num <span class="sinal">lugar só</span>',
        'lede': 'Um sistema com a sua marca que começa pelo módulo que mais pesa hoje. Você para de procurar informação e passa a decidir com ela na mão.',
        'sinais': [
            'Você procura o telefone do cliente no meio de conversas antigas do WhatsApp.',
            'A planilha de pedidos tem três versões e ninguém sabe qual vale.',
            'Descobrir quanto entrou e quanto falta receber no mês leva uma tarde.',
            'Quando você não está, a equipe não sabe o que foi combinado.',
        ],
        'muda': [
            ('Você acha qualquer cliente na hora', 'Cada cliente tem uma ficha com contato, pedidos, pagamentos e o que foi combinado.'),
            ('A equipe trabalha sem depender de você', 'Cada pessoa entra com o próprio login e vê o que precisa: pedidos do dia, tarefas e anotações.'),
            ('Você sabe o que entra e o que falta receber', 'Contas a receber e a pagar no mesmo lugar, com aviso do que está para vencer.'),
        ],
        'pecas': [
            ('Clientes e funil de vendas', 'quem é cliente, quem está negociando e qual é o próximo passo com cada um.'),
            ('Pedidos e propostas', 'do orçamento à entrega, com a situação de cada pedido à vista.'),
            ('Estoque', 'o que tem, o que saiu e o que precisa repor.'),
            ('Financeiro e cobrança', 'entradas, saídas e quem está devendo.'),
            ('Agenda', 'compromissos da equipe e do atendimento num calendário só.'),
            ('Relatórios do mês', 'os números que você precisa para decidir, sem montar planilha.'),
        ],
        'perguntas': [
            ('Já uso planilha. Perco o que tenho?', 'Não. Quando os dados da planilha estão organizados o suficiente, eles entram no sistema. Isso é avaliado antes da proposta.'),
            ('Preciso contratar todos os módulos?', 'Não. Você começa pelo módulo que resolve o problema de hoje. Os outros entram quando o negócio pedir, cada um com a sua proposta.'),
            CUSTO,
            ('Vou ter que aprender um sistema novo?', 'Não. A ferramenta usa as palavras do seu negócio e mostra pouca coisa por vez.'),
            ('Meus dados e contas ficam com quem?', 'Isso é combinado em contrato antes de começar: de quem são o código e as contas (domínio, banco de dados, hospedagem) e como é a cópia de segurança. No sistema, cada pessoa entra com o próprio login e vê só o que é dela.'),
        ],
    },
    {
        'slug': 'app-e-portal',
        'nome': 'App e portal para o seu cliente',
        'curto': 'App e portal para clientes',
        'area': 'Agenda e atendimento',
        'titulo': 'App e portal sob medida para o seu cliente',
        'descricao': 'Um app ou portal com a sua marca onde o seu cliente consulta, pede ou agenda pelo celular, e você recebe tudo organizado em vez de mensagens soltas.',
        'h1': 'Seu cliente resolve <span class="sinal">sozinho</span>, pelo celular',
        'lede': 'Um app ou portal com a sua marca onde o cliente consulta, pede ou agenda sem esperar você responder. Você recebe tudo organizado.',
        'sinais': [
            'Você responde a mesma pergunta (preço, horário, prazo) várias vezes por dia.',
            'Marcar um horário vira um vai e vem de mensagens.',
            'O cliente pergunta "e aí, como está o meu pedido?" e você precisa parar tudo para olhar.',
            'Pedido chega por áudio, foto e texto solto, e sempre falta alguma coisa.',
        ],
        'muda': [
            ('Menos tempo respondendo o básico', 'Catálogo, preços e horários ficam à vista no celular do cliente, e você atualiza quando quiser.'),
            ('Agenda sem vai e vem', 'O cliente escolhe um horário livre e recebe a confirmação.'),
            ('Pedido completo desde o começo', 'O formulário pede o que você precisa saber, e o pedido chega organizado no seu painel.'),
            ('A sua marca na mão do cliente', 'Com o seu nome e as suas cores, e instalável na tela inicial do celular.'),
        ],
        'pecas': [
            ('Catálogo com pedido', 'o cliente vê o que você oferece e já manda o pedido completo.'),
            ('Agendamento', 'horários livres à vista, com confirmação e lembrete.'),
            ('Área do cliente', 'cada cliente acompanha o próprio pedido ou serviço com login.'),
            ('Avisos automáticos', 'pedido recebido, pronto ou a caminho, sem você digitar.'),
            ('Painel para você', 'tudo o que chegou pelo app, num lugar só.'),
        ],
        'perguntas': [
            ('O cliente precisa baixar numa loja de apps?', 'Não. Ele abre pelo navegador do celular e, se quiser, instala na tela inicial como um app, sem passar por loja.'),
            ('Isso substitui o WhatsApp?', 'Não. O WhatsApp continua para a conversa. O app tira dele o que é repetido, como pedido, horário e consulta de andamento.'),
            ('Funciona no celular?', 'Funciona no celular e no computador, e instala na tela inicial como qualquer app.'),
            CUSTO,
        ],
    },
    {
        'slug': 'automacao',
        'nome': 'Automações, integrações e IA',
        'curto': 'Automação e IA',
        'area': 'Ferramentas que não conversam',
        'titulo': 'Automações, integrações e IA para pequenos negócios',
        'descricao': 'As ferramentas que você já usa passam a conversar entre si, quando elas permitem, e a IA entra só onde poupa tempo de verdade. Menos cópia, menos esquecimento.',
        'h1': 'As suas ferramentas <span class="sinal">conversando</span> entre si',
        'lede': 'Você para de copiar a mesma informação de um lugar para outro. E a IA entra só onde poupa tempo de verdade.',
        'sinais': [
            'Você digita o mesmo dado no WhatsApp, na planilha e no sistema.',
            'Lembrar o cliente de um pagamento ou de um horário depende da sua memória.',
            'Separar o que é pedido do que é dúvida nas mensagens toma o seu dia.',
            'Montar um relatório é copiar e colar de três lugares diferentes.',
        ],
        'muda': [
            ('Você digita uma vez e aparece onde precisa', 'Planilha, sistema, e-mail e outras ferramentas ligadas entre si, quando elas permitem.'),
            ('Lembretes que não dependem de você', 'Avisos automáticos para o cliente e para a equipe, na hora certa.'),
            ('Triagem sem ler tudo', 'A IA separa pedidos, resume mensagens ou organiza documentos, e você confere o que importa.'),
        ],
        'pecas': [
            ('Integração entre ferramentas', 'o que entra num lugar aparece no outro, sem cópia.'),
            ('Avisos automáticos', 'lembrete de pagamento, de horário ou de pedido pronto.'),
            ('Triagem de mensagens com IA', 'pedido, dúvida e reclamação separados e resumidos.'),
            ('Resumos e relatórios', 'o que aconteceu na semana, reunido de vários lugares.'),
        ],
        'perguntas': [
            ('Integra com o que eu já uso?', 'Muitas vezes sim: planilhas, WhatsApp, e-mail e outros sistemas podem conversar quando a ferramenta permite. Isso é verificado no diagnóstico, antes da proposta, para não prometer o que não dá.'),
            ('A IA vai responder os meus clientes sozinha?', 'Só se você quiser e onde fizer sentido. Na maioria dos casos a IA prepara (separa, resume, sugere) e uma pessoa decide. Isso fica combinado na proposta.'),
            ('E se a ferramenta que eu uso não permitir integração?', 'Isso aparece antes da proposta. Quando não dá para ligar direto, eu digo e mostro a alternativa.'),
            ('Quanto custa?', 'Depende do tamanho do projeto. O valor tem duas partes: a implantação, paga uma vez, e uma mensalidade. Se a solução usa um serviço de IA cobrado por uso, esse custo aparece separado na proposta. Nada começa sem a sua aprovação.'),
        ],
    },
    {
        'slug': 'documentos',
        'nome': 'Documentos e rotina automatizados',
        'curto': 'Documentos automáticos',
        'area': 'Documentos e propostas',
        'titulo': 'Propostas, contratos e recibos automáticos',
        'descricao': 'Proposta, contrato, recibo e relatório saindo prontos com os dados que já estão no sistema e a sua marca. Você revisa e envia, sem montar do zero.',
        'h1': 'Proposta, contrato e recibo saindo <span class="sinal">prontos</span>',
        'lede': 'Os documentos saem com os dados que você já tem e com a sua marca. Você revisa e envia, em vez de montar do zero toda vez.',
        'sinais': [
            'Toda proposta começa copiando a anterior e trocando nome, valor e data.',
            'Um contrato já saiu com o nome do cliente errado.',
            'Recibo e relatório do mês ficam para depois porque dão trabalho.',
            'Cada documento sai com uma cara diferente.',
        ],
        'muda': [
            ('Documento pronto sem montar do zero', 'Modelos com a sua marca, preenchidos com os dados do cliente e do pedido.'),
            ('Menos erro de digitação', 'Nome, valor e data vêm do cadastro, não da memória.'),
            ('A rotina do mês acontece sozinha', 'Recibos e relatórios gerados no fim do período, prontos para você conferir.'),
        ],
        'pecas': [
            ('Proposta em PDF', 'com escopo, valor e validade, no seu modelo.'),
            ('Contrato', 'preenchido com os dados do cliente, pronto para revisar.'),
            ('Recibos', 'emitidos a partir do pagamento registrado.'),
            ('Relatório do mês', 'o resumo que você manda ou guarda, sem montar planilha.'),
            ('Histórico por cliente', 'todos os documentos de cada cliente num lugar só.'),
        ],
        'perguntas': [
            ('Os documentos ficam com a minha marca?', 'Sim. Logo, cores e o texto que você já usa entram no modelo, e você aprova antes.'),
            ('Posso mudar o texto antes de enviar?', 'Pode. O documento sai preenchido e você ajusta o que quiser antes de mandar.'),
            ('Preciso ter um sistema de gestão para isso?', 'Não. Dá para começar só pelos documentos, com um cadastro simples, e ligar a um sistema depois.'),
            CUSTO,
        ],
    },
]

PASSOS = [
    ('Você conta a sua rotina', 'Pelo diagnóstico ou direto no WhatsApp. Eu pergunto como as coisas funcionam hoje e onde travam.'),
    ('Você recebe a proposta', 'Com o primeiro módulo, escopo, prazo e valor por escrito. Nada começa sem a sua aprovação.'),
    ('Você usa desde a primeira etapa', 'Cada etapa termina com algo funcionando, e a próxima peça entra quando o negócio pedir.'),
]


def e(t):
    return html.escape(t, quote=True)


def pagina(p):
    url = f'{SITE}/solucoes/{p["slug"]}/'
    cta = '../../?area=' + quote(p['area'], safe='') + '#contato'
    onde = 'solucao_' + p['slug'].replace('-', '_')
    ld_servico = {
        '@context': 'https://schema.org', '@type': 'Service',
        'name': p['nome'], 'description': p['descricao'], 'url': url,
        'areaServed': 'BR', 'serviceType': p['curto'],
        'provider': {'@type': 'ProfessionalService', 'name': 'encaixou.ia', 'url': SITE + '/'},
    }
    ld_faq = {
        '@context': 'https://schema.org', '@type': 'FAQPage',
        'mainEntity': [{'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': r}} for q, r in p['perguntas']],
    }
    ld_trilha = {
        '@context': 'https://schema.org', '@type': 'BreadcrumbList',
        'itemListElement': [
            {'@type': 'ListItem', 'position': 1, 'name': 'Início', 'item': SITE + '/'},
            {'@type': 'ListItem', 'position': 2, 'name': p['curto'], 'item': url},
        ],
    }
    sinais = '\n'.join(f'          <li>{e(s)}</li>' for s in p['sinais'])
    muda = '\n'.join(
        f'        <article class="sol-ganho entra"><h3>{e(t)}</h3><p>{e(d)}</p></article>' for t, d in p['muda'])
    pecas = '\n'.join(f'          <li><strong>{e(t)}</strong>: {e(d)}</li>' for t, d in p['pecas'])
    passos = '\n'.join(
        f'          <li class="sol-passo"><span class="sol-passo-n" aria-hidden="true">{i}</span><div><h3>{e(t)}</h3><p>{e(d)}</p></div></li>'
        for i, (t, d) in enumerate(PASSOS, 1))
    faq = '\n'.join(f'        <details><summary>{e(q)}</summary><p>{e(r)}</p></details>' for q, r in p['perguntas'])
    outras = '\n'.join(
        f'        <a class="sol-outra" href="../{o["slug"]}/"><span>{e(o["curto"])}</span><span aria-hidden="true">→</span></a>'
        for o in PAGINAS if o['slug'] != p['slug'])
    ld = lambda j: json.dumps(j, ensure_ascii=False, indent=1)
    return f'''<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<!-- Gerado por scripts/gerar-solucoes.py. Edite lá e rode o script de novo. -->
<title>{e(p["titulo"])} · encaixou.ia</title>
<meta name="description" content="{e(p["descricao"])}">
<meta name="theme-color" content="#050914">
<link rel="canonical" href="{url}">
<meta property="og:type" content="website">
<meta property="og:locale" content="pt_BR">
<meta property="og:site_name" content="encaixou.ia">
<meta property="og:title" content="{e(p["titulo"])} · encaixou.ia">
<meta property="og:description" content="{e(p["descricao"])}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE}/assets/img/encaixou-og.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" sizes="64x64" href="../../assets/img/favicon.png">
<link rel="apple-touch-icon" href="../../assets/img/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geologica:wght,CRSV,SHRP@200..700,0,0..100&display=swap">
<script>document.documentElement.classList.add('js')</script>
<link rel="stylesheet" href="../../comunidade/comunidade.css">
<script src="../../assets/js/hairline-kernel.js" defer></script>
<script src="../../assets/js/figura.js" defer></script>
<script src="../../assets/js/fundo.js" defer></script>
<script src="../../assets/js/entrada.js" defer></script>
<script src="../../comunidade/publica.js" defer></script>
<script type="application/ld+json">
{ld(ld_servico)}
</script>
<script type="application/ld+json">
{ld(ld_faq)}
</script>
<script type="application/ld+json">
{ld(ld_trilha)}
</script>
</head>
<body>
<a class="skip" href="#main">Pular para o conteúdo</a>
<div class="fundo" aria-hidden="true"><div data-figura="fundo"></div></div>

<header class="topo">
  <nav class="nav container" aria-label="Principal">
    <a class="marca" href="../../" aria-label="encaixou.ia, página inicial">
      <img class="marca-e" src="../../assets/img/encaixou-icone-128.png" alt="" width="64" height="64">
      <span class="marca-txt">encaixou<span class="marca-ia">.ia</span></span>
    </a>
    <div class="porta" role="group" aria-label="Escolha o ambiente">
      <a class="porta-op" href="../../" aria-current="page">Para meu negócio</a>
      <a class="porta-op" href="../../comunidade/app.html" data-evento="porta_comunidade">Comunidade</a>
    </div>
    <div class="nav-links">
      <a class="nav-link" href="../../#como">Como funciona</a>
      <a class="nav-link" href="#perguntas">Perguntas</a>
      <a class="btn btn-linha nav-cta" href="{cta}" data-evento="cta_clique" data-onde="{onde}_cabecalho">Contar minha ideia</a>
    </div>
  </nav>
</header>

<main id="main" tabindex="-1">
  <section id="topo" class="sec sol-hero" aria-labelledby="t-hero">
    <div class="container sec-in">
      <nav class="sol-trilha" aria-label="Você está em">
        <a href="../../">Início</a> <span aria-hidden="true">›</span> <a href="../../#ofertas">Soluções</a> <span aria-hidden="true">›</span> <span aria-current="page">{e(p["curto"])}</span>
      </nav>
      <div class="sol-hero-txt">
        <p class="sec-rotulo">{e(p["nome"])}</p>
        <h1 id="t-hero">{p["h1"]}</h1>
        <p class="lede">{e(p["lede"])}</p>
        <div class="acoes">
          <a class="btn btn-primario" href="{cta}" data-evento="cta_clique" data-onde="{onde}_topo">Contar minha rotina</a>
          <a class="btn btn-texto" href="#comeca">Ver como começa <span aria-hidden="true">→</span></a>
        </div>
        <p class="hero-micro">Conversa pelo WhatsApp, sem compromisso. Primeiro eu entendo a sua rotina, depois mando a proposta.</p>
      </div>
    </div>
  </section>

  <section id="sinais" class="sec sec-fundo" aria-labelledby="t-sinais">
    <div class="container sec-in sec-duas">
      <header class="sec-cab entra">
        <p class="sec-rotulo">01 · Isso acontece aí?</p>
        <h2 id="t-sinais">Sinais de que esta peça está faltando</h2>
      </header>
      <div class="entra">
        <ul class="sol-sinais">
{sinais}
        </ul>
      </div>
    </div>
  </section>

  <section id="muda" class="sec" aria-labelledby="t-muda">
    <div class="container sec-in">
      <header class="sec-cab entra">
        <p class="sec-rotulo">02 · O que muda</p>
        <h2 id="t-muda">O que muda na sua rotina</h2>
      </header>
      <div class="sol-ganhos">
{muda}
      </div>
    </div>
  </section>

  <section id="pecas" class="sec sec-fundo" aria-labelledby="t-pecas">
    <div class="container sec-in sec-duas">
      <header class="sec-cab entra">
        <p class="sec-rotulo">03 · Peças possíveis</p>
        <h2 id="t-pecas">Peças que podem entrar</h2>
        <p class="sec-apoio">Você começa por uma. As outras entram quando o negócio pedir.</p>
      </header>
      <div class="entra">
        <ul class="sol-pecas">
{pecas}
        </ul>
      </div>
    </div>
  </section>

  <section id="comeca" class="sec" aria-labelledby="t-comeca">
    <div class="container sec-in">
      <header class="sec-cab entra">
        <p class="sec-rotulo">04 · Como começa</p>
        <h2 id="t-comeca">Três passos até a primeira peça funcionando</h2>
        <p class="sec-apoio">O passo a passo completo, com o que você faz e o que eu faço em cada etapa, está em <a href="../../#como">Como funciona</a>.</p>
      </header>
      <ol class="sol-passos entra">
{passos}
      </ol>
    </div>
  </section>

  <section id="perguntas" class="sec sec-fundo" aria-labelledby="t-perguntas">
    <div class="container sec-in sec-duas">
      <div class="entra">
        <p class="sec-rotulo">05 · Antes de decidir</p>
        <h2 id="t-perguntas">Perguntas sobre {e(p["curto"][0].lower() + p["curto"][1:])}</h2>
        <p class="sec-apoio">Outras dúvidas estão nas <a href="../../#perguntas">perguntas da página inicial</a>.</p>
      </div>
      <div class="faq entra">
{faq}
      </div>
    </div>
  </section>

  <section id="fim" class="sec" aria-labelledby="t-fim">
    <div class="container sec-in sol-fim entra">
      <h2 id="t-fim">Conte onde a sua rotina trava</h2>
      <p class="sec-apoio">Três perguntas rápidas e a mensagem sai pronta no WhatsApp. Você vê a proposta antes de decidir qualquer coisa.</p>
      <div class="acoes">
        <a class="btn btn-primario" href="{cta}" data-evento="cta_clique" data-onde="{onde}_fim">Contar minha rotina</a>
        <a class="btn btn-texto" href="../../#portfolio">Ver projetos próprios e demonstrações <span aria-hidden="true">→</span></a>
      </div>
      <nav class="sol-outras" aria-label="Outras soluções">
        <p class="sol-outras-tit">Outras soluções</p>
{outras}
      </nav>
    </div>
  </section>
</main>

<footer class="rodape">
  <div class="container rodape-grade">
    <div class="rodape-marca">
      <a class="marca marca-p" href="../../" aria-label="encaixou.ia, página inicial">
        <img class="marca-e" src="../../assets/img/encaixou-icone-128.png" alt="" width="64" height="64">
        <span class="marca-txt">encaixou<span class="marca-ia">.ia</span></span>
      </a>
      <p>Sistemas e apps sob medida para quem empreende.</p>
      <p>© 2026 encaixou.ia · Vargem Grande Paulista, SP</p>
    </div>
    <nav class="rodape-col" aria-label="Soluções">
      <p class="rodape-tit">Soluções</p>
{chr(10).join(f'      <a href="../{o["slug"]}/">{e(o["curto"])}</a>' for o in PAGINAS)}
    </nav>
    <nav class="rodape-col" aria-label="Comunidade">
      <p class="rodape-tit">Comunidade</p>
      <a href="../../comunidade/app.html">Entrar na comunidade</a>
      <a href="../../comunidade/app.html?secao=skills&amp;menu=nv">Novidades descomplicadas</a>
    </nav>
    <div class="rodape-col">
      <p class="rodape-tit">Contato</p>
      <a target="_blank" rel="noopener noreferrer" href="https://wa.me/5511990234473" data-evento="whatsapp_clique" data-onde="{onde}_rodape">WhatsApp +55 11 99023-4473</a>
      <a href="../../privacidade/">Privacidade</a>
    </div>
  </div>
</footer>
</body>
</html>
'''


def main():
    for p in PAGINAS:
        texto = pagina(p)
        assert '\u2014' not in texto and '\u2013' not in texto, p['slug'] + ': travessão'
        pasta = os.path.join(RAIZ, 'solucoes', p['slug'])
        os.makedirs(pasta, exist_ok=True)
        with open(os.path.join(pasta, 'index.html'), 'w', encoding='utf-8') as f:
            f.write(texto)
        print('gerada', os.path.relpath(os.path.join(pasta, 'index.html'), os.path.join(RAIZ, '..')))


if __name__ == '__main__':
    main()
