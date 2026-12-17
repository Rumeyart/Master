/* encaixou.ia: cenas.js. A cena animada no topo de cada card de oferta.
   Desenhos e animações do HTML que o Caio mandou em 17/12/2026 (substituem as cenas anteriores):
   - maquina: chassi, engrenagem, pistão e núcleo se juntam, travam e a máquina liga;
   - app: celular com o cartão do portal flutuando e a notificação pulsando;
   - ia: dois fluxos passando pelo núcleo de IA;
   - documentos: o documento é lido, as linhas se escrevem e o visto confirma.
   As animações ficam no CSS (fim de comunidade/comunidade.css). Este arquivo só desenha as cenas e
   diz quando cada uma está na tela: fora dela, a animação pausa. Com movimento reduzido, tudo fica parado. */
(function () {
  'use strict';

  var CENAS = {
    maquina: '<svg viewBox="0 0 132 104" fill="none" class="cena-svg">' +
      '<defs>' +
      '<linearGradient id="cena-chassi" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#172A57"/><stop offset="100%" stop-color="#09132B"/></linearGradient>' +
      '<linearGradient id="cena-laranja" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#FF5A0A"/><stop offset="100%" stop-color="#ff8c42"/></linearGradient>' +
      '<linearGradient id="cena-ciano-azul" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#22D3EE"/><stop offset="100%" stop-color="#2563EB"/></linearGradient>' +
      '</defs>' +
      '<ellipse cx="64" cy="92" rx="44" ry="4" fill="rgba(34,211,238,0.12)"/>' +
      '<rect class="mech-lock-ring" x="20" y="20" width="88" height="68" rx="14" stroke="#22D3EE" stroke-width="1.5"/>' +
      '<path class="mech-flow" d="M42 58 L64 54 L88 66" stroke="#2FF5D2" stroke-width="2" stroke-linecap="round"/>' +
      '<path class="mech-flow" d="M64 32 L64 54" stroke="#FF5A0A" stroke-width="2" stroke-linecap="round"/>' +
      '<g class="mech-left">' +
        '<rect x="20" y="38" width="36" height="44" rx="8" fill="url(#cena-chassi)" stroke="#2563EB" stroke-width="1.4"/>' +
        '<rect x="54" y="52" width="6" height="12" rx="2" fill="#2563EB"/>' +
        '<g class="gear-big">' +
          '<circle cx="42" cy="58" r="10" stroke="#22D3EE" stroke-width="2" stroke-dasharray="4 3"/>' +
          '<circle cx="42" cy="58" r="5" fill="#0B1836" stroke="#22D3EE" stroke-width="1.4"/>' +
          '<circle cx="42" cy="58" r="2" fill="#2FF5D2"/>' +
        '</g>' +
      '</g>' +
      '<g class="mech-right">' +
        '<rect x="72" y="42" width="36" height="40" rx="8" fill="url(#cena-chassi)" stroke="#7C3AED" stroke-width="1.4"/>' +
        '<rect x="68" y="52" width="6" height="12" rx="2" fill="#7C3AED"/>' +
        '<circle class="mech-led" cx="81" cy="50" r="2.2" fill="rgba(234,246,255,0.2)"/>' +
        '<circle class="mech-led d2" cx="88" cy="50" r="2.2" fill="rgba(234,246,255,0.2)"/>' +
        '<circle class="mech-led d3" cx="95" cy="50" r="2.2" fill="rgba(234,246,255,0.2)"/>' +
        '<g class="gear-small">' +
          '<circle cx="88" cy="66" r="8" stroke="#7C3AED" stroke-width="2.2" stroke-dasharray="3.5 2.5"/>' +
          '<circle cx="88" cy="66" r="3.2" fill="#22D3EE"/>' +
        '</g>' +
      '</g>' +
      '<g class="mech-top"><g class="mech-piston">' +
        '<rect x="48" y="14" width="32" height="20" rx="6" fill="url(#cena-ciano-azul)" stroke="#EAF6FF" stroke-opacity="0.6" stroke-width="1.2"/>' +
        '<rect x="58" y="19" width="12" height="4" rx="2" fill="#050914" fill-opacity="0.6"/>' +
        '<rect x="55" y="34" width="4" height="10" rx="1" fill="#22D3EE"/>' +
        '<rect x="69" y="34" width="4" height="10" rx="1" fill="#22D3EE"/>' +
      '</g></g>' +
      '<g class="mech-core-piece">' +
        '<rect x="50" y="44" width="28" height="38" rx="7" fill="#0B1836" stroke="#22D3EE" stroke-width="1.6"/>' +
        '<g class="mech-core-glow">' +
          '<rect x="55" y="49" width="18" height="18" rx="5" fill="url(#cena-laranja)"/>' +
          '<path d="M64 53v10M59 58h10" stroke="#EAF6FF" stroke-width="1.8" stroke-linecap="round"/>' +
        '</g>' +
        '<rect x="55" y="72" width="18" height="4" rx="2" fill="#2FF5D2" fill-opacity="0.7"/>' +
      '</g>' +
      '</svg>',

    app: '<svg viewBox="0 0 130 104" fill="none" class="cena-svg">' +
      '<defs>' +
      '<linearGradient id="cena-celular" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#132552"/><stop offset="100%" stop-color="#071026"/></linearGradient>' +
      '<linearGradient id="cena-chip" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#22D3EE"/><stop offset="100%" stop-color="#7C3AED"/></linearGradient>' +
      '</defs>' +
      '<rect x="18" y="10" width="52" height="86" rx="11" fill="url(#cena-celular)" stroke="rgba(234,246,255,0.28)" stroke-width="1.4"/>' +
      '<rect x="35" y="15" width="18" height="3" rx="1.5" fill="rgba(234,246,255,0.35)"/>' +
      '<rect x="26" y="26" width="36" height="16" rx="4" fill="rgba(37,99,235,0.25)" stroke="rgba(34,211,238,0.35)" stroke-width="0.9"/>' +
      '<rect class="app-bar" x="30" y="32" width="24" height="4" rx="2" fill="#22D3EE"/>' +
      '<rect x="26" y="48" width="36" height="8" rx="3" fill="rgba(234,246,255,0.12)"/>' +
      '<rect x="26" y="61" width="26" height="8" rx="3" fill="rgba(234,246,255,0.08)"/>' +
      '<rect x="26" y="76" width="36" height="10" rx="5" fill="#FF5A0A"/>' +
      '<g class="app-card-float">' +
        '<rect x="54" y="30" width="56" height="38" rx="9" fill="#0E1E44" stroke="url(#cena-chip)" stroke-width="1.4"/>' +
        '<rect x="63" y="40" width="22" height="4" rx="2" fill="#EAF6FF" fill-opacity="0.88"/>' +
        '<rect x="63" y="49" width="34" height="3.5" rx="1.75" fill="#22D3EE" fill-opacity="0.55"/>' +
        '<rect x="63" y="56" width="26" height="3.5" rx="1.75" fill="#2FF5D2" fill-opacity="0.45"/>' +
        '<circle class="app-ping" cx="96" cy="42" r="4" stroke="#2FF5D2" stroke-width="1.2"/>' +
        '<circle cx="96" cy="42" r="3.5" fill="#2FF5D2"/>' +
      '</g>' +
      '</svg>',

    ia: '<svg viewBox="0 0 130 104" fill="none" class="cena-svg">' +
      '<defs>' +
      '<linearGradient id="cena-ia" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#22D3EE"/><stop offset="55%" stop-color="#7C3AED"/><stop offset="100%" stop-color="#FF5A0A"/></linearGradient>' +
      '</defs>' +
      '<path d="M18 30 C40 30, 44 52, 64 52 C84 52, 88 30, 110 30" stroke="rgba(234,246,255,0.16)" stroke-width="1.6"/>' +
      '<path d="M18 74 C40 74, 44 52, 64 52 C84 52, 88 74, 110 74" stroke="rgba(234,246,255,0.16)" stroke-width="1.6"/>' +
      '<path class="flow-line" d="M18 30 C40 30, 44 52, 64 52 C84 52, 88 30, 110 30" stroke="#22D3EE" stroke-width="2.2" stroke-linecap="round"/>' +
      '<path class="flow-line delay" d="M18 74 C40 74, 44 52, 64 52 C84 52, 88 74, 110 74" stroke="#FF5A0A" stroke-width="2.2" stroke-linecap="round"/>' +
      '<rect x="10" y="22" width="16" height="16" rx="5" fill="#0E1E44" stroke="#22D3EE" stroke-width="1.3"/>' +
      '<rect x="10" y="66" width="16" height="16" rx="5" fill="#0E1E44" stroke="#7C3AED" stroke-width="1.3"/>' +
      '<rect x="102" y="22" width="16" height="16" rx="5" fill="#0E1E44" stroke="#2FF5D2" stroke-width="1.3"/>' +
      '<rect x="102" y="66" width="16" height="16" rx="5" fill="#0E1E44" stroke="#FF5A0A" stroke-width="1.3"/>' +
      '<circle class="ai-orbit" cx="64" cy="52" r="21" stroke="rgba(124,58,237,0.45)" stroke-width="1.2" stroke-dasharray="4 6"/>' +
      '<g class="ai-core">' +
        '<circle cx="64" cy="52" r="14" fill="url(#cena-ia)" fill-opacity="0.22" stroke="url(#cena-ia)" stroke-width="1.6"/>' +
        '<path d="M64 44 L66.3 49.7 L72 52 L66.3 54.3 L64 60 L61.7 54.3 L56 52 L61.7 49.7 Z" fill="#EAF6FF"/>' +
      '</g>' +
      '</svg>',

    documentos: '<svg viewBox="0 0 130 104" fill="none" class="cena-svg">' +
      '<defs>' +
      '<linearGradient id="cena-leitura" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#22D3EE" stop-opacity="0"/><stop offset="50%" stop-color="#2FF5D2" stop-opacity="0.95"/><stop offset="100%" stop-color="#22D3EE" stop-opacity="0"/></linearGradient>' +
      '</defs>' +
      '<rect x="34" y="10" width="54" height="72" rx="9" fill="#0D1B3E" stroke="rgba(124,58,237,0.35)" stroke-width="1.2"/>' +
      '<rect x="22" y="18" width="56" height="74" rx="9" fill="#0B1836" stroke="rgba(34,211,238,0.45)" stroke-width="1.4"/>' +
      '<rect x="32" y="31" width="18" height="5" rx="2.5" fill="#22D3EE"/>' +
      '<rect class="doc-line l1" x="32" y="44" width="36" height="4" rx="2" fill="rgba(234,246,255,0.65)"/>' +
      '<rect class="doc-line l2" x="32" y="54" width="30" height="4" rx="2" fill="rgba(234,246,255,0.45)"/>' +
      '<rect class="doc-line l3" x="32" y="64" width="34" height="4" rx="2" fill="rgba(234,246,255,0.35)"/>' +
      '<rect class="doc-scan" x="24" y="22" width="52" height="3" rx="1.5" fill="url(#cena-leitura)"/>' +
      '<circle cx="80" cy="74" r="14" fill="#0A1633" stroke="#2FF5D2" stroke-width="1.6"/>' +
      '<path class="doc-check" d="M74 74.5 L78.2 78.7 L86.5 70" stroke="#2FF5D2" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' +
      '</svg>'
  };

  var palcos = document.querySelectorAll('.oferta-cab[data-cena]');
  var observador = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { e.target.dataset.visivel = e.isIntersecting ? 'sim' : 'nao'; });
  }, { threshold: 0.2 }) : null;

  Array.prototype.forEach.call(palcos, function (palco) {
    var desenho = CENAS[palco.dataset.cena];
    if (!desenho) return;
    palco.innerHTML = desenho;
    if (observador) observador.observe(palco); else palco.dataset.visivel = 'sim';
  });
})();
