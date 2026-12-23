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
