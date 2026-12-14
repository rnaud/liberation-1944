import {G,W,H} from './world.js?v=22';
import {S,IMG,ui} from './assets.js?v=22';
import {drawTextC,drawText} from './font.js?v=22';
const ink='#151120',paper='#ffedc5',gold='#ffca58',blue='#93cfff';
const briefs=[
 ['MONTMARTRE','Cut through the market.','Board the runaway tram.','Brake when the bell rings.'],
 ['LE METRO','Cross the station by rail.','Drop inside the open cars.','Watch the opposite track.'],
 ['LA SEINE','Get to the far bank.','Take the launch or barges.','Jump as the bridge falls.'],
 ['BELLEVILLE','Follow the rooftops.','Bounce on the laundry.','Aim for the airship fan.'],
 ['LA GARE','Outrun the express.','Ride the parallel trains.','Reverse at the double bell.'],
 ['LES CATACOMBES','Follow the lamps.','Stay above the flood.','Hit the pump as it vents.'],
 ['TOUR EIFFEL','Climb the tower.','Cross between the lifts.','Jump the shock waves.']
];
const label=(str,x,y,col=paper,size=1)=>drawTextC(G.ctx,str,x,y,col,size);
function box(x,y,w,h,col){
  G.ctx.fillStyle=col;G.ctx.fillRect(x,y,w,h);
}
export function portrait(actor,x,y,size=1,flip=false){
  const c=G.ctx,f=S.faces.f[actor];
  c.save();c.translate(x,y);if(flip)c.scale(-1,1);
  c.drawImage(S.faces.img,f.x,f.y,f.w,f.h,Math.round(-39*size),0,Math.round(78*size),Math.round(76*size));c.restore();
}
export function badge(actor,id,action){
  const x=id?426:54,color=id?'#ff9381':blue;
  box(x-37,95,74,74,ink);box(x-35,97,70,2,color);
  portrait(actor,x,100,.69,!!id);
  box(x-35,151,70,16,id?'#6d2732':'#24436e');
  label(action+'  '+actor,x,155, '#fff');
}
function film(x,y,w,h){
  box(x,y,w,h,ink);
  for(let i=x+4;i<x+w-6;i+=12){
    box(i,y+4,6,3,'#655143');box(i,y+h-7,6,3,'#655143');
  }
}
// Miniature previews run on a presentation clock and never touch the run,
// save data, player inputs or the random numbers used in a real mission.
export function attract(t){
  const c=G.ctx;
  const i=Math.floor(t/300)%7,age=t%300;
  c.drawImage(IMG.plan,0,0,W,H);
  film(16,7,448,164);
  ui('encore','postcards'+i,26,26,1.02);
  label('LIBERATION   /   1944',342,32,gold);
  label(briefs[i][0],342,52,'#fff',2);
  const jump=age%126;
  const y=jump<46?Math.round(32*4*jump*(46-jump)/46**2):0;
  const x=264+(age%160);
  box(244,131,192,3,'#7c5942');
  const key=y?'lucienair'+Math.min(8,Math.floor(jump/5)):'lucienrun'+(Math.floor(age/2)%16);
  const sheet=S.cast.f[key]?'cast':'stride';
  const f=S[sheet].f[key];
  ui(sheet,key,x-Math.round(f.ax*.75),131-Math.round(f.ay*.75)-y,.75);
  label('PRESS START',341,143,age%55<43?gold:paper);
}
export function briefing(){
  const c=G.ctx,i=G.mi;
  c.drawImage(IMG.plan,0,0,W,H);
  box(0,0,W,H,'rgba(16,13,22,.57)');
  const [name,...lines]=briefs[i];
  film(18,20,444,226);
  label('RESISTANCE     /     PARIS     /     AOUT 1944',240,39,gold);
  box(34,63,206,132,paper);ui('encore','postcards'+i,38,67);
  drawText(c,'MISSION  0'+(i+1)+'  /  07',260,70,blue);
  drawText(c,name,260,91,'#fff',2);
  box(260,114,177,1,'#996844');
  lines.forEach((line,j)=>drawText(c,line,260,127+17*j,paper));
  G.players.forEach((p,j)=>portrait(p.alt||p.ch,281+j*43,187,.52));
  label('FIRE TO START',389,204,gold);
  label('0'+(i+1)+'    /    '+G.stage.total+' OTAGES',137,212,blue);
}
export function credits(t){
  if(t<375)return;
  const lines=[['LIBERATION','PARIS 1944'],['LA RESISTANCE','LUCIEN    JOSETTE    MARCEL    CAMILLE'],
    ['LES PARISIENS',G.stats.rescued+' RESCUED    /    '+G.stats.kills+' KO'],
    ['PIXEL ART','NANO BANANA 3'],['MUSIC AND VOICES','LYRIA    /    GEMINI'],
    ['MERCI','VIVE PARIS !']];
  const age=(t-375)%810,i=Math.floor(age/135);
  film(62,49,356,99);
  const y=G.reduced?0:Math.max(0,10-Math.floor((age%135)/2));
  label(lines[i][0],240,75+y,gold,2);
  label(lines[i][1],240,102+y);
  label('FIRE TO RETURN',240,124,blue);
}
