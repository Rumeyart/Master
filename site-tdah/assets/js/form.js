/* Rumëyart Assentar: form.js. Formulário de 3 passos que cai no CRM da Rumëyart
   pela função pública rumeyart_novo_pedido (a mesma do site atual, site/novo.js). */
(function () {
  'use strict';
  var RY = window.RY = window.RY || {};

  var CRM_URL = 'https://uotxnchfvrgpxwimmefd.supabase.co/rest/v1/rpc/rumeyart_novo_pedido';
  var CRM_KEY = 'sb_publishable_wopZQEqU4NERsq2wqCJMXQ_hg53O5VA'; // chave pública, feita para o navegador
  var WA = '5511990234473';
  var TIMEOUT_MS = 9000;
  var UTM = ['source', 'medium', 'campaign', 'content'];

  function mapPara(choice) {
    if (choice === 'Mim') return 'Para mim (uso pessoal)';
    if (choice === 'Meu negócio' || choice === 'Os dois') return 'Para minha empresa';
    return '';
  }

  function digits(whats) {
    var d = String(whats || '').replace(/\D+/g, '');
    if ((d.length === 12 || d.length === 13) && d.indexOf('55') === 0) d = d.slice(2);
    return d;
  }

  function readOrigem(search, storage) {
    var q = new URLSearchParams(search || '');
    if (UTM.some(function (k) { return q.get('utm_' + k); })) {
      var o = {};
      UTM.forEach(function (k) { o[k] = q.get('utm_' + k) || ''; });
      o.em = new Date().toISOString();
      try { storage.setItem('ry_origem', JSON.stringify(o)); } catch (e) { /* sessão indisponível */ }
      return o;
    }
    try { var s = storage.getItem('ry_origem'); return s ? JSON.parse(s) : null; } catch (e) { return null; }
  }

  function buildPayload(st, origem) {
    var r = { para: mapPara(st.para || ''), tipo: (st.tipos || []).join(', '), whats: String(st.whats || '').trim(), pagina: 'assentar' };
    if (origem) r.origem = origem;
    return {
      p_nome: String(st.nome || '').trim().replace(/\s+/g, ' '),
      p_whatsapp: String(st.whats || '').trim(),
      p_ideia: String(st.ideia || '').trim(),
      p_respostas: r
    };
  }

  function waLink(st) {
    var nome = String(st.nome || '').trim().replace(/\s+/g, ' ');
    var texto = 'Oi, sou ' + (nome || 'eu') + '. Contei minha rotina no site da Rumëyart:\n\n' + String(st.ideia || '').trim();
    return 'https://wa.me/' + WA + '?text=' + encodeURIComponent(texto);
  }

  RY.form = { mapPara: mapPara, digits: digits, readOrigem: readOrigem, buildPayload: buildPayload, waLink: waLink };

  /* ---------- fluxo na página ---------- */
  var form = document.querySelector('.rotina');
  if (!form) return;
  var painel = form.closest('.painel');
  var ind = form.querySelector('.passo-ind');
  var etapas = [].slice.call(form.querySelectorAll('.etapa'));
  var fDia = form.querySelector('#f-dia');
  var fNome = form.querySelector('#f-nome');
  var fWhats = form.querySelector('#f-whats');
  var enviar = form.querySelector('button[type="submit"]');
  var atual = 1;
  var enviando = false;
  var ultimo = '';
  var origem = null;
  try { origem = readOrigem(location.search, sessionStorage); } catch (e) { origem = null; }

  function estado() {
    var para = form.querySelector('input[name="para"]:checked');
    return {
      ideia: fDia.value, nome: fNome.value, whats: fWhats.value, para: para ? para.value : '',
      tipos: [].slice.call(form.querySelectorAll('input[name="tipo"]:checked')).map(function (i) { return i.value; })
    };
  }

  function aviso(campo, id, mostrar) {
    var el = document.getElementById(id);
    el.hidden = !mostrar;
    if (mostrar) { campo.setAttribute('aria-invalid', 'true'); campo.focus(); }
    else campo.removeAttribute('aria-invalid');
    return !mostrar;
  }

  function valido(n) {
    if (n === 1) return aviso(fDia, 'e-dia', fDia.value.trim().length < 10);
    if (n === 2) return aviso(fNome, 'e-nome', fNome.value.trim().length < 2);
    if (n === 3) { var d = digits(fWhats.value).length; return aviso(fWhats, 'e-whats', d < 10 || d > 11); }
    return true;
  }

  function irPara(n) {
    atual = n;
    etapas.forEach(function (f) { f.hidden = Number(f.dataset.etapa) !== n; });
    ind.textContent = 'Passo ' + n + ' de 3';
    var alvo = n === 1 ? fDia : n === 2 ? fNome : fWhats;
    alvo.focus();
  }

  function avancar() {
    if (!valido(atual)) return;
    if (atual < 3) irPara(atual + 1);
    else mandar();
  }

  function mostrar(qual, dados) {
    form.hidden = true;
    var el = painel.querySelector('.estado-' + qual);
    var link = waLink(estado());
    [].slice.call(painel.querySelectorAll('[data-wa]')).forEach(function (a) { a.href = link; });
    if (dados) {
      el.querySelector('[data-f="nome"]').textContent = dados.nome;
      el.querySelector('[data-f="num"]').textContent = dados.num || '';
      el.querySelector('.ok-num').hidden = !dados.num;
    }
    el.hidden = false;
    el.focus();
  }

  function mandar() {
    if (enviando) return;
    var corpo = buildPayload(estado(), origem);
    var assinatura = JSON.stringify(corpo);
    if (assinatura === ultimo) return;
    enviando = true;
    enviar.disabled = true;
    enviar.setAttribute('aria-busy', 'true');
    var ctrl = new AbortController();
    var t = setTimeout(function () { ctrl.abort(); }, TIMEOUT_MS);
    fetch(CRM_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: CRM_KEY, Authorization: 'Bearer ' + CRM_KEY },
      body: assinatura, signal: ctrl.signal
    }).then(function (r) {
      return r.text().then(function (txt) {
        if (r.ok) {
          ultimo = assinatura;
          mostrar('ok', { nome: corpo.p_nome.split(' ')[0], num: parseInt(txt, 10) || '' });
          return;
        }
        if (/pedido_repetido/.test(txt)) { ultimo = assinatura; mostrar('rep'); return; }
        throw new Error(txt);
      });
    }).catch(function () {
      mostrar('erro');
    }).then(function () {
      clearTimeout(t);
      enviando = false;
      enviar.disabled = false;
      enviar.removeAttribute('aria-busy');
    });
  }

  [].slice.call(form.querySelectorAll('[data-avancar]')).forEach(function (b) {
    b.addEventListener('click', avancar);
  });
  form.addEventListener('submit', function (e) { e.preventDefault(); avancar(); });
  [fNome, fWhats].forEach(function (campo) {
    campo.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); avancar(); }
    });
  });
  [[fDia, 'e-dia'], [fNome, 'e-nome'], [fWhats, 'e-whats']].forEach(function (par) {
    par[0].addEventListener('input', function () {
      if (!document.getElementById(par[1]).hidden) { document.getElementById(par[1]).hidden = true; par[0].removeAttribute('aria-invalid'); }
    });
  });
})();
