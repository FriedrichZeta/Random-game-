/* Dusk Arena offline cache. Bump CACHE when you add or rename files. */
const CACHE='dusk-v1',CORE=['./','index.html','three.min.js','manifest.webmanifest','icon.svg','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||r.headers.has('range'))return;const u=new URL(r.url);if(u.protocol!=='http:'&&u.protocol!=='https:')return;
 const same=u.origin===location.origin,page=r.mode==='navigate'||(same&&(u.pathname.endsWith('/')||u.pathname.endsWith('index.html')));
 if(page){/* pages: newest when online, cached copy when offline */
  e.respondWith(fetch(r).then(res=>{const cp=res.clone();caches.open(CACHE).then(c=>c.put('index.html',cp));return res}).catch(()=>caches.match('index.html').then(m=>m||caches.match('./'))));return}
 /* everything else (engine, fonts, art, voices): cached copy first, fetched once and kept */
 e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{if(res&&(res.ok||res.type==='opaque')){const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp))}return res}).catch(()=>m||Response.error())))});
