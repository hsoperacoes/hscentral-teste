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
const CACHE_NAME='hs-central-v25';
self.addEventListener('install',(e)=>{e.waitUntil(caches.open(CACHE_NAME).then(c=>c.addAll(['./app.html','./manifest.webmanifest','./logo.png'])).then(()=>self.skipWaiting()));});
self.addEventListener('activate',(e)=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('hs-central-')&&k!==CACHE_NAME).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',(e)=>{if(e.request.method!=='GET')return;e.respondWith(caches.match(e.request).then(cached=>{const rede=fetch(e.request,{cache:'no-store'}).then(r=>{const copia=r.clone();caches.open(CACHE_NAME).then(c=>c.put(e.request,copia));return r;}).catch(()=>cached);return cached||rede;}));});
