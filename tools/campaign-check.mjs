import {inGame} from './browser.mjs';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
mkdirSync('review',{recursive:true});
await inGame(async page=>{
  for(const count of [1,2]){
    const result=await page.evaluate(async count=>{
      const bot=await import('./tools/bot.js');
      const L=__lib,G=L.G;
      let seed=1944;
      Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
      Object.assign(G,{selected:0,run:0,difficulty:1,frame:0});
      L.start(count===2);
      bot.start(.95,count===2?[0,1]:[0]);
      let t=0,continues=0;
      const clears=[],frames=[];
      const capture=()=>{
        qa.render();
        frames.push(document.querySelector('#game').toDataURL('image/webp',.94).split(',')[1]);
      };
      while(t++<84000){
        tick();
        if(G.players.some(p=>p.god || !Number.isFinite(p.x+p.y)))throw Error('Invalid campaign state');
        if(G.state==='over'){continues++;break}
        if(G.boss?.dying && clears.at(-1)!==G.mi){
          clears.push(G.mi);capture();
        }
        if(G.state==='win'){
          window.__bot=null;
          for(const n of [1,80,110,80,100,120,180]){
            tick(n);capture();
          }
          break;
        }
      }
      return {t,clears,continues,state:G.state,at:G.mi,x:G.cam.x,score:G.players.map(p=>p.score),lives:G.players.map(p=>p.lives),frames};
    },count);
    const {frames,...stats}=result;
    console.log(count+'P',JSON.stringify(stats));
    frames.forEach((data,i)=>writeFileSync('review/'+count+'P-'+i+'.webp',Buffer.from(data,'base64')));
    assert.deepEqual(result.clears,[0,1,2,3,4,5,6]);
    assert.equal(result.state,'win');assert.equal(result.continues,0);
  }
});
