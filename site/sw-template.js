const CACHE = /* @CACHE */ '';
const FILES = /* @FILES */ [];
const ROOT = new URL(self.registration.scope);
const entry = key => new URL(key,ROOT).href;
const allow = new Set(FILES.map(entry));
const PREFIX = 'mha-start:' + ROOT.pathname + ':';

self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES.map(path=>new Request(entry(path),{cache:'reload'})))));
});
self.addEventListener('message',event=>{
  if(event.data?.type==='mha-start:activate-update'&&event.source?.url===entry('mise-a-jour.html')) {
    event.waitUntil(self.skipWaiting());
  }
});

self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const key of await caches.keys()) {
      if(key.startsWith(PREFIX)&&key!==CACHE) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const req=event.request, url=new URL(req.url);
  if(req.method!=='GET'||url.origin!==ROOT.origin||!url.pathname.startsWith(ROOT.pathname))return;
  if(req.mode==='navigate') {
    const index=new URL('index.html',ROOT);
    if(url.pathname!==ROOT.pathname&&url.pathname!==index.pathname)return;
    event.respondWith(caches.open(CACHE).then(async cache=>{
      try { return await cache.match(entry('index.html'))||await fetch(req); }
      catch { return new Response('MHA Start est indisponible hors ligne. Rechargez la page une fois connecté.',{status:503}); }
    }));
    return;
  }
  if(!allow.has(url.href))return;
  event.respondWith(caches.open(CACHE).then(async cache=>{
    const hit=await cache.match(req);
    if(hit)return hit;
    return fetch(req);
  }));
});
