importScripts('./precache.js');

const scope=self.registration.scope;
const prefix='liberation:'+scope+':';
const name=prefix+RELEASE;
const index=new URL('index.html',scope).href;
const inventory=new Map(FILES.map(([file,integrity])=>{
  const url=new URL(file,scope);
  return [url.origin+url.pathname,{url:url.href,integrity}];
}));

async function save(cache,key){
  const {url,integrity}=inventory.get(key);
  // A fresh request also handles stale Pages responses and older HTTP caches.
  let response;
  try {
    response=await fetch(url,{cache:'force-cache',integrity});
  } catch {
    response=await fetch(url,{cache:'reload',integrity});
  }
  if(!response.ok)throw Error('Offline download failed for '+url);
  await cache.put(key,response);
}

async function fill(){
  const cache=await caches.open(name);
  const existing=new Set((await cache.keys()).map(r=>r.url));
  const queue=[...inventory.keys()].filter(key=>!existing.has(key));
  if(!queue.length)return;
  const pages=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  let done=inventory.size-queue.length;
  let failure;
  async function download(){
    while(queue.length && !failure){
      const key=queue.shift();
      try { await save(cache,key); }
      catch(error){ failure=error;return; }
      if(++done%10===0)for(const page of pages){
        if(page.url.startsWith(scope))page.postMessage({type:'saving',percent:Math.floor(100*done/inventory.size)});
      }
    }
  }
  await Promise.all(Array.from({length:6},download));
  if(failure)throw failure;
}

// Leave the last working release in control until the whole replacement is
// stored and all tabs using the old code close. Never reload an active game.
self.addEventListener('install',event=>{
  event.waitUntil(fill().catch(async error=>{
    await caches.delete(name);
    throw error;
  }));
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const key of await caches.keys()){
      if(key.startsWith(prefix) && key!==name)await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

// Recheck on launch and repair any missing entries after storage eviction.
let checking;
self.addEventListener('message',event=>{
  if(event.data?.type!=='check')return;
  checking??=fill().finally(()=>{checking=null});
  event.waitUntil(checking.then(
    ()=>event.source.postMessage({type:'ready'}),
    ()=>event.source.postMessage({type:'failed'})
  ));
});

self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET')return;
  const url=new URL(request.url);
  const path=url.origin+url.pathname;
  // Keep ?calm, ?light=0 and launch parameters in the address bar. Only
  // resolve known game paths, leaving other projects on the host untouched.
  const key=path===scope?index:path;
  if(!inventory.has(key))return;
  event.respondWith(caches.open(name).then(async cache=>{
    const hit=await cache.match(key);
    if(hit)return hit;
    await save(cache,key);
    return cache.match(key);
  }));
});
