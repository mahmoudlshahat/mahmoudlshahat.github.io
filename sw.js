const APP='studio-v19', LIB='studio-lib-v1';
const FILES=['./','index.html','shadow.html','buch.html','talk.html','eng.html','manifest.webmanifest','icon-192.png','icon-512.png'];
// outside libraries the apps load: Word import and the reader for scanned book pages
const LIBS=['https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js','https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js','https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/worker.min.js'];
const HOSTS=['cdnjs.cloudflare.com','cdn.jsdelivr.net','tessdata.projectnaptha.com','fonts.googleapis.com','fonts.gstatic.com'];
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const ca=await caches.open(APP); const rs=await Promise.allSettled(FILES.map(f=>ca.add(new Request(f,{cache:'reload'})))); if(rs.slice(0,5).some(x=>x.status==='rejected')) throw new Error('core files missing');
  const lib=await caches.open(LIB); await Promise.allSettled(LIBS.map(u=>lib.add(new Request(u,{mode:'cors'}))));
  await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>(x.startsWith('studio')||x.startsWith('shadow'))&&x!==APP&&x!==LIB).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const r=e.request; if(r.method!=='GET') return; const u=new URL(r.url);
  if(u.origin===location.origin){
    // answer from the phone at once, refresh the copy in the background when online
    e.respondWith((async()=>{const c=await caches.open(APP), hit=await c.match(r,{ignoreSearch:true});
      const net=fetch(r,{cache:'no-cache'}).then(res=>{if(res.status===200)c.put(r,res.clone());return res;});
      if(hit){e.waitUntil(net.catch(()=>{}));return hit;}
      return net.catch(()=>r.mode==='navigate'?c.match('index.html'):Response.error());})());
  } else if(HOSTS.includes(u.hostname)){
    e.respondWith((async()=>{const c=await caches.open(LIB), hit=await c.match(r.url);
      if(hit && !(hit.type==='opaque' && r.mode==='cors')) return hit;
      const res=await fetch(r); if(res.status===200||res.type==='opaque') c.put(r.url,res.clone()); return res;})());
  }
});
