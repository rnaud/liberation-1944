import fs from 'node:fs';
import {blank,load,key,bounds,fit,save,region} from './atlas.mjs';
const dir='art/raw/faces/';
fs.mkdirSync(dir,{recursive:true});
const file=dir+'portraits.png';
if(process.argv.includes('--generate') && !fs.existsSync(file)){
  const {generate}=await import('./nb.mjs');
  const guide=blank(1024,1024),img=await load('assets/actions.png');
  const frames=JSON.parse(fs.readFileSync('assets/actions.json')).frames;
  guide.ctx.fillStyle='#ff00ff';guide.ctx.fillRect(0,0,guide.w,guide.h);guide.ctx.imageSmoothingEnabled=false;
  for(const [i,actor] of ['lucien','josette','marcel','camille'].entries()){
    const f=frames[actor+'move7'];
    guide.ctx.drawImage(img.cv,f.x,f.y,f.w,f.h,256+i%2*512-f.ax*7,24+(i>>1)*512,f.w*7,f.h*7);
  }
  fs.writeFileSync(dir+'guide.png',guide.cv.toBuffer('image/png'));
  await generate(file,`Four original hero portraits for a vintage arcade game. Exactly TWO columns TWO rows, square grid. Match the same four adult characters, same identities and positions, berets, hair, facial features and clothes from the reference. Draw new expressive, confident large head and shoulders bust portraits in beautiful detailed chunky pixel art with dark ink outlines and strong readable shadows. Looking slightly towards the RIGHT, visible eyes, centered in each grid cell. No hands or weapons, no scenery or lettering or grid lines. Background solid magenta #FF00FF. Leave space above each beret and around shoulders, magenta gutters between ALL portraits. All at exactly same scale and framing. Top left dark beret young man, top right red beret young woman, lower left older mustached Marcel in orange cap, lower right dark haired woman with ponytail orange scarf.`,[dir+'guide.png'],{aspect:'1:1',size:'2K'});
}
const pic=await load(file);key(pic);
const sheet=blank(320,78),frames={};
for(const [i,id] of ['lucien','josette','marcel','camille'].entries()){
  const s=bounds(pic,region({x:i%2,y:i>>1,w:1,h:1},pic.w/2,pic.h/2),12);
  const f=frames[id]={x:i*80+1,y:1,w:78,h:76,ax:39,ay:76};
  fit(pic,s,sheet,f);
}
save(sheet,'assets/faces.png');fs.writeFileSync('assets/faces.json',JSON.stringify({frames})+'\n');

// Reuse the red beret portrait for the browser tab and offline build.
const icon=blank(78,78);
icon.pixels=sheet.ctx.getImageData(frames.josette.x,0,78,78);
save(icon,'assets/icon.png');
