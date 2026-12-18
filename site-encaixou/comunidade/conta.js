/* Comunidade Encaixada: contas e Salvos por pessoa (Supabase do projeto "Comunidade Encaixada", separado do CRM).
   Tudo aqui é configuração pública: a URL do projeto, a chave publishable e o client ID do Google foram feitos para
   ficar no navegador. Quem protege os dados é o RLS do banco (comunidade-supabase/schema.sql na raiz do repositório).
   Senha: só o Supabase Auth recebe e guarda (com hash bcrypt). Este arquivo nunca grava nem registra senha. */
(function () {
  'use strict';
  var CFG = {
    url: 'https://sizpkvkmihgcwdjkkhsd.supabase.co',
    chave: 'sb_publishable_Qc0JylSscvsArLsyue6cPQ_Kpviausp',
    googleClientId: '138976604361-lnk0gjt3r30p3ir7spju5061sk7pd1q5.apps.googleusercontent.com',
    // login obrigatório: true (sempre), false (nunca) ou 'google' (vira obrigatório sozinho quando o Google
    // estiver ligado no Supabase). Decisão do Caio, 17/12/2026: 'google'. Até lá a comunidade fica aberta,
    // porque o e-mail de teste do Supabase não entrega confirmação de cadastro para o público.
    exigirLogin: 'google'
  };
  var VOLTAR_K = 'encaixou-voltar';

  // o link do e-mail volta com #access_token=...&type=signup|recovery, ou #error=...: lido antes do cliente limpar
  var hash = new URLSearchParams((location.hash || '').replace(/^#/, ''));
  var veioDoEmail = hash.get('type') || '';
  var erroDoEmail = hash.get('error_code') || hash.get('error') || '';
  if (erroDoEmail) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* ok */ } }

  var sb = null;
  function cliente() {
    if (!sb && window.supabase && window.supabase.createClient) {
      sb = window.supabase.createClient(CFG.url, CFG.chave, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'implicit', storageKey: 'encaixada-sessao' }
      });
    }
    return sb;
  }

  function usuarioDe(u) {
    if (!u) return null;
    var m = u.user_metadata || {};
    var email = u.email || '';
    return {
      id: u.id, email: email,
      nome: m.full_name || m.name || email.split('@')[0] || 'Você',
      foto: m.avatar_url || m.picture || '',
      provedores: (u.app_metadata && u.app_metadata.providers) || []
    };
  }

  // senha: mínimo 8 caracteres, com pelo menos uma letra e um número (a mesma regra vai no painel do Supabase)
  function senhaBoa(s) { return typeof s === 'string' && s.length >= 8 && /[A-Za-zÀ-ÿ]/.test(s) && /\d/.test(s); }
  function emailBom(e) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(e || '').trim()); }

  // mensagens: nunca dizem se um e-mail tem conta ou não
  var MSG = {
    credenciais: 'E-mail ou senha não conferem. Confira e tente de novo.',
    naoConfirmado: 'Falta confirmar o seu e-mail. Abra o link que mandamos na hora do cadastro (veja também o spam).',
    limite: 'Muitas tentativas em pouco tempo. Espere alguns minutos e tente de novo.',
    rede: 'Sem conexão com o servidor de contas. Confira a internet e tente de novo.',
    geral: 'Não deu certo agora. Tente de novo em instantes.',
    senhaFraca: 'A senha precisa ter pelo menos 8 caracteres, com letras e números.',
    emailRuim: 'Confira o e-mail: parece que falta alguma parte.'
  };
  function traduzir(err) {
    if (!err) return MSG.geral;
    var c = String(err.code || ''), st = err.status || 0, tx = String(err.message || '');
    // e-mail de confirmação: o envio de teste do Supabase só entrega para a equipe e tem limite por hora
    if (c === 'over_email_send_rate_limit' || c === 'email_address_not_authorized') return 'O cadastro com e-mail ainda não está aberto para todo mundo. Use "Continuar com o Google", que já funciona.';
    if (/rate_limit|too_many/.test(c) || st === 429) return MSG.limite;
    if (c === 'email_not_confirmed') return MSG.naoConfirmado;
    if (c === 'invalid_credentials' || /invalid login/i.test(tx)) return MSG.credenciais;
    if (c === 'weak_password') return MSG.senhaFraca;
    if (c === 'same_password') return 'A nova senha precisa ser diferente da anterior.';
    if (c === 'email_address_invalid') return MSG.emailRuim;
    if (c === 'signup_disabled') return 'Cadastro novo fechado no momento.';
    if (c === 'provider_disabled' || /provider is not enabled|Unsupported provider/i.test(tx)) return 'Entrar com Google ainda está em configuração. Use e-mail e senha por enquanto.';
    if (err.name === 'AuthRetryableFetchError' || /fetch|network/i.test(tx)) return MSG.rede;
    return MSG.geral;
  }
  function res(ok, extra) { var r = { ok: ok }; for (var k in extra) r[k] = extra[k]; return r; }
  function falha(err) { return res(false, { msg: traduzir(err), codigo: (err && err.code) || '' }); }
  function semCliente() { return Promise.resolve(res(false, { msg: 'O serviço de contas não carregou. Recarregue a página.' })); }

  // o link do e-mail sempre volta para esta mesma página (é o endereço liberado no Supabase);
  // a seção onde a pessoa estava fica guardada aqui e é reaberta na volta
  function retorno() {
    try { if (location.search) localStorage.setItem(VOLTAR_K, location.search); else localStorage.removeItem(VOLTAR_K); } catch (e) { /* ok */ }
    return location.origin + location.pathname;
  }

  function iniciar() {
    var c = cliente();
    if (!c) return Promise.resolve(res(false, { indisponivel: true }));
    var recado = '';
    if (erroDoEmail) recado = /expired/.test(erroDoEmail) || /expired/i.test(hash.get('error_description') || '')
      ? 'Esse link expirou ou já foi usado. Peça um novo abaixo.'
      : 'Esse link não funcionou. Peça um novo abaixo.';
    return c.auth.getSession().then(function (r) {
      var s = r && r.data && r.data.session;
      var u = s ? usuarioDe(s.user) : null;
      if (u && veioDoEmail === 'signup') recado = 'E-mail confirmado. Boas-vindas à Comunidade Encaixada!';
      // convite (feito pelo painel do Supabase) chega sem senha: cai na mesma tela de criar senha da recuperação
      return res(true, { usuario: u, recuperacao: !!(u && (veioDoEmail === 'recovery' || veioDoEmail === 'invite')), convite: veioDoEmail === 'invite', recado: recado, erroLink: !!erroDoEmail });
    }, function (err) { return res(false, { msg: traduzir(err), recado: recado, erroLink: !!erroDoEmail }); });
  }

  function entrar(email, senha) {
    var c = cliente(); if (!c) return semCliente();
    if (!emailBom(email) || !senha) return Promise.resolve(res(false, { msg: MSG.credenciais }));
    return c.auth.signInWithPassword({ email: String(email).trim(), password: senha }).then(function (r) {
      if (r.error) return falha(r.error);
      return res(true, { usuario: usuarioDe(r.data.user) });
    }, falha);
  }

  function criar(nome, email, senha) {
    var c = cliente(); if (!c) return semCliente();
    if (!emailBom(email)) return Promise.resolve(res(false, { msg: MSG.emailRuim }));
    if (!senhaBoa(senha)) return Promise.resolve(res(false, { msg: MSG.senhaFraca }));
    var dados = {}; if (String(nome || '').trim()) dados.full_name = String(nome).trim().slice(0, 80);
    return c.auth.signUp({ email: String(email).trim(), password: senha, options: { emailRedirectTo: retorno(), data: dados } }).then(function (r) {
      if (r.error) return falha(r.error);
      if (r.data && r.data.session) return res(true, { usuario: usuarioDe(r.data.user) });
      // mesma resposta exista ou não uma conta com esse e-mail
      return res(true, { usuario: null, msg: 'Quase lá. Se esse e-mail puder receber uma conta, chega nele um link de confirmação da Comunidade Encaixada. Abra o link neste aparelho para entrar. Não chegou em alguns minutos? Veja o spam ou peça de novo.' });
    }, falha);
  }

  function reenviar(email) {
    var c = cliente(); if (!c) return semCliente();
    if (!emailBom(email)) return Promise.resolve(res(false, { msg: MSG.emailRuim }));
    return c.auth.resend({ type: 'signup', email: String(email).trim(), options: { emailRedirectTo: retorno() } }).then(function (r) {
      if (r.error && (r.error.status === 429 || /rate_limit/.test(String(r.error.code || '')))) return falha(r.error);
      return res(true, { msg: 'Se houver um cadastro esperando confirmação nesse e-mail, mandamos o link de novo.' });
    }, falha);
  }

  function esqueci(email) {
    var c = cliente(); if (!c) return semCliente();
    if (!emailBom(email)) return Promise.resolve(res(false, { msg: MSG.emailRuim }));
    return c.auth.resetPasswordForEmail(String(email).trim(), { redirectTo: retorno() }).then(function (r) {
      if (r.error && (r.error.status === 429 || /rate_limit/.test(String(r.error.code || '')))) return falha(r.error);
      return res(true, { msg: 'Se houver uma conta com esse e-mail, chega nele um link para criar uma senha nova. O link serve uma vez só e expira; abra neste aparelho.' });
    }, falha);
  }

  function novaSenha(senha) {
    var c = cliente(); if (!c) return semCliente();
    if (!senhaBoa(senha)) return Promise.resolve(res(false, { msg: MSG.senhaFraca }));
    return c.auth.updateUser({ password: senha }).then(function (r) {
      if (r.error) return falha(r.error);
      veioDoEmail = '';
      return res(true, { usuario: usuarioDe(r.data.user), msg: 'Senha nova salva. Você já está dentro.' });
    }, falha);
  }

  // Google: o botão oficial (GIS) entrega um ID token; o Supabase confere e cria ou junta a conta pelo e-mail verificado
  function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
  function novoNonce() {
    var a = new Uint8Array(24); crypto.getRandomValues(a);
    var cru = hex(a.buffer);
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(cru)).then(function (d) { return { cru: cru, hash: hex(d) }; });
  }
  function googleLigado() {
    // se o Supabase demorar mais de 4 segundos, segue como "Google desligado" (comunidade aberta) em vez de travar a tela
    var ctl = window.AbortController ? new AbortController() : null;
    if (ctl) setTimeout(function () { ctl.abort(); }, 4000);
    return fetch(CFG.url + '/auth/v1/settings', { headers: { apikey: CFG.chave }, signal: ctl ? ctl.signal : undefined })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { return !!(j && j.external && j.external.google); }, function () { return false; });
  }
  function entrarGoogle(idToken, nonceCru) {
    var c = cliente(); if (!c) return semCliente();
    return c.auth.signInWithIdToken({ provider: 'google', token: idToken, nonce: nonceCru }).then(function (r) {
      if (r.error) return falha(r.error);
      return res(true, { usuario: usuarioDe(r.data.user) });
    }, falha);
  }

  function sair() {
    var c = cliente(); if (!c) return Promise.resolve(res(true, {}));
    return c.auth.signOut({ scope: 'local' }).then(function () { return res(true, {}); }, function () { return res(true, {}); });
  }

  // apaga a conta e os Salvos (função apagar_minha_conta do schema.sql; só apaga a conta de quem chamou)
  function apagarConta() {
    var c = cliente(); if (!c) return semCliente();
    return c.rpc('apagar_minha_conta').then(function (r) {
      if (r.error) return res(false, { msg: 'Não deu para apagar pelo site agora. Peça pelo WhatsApp da página de privacidade que apagamos à mão.' });
      return c.auth.signOut({ scope: 'local' }).then(function () { return res(true, {}); }, function () { return res(true, {}); });
    }, function () { return res(false, { msg: MSG.rede }); });
  }

  // Salvos na conta: tabela public.salvos, cada pessoa só enxerga e mexe nas próprias linhas (RLS)
  var salvos = {
    listar: function () {
      var c = cliente(); if (!c) return Promise.resolve(res(false, {}));
      return c.from('salvos').select('chave,criado_em').order('criado_em', { ascending: false }).limit(1000).then(function (r) {
        if (r.error) return res(false, { codigo: r.error.code || '' });
        return res(true, { chaves: (r.data || []).map(function (x) { return x.chave; }) });
      }, function () { return res(false, {}); });
    },
    adicionar: function (chaves) {
      var c = cliente(); if (!c || !chaves.length) return Promise.resolve(res(true, {}));
      return c.from('salvos').upsert(chaves.map(function (k) { return { chave: k }; }), { onConflict: 'user_id,chave', ignoreDuplicates: true })
        .then(function (r) { return res(!r.error, {}); }, function () { return res(false, {}); });
    },
    remover: function (chave) {
      var c = cliente(); if (!c) return Promise.resolve(res(true, {}));
      return c.from('salvos').delete().eq('chave', chave).then(function (r) { return res(!r.error, {}); }, function () { return res(false, {}); });
    }
  };

  function aoMudar(fn) {
    var c = cliente(); if (!c) return;
    c.auth.onAuthStateChange(function (ev, s) { setTimeout(function () { fn(ev, s ? usuarioDe(s.user) : null); }, 0); });
  }

  window.CONTA = {
    regraLogin: CFG.exigirLogin, exigirLogin: CFG.exigirLogin === true, googleClientId: CFG.googleClientId, VOLTAR_K: VOLTAR_K,
    disponivel: function () { return !!cliente(); },
    iniciar: iniciar, entrar: entrar, criar: criar, reenviar: reenviar, esqueci: esqueci, novaSenha: novaSenha,
    googleLigado: googleLigado, novoNonce: novoNonce, entrarGoogle: entrarGoogle,
    sair: sair, apagarConta: apagarConta, salvos: salvos, aoMudar: aoMudar,
    senhaBoa: senhaBoa, emailBom: emailBom
  };
})();
