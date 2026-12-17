#!/usr/bin/env node
/* Gera painel-encaixou/dados.js a partir de fontes reais do repositório:
   git (commits por dia e último commit), arquivos de dados da comunidade (Novidades,
   Skills, Ferramentas), sitemap do site e arquivos de teste.
   Nada aqui é estimado ou inventado: o que não tem fonte fica de fora e o painel
   mostra "conectar".

   Uso:  node scripts/gerar-painel-dados.js
   Rode de novo sempre que quiser atualizar o painel (o horário fica gravado). */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');

const REPO = path.resolve(__dirname, '..');
const SITE = path.join(REPO, 'site-encaixou');

function ler(arq, nome) {
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(arq, 'utf8'), ctx);
  return JSON.parse(JSON.stringify(ctx.window[nome] || []));
}
function git(args) {
  return execFileSync('git', args, { cwd: REPO, encoding: 'utf8' }).trim();
}
function dia(d) { return d.toISOString().slice(0, 10); }

const agora = new Date();

/* git: commits por dia nos últimos 56 dias (para comparar 28 com os 28 anteriores) */
const DIAS = 56;
const desde = new Date(agora); desde.setUTCDate(desde.getUTCDate() - (DIAS - 1));
const datas = git(['log', '--since=' + dia(desde) + 'T00:00:00', '--format=%cI']).split('\n').filter(Boolean);
const contagem = {};
datas.forEach(d => { const k = d.slice(0, 10); contagem[k] = (contagem[k] || 0) + 1; });
const commits_por_dia = [];
for (let i = 0; i < DIAS; i++) {
  const d = new Date(desde); d.setUTCDate(desde.getUTCDate() + i);
  commits_por_dia.push({ dia: dia(d), n: contagem[dia(d)] || 0 });
}
const [hash, quando, assunto] = git(['log', '-1', '--format=%h%x09%cI%x09%s']).split('\t');
const recentes = git(['log', '-8', '--format=%h%x09%cI%x09%s']).split('\n').map(l => {
  const [h, q, s] = l.split('\t'); return { hash: h, data: q, assunto: s };
});
const branch = git(['rev-parse', '--abbrev-ref', 'HEAD']);
// automação diária das Novidades: commits que mexeram no arquivo de dados
const tocouNovidades = git(['log', '--format=%h%x09%cI%x09%s', '--', 'site-encaixou/comunidade/novidades.js']).split('\n').filter(Boolean).map(l => {
  const [h, q, s] = l.split('\t'); return { hash: h, data: q, assunto: s };
});

/* conteúdo da comunidade */
const nov = ler(path.join(SITE, 'comunidade', 'novidades.js'), 'NOVIDADES');
const edicoes = {};
nov.forEach(n => { const e = n.edicao || n.data; edicoes[e] = (edicoes[e] || 0) + 1; });
const skills = ler(path.join(SITE, 'comunidade', 'skills.js'), 'SKILLS_ABERTAS');
const ferr = ler(path.join(SITE, 'comunidade', 'ferramentas.js'), 'FERRAMENTAS');
const porSelo = {};
ferr.forEach(f => { porSelo[f.selo] = (porSelo[f.selo] || 0) + 1; });
const porCategoria = {};
ferr.forEach(f => { porCategoria[f.categoria] = (porCategoria[f.categoria] || 0) + 1; });
const repos = new Set(skills.map(s => (s.link || '').split('/').slice(3, 5).join('/')).filter(Boolean));

/* site: rotas do sitemap */
const sitemap = fs.readFileSync(path.join(SITE, 'sitemap.xml'), 'utf8');
const rotas = (sitemap.match(/<loc>([^<]+)<\/loc>/g) || []).map(x => x.replace(/<\/?loc>/g, ''));

/* testes: arquivos e casos declarados (contagem estática de it(...)) */
const pastasTeste = ['tests/site-encaixou', 'tests/painel'];
let arquivosTeste = 0, casos = 0;
pastasTeste.forEach(p => {
  const abs = path.join(REPO, p);
  if (!fs.existsSync(abs)) return;
  fs.readdirSync(abs).filter(f => f.endsWith('.test.js')).forEach(f => {
    arquivosTeste++;
    casos += (fs.readFileSync(path.join(abs, f), 'utf8').match(/^\s*it\(/gm) || []).length;
  });
});

const dados = {
  gerado_em: agora.toISOString(),
  git: { branch, ultimo: { hash, data: quando, assunto }, recentes, commits_por_dia, novidades_commits: tocouNovidades },
  conteudo: {
    novidades: {
      total: nov.length,
      edicoes: Object.keys(edicoes).sort().map(d => ({ data: d, n: edicoes[d] })),
      ultima_data: nov.map(n => n.edicao || n.data).sort().pop() || null,
      itens: nov.map(n => ({ titulo: n.titulo, ganho: n.ganho, custo: n.custo, link: n.link, data: n.edicao || n.data, fonte: n.fonte }))
    },
    skills: { abertas: skills.length, repositorios: repos.size },
    ferramentas: { total: ferr.length, por_selo: porSelo, por_categoria: porCategoria }
  },
  site: { dominio: 'encaixou.ia.br', rotas },
  testes: { arquivos: arquivosTeste, casos }
};

const saida = '/* Gerado por scripts/gerar-painel-dados.js em ' + agora.toISOString() + '. Não edite à mão: rode o script de novo. */\n' +
  'window.PAINEL_DADOS = ' + JSON.stringify(dados, null, 1) + ';\n';
fs.writeFileSync(path.join(REPO, 'painel-encaixou', 'dados.js'), saida);
console.log('painel-encaixou/dados.js:', nov.length, 'novidades,', skills.length, 'skills,', ferr.length, 'ferramentas,', rotas.length, 'rotas,', casos, 'casos de teste');
