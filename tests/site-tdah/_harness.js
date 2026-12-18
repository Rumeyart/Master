'use strict';
// Harness dos testes do site Assentar: servidor estático SEM suporte a Range
// (prova o carregamento do vídeo por Blob) e abertura de página com o CRM interceptado.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const REPO = path.resolve(__dirname, '..', '..');
const ROOT = process.env.ROOT || 'site-tdah';
const ROOT_DIR = path.resolve(REPO, ROOT);

const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.mp4': 'video/mp4', '.json': 'application/json',
  '.woff2': 'font/woff2', '.ico': 'image/x-icon'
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
      // Ignora o cabeçalho Range de propósito: responde sempre 200 com o arquivo inteiro.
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
  reducedMotion = 'no-preference', blockVideo = false,
  crm = { status: 200, body: '777' }, pathName = '/', deviceScaleFactor = 1, js = true, init = null
} = {}) {
  const server = await startServer();
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport, isMobile, hasTouch, reducedMotion, deviceScaleFactor, javaScriptEnabled: js });
  if (init) await context.addInitScript(init);
  const page = await context.newPage();
  const requests = [];
  const consoleErrors = [];
  const crmCalls = [];
  page.on('request', r => requests.push(r.url()));
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('pageerror', e => consoleErrors.push(String(e)));
  if (crm !== 'real') {
    await page.route('**/rest/v1/rpc/**', async route => {
      crmCalls.push(route.request().postDataJSON());
      if (crm.delayMs) await sleep(crm.delayMs);
      if (crm.abort) return route.abort('failed');
      return route.fulfill({ status: crm.status || 200, body: crm.body || '', contentType: 'application/json' });
    });
  }
  if (blockVideo) await page.route('**/hero-loop*.mp4', r => r.abort('failed'));
  await page.goto(server.url + pathName, { waitUntil: 'load' });
  const close = async () => { await browser.close(); await server.close(); };
  return { browser, context, page, requests, consoleErrors, crmCalls, server, close };
}

// No Windows, python3 aponta para outro interpretador; python é o que tem o Pillow.
const PY = process.platform === 'win32' ? 'python' : 'python3';
// -E -P protege como -I (ignora variáveis de ambiente e não carrega código da pasta do script),
// mas mantém o Pillow instalado só para o usuário, como neste Windows.
const PY_FLAGS = ['-E', '-P'];

// quantos pixels a página passa da largura da tela (0 ou menos = sem rolagem lateral).
// Pelo clientWidth: no celular emulado o innerWidth cresce junto com o conteúdo e esconde o estouro.
const rolagemLateral = page => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

module.exports = { REPO, ROOT, ROOT_DIR, PY, PY_FLAGS, startServer, openPage, sleep, rolagemLateral };
