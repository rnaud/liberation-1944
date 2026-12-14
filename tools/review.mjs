// Capture real gameplay in 1.5 s segments. The review page replays the exact
// captured frames, including lighting, without re-simulating input or RNG.
import {mkdirSync,writeFileSync} from 'node:fs';
import {inGame} from './browser.mjs';
import assert from 'node:assert/strict';

const dir='review';
mkdirSync(dir,{recursive:true});
const clips=[];
await inGame(async page=>{
  async function still(name,n){
    const data=await page.evaluate(n=>{tick(n);qa.render();return document.querySelector('#game').toDataURL().split(',')[1]},n);
    writeFileSync(dir+'/'+name+'.png',Buffer.from(data,'base64'));
  }
  await still('title',65);
  await still('attract',552);
  for(let i=0;i<7;i++)await still('tour-'+i,300);
  await page.keyboard.press('Enter');
  await still('briefing',30);
  assert(await page.evaluate(()=>__lib.G.brief>0));
  await page.keyboard.press('Enter');
  await page.evaluate(()=>tick(35));
  assert.equal(await page.evaluate(()=>__lib.mode),'game');
  assert.equal(await page.evaluate(()=>__lib.G.brief),0);
  await page.evaluate(()=>{__lib.start(true); tick(70); __lib.G.hitstop=2});
  for(const key of ['v','t'])await page.keyboard.press(key);
  assert.deepEqual(await page.evaluate(()=>{tick(3);return __lib.players.map(p=>p.roll)}),[22,22]);
  await page.evaluate(()=>tick(48));
  for(const key of ['ArrowUp','ArrowRight','w','d'])await page.keyboard.down(key);
  await page.evaluate(()=>tick());
  for(const key of ['ArrowUp','ArrowRight','w','d'])await page.keyboard.up(key);
  for(const key of ['ShiftLeft','ArrowLeft','q','a'])await page.keyboard.down(key);
  assert(await page.evaluate(()=>{tick();return __lib.players.every(p=>p.aimY===-1 && p.face===1 && p.vx<0)}));
  for(const key of ['ShiftLeft','ArrowLeft','q','a'])await page.keyboard.up(key);
  await page.evaluate(()=>{
    tick();
    const pads=Array.from({length:2},()=>({axes:[0,0],buttons:[,,,,,,{pressed:true}]}));
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>pads});
    tick();
    delete navigator.getGamepads;
  });
  assert(await page.evaluate(()=>__lib.players.every(p=>p.roll===22)));
  await page.evaluate(()=>{tick(46);dispatchEvent(new Event('touchstart'))});
  for(const action of ['lock','roll']){
    const button=page.locator('[data-act='+action+']');
    await button.click({timeout:3000});
    assert(await page.evaluate(a=>{tick();const p=__lib.players[0];return a==='roll'?!!p.roll:p.locked},action));
    if(action==='lock')await button.click();
  }
  console.log('Two-player keyboard, hit-stop, controller and touch mappings passed.');
  for(let mi=0;mi<7;mi++){
    for (const section of ['start','street','door','post','ride',...(mi===0?['car']:[]),'finish']) {
      const {frames,label}=await page.evaluate(async ({mi,section})=>{
        const L=window.__lib,G=L.G;
        const modules=new URL(document.querySelector('script[type=module]').src);
        const world=await import('./js/world.js'+modules.search);
        const {doorX}=await import('./js/album.js'+modules.search);
        window.__bot=null;
        L.start(section!=='street');L.mission(mi);L.god();
        const driving=section==='ride'||section==='car';
        const model=section==='car'?undefined:['tram','moto','launch','wing','blind','moto','wing'][mi];
        const ride=G.spawns.find(s=>s.type==='traction' && s.model===model);
        const x={car:Math.max(0,ride.x-223),ride:Math.max(0,ride.x-223),start:0,street:Math.floor(G.mission.end*.48),post:G.stage.post.x-330,door:doorX()-144,finish:G.mission.end-world.W}[section];
        if(x)L.warp(x);
        if(driving){
          G.banner=null;
          tick(2);
          if(!G.ents.some(e=>e.k==='traction' && e.model===model)){
            const {spawn}=await import('./js/missions.js'+modules.search);
            spawn(ride);
          }
          const v=G.ents.find(e=>e.k==='traction' && e.model===model);
          for(const p of G.players)Object.assign(p,{x:v.x+p.id*10,y:world.GROUND,ground:true,vy:0});
          window.__bot=(id,k)=>{k.down=true};
          tick();
          if(!v.rider || !v.gunner)throw Error('Could not board '+model);
          window.__bot=null;
        }
        if(section==='post')G.banner=null;
        if(!driving)tick(section==='post'?20:section==='finish' ? mi===6?513:162 :125);
        const strip=document.createElement('canvas');
        strip.width=6*world.W;strip.height=5*world.H;
        const ctx=strip.getContext('2d');
        let t=0;
        window.__bot=(id,k)=>{
          if(G.state!=='play')return;
          k.right=section!=='door' || (id===0 && G.players[0].x<doorX()-19);
          if(section==='door' && id===1)k.left=G.players[1].x>doorX()-94;
          if(section==='door')return;
          if(driving){
            k.right=!id || t<40;k.fire=!!id;k.left=!!id && t>=60;
            k.up=!!id && t>=15 && t<58;
            k.jump=!id && t>=28 && t<58;
            k.roll=!id && t>7 && t<=30;
            k.exit=t===74 && !id;return;
          }
          if(section==='post'){k.right=id===1;k.fire=id===0 && t>50;return}
          k.roll=section==='start' && t===0 && !id;
          k.fire=true;
          k.jump=t>16+15*id && t<45+15*id;
          k.up=t>=56 && t<72;
          k.down=t>=74;
        };
        for(;t<90;t++){
          tick();
          for(const p of G.players) {
            if(!Number.isFinite(p.x+p.y))throw Error('Invalid pose in '+G.mission.sub);
            if(p.ground && !p.veh && !p.dead && p.y<world.GROUND &&
               Math.abs(world.propTop(p.x,p.y)-p.y)>1)
              throw Error('Unsupported player '+JSON.stringify([mi,section,t,p.x,p.y]));
          }
          if(t%3)continue;
          qa.render();
          const i=t/3;
          ctx.drawImage(document.querySelector('#game'),(i%6)*world.W,Math.floor(i/6)*world.H);
        }
        const data=ctx.getImageData(0,0,world.W,world.H).data;
        if(!data.some((v,i)=>i%4!==3&&v>100))throw Error('Black frame');
        return {frames:strip.toDataURL('image/webp',.94).split(',')[1],label:G.mission.sub+' / '+section};
      },{mi,section});
      const src=(mi+1)+'-'+section+'.webp';
      writeFileSync(dir+'/'+src,Buffer.from(frames,'base64'));
      clips.push({label,src});
    }
    console.log('Checked district',mi+1);
  }
});
writeFileSync(dir+'/index.html',`<!doctype html><meta charset="utf-8">
<title>Libération · Gameplay review</title>
<style>body{background:#15121a;color:white;max-width:960px;margin:5vh auto;font:16px system-ui}canvas{width:100%;image-rendering:pixelated}button,select,input{padding:.55em;margin:.4em;vertical-align:middle}input{width:36%}</style>
<select id="scene"></select><button id="run">Pause</button><button id="speed">1×</button>
<canvas width="480" height="270"></canvas><button id="prev">←</button><input type="range" id="seek" min="0" max="29"><button id="next">→</button><span id="frame"></span>
<script>
const clips=${JSON.stringify(clips)},ctx=document.querySelector('canvas').getContext('2d'),img=new Image();
let i=0,playing=true,slow=false;
clips.forEach(({label},n)=>scene.add(new Option(label,n)));
function show(n){i=(n+30)%30;seek.value=i;frame.textContent=(i+1)+' / 30';if(img.complete)ctx.drawImage(img,i%6*480,Math.floor(i/6)*270,480,270,0,0,480,270)}
function play(on){playing=on;run.textContent=on?'Pause':'Play'}
img.onload=()=>show(0);scene.onchange=()=>{img.src=clips[scene.value].src};scene.onchange();
seek.oninput=()=>{play(false);show(+seek.value)};
prev.onclick=()=>{play(false);show(i-1)};next.onclick=()=>{play(false);show(i+1)};
speed.onclick=()=>{slow=!slow;speed.textContent=slow?'¼×':'1×'};
run.onclick=()=>play(!playing);
function loop(){if(playing&&img.complete)show(i+1);setTimeout(loop,slow?200:50)}loop();
</script>`);
