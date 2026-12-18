'use strict';
// Harness dos testes da página encaixou.ia: servidor estático da pasta site-encaixou
// e abertura da página no Chromium do Playwright.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

// Os testes nunca falam com o Supabase de verdade da comunidade: todo navegador de teste recusa o endereço dele.
// (A regra de DNS do Chromium não basta: aqui o navegador sai por um proxy, que resolve os nomes por conta própria.)
// Quem precisa dele (entrada.test.js) registra depois a sua própria rota simulada, e a última rota registrada vence.
// Sem isso, ligar o Google no painel mudaria o resultado dos testes (o login viraria obrigatório).
const SUPABASE_REAL = /sizpkvkmihgcwdjkkhsd\.supabase\.co/;
if (!chromium.__semSupabase) {
  const lancar = chromium.launch.bind(chromium);
  chromium.launch = async (...a) => {
    const b = await lancar(...a);
    const novoCtx = b.newContext.bind(b), novaPag = b.newPage.bind(b);
    b.newContext = async (...o) => { const c = await novoCtx(...o); await c.route(SUPABASE_REAL, r => r.abort('failed')); return c; };
    b.newPage = async (...o) => { const pg = await novaPag(...o); await pg.context().route(SUPABASE_REAL, r => r.abort('failed')); return pg; };
    return b;
  };
  chromium.__semSupabase = true;
}

const REPO = path.resolve(__dirname, '..', '..');
const ROOT_DIR = path.resolve(REPO, 'site-encaixou');

const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon'
};

function startServer(root = ROOT_DIR) {
  return new Promise(resolve => {
    const server = http.createServer((req, res) => {
      let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (p.endsWith('/')) p += 'index.html';
      const file = path.join(root, p);
      if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
        res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('404'); return;
      }
      const body = fs.readFileSync(file);
      res.writeHead(200, {
        'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
        'Content-Length': body.length, 'Cache-Control': 'no-store'
      });
      res.end(body);
    });
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ url: `http://127.0.0.1:${port}`, close: () => new Promise(r => server.close(r)) });
    });
  });
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function openPage({
  viewport = { width: 1280, height: 800 }, isMobile = false, hasTouch = false,
  reducedMotion = 'no-preference', js = true, deviceScaleFactor = 1
} = {}) {
  const server = await startServer();
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport, isMobile, hasTouch, reducedMotion, deviceScaleFactor, javaScriptEnabled: js });
  const page = await context.newPage();
  const requests = [];
  const consoleErrors = [];
  page.on('request', r => requests.push(r.url()));
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('pageerror', e => consoleErrors.push(String(e)));
  // as fontes do Google não passam pela rede de teste; a página tem que funcionar com a fonte de reserva
  await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort('failed'));
  await page.goto(server.url + '/gestao/', { waitUntil: 'load' });
  const close = async () => { await browser.close(); await server.close(); };
  return { browser, context, page, requests, consoleErrors: consoleErrors, server, close };
}

// quantos pixels algum elemento visível passa da largura da tela (0 ou menos = nada cortado nem rolando de lado).
// Mede cada caixa, e não o scrollWidth: com overflow-x: clip a página nunca rola, só corta.
// O que está dentro de uma caixa que recorta (overflow hidden ou clip, como o fundo) não conta:
// a própria caixa é medida no lugar.
const rolagemLateral = page => page.evaluate(() => {
  const w = document.documentElement.clientWidth;
  const recortado = el => {
    for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
      const o = getComputedStyle(a).overflowX;
      if (o === 'hidden' || o === 'clip') return true;
    }
    return false;
  };
  let pior = document.documentElement.scrollWidth - w;
  for (const el of document.querySelectorAll('body *')) {
    if (el.closest('svg') && el.tagName.toLowerCase() !== 'svg') continue;
    if (recortado(el)) continue;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    pior = Math.max(pior, Math.round(r.right - w), Math.round(-r.left));
  }
  return pior;
});

// erros do console que não vêm da página: a fonte bloqueada de propósito acima
const errosDaPagina = erros => erros.filter(e => !/fonts\.(googleapis|gstatic)|ERR_FAILED|Failed to load resource/.test(e));

module.exports = { REPO, ROOT_DIR, startServer, openPage, sleep, rolagemLateral, errosDaPagina };
