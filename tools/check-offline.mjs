import {chromium} from 'playwright-core';
import {createServer} from 'node:http';
import {tmpdir} from 'node:os';
import {existsSync,readFileSync,mkdirSync,mkdtempSync,rmSync} from 'node:fs';
import {resolve,sep} from 'node:path';
import assert from 'node:assert/strict';

const prefix='/liberation-1944/';
const mime={html:'text/html',js:'text/javascript',png:'image/png',json:'application/json',
  mp3:'audio/mpeg',wav:'audio/wav',webmanifest:'application/manifest+json'};
let broken=false;
const server=createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost');
  const file=url.pathname.slice(prefix.length)||'index.html';
  if(!url.pathname.startsWith(prefix)||!resolve(file).startsWith(process.cwd()+sep)||!existsSync(file)){
    res.writeHead(404).end();return;
  }
  let bytes=readFileSync(file);
  // Make the candidate distinct even if Chromium reuses a just-fetched
  // import during its update check. The game worker itself stays unchanged.
  if(broken && file==='sw.js')bytes=bytes.toString().replace('./precache.js','./precache.js?candidate');
  if(broken && file==='precache.js'){
    // Change the release but advertise the wrong digest for one late file.
    bytes=bytes.toString().replace('const RELEASE="','const RELEASE="failed-')
      .replace(/("js\/world.js[^"]*","sha256-)[^"]+/,(_,start)=>start+'A'.repeat(43)+'=');
  }
  res.writeHead(200,{'Content-Type':mime[file.split('.').at(-1)],'Cache-Control':'max-age=600'});
  res.end(bytes);
});
const live=process.env.LIVE_URL;
if(!live)await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const base=live||'http://127.0.0.1:'+server.address().port+prefix;
const chrome='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const executablePath=process.env.CHROME_PATH||(existsSync(chrome)?chrome:undefined);
// An isolated, temporary regular profile lets Chrome run its install checks.
const profile=mkdtempSync(resolve(tmpdir(),'liberation-check-'));
const launch=offline=>chromium.launchPersistentContext(profile,{offline,executablePath,channel:executablePath?undefined:'chromium',
  viewport:{width:960,height:540},hasTouch:true,
  args:['--enable-unsafe-swiftshader','--mute-audio']});
const errors=[];
const monitor=ctx=>ctx.on('page',page=>page.on('pageerror',e=>errors.push(e.message)));
let context;
try{
  context=monitor(await launch(false));
  const online=await context.newPage();
  const cdp=await context.newCDPSession(online);
  await online.goto(base,{timeout:90000});
  const ready=page=>page.waitForFunction(()=>window.__lib?.G.IMG && navigator.serviceWorker.controller &&
    document.querySelector('#save-state').textContent==='Ready offline',null,{timeout:120000});
  await ready(online);
  await online.waitForTimeout(700);
  mkdirSync('review',{recursive:true});
  await online.screenshot({path:'review/install.png'});
  const report=await cdp.send('Page.getAppManifest');
  assert(!report.errors.some(e=>e.critical),JSON.stringify(report.errors));
  const manifest=JSON.parse(report.data);
  assert.equal(new URL(manifest.start_url,report.url).href,base);
  assert.equal(manifest.display,'standalone');
  const {installabilityErrors}=await cdp.send('Page.getInstallabilityErrors');
  console.log('Installability',installabilityErrors);
  assert.deepEqual(installabilityErrors,[]);
  const keys=await online.evaluate(async()=>await caches.keys());
  const version=keys.find(k=>k.startsWith('liberation:'+base+':'));
  assert(version);
  console.log('Saved',version,await online.evaluate(async name=>(await (await caches.open(name)).keys()).length,version));
  if(!live){
    broken=true;
    const state=await online.evaluate(async()=>{
      const reg=await navigator.serviceWorker.ready;
      return new Promise((resolve,reject)=>{
        const timeout=setTimeout(()=>reject(Error('Update stalled')),30000);
        const watch=()=>{
          const next=reg.installing;
          if(!next)return;
          const inspect=()=>{
            if(['redundant','installed'].includes(next.state)){clearTimeout(timeout);resolve(next.state)}
          };
          next.onstatechange=inspect;
          inspect();
        };
        reg.onupdatefound=watch;
        navigator.serviceWorker.register('./sw.js?candidate',{scope:'./',updateViaCache:'none'}).then(watch,reject);
      });
    });
    assert.equal(state,'redundant');
    assert.deepEqual(await online.evaluate(()=>caches.keys()),keys);
    console.log('Rejected incomplete update and retained the working release');
  }
  await cdp.send('Network.clearBrowserCache');
  await context.close();
  if(!live){server.close();server.closeAllConnections()}
  context=monitor(await launch(true));
  const page=await context.newPage();
  await page.goto(base,{timeout:45000});
  await ready(page);
  await page.waitForTimeout(750);
  await page.keyboard.press('v',{delay:65});
  await page.waitForFunction(()=>!!localStorage.getItem('liberation.hi'));
  const difficulty=await page.evaluate(()=>__lib.G.difficulty);
  await page.goto(base+'index.html?calm&light=0');
  await ready(page);
  assert.deepEqual(await page.evaluate(()=>[__lib.G.difficulty,__lib.G.reduced,__lib.lit]),[difficulty,true,false]);
  await page.setViewportSize({width:740,height:360});
  await page.waitForTimeout(750);
  await page.screenshot({path:'review/install-mobile.png'});
  await page.tap('[data-act=start]');
  await page.waitForFunction(()=>__lib.G.brief>0);
  await page.keyboard.press('2',{delay:80});
  await page.waitForFunction(()=>__lib.players.length===2 && __lib.audio().decoded===40);
  assert(!await page.isVisible('#install'));
  await page.keyboard.down('ArrowRight');
  await page.keyboard.down('z');
  await page.waitForFunction(()=>__lib.players[0].x>118 && __lib.G.bullets.length);
  await page.keyboard.up('ArrowRight');
  await page.keyboard.up('z');
  for(let i=0;i<7;i++){
    await page.evaluate(i=>__lib.mission(i),i);
    await page.waitForFunction(i=>__lib.G.mi===i && __lib.G.missionT>5 && !!__lib.audio().playing,i);
  }
  assert.deepEqual(errors,[]);
  console.log('Cold launch, alternate URL, save data, touch, co-op, 40 audio clips and all seven missions passed offline');
}finally{
  if(server.listening){server.close();server.closeAllConnections()}
  await context?.close();
  rmSync(profile,{recursive:true,force:true,maxRetries:3});
}
