import fs from 'node:fs';
import {blank,load,key,bounds,fit,save,region} from './atlas.mjs';
const dir='art/raw/traces/';
fs.mkdirSync(dir,{recursive:true});
const file=dir+'scars.png';
if(process.argv.includes('--generate') && !fs.existsSync(file)){
  const {generate}=await import('./nb.mjs');
  await generate(file,`Draw tiny aftermath objects for Libération, an original 2D pixel arcade game matching this prop reference. Strict side view, all pieces resting flat. An atlas of exactly 4 columns by 2 rows, eight separated miniature clusters of scattered debris on pure flat #FF00FF magenta. Wide margins around each cluster. Top row left to right: two distinct very shallow oval patches of black scorched ground with jagged ash edges, then two different small piles of splintered brown crate boards. Bottom row: tiny pile of broken grey masonry, then a broken wagon wheel with a few parts, then brass scraps, then sparkling broken glass. No fire, standing objects, smoke or people. Very low, wide, ground level side view. No backgrounds or floors or text or grid lines. Crisp pixels.`,['assets/destr.png'],{aspect:'16:9',size:'2K'});
}
const pic=await load(file);key(pic);
const sheet=blank(256,40),frames={};
for(let i=0;i<8;i++){
  const s=bounds(pic,region({x:i%4,y:i>>2,w:1,h:1},pic.w/4,pic.h/2),8);
  const w=[60,60,36,43,44,42,26,33][i],h=[8,9,10,9,14,16,10,7][i];
  const f=frames[i]={x:i%4*64+1,y:(i>>2)*20+1,w,h,ax:Math.floor(w/2),ay:h};
  fit(pic,s,sheet,f);
}
save(sheet,'assets/traces.png');fs.writeFileSync('assets/traces.json',JSON.stringify({frames})+'\n');
