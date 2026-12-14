import {G,GROUND,moveLedge,nearestPlayer,onScreen,popup,addScore} from './world.js?v=22';
import {spr} from './assets.js?v=22';
import {sfx} from './audio.js?v=22';
import {TYPES} from './types.js?v=22';
import {bullet} from './combat.js?v=22';
import {boom,debris,dust,sparks,smoke} from './fx.js?v=22';
import {spawn} from './missions.js?v=22';

function deck(x,y,r){
  const b={x,x0:x-r,x1:x+r,n:'roof',tops:[y],top:y,transient:true,d:{}};
  G.props.push(b);return b;
}
function detach(b){
  if(!b)return;
  G.props=G.props.filter(p=>p!==b);
  for(const p of G.players)if(!p.veh && p.ground && p.y===b.top && p.x>b.x0 && p.x<b.x1)p.ground=false;
}
function guard(b,x){
  spawn({type:'soldier',x});
  Object.assign(G.ents.at(-1),{y:b.top,perch:true,cd:45});
}
// The trailer has its own walkable roof. It can be ridden by a player on
// foot while the other drives, and is dropped with the powered car.
export function trailer(v){
  if(v.model!=='tram')return;
  if(v.dead){detach(v.trailer);v.trailer=null;return}
  const x=v.x-155;
  if(!v.trailer){
    v.trailer=deck(x,GROUND-60,74);
    guard(v.trailer,x-30);
  }else moveLedge(v.trailer,x-v.trailer.x,GROUND-60);
}
export function drawTrailer(v){
  if(v.trailer && !v.dead)spr('setpieces','traffic0',v.trailer.x,GROUND);
}

export function traffic(s){
  if(G.run===2 || G.state!=='play')return;
  if(G.mi===0){
    // Slip through the market overhead or knock down the stalls below.
    s.market??=[2040,3100,3790].map(x=>({x}));
    for(const m of s.market){
      if(!onScreen(m.x,90)||m.broken)continue;
      if(!m.roof)m.roof=deck(m.x,GROUND-49,51);
      if(G.players.some(p=>p.veh && Math.abs(p.x-m.x)<70 && p.y>GROUND-12) ||
        G.parts.some(p=>p.k==='boom' && p.t<4 && Math.abs(p.x-m.x)<60 && p.y>GROUND-80)){
        m.broken=true;detach(m.roof);sfx.crunch();
        debris(m.x,GROUND-38,18,['#ffab39','#de4531','#7eb64b']);
        G.ents.push({k:'item',type:'bread',x:m.x,y:GROUND-45,vy:-3,t:0});
      }
    }
  }
  if(G.mi===2){
    s.barges??=[2800,3145].map(x=>({x}));
    for(const b of s.barges){
      if(!onScreen(b.x,128))continue;
      const y=201+Math.round(3*Math.sin((G.frame+b.x)/28));
      if(!b.deck){b.deck=deck(b.x,y,72);guard(b.deck,b.x+28)}
      moveLedge(b.deck,Math.sin((G.frame+b.x)/56)*.45,y);
    }
  }
  if(G.mi===5){
    s.falls??=[1190,1680,2360].map(x=>({x}));
    for(const f of s.falls){
      if(f.done || !onScreen(f.x,10))continue;
      const p=nearestPlayer(f.x);
      if(!f.age && (!p || Math.abs(p.x-f.x)>135))continue;
      f.age=(f.age||0)+1;
      if(f.age===1){sfx.rumble();popup(f.x,111,'ATTENTION !')}
      if(f.age<48 && !(f.age%5))debris(f.x,13,3,['#896857','#79564a']);
      if(f.age===67){
        dust(f.x,GROUND,12);G.quake=7;sfx.crunch();f.done=true;
        for(const h of G.players)if(Math.abs(h.x-f.x)<32 && h.y>GROUND-25 && !h.roll){
          h.vy=-5;h.ground=false;h.vx=-1.5;
        }
        G.ents.push({k:'item',type:'medal',x:f.x,y:GROUND-25,vy:-4,t:0});
      }
    }
  }
  if(!G.boss)for(const p of G.players){
    const v=p.veh;
    if(!v || v.rider!==p || !['wing','launch'].includes(v.model))continue;
    if(v.next==null)v.next=G.frame+45;
    if(G.frame<v.next || v.raids>=2)continue;
    v.next=G.frame+300;v.raids=(v.raids||0)+1;
    const air=v.model==='wing';
    G.ents.push({k:'rival',air,x:G.cam.x+525,y:air?105:254,t:0,hp:air?6:9});
    popup(p.x,p.y-65,air?'AVION !':'CANOT !');
  }
}
export function drawTraffic(s){
  for(const m of s.market||[])if(m.roof && !m.broken && onScreen(m.x,65))spr('setpieces','traffic6',m.x,GROUND);
  for(const b of s.barges||[])if(b.deck && onScreen(b.x,125))spr('setpieces','traffic4',b.deck.x,b.deck.top+45);
  for(const f of s.falls||[])if(f.age && !f.done && f.age>46)
    spr('pageant','district14',f.x,Math.round(236*((f.age-46)/21)**2));
  for(const v of G.ents)if(v.model==='tram')drawTrailer(v);
}
TYPES.rival={
  enemy:true,vehicle:true,
  box:e=>({x0:e.x-48,x1:e.x+48,y0:e.y-39,y1:e.y-6}),
  hurt(e,n,d,how,by){
    e.hp-=n;e.flash=4;
    if(e.hp>0)return;
    e.dead=true;boom(e.x,e.y-24,1.1);addScore(by,750,e.x,e.y-53);
    if(!e.air)debris(e.x,e.y-20,16,['#a9ddff','#eefcff']);
  },
  update(e){
    e.t++;if(e.flash)e.flash--;
    if(G.boss || e.t>230){e.x-=4;if(e.x<G.cam.x-75)e.dead=true;return}
    e.x+=Math.max(-2.8,Math.min(3.2,(G.cam.x+385-e.x)*.08));
    e.y=e.air?115+Math.sin(e.t/29)*36:254+Math.sin(e.t/11)*3;
    if(e.hp<4 && !(e.t%9))smoke(e.x,e.y-23,.5);
    const p=nearestPlayer(e.x);
    if(!p || e.x-p.x<100)return;
    if(e.t%92===54)sparks(e.x-42,e.y-30,4);
    if(e.t%92===79 && !G.bullets.some(b=>b.src==='rival')){
      const dx=p.x-e.x+42,dy=p.y-28-(e.y-30),len=Math.hypot(dx,dy);
      bullet({x:e.x-42,y:e.y-30,vx:2*dx/len,vy:2*dy/len,src:'rival',life:210});sfx.enemyShot();
    }
  },
  draw(e){spr('setpieces',e.air?'traffic3':'traffic2',e.x,e.y,false,{white:e.flash>1})}
};
