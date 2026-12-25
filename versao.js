/* HS Central (teste) - fonte unica de versao. Ao publicar: mudar SOMENTE HS_VERSAO aqui e em firebase-messaging-sw.js (mesmo valor), e as queries ?v= dos HTML. */
(function () {
  'use strict';
  if (window.HS_VERSAO) return;
  var VERSAO = '20261225-2';
  var ROTULO = 'Versão 30 — 25/12 (teste)';
  window.HS_VERSAO = VERSAO;
  window.HS_VERSAO_ROTULO = ROTULO;
  window.HS_CACHE_NOME = 'hscentral-teste-' + VERSAO;

  window.hsTextoNotif = function (n, texto) { var t = String(texto || ''); var m = t.match(/^Ol[aá], +([^.!]+)[.!] +/i); if (!m) return t; var u = {}; try { u = JSON.parse(localStorage.getItem('hs_usuario') || '{}') || {}; } catch (e) {} var destino = String((n && (n.destinatario || n.usuario)) || ''); var meuNome = String(u.nome || '').trim().toLowerCase(); var saudado = m[1].trim().toLowerCase(); var paraMim = destino ? destino === u.usuario : (meuNome && (saudado === meuNome || meuNome.indexOf(saudado) === 0)); return paraMim ? t : t.slice(m[0].length); };
  function aplicarRotulos() {
    document.querySelectorAll('[data-hs-versao], #versaoApp').forEach(function (el) { el.textContent = ROTULO; if (!el.dataset.hsDiag) { el.dataset.hsDiag = '1'; var t = null; el.addEventListener('pointerdown', function () { t = setTimeout(function () { var d = document.querySelector('[data-hs-diagnostico]'); if (d) d.style.display = d.style.display === 'none' ? '' : 'none'; }, 900); }); ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) { el.addEventListener(ev, function () { if (t) clearTimeout(t); }); }); } });
    document.querySelectorAll('a[href*=".html"]').forEach(function (a) {
      try { var u = new URL(a.getAttribute('href'), location.href); if (u.origin === location.origin) { u.searchParams.set('v', VERSAO); u.searchParams.delete('rev'); a.setAttribute('href', u.pathname.split('/').pop() + u.search); } } catch (e) {}
    });
    diagnostico();
  }

  function diagnostico() {
    if (!document.body) return;
    var el = document.querySelector('[data-hs-diagnostico]');
    if (!el) {
      el = document.createElement('div');
      el.setAttribute('data-hs-diagnostico', '');
      el.style.cssText = 'display:none;position:fixed;right:6px;bottom:6px;z-index:99999;font:10px monospace;color:#8aa;background:rgba(0,0,0,.45);padding:2px 6px;border-radius:6px;pointer-events:none';
      document.body.appendChild(el);
    }
    var sw = (navigator.serviceWorker && navigator.serviceWorker.controller) ? navigator.serviceWorker.controller.scriptURL.split('/').pop() : 'sem SW';
    var base = 'app ' + VERSAO + ' · SW ' + sw;
    el.textContent = base;
    if (window.caches) caches.keys().then(function (ks) { el.textContent = base + ' · cache ' + (ks.join(',') || 'nenhum'); }).catch(function () {});
  }

  var recarregou = false, registroPromise = null;
  function registrarSW() {
    if (!('serviceWorker' in navigator)) return Promise.resolve(null);
    if (registroPromise) return registroPromise; var tinhaControlador = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      diagnostico();
      if (tinhaControlador && !recarregou) { recarregou = true; location.reload(); }
    });
    navigator.serviceWorker.addEventListener('message', function (ev) {
      var d = ev.data || {};
      if (d.tipo === 'hs-sw-versao') diagnostico();
      if (d.tipo === 'hs-colecao-desatualizada' && window.HS_SYNC) HS_SYNC.marcarDesatualizado(d.colecao, d.versao);
    });
    registroPromise = Promise.resolve().then(function () {
      /* Um so SW: firebase-messaging-sw.js (mantem push). sw.js antigo e desregistrado; na transicao ele importa o mesmo arquivo. */
      return Promise.all([].filter(function (r) { return /\/sw\.js$/.test((r.active || r.waiting || r.installing || {}).scriptURL || ''); }).map(function (r) { return r.unregister(); }));
    }).catch(function () {}).then(function () {
      return navigator.serviceWorker.register('firebase-messaging-sw.js?v=' + VERSAO, { scope: './', updateViaCache: 'none' });
    }).then(function (reg) { if (reg && reg.update) reg.update().catch(function () {}); diagnostico(); return reg; }).catch(function () { return null; });
    return registroPromise;
  }

  window.HS_APLICAR_VERSAO = aplicarRotulos;
  window.HS_REGISTRAR_SW = registrarSW;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', aplicarRotulos); else aplicarRotulos();
  registrarSW();
})();
