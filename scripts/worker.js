// The production build prepends the version and static asset list.
self.addEventListener("install",event=>{
  event.waitUntil(caches.open(version).then(cache=>cache.addAll(["/beyond",...assets])));
});
self.addEventListener("activate",event=>{
  event.waitUntil((async()=>{
    for(const key of await caches.keys())if(key.startsWith("beacon-")&&key!==version)await caches.delete(key);
    await self.clients.claim();
  })());
});
self.addEventListener("fetch",event=>{
  const req=event.request,url=new URL(req.url);
  if(req.method!=="GET"||url.origin!==self.location.origin)return;
  if(req.mode==="navigate"&&url.pathname==="/beyond"){
    event.respondWith(fetch(req).catch(async()=> (await caches.open(version)).match("/beyond")));
  }else if(assets.includes(url.pathname)){
    event.respondWith(caches.open(version).then(async cache=>(await cache.match(url.pathname))||fetch(req)));
  }
});
