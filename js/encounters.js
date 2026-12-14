import {G,GROUND,clamp,nearestPlayer,popup,addScore} from './world.js?v=22';
import {spr} from './assets.js?v=22';
import {boom,loose,sparks,debris} from './fx.js?v=22';
import {sfx} from './audio.js?v=22';
import {spawn} from './missions.js?v=22';

// A part is attached in local hull coordinates. Draw and hit detection
// use the same centre even as the dirigible dives.
export function attachPart(e){
  const air=e.k==='dirigible', pump=e.k==='pump';
  const [x,y]=air?[-29,-61]:pump?[-14,-65]:e.k==='tank'?[24,-76]:
    e.k==='walker'?[-65,-81]:[-63,-67];
  e.part={x,y,hp:8+2*G.difficulty,fan:air || e.k==='mill'};
}
export function partHit(e,b){
  const a=e.part;
  if(!a?.hp || e.dying || e.st==='enter')return false;
  const face=e.k==='tank'?e.x:e.x-95;
  // A round from the side reaches the outer armour first. Treat the
  // highlighted horizontal band as the exposed assembly on that side.
  if(Math.abs(b.y-e.y-a.y)>16 || (Math.abs(b.x-e.x-a.x)>23 && Math.abs(b.x-face)>18))return false;
  a.hp=Math.max(0,a.hp-(b.dmg||1));
  a.flash=G.frame+4;
  if(!a.hp){
    boom(e.x+a.x,e.y+a.y,.75);loose('finale7',e.x+a.x,e.y+a.y,-2,-3);
    popup(e.x+a.x,e.y+a.y-27,'PANNE !');addScore(b.by,500);
    e.stun=55;
  }
  return true;
}
export function drawPart(e){
  const a=e.part;
  if(!a?.hp || e.dying)return;
  const c=G.ctx;
  c.save();c.translate(Math.round(e.x+a.x-G.cam.x),Math.round(e.y+a.y-G.cam.y));
  if(a.fan)c.rotate(e.t*.09);
  spr('setpieces',a.fan?'machines6':'machines7',G.cam.x,G.cam.y+14,false,
    {sc:.76,white:a.flash>G.frame?.65:e.t%48<5?.24:0});
  c.restore();
}
export function advancePhase(e){
  const phase=e.hp<=e.max*.32?2:e.hp<=e.max*.68?1:0;
  if(phase<=e.phase || e.hp<=0)return;
  e.phase=phase;e.ct=0;e.st='warn';
  sfx.alarm();
  if(e.k==='pump'){
    G.stage.surge=130;
    popup(e.x-90,95,'LA CRUE !','#a0dfff');
  }else{
    popup(e.x-90,86,'PARACHUTES !');
    spawn({type:'soldier',x:G.lockX+135,parachute:true,drift:phase});
  }
}
export function districtBoss(air,{bossDeath,bossHurt,aimed,flat,glint}){
  return {
    enemy:true,metal:true,boss:true,name:air?'LE DIRIGEABLE':'LA POMPE NOIRE',
    front:e=>e.x-91,
    box:e=>({x0:e.x-88,x1:e.x+87,y0:e.y-(air?92:109),y1:e.y-3}),
    shadow:e=>[e.x,air?56:84],
    hurt(e,n,d,how,by){
      bossHurt(e,e.st==='vent'?n*2:n,by);
      if(e.st!=='enter' && !e.dying)advancePhase(e);
    },
    update(e){
      e.t++;if(e.flash)e.flash--;
      if(e.dying){
        if(air)e.y=Math.min(GROUND,e.y+Math.min(4,e.dying*.09));
        return bossDeath(e,80);
      }
      const home=G.lockX+360;
      if(e.st==='enter'){
        e.x=Math.max(home,e.x-2.1);
        if(e.x===home){e.st='warn';e.ct=0}
        return;
      }
      const p=nearestPlayer(e.x,e.y);
      if(!p)return;
      const t=++e.ct;
      const wind=54-6*e.phase;
      if(t===1){
        sfx.bell();
        popup(e.x-80,air?65:100,air?'PLONGEE !':'PRESSION !','#ffcf70');
      }
      if(air){
        // Descend into the street firing lane, coast, then climb back out.
        const u=clamp((t-wind)/50,0,1);
        const v=clamp((t-wind-106)/44,0,1);
        e.y=158+Math.round((u-v)*70);
        e.x=home-Math.round((u-v)*(52+e.phase*18));
      }
      if(t===wind){e.st='attack';sfx.rumble()}
      if(t===wind+1 || (e.phase && t===wind+25)){
        if(air)aimed({...e,face:-1},p,2.1,'dirigible');
        else flat(e,-1,2.7,'pump');
      }
      if(!air && t===wind+38){
        G.stage.surge=95;
        debris(e.x-74,GROUND,12,['#93bdf0','#fff']);
        aimed({...e,face:-1},p,2.15,'pump');
      }
      if(t===wind+56){
        e.st='vent';popup(e.x-66,e.y-101,'X2 !');sfx.clank();
      }
      if(t===wind+106)e.st='rise';
      if(t>=wind+150){e.st='warn';e.ct=0}
    },
    draw(e){
      const wreck=e.dying>95;
      const frame=wreck?(air?4:5):(air?0:2)+Number(e.hp<e.max*.56 || !!e.dying);
      spr('setpieces','machines'+frame,e.x,e.y,false,{white:e.flash>1?.45:0,dark:e.dying>135});
      if(!e.dying && e.st==='warn' && (e.t>>2)%2)glint(e.x-76,e.y-38);
    }
  };
}
