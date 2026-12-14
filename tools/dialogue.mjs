// Match the existing French voice library, keeping the PCM masters private.
import {spawnSync} from 'node:child_process';
import {existsSync,readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {homedir} from 'node:os';
const lines={
  marcel:['Charon','Marcel, toujours prêt !'],
  camille:['Kore','Camille, en route !'],
  tram:['Puck','Le tram ! Il a perdu ses freins !'],
  boat:['Kore','Vite, prenez le canot !'],
  flood:['Charon',"L’eau monte ! Vite, sur les pontons !"],
  tower:['Kore','Tout en haut ! Pour Paris !'],
  revive:['Puck','Debout, camarade !'],
  roof:['Kore','Attention, le toit va céder !'],
};
mkdirSync('art/audio',{recursive:true});
for(const [name,[voice,line]] of Object.entries(lines)){
  const base='art/audio/v_'+name;
  if(!existsSync(base+'.pcm') && process.argv.includes('--generate')){
    const env=readFileSync(homedir()+'/projects/.env','utf8');
    const key=env.match(/^GEMINI_API_KEY=(.*)$/m)?.[1].trim().replace(/^["']|["']$/g,'');
    if(!key)throw Error('Missing Gemini configuration');
    const r=spawnSync(process.execPath,['tools/sound.mjs','voice',base,'In lively native Parisian French, one short urgent arcade voice cue, say only: '+line,voice],
      {env:{PATH:process.env.PATH,GEMINI_API_KEY:key},timeout:90000});
    if(r.status)throw Error('Voice request failed for '+name);
  }
  const raw=readFileSync(base+'.pcm');
  const pcm=new Int16Array(raw.buffer,raw.byteOffset,raw.length/2);
  let peak=1;
  for(const n of pcm)peak=Math.max(peak,Math.abs(n));
  const test=n=>Math.abs(n)>peak*.009;
  const start=Math.max(0,pcm.findIndex(test)-480);
  const end=Math.min(pcm.length,pcm.findLastIndex(test)+1600);
  if(peak<120 || end-start<7200 || end-start>120000)throw Error('Check voice length '+name);
  const data=Buffer.alloc(44+2*(end-start));
  data.write('RIFF');data.writeUInt32LE(data.length-8,4);data.write('WAVEfmt ',8);
  data.writeUInt32LE(16,16);data.writeUInt16LE(1,20);data.writeUInt16LE(1,22);
  data.writeUInt32LE(24000,24);data.writeUInt32LE(48000,28);data.writeUInt16LE(2,32);
  data.writeUInt16LE(16,34);data.write('data',36);data.writeUInt32LE(data.length-44,40);
  for(let i=start;i<end;i++)data.writeInt16LE(Math.round(pcm[i]*28000/peak),44+2*(i-start));
  writeFileSync('assets/audio/v_'+name+'.wav',data);
  console.log(name,((end-start)/24000).toFixed(2)+'s');
}
