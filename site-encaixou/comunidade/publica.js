/* encaixou.ia: página pública da comunidade. Abre a tela de cada app num quadro e
   monta o pedido de sistema como mensagem de WhatsApp (não há servidor nesta etapa). */
(function () {
  'use strict';

  var APPS = [
    { nome: 'Acervo dos Rezos', logo: 'comunidade/img/apps/acervo-logo.png', tela: 'comunidade/img/apps/acervo-tela.jpg', url: 'https://rumeyarezo.github.io/acervo-dos-rezos/' },
    { nome: 'Grana a Dois', logo: 'comunidade/img/apps/grana-logo.png', tela: 'comunidade/img/apps/grana-tela.jpg', url: 'https://grana-a-dois-beta.netlify.app/' },
    { nome: 'Simbiosys', logo: 'comunidade/img/apps/simbiosys-logo.png', tela: 'comunidade/img/apps/simbiosys-tela.jpg', url: 'https://simbiosys.carpintaria.workers.dev/' },
    { nome: 'Sandevistan', logo: 'comunidade/img/apps/sandevistan-logo.png', tela: 'comunidade/img/apps/sandevistan-tela.jpg', url: 'https://sandevistan.appgestao.workers.dev/' }
  ];

  var tela = document.getElementById('tela');
  var fechar = document.getElementById('tela-fechar');
  var volta = null;

  function abrir(i, de) {
    var a = APPS[i];
    document.getElementById('tela-logo').src = a.logo;
    document.getElementById('tela-nome').textContent = a.nome;
    document.getElementById('tela-abrir').href = a.url;
    var img = document.getElementById('tela-img');
    img.src = a.tela;
    img.alt = 'Tela do ' + a.nome;
    tela.hidden = false;
    document.body.style.overflow = 'hidden';
    volta = de;
    fechar.focus();
  }
  function encerrar() {
    tela.hidden = true;
    document.body.style.overflow = '';
    if (volta) volta.focus();
  }

  [].forEach.call(document.querySelectorAll('[data-app]'), function (b) {
    b.addEventListener('click', function () { abrir(Number(b.getAttribute('data-app')), b); });
  });
  fechar.addEventListener('click', encerrar);
  tela.addEventListener('click', function (e) { if (e.target === tela) encerrar(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !tela.hidden) encerrar(); });

  var form = document.getElementById('pedido');
  var nota = document.getElementById('pedido-nota');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = form.elements;
    var nome = f.nome.value.trim(), zap = f.zap.value.trim(), ideia = f.ideia.value.trim();
    if (!nome || !ideia) { nota.textContent = 'Preencha o seu nome e o que você quer criar.'; (nome ? f.ideia : f.nome).focus(); return; }
    var msg = 'Oi, vim pela comunidade da encaixou.ia. Meu nome é ' + nome + (zap ? ' (WhatsApp ' + zap + ')' : '') + '. Quero criar: ' + ideia;
    nota.textContent = 'Abrindo o WhatsApp com o seu pedido.';
    window.open('https://wa.me/5511990234473?text=' + encodeURIComponent(msg), '_blank', 'noopener');
  });
})();
