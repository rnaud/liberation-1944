import {G, H, clamp} from './world.js?v=23';

// Keep both sets of feet in view. Ease upward only for a high tread or
// a sustained jump. The arrival drop from above never pulls the camera.
export function verticalFrame(){
  const live=G.players.filter(p=>!p.dead && !p.out && p.active);
  let target=0,room=0;
  if(live.length && G.state==='play' && !G.reduced){
    const feet=live.map(p=>p.y);
    room=clamp(H-10-Math.max(...feet),0,64);
    if(live.every(p=>p.y>10 && !p.spawnFall) && G.missionT>60){
      const head=Math.min(...live.map(p=>p.y-(p.veh?57:66)));
      target=clamp(51-head,0,room);
    }
  }
  const old=G.cam.rise||0;
  G.cam.rise=Math.min(room,old+clamp((target-old)*.14,-4,4));
  const shake=!G.reduced && G.quake>0?((G.quake>>1)%2?2:-1):0;
  G.cam.y=shake-Math.round(G.cam.rise);
}
