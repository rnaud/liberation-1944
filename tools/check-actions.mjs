import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
globalThis.window=globalThis;
globalThis.addEventListener=()=>{};
globalThis.fetch=async()=>({ok:false});
const {G,GROUND}=await import('../js/world.js?v=18');
const {S}=await import('../js/assets.js?v=18');
const {newPlayer,updatePlayer,playerBox,hitPlayer}=await import('../js/player.js?v=18');
const {IN}=await import('../js/input.js?v=18');
const {TYPES}=await import('../js/types.js?v=18');
const {specialPose}=await import('../js/actions.js?v=18');
const {stepPose}=await import('../js/motion.js?v=18');
for(const n of ['stride','actions','cast','motion',...['lucien','josette'].flatMap(ch=>[ch,ch+'_heavy',ch+'_shotgun',ch+'_rocket'])]){
  S[n]={f:JSON.parse(readFileSync(new URL('../assets/'+n+'.json',import.meta.url))).frames};
}
function hero(id=0,fields={}){
  const p=Object.assign(newPlayer(id,200),{ground:true,y:GROUND,inv:0},fields);
  Object.assign(G,{players:[p],props:[],ents:[],bullets:[],parts:[]});
  return p;
}
function step(p,k={},hit={}){
  IN[p.id]={k,hit};updatePlayer(p);
  assert(Number.isFinite(p.x+p.y+playerBox(p).y0));
}
for(const id of [0,1])for(const alt of [null,id?'camille':'marcel'])
for(const weapon of ['smg','heavy','shotgun','rocket'])
for(const x of [-1,0,1])for(const y of [-1,0,1]){
  if(!x&&!y)continue;
  const p=hero(id,{alt,weapon,ammo:10,ground:y<=0,y:y<=0?GROUND:145});
  step(p,{left:x<0,right:x>0,up:y<0,down:y>0,fire:true},{fire:true});
  const shot=weapon==='rocket'?G.ents[0]:G.bullets[weapon==='shotgun'?3:0];
  const info=JSON.stringify({id,alt,weapon,x,y,shot:shot&&[shot.x,shot.y,shot.vx,shot.vy]});
  assert(shot && Number.isFinite(shot.x+shot.y+shot.vx+shot.vy),info);
  assert((shot.vx*x+shot.vy*y)/(Math.hypot(x,y)*Math.hypot(shot.vx,shot.vy))>.99,info);
  if(weapon==='rocket' && x===0 && y<0){
    for(let t=0;t<60 && !shot.dead;t++)TYPES.rocket.update(shot);
    assert(shot.dead && shot.y<0);
  }
}
for(const id of [0,1]){
  let p=hero(id);
  step(p,{up:true,right:true});
  for(let t=0;t<76;t++){
    step(p,{left:true,lock:true});
    assert(p.face===1 && p.vx<0 && p.aimY===-1 && S.motion.f[p.ch+stepPose(p)]);
  }
  step(p,{left:true});assert.equal(p.face,-1);
  p=hero(id);
  const poses=new Set();
  for(let t=0;t<22;t++){
    step(p,{fire:true},{roll:t===0});
    poses.add(specialPose(p));
    assert.equal(G.bullets.length,0);
    if(t===9){hitPlayer(p,'soldier');assert(!p.dead)}
  }
  assert.equal(poses.size,8);assert(p.x>242 && p.x<260);
  step(p,{},{roll:true});assert(!p.roll && p.recover);
  hitPlayer(p,'soldier');assert(p.dead);
  p=hero(id,{bombs:0});
  const g={k:'grenade',x:p.x+18,y:p.y-10,t:16};
  G.ents.push(g);step(p,{fire:true},{bomb:true,fire:true});
  for(let t=0;t<6;t++)step(p);
  assert(g.dead && G.ents.length===2 && G.ents[1].by===p && G.ents[1].vx>0 && p.bombs===0);
  p=hero(id,{ground:false,y:196});
  G.props=[{x0:205,x1:290,tops:[140]}];
  const climb=new Set();
  for(let t=0;t<12;t++){
    step(p,{up:true,right:true});
    climb.add(specialPose(p));assert(p.ground && p.y===140);
  }
  assert.equal(climb.size,4);
  step(p,{down:true},{jump:true});assert(!p.ground && p.y>140 && !p.vault);
}
let hits=0;
TYPES.dummy={enemy:true,hurt:()=>hits++};
for(const strike of ['air','sweep','dash',null]){
  const p=hero(0,{ground:strike!=='air',y:strike==='air'?215:GROUND});
  G.ents=[{k:'dummy',x:224,y:GROUND}];
  step(p,{fire:true,down:strike==='sweep',right:strike==='dash'},{fire:true});
  assert.equal(p.strike,strike);
  for(let i=0;i<17;i++)step(p);
}
assert.equal(hits,4);
console.log('128 aim cases, backpedaling, rolls, recovery, returns, climbs, drops and four melee stances passed.');
