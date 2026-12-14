import {G,GROUND,popup,addScore} from './world.js?v=22';
import {sfx,voice} from './audio.js?v=22';
import {resetActions} from './actions.js?v=22';

export function assistTarget(p){
  if(!p || p.dead || p.out || p.veh || p.roll || !p.ground || G.state!=='play')return;
  return G.players.find(q=>q!==p && q.active && q.dead && !q.out && q.ground &&
    Math.abs(p.x-q.x)<44 && Math.abs(p.y-q.y)<10);
}
export function revive(p,q){
  Object.assign(q,{dead:0,inv:120,ground:true,vx:0,vy:0,land:5,face:p.face});
  p.inv=Math.max(p.inv,30);
  voice('revive');sfx.coin();popup(q.x,q.y-75,'DEBOUT !','#9fe29a');
  addScore(p,200);
}
export function syncCrew(v){
  const q=v.gunner;
  if(!q)return;
  const p=v.rider;
  Object.assign(q,{x:v.x,y:v.y,ground:p.ground,vx:p.vx,vy:p.vy});
}
export function enterSeat(p,v){
  resetActions(p);p.veh=v;
  p.throwT=p.meleeT=p.shootT=p.downShot=p.fireCd=p.vault=p.dodge=0;
  p.crouch=p.up=p.moving=false;
  p.face=v.facing||1;
  p.x=v.x;p.y=v.y;
  if(v.rider){
    v.gunner=p;syncCrew(v);
    sfx.bell();
    return false;
  }
  v.pressure=0;v.rider=p;v.passenger=G.stats.rescued>0;
  return true;
}
export function leaveSeat(p,emergency=false){
  const v=p.veh;
  if(v.rider===p){
    v.rider=v.gunner||null;
    if(v.rider){
      v.rider.face=v.facing||1;
      popup(v.x,v.y-86,(v.rider.id+1)+'P  DRIVER');
    }else{
      v.stopped=true;v.speed=0;v.open=false;v.drift=v.boost=v.wheelie=0;
    }
  }
  v.gunner=null;
  resetActions(p);
  Object.assign(p,{veh:null,vy:emergency?-6.5:-6,vx:0,ground:false,exitT:46,
    jumpBuffer:0,grace:0,downShot:0,shootT:0,crouch:false,up:false,
    inv:Math.max(p.inv,emergency?100:40)});
  if(v.model==='wing' && p.y<GROUND-80)p.vy=-1;
}
export const wantsExit=(k,h)=>h.exit || (h.jump && k.down) || (h.down && k.jump);
export function cool(v,trigger){
  v.heat=Math.max(0,(v.heat||0)-(v.hot||!trigger?1.8:.58));
  if(v.hot && v.heat<=0){v.hot=false;sfx.bell()}
}
export function warm(v){
  // Continuous mounted fire gives a short window to move or switch tactics.
  v.heat=Math.min(100,(v.heat||0)+(v.model==='blind'?14:10));
  if(v.heat>=100){
    v.hot=true;sfx.clank();
    popup(v.x,v.y-82,'SURCHAUFFE !','#ffa475');
  }
}
export function driveCar(p,k,hit){
  const v=p.veh;
  const axis=Number(!!k.right)-Number(!!k.left);
  if(hit.roll && p.ground && Math.abs(v.speed)>1.65 && !v.drift && !v.boost){
    v.drift=18;v.crossed=false;sfx.crunch();
  }
  if(v.drift){
    v.drift--;v.speed*=.979;
    if(!v.crossed && axis*v.speed<0){
      v.crossed=true;popup(v.x,v.y-63,'GO !');sfx.bell();
    }
    if(!k.roll || !v.drift){
      if(v.crossed && axis*v.speed>0)v.boost=26;
      v.drift=0;
    }
  }else{
    if(v.boost && (!axis || axis*v.speed<0))v.boost=0;
    const delta=axis*(v.boost?3.65:2.45)-v.speed;
    const rate=v.boost?.35:axis?.18:.26;
    v.speed+=Math.max(-rate,Math.min(rate,delta));
    if(v.boost)v.boost--;
  }
  p.vx=v.speed;
  if(Math.abs(p.vx)>.05)p.face=Math.sign(p.vx);
  if(hit.jump && p.ground){p.vy=-4.6;p.ground=false;v.drift=0;sfx.jump()}
}
