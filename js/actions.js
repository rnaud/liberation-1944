// Input intentions and action clocks, in 60 Hz simulation ticks.
import { G } from './world.js?v=18';
import { S, spr } from './assets.js?v=18';
import { dust } from './fx.js?v=18';
import { sfx } from './audio.js?v=18';

export function resetActions(p) {
  p.roll=p.recover=p.aimY=p.aimX=0;
  p.locked=p.returning=false;
  p.strike=null;
}

export function aim(p,k) {
  const horizontal=Number(!!k.right)-Number(!!k.left);
  // Hold the direction the player was pointing before strafing. Looking
  // down on the street is a crouch. In the air it points at the ground.
  if(!k.lock || !p.aimX && !p.aimY) {
    p.aimY=k.down ? (p.ground ? 0 : 1) : k.up ? -1 : 0;
    p.aimX=p.aimY ? horizontal : p.face;
  }
  if(p.ground && p.aimY>0){p.aimY=0;p.aimX=p.face}
  p.up=p.aimY<0;
  p.locked=!!k.lock;
  p.crouch=!!k.down && p.ground && !p.up;
  if(p.aimX)p.face=p.aimX;
}

export const angled=p=>p.aimX && p.aimY && !p.dead && !p.veh && !p.meleeT && !p.throwT;
export const actor=p=>p.alt||p.ch;
export const angleFrame=p=>actor(p)+p.weapon+(p.aimY<0?'high':'low');
export function actionStart(p,k,hit) {
  if(p.recover)p.recover--;
  if(p.roll)p.roll--;
  if(hit.roll && !p.recover && p.ground && !p.meleeT && !p.throwT && !hit.jump && !hit.exit){
    p.roll=22;p.recover=46;
    p.face=(Number(!!k.right)-Number(!!k.left))||p.face;
    p.aimX=p.face;p.aimY=0;p.locked=false;
    p.shootT=p.downShot=p.grace=p.jumpBuffer=p.brake=p.turn=p.land=p.vault=p.dodge=0;
    dust(p.x,p.y,3);sfx.swing();
  }
}
// Two frames of anticipation, a fast tuck, then a planted recovery.
// The ordinary movement integrator still owns walls, falling and support.
export function rollSpeed(t){
  return t>20?1:t>15?3.6:t>8?3.15:t>4?2:.7;
}
export function rollFrame(p){
  const i=p.roll>20?0:p.roll>17?1:p.roll>14?2:p.roll>11?3:p.roll>9?4:p.roll>6?5:p.roll>3?6:7;
  return actor(p)+'move'+i;
}
export function specialPose(p){
  if(G.state!=='play' || p.dead || p.veh)return null;
  if(p.roll)return rollFrame(p);
  if(p.vault)return actor(p)+'move'+(11-Math.floor((p.vault-1)/3));
  if(p.meleeT && p.strike){
    const i=p.strike==='sweep'?(p.meleeT>11||p.meleeT<5?12:13):p.strike==='dash'?14:15;
    return actor(p)+'move'+i;
  }
  return null;
}
// Climb from hand contact at the lip to a supported crouch.
export function actionRise(p){
  return p.vault?Math.round(p.climbDepth*(p.vault-1)/11):0;
}
export function drawAction(p,id) {
  const rise=actionRise(p);
  const flash=p.inv>0?.23+Math.sin(p.inv*.24)*.15:0;
  spr('actions',id,p.x,p.y+rise,(p.face<0)!==(p.roll>=10 && p.roll<=11),{white:flash});
}
export function nearbyGrenade(p) {
  if(!p || p.dead || p.out || p.veh || p.throwT || p.meleeT || p.roll)return;
  return G.ents.find(e=>e.k==='grenade' && !e.by && !e.dead && e.t>8 &&
    Math.abs(e.x-p.x)<36 && e.y>=p.y-55 && e.y<=p.y+5);
}
