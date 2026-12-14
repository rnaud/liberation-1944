import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
globalThis.window=globalThis;
globalThis.addEventListener=()=>{};
globalThis.fetch=async()=>({ok:false});
const {G,GROUND}=await import('../js/world.js?v=23');
const {S}=await import('../js/assets.js?v=23');
const {newPlayer,updatePlayer,playerBox,hitPlayer}=await import('../js/player.js?v=23');
const {IN}=await import('../js/input.js?v=23');
const {TYPES}=await import('../js/types.js?v=23');
const {specialPose}=await import('../js/actions.js?v=23');
const {stepPose}=await import('../js/motion.js?v=23');
for(const n of ['reactions','stride','actions','cast','motion',...['lucien','josette'].flatMap(ch=>[ch,ch+'_heavy',ch+'_shotgun',ch+'_rocket'])]){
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

const {react,guardTop,order,shaken,preparePost,reinforcements}=await import('../js/tactics.js?v=23');
const guard=x=>({k:'soldier',x,y:GROUND,st:'idle',face:-1,gait:2});
for(const difficulty of [0,1,2]){
  G.difficulty=difficulty;
  const p=hero();
  const e=guard(350);
  G.ents=[e];
  G.bullets=[{mine:true,x:260,y:GROUND-39,vx:7,vy:0}];
  assert.equal(react(e,p),!!difficulty);
  if(difficulty){
    e.t=14;assert(guardTop(e)>GROUND-32);
    e.t=e.until+12;react(e,p);assert.equal(e.st,'idle');
    assert.equal(guardTop(e),GROUND-54);
    G.ents.push(guard(327));order({x:380});
    assert(G.ents[1].order>G.ents[0].order);
    shaken({k:'officer',x:382});assert(G.ents.every(e=>e.passive));
    const o=guard(360),car={n:'car',x:312,x0:280,x1:343,hp:1};
    G.bullets=[];G.props=[car];react(o,p);
    assert(o.cover===car && o.targetX>car.x1);
    o.x=o.targetX;react(o,p);assert.equal(o.st,'duck');
    car.dead=true;react(o,p);assert.equal(o.st,'flinch');
  }
  for(let mi=0;mi<7;mi++){
    G.mi=mi;G.props=[];G.ents=[];G.stage={};preparePost(G.stage);
    const post=G.stage.post;
    G.cam.x=post.x-310;p.x=post.x-190;
    for(let t=0;t<150;t++)reinforcements(G.stage,({x})=>G.ents.push(guard(x)));
    assert.equal(G.ents.length,difficulty+1);
    if(difficulty)assert(G.ents.some(e=>e.perch && e.y===post.top));
  }
  G.cam.x=0;
}
console.log('Difficulty, cover, duck height, squad orders, morale and district reinforcements passed.');

const {specs,rideFloor}=await import('../js/rides.js?v=23');
for(const model of [undefined,...Object.keys(specs)])for(const driver of [0,1]){
  const p=hero(driver);
  const q=Object.assign(newPlayer(1-driver,205),{y:GROUND,ground:true,inv:0});
  G.players=[p,q];G.stage={hulks:[]};
  const v={k:'traction',model,x:200,y:rideFloor(model),hp:10,max:10};
  G.ents=[v];G.frame=1;
  step(p,{down:true});step(q,{down:true});
  assert(v.rider===p && v.gunner===q);
  for(let t=0;t<30;t++){
    step(q,{left:true,up:true,fire:true});
    step(p,{right:true});
    assert(p.x===q.x && p.y===q.y && v.x===p.x);
  }
  assert(G.bullets.length>0 && G.bullets.every(b=>b.by===q&&b.vx<0&&b.vy<0));
  if(!model){
    step(p,{right:true,roll:true},{roll:true});
    step(p,{left:true,roll:true});
    step(p,{right:true});
    assert(v.boost && v.speed>0);
  }
  if(model==='moto'){
    for(let i=0;i<12;i++)step(p,{right:true,roll:true});
    step(p,{right:true,roll:true,jump:true},{jump:true});
    assert(v.wheelie===12 && p.vy<-6);
  }
  step(p,{},{exit:true});
  assert(v.rider===q && !v.gunner && !p.veh && q.veh===v);
  if(model==='blind'){
    for(let t=0;t<18;t++)step(q,{lock:true,left:true});
    assert(v.speed===0 && v.facing===1 && v.aim.vx<0,'Turret reversed the hull');
  }
  let hot=false;
  for(let i=0;i<150;i++){step(q,{fire:true});hot||=v.hot}
  assert(hot);
  for(let i=0;i<70;i++)step(q);
  assert(!v.hot && !v.heat);
  step(q,{},{exit:true});
  assert(!q.veh && !v.gunner && !v.rider);
}
{
  const p=hero(0);
  const q=Object.assign(newPlayer(1,224),{dead:42,y:GROUND,ground:true,inv:0});
  G.players.push(q);
  step(p,{down:true},{bomb:true});
  assert(!q.dead && q.inv===120 && p.bombs===10 && !p.throwT);
}
console.log('All 12 driver/gunner pairs, drift release, wheelie jump, heat, handover and revive passed.');

const {verticalFrame}=await import('../js/framing.js?v=23');
const {bullet,updateBullets}=await import('../js/combat.js?v=23');
const {trace}=await import('../js/fx.js?v=23');
const {attachPart,partHit}=await import('../js/encounters.js?v=23');
{
  const p=hero(0,{y:77});
  G.missionT=200;G.quake=0;
  for(let i=0;i<40;i++)verticalFrame();
  assert(G.cam.y<-30 && p.y-G.cam.y>108);
  G.players.push(Object.assign(newPlayer(1,220),{y:GROUND}));
  verticalFrame();
  assert(GROUND-G.cam.y<=260,'Partner fell out of view');
  G.reduced=true;verticalFrame();assert.equal(G.cam.y,0);
}
{
  const p=hero(0,{crouch:true});
  G.frame=1000;
  bullet({x:p.x-10,y:GROUND-58,vx:2,vy:0});
  for(let i=0;i<18;i++)updateBullets();
  assert(p.score===50 && !p.dead);
  G.stage={};for(let i=0;i<200;i++)trace(i*32,2);
  assert.equal(G.stage.marks.length,80);
  G.stage.room={};trace(50,3);assert.equal(G.stage.marks.at(-1).key,2);
}
for(const k of ['mill','draisine','tank','dirigible','pump','walker']){
  const e={x:320,y:236,k,st:'fight'};
  attachPart(e);
  const b={x:e.x+e.part.x,y:e.y-e.part.y,dmg:3};
  assert(!partHit(e,b));
  b.y=e.y+e.part.y;
  while(e.part.hp)assert(partHit(e,b));
  assert(!partHit(e,b) && e.stun>0);
}
console.log('Co-op camera, graze reward, bounded wreckage and breakable parts passed.');
