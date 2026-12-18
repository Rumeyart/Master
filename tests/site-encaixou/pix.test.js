'use strict';
// Trava do Pix do apoio. A chave, o nome e a imagem do QR só mudam com autorização do Caio por escrito no chat.
// Se este teste falhar, alguém mexeu no Pix: não ajuste o teste, confira a mudança com o Caio.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { chromium } = require('playwright');
const { ROOT_DIR, startServer } = require('./_harness');

const CODIGO = '00020126360014br.gov.bcb.pix0114+55119902344735204000053039865802BR5918CAIO OLIVEIRA ROSA6013VARGEM GRANDE62070503***63047D1F';
const SHA_QR = '60e1540da370d47be1c3ed11b2a529143a60e3c14ebdcc145b3ef32915113a64';

function crc16(s) {
  let c = 0xFFFF;
  for (const b of Buffer.from(s, 'utf8')) { c ^= b << 8; for (let i = 0; i < 8; i++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xFFFF : (c << 1) & 0xFFFF; }
  return c.toString(16).toUpperCase().padStart(4, '0');
}

describe('Pix do apoio', () => {
  const js = fs.readFileSync(path.join(ROOT_DIR, 'comunidade/app.js'), 'utf8');

  it('o código tem a chave e o nome do Caio e o dígito de conferência certo', () => {
    assert.ok(CODIGO.includes('0114+5511990234473'));
    assert.ok(CODIGO.includes('5918CAIO OLIVEIRA ROSA'));
    assert.equal(crc16(CODIGO.slice(0, -4)), CODIGO.slice(-4));
    assert.equal(crc16('123456789'), '29B1');
  });

  it('a página usa exatamente este código e esta chave, e nenhuma outra chave Pix', () => {
    assert.ok(js.includes("codigo: '" + CODIGO + "'"));
    assert.ok(js.includes("chave: '+5511990234473'"));
    assert.equal((js.match(/br\.gov\.bcb\.pix/g) || []).length, 1);
  });

  it('a imagem do QR é a gerada e conferida em 16/12/2026', () => {
    const svg = fs.readFileSync(path.join(ROOT_DIR, 'comunidade/img/pix-qr.svg'));
    assert.equal(crypto.createHash('sha256').update(svg).digest('hex'), SHA_QR);
  });

  it('Quero apoiar mostra o QR e o copia e cola', async () => {
    const server = await startServer(); const b = await chromium.launch();
    try {
      const p = await b.newPage();
      await p.route(/fonts\./, r => r.abort());
      await p.goto(server.url + '/comunidade/app.html');
      await p.locator('button', { hasText: 'Seja um apoiador' }).first().click();
      await p.locator('.apoio button', { hasText: 'Quero apoiar' }).click();
      assert.equal(await p.locator('.pix-cod').inputValue(), CODIGO);
      const ok = await p.locator('.pix-qr').evaluate(i => i.complete ? i.naturalWidth > 0 : new Promise(r => { i.onload = () => r(true); i.onerror = () => r(false); }));
      assert.ok(ok, 'QR carregou');
      assert.match(await p.locator('.pix-conf').innerText(), /Caio Oliveira Rosa \(PicPay\)/);
    } finally { await b.close(); await server.close(); }
  });
});
