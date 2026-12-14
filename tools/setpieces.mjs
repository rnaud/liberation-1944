import fs from 'node:fs';
import {blank,load,key,bounds,fit,save,region} from './atlas.mjs';
const dir='art/raw/setpieces/';
fs.mkdirSync(dir,{recursive:true});
const jobs=[
 {name:'traffic',ref:'street',size:[[156,62],[224,84],[116,48],[108,46],[152,54],[146,62],[116,52],[156,54]],
 prompt:`Row 1 left: vintage Bordeaux-red Paris tram trailer, gold trim, flat bare walkable roof without wires, tiny wheels. Row 1 right: side cutaway of Paris dark green Metro car with roof intact, illuminated warm interior visible, big open space, bench seats, no front wall, low floor and wheels. Row 2 left: rival speedboat, menacing blue-grey hull, short dark cabin at rear, flag. Row 2 right: black and red rival racing plane with small propeller, compact cockpit. Row 3 left: low long wooden freight barge with perfectly flat top wooden deck, NO equipment on deck. Row 3 right: olive half track van with a small rotating cupola on its roof, golden trim. Row 4 left: rickety awning-covered fruit market stall with wheels and oranges. Row 4 right: ruined tram carriage, caved in, blackened.`},
 {name:'machines',ref:'encore',size:[[187,100],[187,100],[185,114],[185,114],[165,51],[165,52],[45,37],[44,36]],
 prompt:`Draw two whimsical huge steampunk boss machines in two states each. Row 1: red and cream flying dirigible boss with large round brass fans on both sides, suspended gondola, no writing. Left whole, right exact same machine heavily damaged, torn fabric, blackened scorched metal. Row 2: giant ornate blue-green cylindrical flood pump on thick tank tracks with copper flywheel, large glazed pressure dial on its side. Left whole, right exact same machine heavily damaged, dented, blackened. Row 3: left the collapsed charred dirigible wreck. Right the crumpled pile of scrap from the wrecked flood pump. Row 4: left a single detached circular ornate brass fan with bright red glowing hub, right a single detached round red pressure gauge with brass rim. Do NOT add smoke or fire, pilots, characters, shadows or background details.`},
];
const sheet=blank(960,512),frames={};
const {generate}=process.argv.includes('--generate')?await import('./nb.mjs'):{};
await Promise.all(jobs.map(async({name,ref,size,prompt},j)=>{
  const file=dir+name+'.png';
  if(generate && !fs.existsSync(file))await generate(file,`Create a game-ready high quality pixel art sprite atlas for original Libération, an arcade platform game. Follow reference palette and crisp black outlines. Exact grid of TWO columns, FOUR rows, 8 individual assets. Each cell wide landscape 2:1 aspect. Isolate each complete vehicle in center of each cell with a wide magenta gutter all around all sides. All sprites face LEFT, strict 2D orthographic side view, chunky detailed clusters. Keep most of the canvas filled with sprites. Solid pure magenta #ff00ff background. No lines, no text, no humans, no ground, no branding, no shadows or scenery. `+prompt,['assets/'+ref+'.png'],{aspect:'1:1',size:'2K'});
  const pic=await load(file);key(pic);
  for(let i=0;i<8;i++){
    const cell=region({x:i%2,y:i>>1,w:1,h:1},pic.w/2,pic.h/4);
    if(name==='machines'){
      const cuts=[0,612,1230,1650,pic.h];
      cell.y=cuts[i>>1];cell.h=cuts[(i>>1)+1]-cell.y;
    }
    const s=bounds(pic,cell,10);
    if(s.w>=cell.w*.985||s.h>=cell.h*.99)console.warn(name,i,'check edges',s);
    const [w,h]=size[i],f=frames[name+i]={x:i%4*240+1,y:(j*2+(i>>2))*128+1,w,h,ax:Math.round(w/2),ay:h};
    fit(pic,s,sheet,f);
  }
}));
save(sheet,'assets/setpieces.png');
fs.writeFileSync('assets/setpieces.json',JSON.stringify({frames:Object.fromEntries(Object.entries(frames).sort(([a],[b])=>a.localeCompare(b)))})+'\n');
