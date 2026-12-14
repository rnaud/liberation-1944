// Run the shipped ES modules in a fresh origin, including project-relative image URLs.
import { chromium } from 'playwright-core';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve, sep } from 'node:path';
import assert from 'node:assert/strict';

const root=fileURLToPath(new URL('../',import.meta.url));
const base='http://localhost/liberation-1944/';
export async function inGame(test, options={}) {
  const localChrome='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  const executablePath=process.env.CHROME_PATH || (existsSync(localChrome) ? localChrome : undefined);
  const browser=await chromium.launch({executablePath,args:['--enable-unsafe-swiftshader','--mute-audio']});
  try {
    const page=await browser.newPage({serviceWorkers:'block',viewport:{width:960,height:540}, ...options});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.route('**/*',async route=>{
      const url=route.request().url();
      if(!url.startsWith(base))return route.abort();
      const name=new URL(url).pathname.slice(new URL(base).pathname.length) || 'index.html';
      const path=resolve(root,name);
      if (!path.startsWith(resolve(root)+sep) || !existsSync(path)){
        errors.push('Missing '+name);
        return route.fulfill({status:404,body:'Missing file'});
      }
      if(name==='js/main.js'){
        const body=readFileSync(path,'utf8')+'\nwindow.qa={update,render};';
        return route.fulfill({body,contentType:'text/javascript'});
      }
      return route.fulfill({path});
    });
    await page.addInitScript(()=>{
      let seed=1944;
      Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
      window.requestAnimationFrame=fn=>{window.nextFrame=fn};
    });
    await page.goto(base);
    await page.waitForFunction(()=>window.__lib?.G.IMG && window.nextFrame,null,{polling:80});
    await page.evaluate(()=>{
      window.nextFrame(0);
      window.tick=(n=1)=>{for(let i=0;i<n;i++)window.qa.update()};
    });
    await test(page);
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
}
