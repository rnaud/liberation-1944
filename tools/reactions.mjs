// Reuse the published guard's palette, head and uniform as the art direction.
import fs from 'node:fs';
import {blank,load,key,bounds,fit,save,region} from './atlas.mjs';
const dir='art/raw/reactions/';
fs.mkdirSync(dir,{recursive:true});
const file=dir+'guard.png',map=dir+'normal.png';
if(process.argv.includes('--generate')){
  const {generate}=await import('./nb.mjs');
  if(!fs.existsSync(file)){
    const guide=blank(640,480);
    const img=await load('assets/soldier.png');
    const frames=JSON.parse(fs.readFileSync('assets/soldier.json')).frames;
    const c=guide.ctx;
    c.fillStyle='#ff00ff';c.fillRect(0,0,640,480);c.imageSmoothingEnabled=false;
    for(const [i,f] of [frames.base,frames.aim0].entries())
      c.drawImage(img.cv,f.x,f.y,f.w,f.h,145+300*i-f.w*2.5,399-5*f.h,f.w*5,f.h*5);
    fs.writeFileSync(dir+'guide.png',guide.cv.toBuffer('image/png'));
    await generate(file,`Create a production pixel art animation sheet for the original game Libération. Same compact adult guard as reference, same proportions, helmet boots and uniform with clean black outlines. Every pose faces LEFT. One complete isolated figure in each cell with no cropping, no overlap, no floor or shadow, no lettering, no dividing lines, no other objects. Exactly 4 columns x 4 rows of equal square cells. Solid flat pure magenta #FF00FF background with generous margins between all bodies. Maintain SAME SCALE, short poses leave empty space. Row 1: standing relaxed, see danger, knees bend deeper, dropping to one knee. Row 2: four frames ducking for cover, lower than half standing height, head tucked under hands while crouched very low on both knees, side view. Row 3: peeking left on one knee, leaning forward, rising, stepping up to full standing. Row 4: four different startled recoils, hands up, reeling left, reeling right, holding helmet. Keep boots on a common baseline. Each pose full body.`,[dir+'guide.png'],{aspect:'1:1',size:'2K'});
  }
  if(!fs.existsSync(map))await generate(map,'Convert this exact sprite sheet to a tangent space normal map. Exact placement, contours and spacing. OpenGL right red up green forward blue, smooth lavender volumes, solid black background. Keep all 16 figures.',[file],{aspect:'1:1',size:'2K'});
}
const pic=await load(file),nm=await load(map);
key(pic);key(nm,true);
const frames={},sheet=blank(320,320),normal=blank(320,320);
for(let i=0;i<16;i++){
  const s=bounds(pic,region({x:i%4,y:i>>2,w:1,h:1},pic.w/4,pic.h/4),8);
  const scale=Math.min(60/(frames[0]?.sourceH||s.h),76/s.w,70/s.h);
  const w=Math.round(s.w*scale),h=Math.round(s.h*scale);
  const f=frames[i]={x:(i%4)*80+1,y:(i>>2)*80+1,w,h,ax:Math.round(w/2),ay:h};
  if(!i)f.sourceH=s.h;
  fit(pic,s,sheet,f);fit(nm,{x:Math.round(s.x*nm.w/pic.w),y:Math.round(s.y*nm.h/pic.h),w:Math.round(s.w*nm.w/pic.w),h:Math.round(s.h*nm.h/pic.h)},normal,f,sheet);
}
delete frames[0].sourceH;
save(sheet,'assets/reactions.png');save(normal,'assets/reactions_n.png');
fs.writeFileSync('assets/reactions.json',JSON.stringify({frames})+'\n');
