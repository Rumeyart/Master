// Worker do site encaixou.ia.br
// Busca os arquivos direto do GitHub (cache de 5 minutos), sem jsDelivr e sem precisar limpar cache.
const ORIGEM = 'https://raw.githubusercontent.com/Rumeyart/Master/claude/rumeyarte-criacao-site-q2qe4c/site-encaixou';

const TIPOS = {
  html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8',
  json: 'application/json; charset=utf-8', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg',
  jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', ico: 'image/x-icon', woff2: 'font/woff2',
  mp4: 'video/mp4', webm: 'video/webm', txt: 'text/plain; charset=utf-8', xml: 'application/xml'
};
const PASTAS = ['/gestao', '/comunidade'];

export default {
  async fetch(request) {
    const url = new URL(request.url);
    let caminho = decodeURIComponent(url.pathname);

    // /gestao e /comunidade sem barra no fim: manda para a versão com barra
    if (PASTAS.includes(caminho)) return Response.redirect(url.origin + caminho + '/' + url.search, 301);
    if (caminho.endsWith('/')) caminho += 'index.html';
    if (caminho.includes('..')) return new Response('Não encontrado', { status: 404 });

    const resp = await fetch(ORIGEM + caminho, { cf: { cacheTtl: 300, cacheEverything: true } });
    if (!resp.ok) {
      return new Response('<!doctype html><meta charset="utf-8"><title>Página não encontrada</title><p>Página não encontrada. <a href="/">Voltar para a encaixou.ia</a></p>',
        { status: 404, headers: { 'content-type': TIPOS.html } });
    }
    const ext = (caminho.split('.').pop() || '').toLowerCase();
    const headers = new Headers();
    headers.set('content-type', TIPOS[ext] || 'application/octet-stream');
    headers.set('cache-control', ext === 'html' ? 'public, max-age=60' : 'public, max-age=300');
    headers.set('x-content-type-options', 'nosniff');
    return new Response(resp.body, { status: 200, headers });
  }
};
