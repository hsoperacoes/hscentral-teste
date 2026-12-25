/* HS Central (teste) - dados no celular + dedupe + sincronizacao por colecao.
   Carregar DEPOIS de versao.js e ANTES do script da pagina (no head).
   IndexedDB: chave usuario|filial|colecao, com atualizadoEm e versao.
   Leitura: desenha do salvo na hora e revalida em fundo (sem travar).
   Backend de teste: acao 'sincronizar' devolve so colecoes mudadas
   (ver backend-sincronizacao.gs). Sem ela, revalida so as marcadas. */
(function () {
  'use strict';
  if (window.HS_SYNC) return;
  var DB = 'hscentral-dados-v1', STORE = 'colecoes';
  var LEITURAS = { listarNotificacoes: 'notificacoes', painelDia: 'resumo', listarNotasAConferir: 'notas', listarMural: 'mural', listarUsuarios: 'usuarios', listarFiliais: 'filiais', listarSugestoes: 'sugestoes', listarReservas: 'reservas', listarFolgas: 'folgas', listarDivergencias: 'divergencias', listarTransferencias: 'transferencias', listarSacolas: 'sacolas' };
  var ACAO_DA_COLECAO = {}; Object.keys(LEITURAS).forEach(function (a) { ACAO_DA_COLECAO[LEITURAS[a]] = a; });
  var PRINCIPAIS = ['notificacoes', 'resumo', 'notas', 'mural'];
  var pendentes = {}, recentes = {}, forcarProxima = {}, endpoint = '', sincronizando = null, ultimoSync = 0;
  var fetchOriginal = window.fetch.bind(window);

  function identidade() { return { usuario: localStorage.getItem('hs_usuario') || localStorage.getItem('hs_nome') || '', filial: localStorage.getItem('hs_filial') || '' }; }
  function chave(colecao) { var i = identidade(); return i.usuario + '|' + i.filial + '|' + colecao; }
  function abrirDB() { return new Promise(function (res, rej) { var r = indexedDB.open(DB, 1); r.onupgradeneeded = function () { r.result.createObjectStore(STORE, { keyPath: 'chave' }); }; r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); }; }); }
  function tx(modo, fn) { return abrirDB().then(function (db) { return new Promise(function (res, rej) { var t = db.transaction(STORE, modo), s = t.objectStore(STORE), out; try { out = fn(s); } catch (e) { rej(e); return; } t.oncomplete = function () { db.close(); res(out && out.result !== undefined ? out.result : out); }; t.onerror = function () { db.close(); rej(t.error); }; }); }); }
  function ler(colecao) { return tx('readonly', function (s) { return s.get(chave(colecao)); }).catch(function () { return null; }); }
  function lerTudo() { return tx('readonly', function (s) { return s.getAll(); }).then(function (todos) { var i = identidade(); return (todos || []).filter(function (r) { return r.usuario === i.usuario && r.filial === i.filial; }); }).catch(function () { return []; }); }
  function salvar(colecao, dados, versao) { var i = identidade(); if (!i.usuario) return Promise.resolve(); var reg = { chave: chave(colecao), usuario: i.usuario, filial: i.filial, colecao: colecao, dados: dados, versao: versao == null ? null : versao, atualizadoEm: Date.now(), desatualizado: false }; return tx('readwrite', function (s) { s.put(reg); }).then(function () { avisar(colecao, reg); }).catch(function () {}); }
  function limparTudo() { return tx('readwrite', function (s) { s.clear(); }).catch(function () {}); }
  function avisar(colecao, reg) { try { window.dispatchEvent(new CustomEvent('hs:dados', { detail: { colecao: colecao, atualizadoEm: reg && reg.atualizadoEm } })); } catch (e) {} }
  function marcarDesatualizado(colecao, versao) {
    if (!colecao) return sincronizar();
    return ler(colecao).then(function (reg) {
      if (reg && versao != null && reg.versao != null && Number(versao) <= Number(reg.versao)) return;
      if (reg) { reg.desatualizado = true; return tx('readwrite', function (s) { s.put(reg); }); }
    }).then(function () { return sincronizar([colecao]); }).catch(function () {});
  }

  function corpoJSON(opts) { try { return opts && typeof opts.body === 'string' ? JSON.parse(opts.body) : null; } catch (e) { return null; } }
  function ehBackend(url) { return /script\.google\.com|script\.googleusercontent\.com/.test(url); }
  function respostaJSON(dados) { return new Response(JSON.stringify(dados), { status: 200, headers: { 'Content-Type': 'application/json' } }); }

  function buscarRede(url, opts, colecao) {
    var chaveReq = (opts && opts.method || 'GET') + ' ' + url + ' ' + (opts && opts.body || '');
    if (pendentes[chaveReq]) return pendentes[chaveReq].then(function (r) { return r.clone(); });
    var rec = recentes[chaveReq]; if (rec && Date.now() - rec.em < 5000) return Promise.resolve(rec.resp.clone());
    var p = fetchOriginal(url, opts).then(function (resp) {
      var copia = resp.clone();
      copia.json().then(function (dados) {
        if (colecao && dados && dados.ok !== false) salvar(colecao, dados, dados.versaoColecao != null ? dados.versaoColecao : (dados.versao != null && typeof dados.versao !== 'object' ? dados.versao : null));
      }).catch(function () {});
      return resp;
    });
    pendentes[chaveReq] = p;
    p.then(function (r) { if (colecao) recentes[chaveReq] = { em: Date.now(), resp: r.clone() }; delete pendentes[chaveReq]; }, function () { delete pendentes[chaveReq]; });
    return p.then(function (r) { return r.clone(); });
  }

  window.fetch = function (entrada, opts) {
    var url = typeof entrada === 'string' ? entrada : (entrada && entrada.url) || '';
    var corpo = corpoJSON(opts);
    var acao = corpo && corpo.action;
    if (!ehBackend(url)) return fetchOriginal(entrada, opts);
    if (url) endpoint = url;
    if (acao === 'sincronizar') return buscarRede(url, opts, null);
    var colecao = acao && LEITURAS[acao];
    if (!colecao) {
      recentes = {}; var p = buscarRede(url, opts, null);
      if (acao && acao !== 'login') p.then(function (r) { r.clone().json().then(function (d) { if (d && d.ok) PRINCIPAIS.forEach(function (c) { marcarDesatualizado(c); }); }).catch(function () {}); }).catch(function () {});
      if (acao === 'login') p.then(function (r) { r.clone().json().then(function (d) { if (d && d.ok) { var antes = localStorage.getItem('hs_sync_usuario'); if (antes && d.usuario && antes !== d.usuario) limparTudo(); if (d.usuario) localStorage.setItem('hs_sync_usuario', d.usuario); setTimeout(function () { carregarTudo(); }, 300); } }).catch(function () {}); }).catch(function () {});
      return p;
    }
    if (forcarProxima[colecao]) { delete forcarProxima[colecao]; return buscarRede(url, opts, colecao); }
    return ler(colecao).then(function (reg) {
      if (reg && reg.dados && !reg.desatualizado) {
        /* Desenha na hora do salvo; revalida em fundo sem travar a tela. */
        buscarRede(url, opts, colecao).then(function () { refrescarTela(colecao); }).catch(function () {});
        return respostaJSON(reg.dados);
      }
      return buscarRede(url, opts, colecao);
    }).catch(function () { return buscarRede(url, opts, colecao); });
  };

  function refrescarTela(colecao) {
    forcarProxima[colecao] = true;
    try {
      if (colecao === 'notificacoes' && typeof carregarNotificacoes === 'function') carregarNotificacoes();
      else if (colecao === 'resumo' && typeof carregarPainel === 'function') carregarPainel();
      else if (colecao === 'mural' && typeof carregarMural === 'function') carregarMural();
      else delete forcarProxima[colecao];
    } catch (e) { delete forcarProxima[colecao]; }
  }

  function sincronizar(colecoes) {
    if (!endpoint || !localStorage.getItem('hs_token')) return Promise.resolve(null);
    if (sincronizando) return sincronizando;
    sincronizando = lerTudo().then(function (regs) {
      var versoes = {}; regs.forEach(function (r) { versoes[r.colecao] = r.versao; });
      var corpo = { action: 'sincronizar', token: localStorage.getItem('hs_token'), versoes: versoes, colecoes: colecoes || null };
      return buscarRede(endpoint, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(corpo) }, null).then(function (r) { return r.json(); }).then(function (d) {
        ultimoSync = Date.now();
        if (d && d.ok && d.colecoes) {
          var nomes = Object.keys(d.colecoes);
          return Promise.all(nomes.map(function (nome) { var c = d.colecoes[nome] || {}; return salvar(nome, c.dados !== undefined ? c.dados : c, c.versao); })).then(function () { nomes.forEach(refrescarTela); return d; });
        }
        /* Backend ainda sem 'sincronizar': busca so as colecoes marcadas. */
        var alvos = (colecoes && colecoes.length ? colecoes : regs.filter(function (r) { return r.desatualizado; }).map(function (r) { return r.colecao; }));
        return Promise.all(alvos.map(function (nome) { var a = ACAO_DA_COLECAO[nome]; if (!a) return null; forcarProxima[nome] = true; return buscarRede(endpoint, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: a, token: localStorage.getItem('hs_token'), filial: identidade().filial }) }, nome).then(function () { refrescarTela(nome); }).catch(function () {}); })).then(function () { return d; });
      });
    }).catch(function () { return null; }).then(function (r) { sincronizando = null; return r; });
    return sincronizando;
  }

  function carregarTudo() {
    if (!localStorage.getItem('hs_token')) return Promise.resolve();
    return lerTudo().then(function (regs) {
      var tem = {}; regs.forEach(function (r) { tem[r.colecao] = true; });
      return sincronizar().then(function () {
        var faltam = PRINCIPAIS.filter(function (c) { return !tem[c]; });
        if (!endpoint || !faltam.length) return;
        return Promise.all(faltam.map(function (nome) { return buscarRede(endpoint, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: ACAO_DA_COLECAO[nome], token: localStorage.getItem('hs_token'), filial: identidade().filial }) }, nome).catch(function () {}); }));
      });
    });
  }

  /* Logout / troca de usuario: limpa os dados do celular. */
  var removerOriginal = localStorage.removeItem.bind(localStorage);
  localStorage.removeItem = function (k) { if (k === 'hs_token') { limparTudo(); removerOriginal('hs_sync_usuario'); } return removerOriginal(k); };
  document.addEventListener('click', function (ev) { if (ev.target && ev.target.closest && ev.target.closest('#btnSair,[data-sair]')) limparTudo(); }, true);

  /* Sincroniza ao abrir, voltar ao app e reconectar. */
  document.addEventListener('visibilitychange', function () { if (!document.hidden && Date.now() - ultimoSync > 15000) sincronizar(); });
  window.addEventListener('focus', function () { if (Date.now() - ultimoSync > 15000) sincronizar(); });
  window.addEventListener('online', function () { sincronizar(); });
  if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', function (ev) { var d = ev.data || {}; if (d.tipo === 'hs-colecao-desatualizada') marcarDesatualizado(d.colecao, d.versao); });
  document.addEventListener('DOMContentLoaded', function () { setTimeout(carregarTudo, 800); });

  window.HS_SYNC = { ler: ler, lerTudo: lerTudo, salvar: salvar, limparTudo: limparTudo, sincronizar: sincronizar, carregarTudo: carregarTudo, marcarDesatualizado: marcarDesatualizado };
})();
