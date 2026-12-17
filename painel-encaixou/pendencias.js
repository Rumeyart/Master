/* Pendências reais do projeto que dependem do Caio, tiradas do HANDOFF.md em 17/12/2026.
   Edite à mão: quando uma for resolvida, apague o bloco dela (ou mude "feita" para true).
   tipo: decisao (só o Caio decide), conteudo (o Caio precisa mandar algo), verificar (conferir algo fora do repositório).
   prioridade: alta aparece na faixa "Precisa de você". */
window.PAINEL_PENDENCIAS = [
  {
    id: 'crm-painel', tipo: 'decisao', prioridade: 'alta', desde: '2026-12-17', feita: false,
    titulo: 'Autorizar o painel dentro do CRM',
    porque: 'O adendo pede o painel ligado ao CRM, mas a regra permanente é que o CRM não se toca sem a sua permissão escrita no chat. Este painel foi feito separado, sem mexer no CRM.',
    acao: 'Responder no chat: pode mexer no painel do CRM? E qual pasta publica o crm.encaixou.ia.br: rumeyart-crm ou rumeyart-site-crm?',
    area: 'sistema'
  },
  {
    id: 'lgpd-apagar', tipo: 'decisao', prioridade: 'alta', desde: '2026-12-17', feita: false,
    titulo: 'Confirmar o pedido de apagar dados (LGPD)',
    porque: 'A página de privacidade diz que a pessoa pode pedir pelo WhatsApp para apagar as mensagens dela. É um direito garantido pela LGPD.',
    acao: 'Confirmar no chat que você vai atender esses pedidos.',
    area: 'site', link: 'https://encaixou.ia.br/privacidade/'
  },
  {
    id: 'novidades-automacao', tipo: 'verificar', prioridade: 'alta', desde: '2026-12-17', feita: false,
    titulo: 'Conferir a automação diária das Novidades',
    porque: 'O brief diz que as Novidades publicam sozinhas toda manhã, mas o arquivo de dados só foi alterado por commits desta construção. Nenhum commit automático apareceu no branch.',
    acao: 'Ver no Muse se a tarefa diária está rodando e para qual branch ela envia.',
    area: 'conteudo'
  },
  {
    id: 'colecoes', tipo: 'conteudo', prioridade: 'media', desde: '2026-12-17', feita: false,
    titulo: 'Mandar a lista das coleções por objetivo',
    porque: 'As coleções "para vender", "para organizar" e "para criar conteúdo" precisam dizer qual skill ou ferramenta serve a cada objetivo. Essa classificação não está nos arquivos.',
    acao: 'Mandar a lista objetivo → itens (pode ser em texto solto).',
    area: 'conteudo'
  },
  {
    id: 'skills-proprias', tipo: 'conteudo', prioridade: 'media', desde: '2026-12-16', feita: false,
    titulo: 'Links das 7 skills próprias',
    porque: 'Hoje elas aparecem com "Pedir pelo WhatsApp" porque não têm página pública.',
    acao: 'Mandar o link de cada uma quando estiverem publicadas.',
    area: 'conteudo'
  },
  {
    id: 'login-google', tipo: 'verificar', prioridade: 'media', desde: '2026-12-16', feita: false,
    titulo: 'Login com Google',
    porque: 'O manual de configuração está pronto; falta a parte que só você faz no Google e no Supabase.',
    acao: 'Avisar no chat "login do Google configurado" quando terminar o manual.',
    area: 'sistema'
  },
  {
    id: 'analytics', tipo: 'decisao', prioridade: 'baixa', desde: '2026-12-17', feita: false,
    titulo: 'Escolher se liga um serviço de estatística',
    porque: 'Os cliques já são anotados no navegador sem dado pessoal, mas nada é enviado a lugar nenhum. Visitas e cliques no painel ficam em "conectar" até isso.',
    acao: 'Decidir se quer (de preferência gratuito e sem cookie). Ligar exige atualizar a página de privacidade antes.',
    area: 'visitas'
  },
  {
    id: 'rumeyart', tipo: 'decisao', prioridade: 'baixa', desde: '2026-12-15', feita: false,
    titulo: 'Decidir o destino da versão Rumëyart',
    porque: 'A versão anterior do site continua guardada. Nada é apagado sem você ver antes.',
    acao: 'Dizer se mantém guardada ou se pode apagar.',
    area: 'site'
  }
];
