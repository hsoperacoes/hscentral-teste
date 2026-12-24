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
  self.registration.showNotification(n.title || 'HS Central', {
    body: n.body || 'Você tem uma nova notificação.',
    icon: 'icon-192.png', silent: false, vibrate: [200,100,200],
    badge: 'icon-192.png',
    data: { url: (payload.data && payload.data.url) || 'app.html' }
  });
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || 'app.html';
  e.waitUntil(clients.openWindow(url));
});

// Service worker único: atualização + cache versionado
const CACHE_NAME='hs-central-v29-202612241245';
self.addEventListener('install',(e)=>{e.waitUntil(caches.open(CACHE_NAME).then(c=>Promise.all(['./app.html','./resumo-notas.js?v=20261224-1245','./manifest.webmanifest','./logo.png'].map(u=>fetch(u,{cache:'no-store'}).then(r=>{if(r.ok)return c.put(u,r);}).catch(()=>{})))).then(()=>self.skipWaiting()));});
self.addEventListener('activate',(e)=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE_NAME).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',(e)=>{if(e.request.method!=='GET')return;const url=new URL(e.request.url);if(url.origin!==self.location.origin)return;const codigo=e.request.mode==='navigate'||/\.(html|js|css|json|webmanifest)$/.test(url.pathname)||url.pathname.endsWith('/');e.respondWith(caches.match(e.request).then(cached=>{const rede=fetch(e.request,{cache:'no-store'}).then(r=>{if(r.ok){const copia=r.clone();caches.open(CACHE_NAME).then(c=>c.put(e.request,copia));}return r;}).catch(()=>cached);return codigo?rede:(cached||rede);}));});
