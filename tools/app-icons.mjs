// Pack the existing Nano Banana portrait on an opaque tile. Leave room
// around the beret when Android applies a circular launcher mask.
import {createCanvas,loadImage} from '@napi-rs/canvas';
import {writeFileSync} from 'node:fs';
const portrait=await loadImage('assets/icon.png');
for(const [name,size,scale] of [['apple-touch-icon',180,.95],['app-192',192,.95],['app-512',512,.95],['app-maskable',512,.72]]){
  const canvas=createCanvas(size,size),ctx=canvas.getContext('2d');
  ctx.fillStyle='#201525';
  ctx.fillRect(0,0,size,size);
  ctx.imageSmoothingEnabled=false;
  const side=Math.round(size*scale);
  ctx.drawImage(portrait,Math.round((size-side)/2),size-side+Math.round(size*.02),side,side);
  writeFileSync('assets/'+name+'.png',canvas.toBuffer('image/png'));
}
