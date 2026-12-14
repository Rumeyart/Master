/* Rumëyart Assentar: trilha.js. Cada etapa da trilha abre um card logo abaixo dela.
   Uma etapa por vez; a seguinte fica marcada como "próximo" para guiar o olhar. */
(function () {
  'use strict';
  var secao = document.querySelector('#trilha');
  if (!secao) return;
  var lista = secao.querySelector('.nos');
  var botoes = [].slice.call(lista.querySelectorAll('.no-btn'));
  var card = secao.querySelector('.card');
  var casa = card.parentNode;
  var paineis = [].slice.call(card.querySelectorAll('.card-p'));
  var estreito = window.matchMedia('(max-width: 760px)');
  var reduz = window.matchMedia('(prefers-reduced-motion: reduce)');
  var ativo = -1;
  var vistos = {};

  function proximoDe(i) {
    for (var j = i + 1; j < botoes.length; j++) if (!vistos[j]) return j;
    return -1;
  }

  function marcar() {
    var prox = ativo < 0 ? 0 : proximoDe(ativo);
    botoes.forEach(function (b, j) {
      b.setAttribute('aria-expanded', j === ativo ? 'true' : 'false');
      b.classList.toggle('visto', !!vistos[j] && j !== ativo);
      b.classList.toggle('proximo', j === prox && j !== ativo);
    });
    lista.style.setProperty('--prog', ativo < 0 ? 0 : ativo / (botoes.length - 1));
  }

  function posicionar() {
    if (ativo < 0) return;
    var b = botoes[ativo];
    if (estreito.matches) {
      var li = b.closest('li');
      if (card.parentNode !== li) li.appendChild(card);
    } else {
      if (card.parentNode !== casa) casa.appendChild(card);
      var p = b.querySelector('.no-ponto').getBoundingClientRect();
      var c = card.getBoundingClientRect();
      card.style.setProperty('--seta', (p.left + p.width / 2 - c.left) + 'px');
    }
  }

  function abrir(i, rolar) {
    if (i === ativo && rolar !== 'forcar') {
      ativo = -1;
      card.classList.remove('aberto');
      if (estreito.matches) casa.appendChild(card);
      marcar();
      return;
    }
    /* direção da troca: o card vira para a frente ao avançar e para trás ao voltar */
    card.classList.remove('vai', 'volta');
    card.classList.add(ativo >= 0 && i < ativo ? 'volta' : 'vai');
    ativo = i;
    vistos[i] = true;
    paineis.forEach(function (p, j) { p.classList.toggle('ativo', j === i); });
    card.classList.add('aberto');
    marcar();
    posicionar();
    if (rolar) {
      var alvo = estreito.matches ? botoes[i] : lista;
      alvo.scrollIntoView({ behavior: reduz.matches ? 'auto' : 'smooth', block: 'start' });
    }
  }

  botoes.forEach(function (b, i) {
    b.addEventListener('click', function () { abrir(i, estreito.matches); });
  });

  [].slice.call(document.querySelectorAll('[data-ir]')).forEach(function (el) {
    el.addEventListener('click', function (e) {
      e.preventDefault();
      abrir(Number(el.getAttribute('data-ir')), 'forcar');
      botoes[ativo].focus({ preventScroll: true });
    });
  });

  window.addEventListener('resize', posicionar);
  estreito.addEventListener('change', posicionar);
  marcar();

  /* perguntas: um botão por pergunta, uma resposta por vez */
  var qs = [].slice.call(secao.querySelectorAll('.q-btn'));
  qs.forEach(function (q) {
    q.addEventListener('click', function () {
      qs.forEach(function (o) {
        var on = o === q;
        o.setAttribute('aria-pressed', on ? 'true' : 'false');
        document.getElementById(o.getAttribute('aria-controls')).classList.toggle('ativo', on);
      });
    });
  });
})();
