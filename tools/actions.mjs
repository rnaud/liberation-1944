// Rebuild the guides from shipped art. Only --generate makes paid Gemini calls.
import fs from 'node:fs';
import {blank,load,key,bounds,fit,save,region} from './atlas.mjs';

const dir='art/raw/actions/';
fs.mkdirSync(dir,{recursive:true});
const crew=['lucien','josette','marcel','camille'];
const gear=['smg','heavy','shotgun','rocket'];
const make=process.argv.includes('--generate');
const selected=process.argv.find(a=>a.startsWith('--only='))?.slice(7).split(',');
const {generate}=make?await import('./nb.mjs'):{};
const images={};
const meta={};
async function pose(hero,wp,c){
  const alt=crew.indexOf(hero)>1;
  const name=alt?'stride':wp==='smg'?hero:hero+'_'+wp;
  const img=images[name]??=await load('assets/'+name+'.png');
  const frames=meta[name]??=JSON.parse(fs.readFileSync('assets/'+name+'.json')).frames;
  const f=frames[alt?hero+wp+'base':'base'];
  c.imageSmoothingEnabled=false;
  c.drawImage(img.cv,f.x,f.y,f.w,f.h,150-f.ax*4,200-f.h*2,f.w*4,f.h*4);
}
const style='Original Libération 1944 arcade platformer. Follow the reference adult character precisely: face, big head, clothes, hair, colors, footwear, proportions, chunky dark outline, crisp hand-clustered pixel art. Flat side view, facing RIGHT. Isolated full body sprites including boots, one sprite in center of EACH square cell with generous gutters, no overlap or clipping, clear magenta border on ALL sides of each. Solid pure magenta #FF00FF background. NO grid, lettering, ground, shadows, lines, dust, effects, scenery, or extra objects. ';
const action='EXACT 4 x 4 grid, 16 unique animation frames in row-major order. All same scale even when curled up, both hands FREE. First eight frames: fluid acrobatic forward somersault roll to the right. Row one: lean forward, bend and reach for floor, hands down head tucked, shoulders touch ground feet coming overhead. Row two: rolling on back upside down feet in air, swing legs forward, squat on heels facing right, rise back to standing. Row three: four phases pulling up over a ledge from hanging by hands high above head to weight on forearms, knee coming up, crouched on top. Draw NO ledge itself. Row four: low sweeping kick windup, full low boot kick out right, running shoulder check, high flying kick. All face right.';
const aim='EXACT 2 column x 4 row grid. In each row use the exact prop from the corresponding row of the guide. Keep both feet in the same standing stance, hips and shoulders aligned. REDRAW the arms and props. Left column in EVERY ROW aims diagonally UP and RIGHT at 45 degrees towards 1:30 on a clock. Right column in EVERY ROW aims diagonally DOWN and RIGHT at 45 degrees towards 4:30. No straight horizontal or vertical holds. Reproduce the four different props, no flashes or trails.';
for(const hero of crew){
  const jobs=[];
  for(const mode of ['moves','aim']){
    const name=hero+'-'+mode;
    if(!make || selected && !selected.includes(name) || fs.existsSync(dir+name+'.png'))continue;
    const multi=mode==='aim',guide=blank(multi?800:400,multi?1600:400),c=guide.ctx;
    c.fillStyle='#ff00ff';c.fillRect(0,0,guide.w,guide.h);
    for(let i=0;i<(multi?8:1);i++){
      c.save();c.translate(i%2*400,Math.floor(i/2)*400);
      await pose(hero,gear[Math.floor(i/2)],c);
      c.restore();
    }
    const ref=dir+name+'-guide.png';
    fs.writeFileSync(ref,guide.cv.toBuffer('image/png'));
    const rest=hero==='lucien'?[]:[dir+'lucien-'+mode+'.png'];
    const same=rest.length?'Match the exact layout, size and poses of the SECOND image but replace the character with the identity and costume from the FIRST guide. ':'';
    jobs.push(generate(dir+name+'.png',style+same+(multi?aim:action),[ref,...rest],{aspect:multi?'9:16':'1:1',size:'2K'}).then(()=>console.log(name)));
  }
  for(const result of await Promise.allSettled(jobs))if(result.status==="rejected")throw result.reason;
}

// Pack full silhouettes with a shared scale for the whole roll. Register
// torsos by the belt, and measure the tip from the actual ink on the right.
if(!selected){
  const sheet=blank(768,1152),frames={};
  const normalGuide=blank(1536,2304);
  const ctx=normalGuide.ctx;
  ctx.fillStyle='#000';ctx.fillRect(0,0,normalGuide.w,normalGuide.h);
  for(const [h,hero] of crew.entries())for(const type of ['moves','aim']){
    const path=dir+hero+'-'+type+'.png';
    const pic=await load(path);key(pic);
    pic.ctx.putImageData(pic.pixels,0,0);
    const moves=type==='moves',cols=moves?4:2;
    const source=Array.from({length:4*cols},(_,i)=>{
      const cell=region({x:i%cols,y:Math.floor(i/cols),w:1,h:1},pic.w/cols,pic.h/4);
      const s=bounds(pic,cell,8);
      if(s.w>=cell.w*.97 || s.h>=cell.h*.99)console.warn('Check gutter',path,i,s);
      return s;
    });
    for(const [i,s] of source.entries()){
      const id=hero+(moves?'move'+i:gear[i>>1]+(i%2?'low':'high'));
      const n=h*24+i+(moves?0:16);
      const scale=moves?66/source[7].h:67/s.h;
      const w=Math.round(s.w*scale),height=Math.round(s.h*scale);
      if(w>94||height>94)throw Error('Overflow '+id);
      const f={x:n%8*96+1,y:Math.floor(n/8)*96+1,w,h:height,ax:Math.round(w/2),ay:height};
      fit(pic,s,sheet,f);frames[id]=f;
      ctx.drawImage(pic.cv,s.x,s.y,s.w,s.h,f.x*2,f.y*2,w*2,height*2);
      if(!moves){
        const belt=bounds(sheet,{...f,y:f.y+f.h-10,h:10});
        const tip=bounds(sheet,{...f,x:f.x+f.w-3,w:3});
        f.ax=Math.round(belt.x-f.x+belt.w/2);
        f.tx=f.w-1;f.ty=Math.round(tip.y-f.y+tip.h/2);
      }
    }
  }
  save(sheet,'assets/actions.png');
  fs.writeFileSync('assets/actions.json',JSON.stringify({frames})+'\n');
  const map=dir+'actions-normal.png',ref=dir+'actions-guide.png';
  fs.writeFileSync(ref,normalGuide.cv.toBuffer('image/png'));
  if(make && !fs.existsSync(map))await generate(map,'Convert the entire supplied pixel art sprite atlas to a tangent space normal map. EXACT silhouettes and spacing. No labels or resizing. OpenGL, right red, up green, viewer blue. Rounded volumes lavender, strong fabric folds. Background solid black. Preserve all 96 figures including the lower row.',[ref],{aspect:'2:3',size:'2K'});
  if(fs.existsSync(map)){
    const src=await load(map),out=blank(sheet.w,sheet.h);
    key(src,true);
    fit(src,{x:0,y:0,w:src.w,h:src.h},out,{x:0,y:0,w:out.w,h:out.h},sheet);
    for(let i=0;i<sheet.pixels.data.length;i+=4){
      if(sheet.pixels.data[i+3] && !out.pixels.data[i+3])out.pixels.data.set([128,128,255,255],i);
    }
    save(out,'assets/actions_n.png');
  }
}
