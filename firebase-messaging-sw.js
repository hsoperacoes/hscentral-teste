importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: "AIzaSyCNsyyr9dcdO61v8jQxmk-UCydFCutp7dQ",
  authDomain: "hs-central.firebaseapp.com",
  projectId: "hs-central",
  storageBucket: "hs-central.firebasestorage.app",
  messagingSenderId: "889477130388",
  appId: "1:889477130388:web:3862598f4c86d6be316c81"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const n = payload.notification || {};
  if (payload.data && payload.data.colecao) avisarClientes({ tipo: 'hs-colecao-desatualizada', colecao: payload.data.colecao, versao: payload.data.versao });
  self.registration.showNotification(n.title || 'HS Central', {
    body: n.body || 'Você tem uma nova notificação.',
    icon: 'icon-192.png', silent: false, vibrate: [200,100,200],
    badge: 'icon-192.png',
    data: { url: (payload.data && payload.data.url) || 'app.html', colecao: payload.data && payload.data.colecao, versao: payload.data && payload.data.versao }
  });
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || 'app.html';
  e.waitUntil(clients.openWindow(url));
});

/* UNICO service worker: cache + push (manter este nome p/ nao quebrar push).
   HS_VERSAO igual a versao.js. Precache exato com ?v= e cache:'reload',
   sem ignoreSearch em JS/CSS: fecha a causa do Resumo antigo (dois caches
   com ignoreSearch serviam resumo-notas.js velho apesar da query nova). */
var HS_VERSAO = '20261225-2';
var CACHE = 'hscentral-teste-' + HS_VERSAO;
var ARQUIVOS = ['app.html','index.html','conf.html','divergencia.html','divergencia2.html','falta.html','folgas.html','gerador.html','mural.html','nf.html','reserva.html','sacola.html','sugestoes.html','transferencia.html','app.css','style.css','versao.js','hs-sync.js','resumo-notas.js','trava-envio.js','script_nf.js','script_corrigido.js','manifest.webmanifest'];
var ESTATICOS = ['icon-192.png','icon-512.png','logo.png','som-notificacao.wav'];
function avisarClientes(msg) { return clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (cs) { cs.forEach(function (c) { c.postMessage(msg); }); }); }
self.addEventListener('install', function (ev) { ev.waitUntil(caches.open(CACHE).then(function (cache) { var urls = ARQUIVOS.map(function (a) { return a + '?v=' + HS_VERSAO; }).concat(ESTATICOS); return Promise.all(urls.map(function (u) { return cache.add(new Request(u, { cache: 'reload' })).catch(function () {}); })); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (ev) { ev.waitUntil(caches.keys().then(function (nomes) { return Promise.all(nomes.filter(function (n) { return n !== CACHE; }).map(function (n) { return caches.delete(n); })); }).then(function () { return clients.claim(); }).then(function () { return avisarClientes({ tipo: 'hs-sw-versao', versao: HS_VERSAO, cache: CACHE }); })); });
self.addEventListener('message', function (ev) { var d = ev.data || {}; if (d.tipo === 'hs-qual-versao' && ev.source) ev.source.postMessage({ tipo: 'hs-sw-versao', versao: HS_VERSAO, cache: CACHE }); if (d.tipo === 'hs-skip-waiting') self.skipWaiting(); });
self.addEventListener('fetch', function (ev) { var req = ev.request; if (req.method !== 'GET') return; var url; try { url = new URL(req.url); } catch (e) { return; } if (url.origin !== self.location.origin) return; if (/firebase-messaging-sw\.js$|\/sw\.js$/.test(url.pathname)) return; if (req.mode === 'navigate') { ev.respondWith(fetch(req).then(function (resp) { var copia = resp.clone(); caches.open(CACHE).then(function (c) { c.put(req, copia); }); return resp; }).catch(function () { return caches.match(req).then(function (r) { return r || caches.match('app.html?v=' + HS_VERSAO); }); })); return; } var ehCodigo = /\.(js|css)$/.test(url.pathname); ev.respondWith(caches.match(req).then(function (salvo) { var rede = fetch(req).then(function (resp) { if (resp && resp.ok && (!ehCodigo || url.searchParams.get('v') === HS_VERSAO)) { var copia = resp.clone(); caches.open(CACHE).then(function (c) { c.put(req, copia); }); } return resp; }).catch(function () { return salvo; }); return salvo || rede; })); });

const CACHE_NAME='hs-central-v30-202612241255';
self.addEventListener('install',(e)=>{e.waitUntil(caches.open(CACHE_NAME).then(c=>Promise.all(['./app.html','./resumo-notas.js?v=20261225-2','./manifest.webmanifest','./logo.png'].map(u=>fetch(u,{cache:'no-store'}).then(r=>{if(r.ok)return c.put(u,r);}).catch(()=>{})))).then(()=>self.skipWaiting()));});
self.addEventListener('activate',(e)=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE_NAME).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',(e)=>{if(e.request.method!=='GET')return;const url=new URL(e.request.url);if(url.origin!==self.location.origin)return;const codigo=e.request.mode==='navigate'||/\.(html|js|css|json|webmanifest)$/.test(url.pathname)||url.pathname.endsWith('/');e.respondWith(caches.match(e.request).then(cached=>{const rede=fetch(e.request,{cache:'no-store'}).then(r=>{if(r.ok){const copia=r.clone();caches.open(CACHE_NAME).then(c=>c.put(e.request,copia));}return r;}).catch(()=>cached);return codigo?rede:(cached||rede);}));});
