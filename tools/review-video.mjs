// Export the browser captures. Requires FFmpeg on PATH or FFMPEG set.
import {createCanvas,loadImage} from '@napi-rs/canvas';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {existsSync} from 'node:fs';
const output=process.argv[2]||'review/watch.mp4';
const ff=spawn(process.env.FFMPEG||'ffmpeg',['-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba','-s','480x270','-r','20','-i','-',
  '-vf','scale=960:540:flags=neighbor','-vcodec','libx264','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',output],{stdio:['pipe','inherit','inherit']});
const c=createCanvas(480,270),ctx=c.getContext('2d');
const repeat=process.argv.includes('--slow')?4:1;
for(let i=1;i<=7;i++){
  for(const section of ['start','ride','car','street','door','post','finish']){
    const file='review/'+i+'-'+section+'.webp';
    if(!existsSync(file))continue;
    const sheet=await loadImage(file);
    for(let j=0;j<30;j++){
      ctx.drawImage(sheet,(j%6)*480,Math.floor(j/6)*270,480,270,0,0,480,270);
      const frame=Buffer.from(ctx.getImageData(0,0,480,270).data.buffer);
      for(let n=0;n<repeat;n++)if(!ff.stdin.write(frame))await once(ff.stdin,'drain');
    }
  }
}
ff.stdin.end();
const [code]=await once(ff,'close');
if(code)throw Error('Video encoding failed');
console.log('Saved',output);
