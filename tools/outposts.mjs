import fs from 'node:fs';
import {blank,load,key,bounds,fit,save,region} from './atlas.mjs';
const dir='art/raw/outposts/';
fs.mkdirSync(dir,{recursive:true});
const file=dir+'posts.png';
if(process.argv.includes('--generate') && !fs.existsSync(file)){
  const {generate}=await import('./nb.mjs');
  await generate(file,`Draw eight freestanding small Paris guard posts for the original Libération 1944 2D platformer. Match reference arcade pixel art. EXACTLY 2 columns and 4 rows, isolated front elevations arranged as a regular square-cell sprite atlas. Each cell contains ONE centered complete compact small square building with real side walls, simple flat walkable roof ledge, deep OPEN dark doorway centered in ground floor at least half the height of the building and big enough for a person, red warning lantern. Each building is an individual square silhouette with a complete base reaching the ground, room above and below. Absolutely flat straight-on orthographic elevation, no perspective. Row 1: cream stone sentry booth and white tile Metro ticket office. Row 2: Seine dockmaster's shack and blue zinc rooftop stairwell. Row 3: red brick rail yard signal box and underground crypt entrance with stone arch. Row 4: riveted iron Eiffel lift house and wood market booth. No flags, lettering, people, weapons, surrounding scenery, signage, drop shadows or floor. All on pure solid magenta #FF00FF, clear magenta gutters, all 4 sides with margins.`,['assets/decks.png'],{aspect:'9:16',size:'2K'});
}
const pic=await load(file);key(pic);
const frames={},sheet=blank(464,232);
for(let i=0;i<8;i++){
  const s=bounds(pic,region({x:i%2,y:i>>1,w:1,h:1},pic.w/2,pic.h/4),9);
  const f=frames[i]={x:i%4*116+1,y:(i>>2)*116+1,w:104,h:98,ax:52,ay:98};
  fit(pic,s,sheet,f);
}
save(sheet,'assets/outposts.png');
fs.writeFileSync('assets/outposts.json',JSON.stringify({frames})+'\n');
