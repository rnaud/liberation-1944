// Reproducible 60 Hz runs, using the same input interface as the controls.
import {inGame} from './browser.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const runs=[];
const seeds=(process.env.SEEDS||'1944').split(',').map(Number);
const skill=Number(process.env.DIFFICULTY??1);
await inGame(async page=>{
  for(const seed of seeds)for(const mode of ['hold','board','solo','duo']){
    const outcomes=[];
    for(let mi=0;mi<7;mi++){
      const result=await page.evaluate(async ({mi,mode,seed,skill})=>{
        const bot=await import('./tools/bot.js');
        const L=__lib,G=L.G;
        let r=seed+mi;
        Math.random=()=>((r=Math.imul(r,1664525)+1013904223>>>0)/4294967296);
        G.frame=0;G.run=0;G.selected=mi;G.difficulty=skill;
        G.dbg=null;
        L.start(mode==='duo');
        if(mode==='hold'||mode==='board'){
          window.__bot=(id,k)=>{
            const p=G.players[id];
            if(!p)return;
            k.right=k.fire=true;
            k.down=mode==='board' && !p.veh && p.ground && G.ents.some(e=>e.k==='traction' && Math.abs(p.x-e.x)<20);
          };
        }else bot.start(.95,mode==='duo'?[0,1]:[0]);
        let t=0;
        for(;t<9500 && G.state==='play';t++){
          tick();
          if(G.stage.room)throw Error('Unexpected hideout');
          if(G.players.some(p=>p.god||!Number.isFinite(p.x+p.y)))throw Error('Invalid test');
        }
        return {mi,mode,seed,skill,t,won:['win','tally','clear'].includes(G.state),
          state:G.state,progress:Math.round(100*G.cam.x/(G.mission.end-480)),
          lives:G.players.map(p=>p.lives),boss:G.boss?.hp,losses:G.dbg?.hits};
      },{mi,mode,seed,skill});
      runs.push(result);outcomes.push(result.won?'win '+result.lives.join('/'):(result.state==='play'?'timeout ':'out ')+result.progress+'%');
    }
    console.log(seed,mode,outcomes.join(' | '));
  }
});
mkdirSync('review',{recursive:true});
writeFileSync('review/balance-'+skill+'.json',JSON.stringify(runs,null,2));
if(skill===1 && seeds.includes(1944)){
  const wins=mode=>runs.filter(r=>r.seed===1944 && r.mode===mode && r.won).length;
  assert(wins('hold')<=1 && wins('board')<=2,'Holding forward is too effective');
  assert(wins('solo')>=6 && wins('duo')>=6,'Active play became too difficult');
}
assert(runs.every(r=>r.t>0 && r.progress>=0));
