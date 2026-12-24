const CACHE_NAME='hs-central-v54';
self.addEventListener('install',(e)=>{e.waitUntil(caches.open(CACHE_NAME).then(c=>c.addAll(['./app.html','./manifest.webmanifest','./logo.png'])).then(()=>self.skipWaiting()));});
self.addEventListener('activate',(e)=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('hs-central-')&&k!==CACHE_NAME).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('push',(e)=>{let data={title:'HS Central',body:'Você tem uma nova notificação.'};try{if(e.data)data=Object.assign(data,e.data.json());}catch(_){}e.waitUntil(self.registration.showNotification(data.title,{body:data.body,icon:'logo.png',badge:'logo.png',data:{url:data.url||'app.html'}}));});
self.addEventListener('notificationclick',(e)=>{e.notification.close();const url=(e.notification.data&&e.notification.data.url)||'app.html';e.waitUntil(clients.openWindow(url));});
self.addEventListener('fetch',(e)=>{if(e.request.method!=='GET')return;e.respondWith(fetch(e.request,{cache:'no-store'}).then(r=>{const copia=r.clone();caches.open(CACHE_NAME).then(c=>c.put(e.request,copia));return r;}).catch(()=>caches.match(e.request)));});
