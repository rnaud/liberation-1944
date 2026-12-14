import {G,GROUND,nearestPlayer,onScreen,popup} from './world.js?v=23';
import {S,spr} from './assets.js?v=23';
import {sfx} from './audio.js?v=23';

export const styles=[
  {name:'STORY',budget:-1,spacing:36,duck:0,orders:0},
  {name:'RESISTANCE',budget:0,spacing:24,duck:1,orders:2},
  {name:'VETERAN',budget:1,spacing:17,duck:2,orders:3},
];
export const style=()=>styles[G.difficulty];
const able=e=>e.k==='soldier' && !e.dead && !e.dying && !e.passive && !e.delay;
export function order(e){
  const squad=G.ents.filter(o=>able(o) && Math.abs(o.x-e.x)<260 && ['idle','advance'].includes(o.st));
  squad.sort((a,b)=>Number(b.perch||false)-Number(a.perch||false));
  squad.slice(0,style().orders).forEach((o,i)=>{
    o.st='idle';o.t=0;o.cd=10+i*style().spacing;
    o.order=G.frame+o.cd;o.morale=2;
    if(i===1)o.nade=true;
  });
}
export function shaken(e){
  for(const o of G.ents){
    if(!able(o) || Math.abs(o.x-e.x)>(e.k==='officer'?235:105))continue;
    o.morale=(o.morale??(G.difficulty+1))-(e.k==='officer'?3:1);
    if(o.morale>0 || ['drop','gag','throw','shoot'].includes(o.st))continue;
    o.cover=null;o.order=0;
    o.st='surrender';o.t=0;o.passive=true;o.pdir=Math.sign(o.x-e.x)||1;
  }
}
export function pose(e){
  if(e.st==='flinch')return 12+Math.min(3,Math.floor(e.t/3));
  if(e.st==='duck')return e.t<10?2+Math.floor(e.t/2):e.t<e.until?7:Math.min(11,8+Math.floor((e.t-e.until)/3));
}
export function guardTop(e){
  const i=pose(e);
  return e.y-(i==null?54:S.reactions.f[i].h);
}
function cover(e){
  const candidates=G.props.filter(b=>!b.dead && b.hp && ['car','crates'].includes(b.n) &&
    (b.x-e.x)*e.face>0 && Math.abs(e.x-b.x)<135 &&
    !G.ents.some(o=>o!==e && able(o) && o.cover===b));
  return candidates.sort((a,b)=>Math.abs(a.x-e.x)-Math.abs(b.x-e.x))[0];
}
// Only react to visible rounds headed toward this guard. A committed tell
// cannot be cancelled. A low shot, a flank or a timed followup still works.
export function react(e,p){
  if(e.st==='flinch'){
    if(e.t>=12){e.st='idle';e.cd=18;e.t=0}
    return true;
  }
  if(e.st==='duck'){
    if(e.cover?.dead){e.st='flinch';e.t=0;e.cover=null;return true}
    if(e.t>=e.until+12){
      e.st='idle';e.t=0;e.cd=4;e.order=G.frame+4;e.cover=null;
    }
    return true;
  }
  if(!style().duck || !['advance','idle'].includes(e.st) || e.y!==GROUND || e.perch ||
    e.behind || e.order || e.passive || Math.abs(p.x-e.x)<92)return false;
  if(e.cover?.dead)e.cover=null;
  if(e.st==='idle' && !e.searched && !e.cover){
    e.searched=true;
    const b=cover(e);
    if(b){
      e.cover=b;e.targetX=e.face<0?b.x1+12:b.x0-12;
      e.st='advance';e.t=0;
    }
  }
  if(G.frame<(e.restUntil||0) || (G.difficulty===1 && e.gait===0 && !e.cover))return false;
  const close=e.cover && Math.abs(e.x-e.targetX)<3;
  if(!close && !G.bullets.some(b=>{
    if(!b.mine || !b.vx || b.dead || !onScreen(b.x,0))return false;
    const dt=(e.x-b.x)/b.vx;
    const y=b.y+b.vy*dt;
    return dt>=10 && dt<14+style().duck*5 && y<e.y-28 && y>=e.y-56;
  }))return false;
  e.st='duck';e.t=0;e.until=close?35:23;
  e.restUntil=G.frame+(G.difficulty===2?96:170);
  return true;
}

const positions=[2225,1765,3550,1172,2180,1940,1370];
export function preparePost(s){
  if(G.run===2)return;
  const x=positions[G.mi];
  const top=GROUND-98+[2,3,8,5,4,5,3][G.mi];
  const half=G.mi===4?31:44;
  const post=s.post={x,x0:x-half,x1:x+half,n:'outpost',back:true,d:{},tops:[top],top,age:0};
  G.props.push(post);
}
export function reinforcements(s,spawn){
  const b=s.post;
  if(!b || b.done || !onScreen(b.x,0) || G.state!=='play' || G.boss)return;
  const p=nearestPlayer(b.x);
  if(!p || p.x<b.x-328)return;
  if(!b.age){popup(b.x,b.top-14,'RENFORTS !','#ffcd93');sfx.alert()}
  b.age++;
  const high=G.difficulty>0 && b.age===18;
  const low=b.age===46 || (G.difficulty===2 && b.age===104);
  if(!high&&!low)return;
  if(Math.abs(p.x-b.x)>75){
    spawn({type:'soldier',x:b.x});
    const guard=G.ents.at(-1);
    if(high)Object.assign(guard,{y:b.top,perch:true,cd:12,st:'duck',until:10});
    else Object.assign(guard,{st:'advance',targetX:b.x+(p.x<b.x?-58:58),cd:15,nade:true,gait:1});
  }
  if(low && (G.difficulty!==2 || b.age>=104))b.done=true;
}
export function drawPost(s){
  const b=s.post;
  if(b && onScreen(b.x,55))spr('outposts',G.mi,b.x,GROUND);
}
