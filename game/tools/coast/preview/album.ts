/** Standalone atlas proof. The clips use the board renderers with a local
 * 60 Hz clock so a backward seek can reconstruct the same turn and gait. */
import { Pawns } from '../../../src/ui/coast/pawns';
import { paintDice, paintGrip } from '../../../src/ui/coast/dice';
import { paintEstate } from '../../../src/ui/coast/estate';
import { Places, paintPlace } from '../../../src/ui/coast/places';
import { type Vehicle, figurine } from '../../../src/ui/coast/figures';
import { S, K, eventPose, walkFrames } from '../../../src/ui/coast/motion';
import { waitForImages } from './images';

const names = ['约翰乔','沙隆巴斯','忍太郎','钱夫人','阿土伯','莎拉公主','宫本宝藏','糖糖','乌咪','孙小美','小丹尼','金贝贝'];
const colors = [0x946126,0xbdc3c6,0x41323b,0xc626c3,0xc5b830,0xed9d9d,0x00f038,0xffffa0,0xe77c08,0xcc1a20,0x2017fe,0x0ebdbd];
const modes = ['步行','机车','汽车','快艇','投骰','盖房','空降','状态','工程车'];
const options = [['普通','梦游'],[],[],[],['单骰','双骰','三骰'],['住宅','旅馆'],['步行','机车','汽车'],['受伤','住院','坐牢'],['行驶','投骰','拆房']];
const rates = [.25,.5,1];
const lengths = [324,324,324,324,136,288,162,240,324];
const byId = <T extends HTMLElement = HTMLElement>(id:string) => document.getElementById(id) as T;
const stage = byId<HTMLCanvasElement>('stage');
const ctx = stage.getContext('2d')!;
const scratch = document.createElement('canvas');
scratch.width = scratch.height = 1;
const off = scratch.getContext('2d')!;
const seek = byId<HTMLInputElement>('seek');
const notice = byId('notice');
const atlas = byId<HTMLDialogElement>('atlas');
const pawns = new Pawns(1,true);
const places = new Places();
const clamp = (n:number)=>Math.max(0,Math.min(1,n));
const frameMs = 1000/60;
const inspectThrow=location.hash==='#baby-throw', inspectStay=location.hash==='#events', inspectLoader=location.hash==='#loader';
let person=inspectThrow||inspectStay?11:9, mode=inspectThrow?4:inspectStay?7:inspectLoader?8:0, variant=0, turn=inspectThrow?1:0, rate=2, request=0;
let frame=0, last=-1, distance=0, left=0, down=0;
let ready=false, playing=!matchMedia('(prefers-reduced-motion: reduce)').matches;
let raf=0, stamp=0, elapsed=0;

function setChoice(id:string,n:number){
  Array.from(byId(id).children).forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===n)));
}
function buttons(id:string,labels:string[],click:(n:number)=>void){
  byId(id).replaceChildren(...labels.map((label,i)=>{
    const btn=document.createElement('button');
    btn.type='button';btn.textContent=label;
    if(id==='cast'){
      const img=new Image();
      img.src=figurine('portrait',i)!;img.alt='';img.draggable=false;
      btn.prepend(img);
    }
    btn.onclick=()=>click(i);
    return btn;
  }));
}

function vehicle():Vehicle{
  return (mode<4 ? mode : mode===8 ? 4 : (mode===4 || mode===6) ? variant : 0) as Vehicle;
}

// The moving grid is a contact reference. Its spacing and vertical projection
// use the same units as the actor, even during a turn or after scrubbing.
function floor(boat:boolean, x:number,y:number,z:number){
  const sky=ctx.createLinearGradient(0,0,0,400);
  sky.addColorStop(0,boat?'#9be7fc':'#9cdeef');
  sky.addColorStop(.59,boat?'#50d4df':'#fcf3cd');
  sky.addColorStop(1,boat?'#26b8cd':'#f3d193');
  ctx.fillStyle=sky;ctx.fillRect(0,0,640,400);
  ctx.save();
  ctx.fillStyle='#ffffffa4';
  for(const [x,y,s] of [[13,125,1.3],[557,94,.94],[469,160,.52],[160,96,.5]]){
    ctx.save();ctx.translate(x,y);ctx.scale(s,s);
    ctx.beginPath();ctx.moveTo(-30,3);ctx.quadraticCurveTo(-36,-14,-13,-13);
    ctx.bezierCurveTo(-13,-42,26,-49,30,-17);ctx.quadraticCurveTo(63,-30,60,-7);
    ctx.quadraticCurveTo(76,-16,85,3);ctx.closePath();ctx.fill();ctx.restore();
  }
  ctx.beginPath();ctx.ellipse(320,309,432,139,0,0,Math.PI*2);ctx.clip();
  ctx.fillStyle=boat?'#18c4da':'#ffe9b8';ctx.fillRect(0,100,640,300);
  ctx.save();ctx.translate(x-left*z,y-down*z);ctx.scale(z,K*z);
  for(let i=-6;i<=6;i++){
    for(let j=-5;j<=5;j++){
      const dx=(Math.floor(left/38)+i)*38, dy=(Math.floor(down/(38*K))+j)*38;
      if(boat){
        ctx.strokeStyle='#abfcffac';ctx.lineWidth=.96;
        ctx.beginPath();ctx.moveTo(dx-5,dy);
        ctx.quadraticCurveTo(dx-3,dy+2,dx,dy);ctx.quadraticCurveTo(dx+3,dy+2,dx+5,dy);ctx.stroke();
      } else {
        ctx.fillStyle=((dx+dy)/38)%2?'#fbd999':'#ffebb4';ctx.fillRect(dx,dy,38,38);
        ctx.strokeStyle='#fff0c8';ctx.lineWidth=.56;ctx.strokeRect(dx,dy,38,38);
      }
    }
  }
  ctx.restore();
  const fade=ctx.createLinearGradient(0,138,0,276);
  fade.addColorStop(0,boat?'#6ee1ee':'#f7f3d5');fade.addColorStop(1,boat?'#6ee1ee00':'#f7f3d500');
  ctx.fillStyle=fade;ctx.fillRect(0,138,640,140);ctx.restore();
}

function show(n:number,visible:boolean){
  const c=visible?ctx:off;
  const now=n*frameMs, kind=vehicle(), color=colors[person];
  const loader=mode===8, moving=mode<4 || (loader&&variant===0), build=mode===5;
  const rolling=mode===4 || (loader&&variant===1), release=now-745;
  const walk=moving?Math.max(0,Math.min(4600,now-280)):0;
  const dir=(turn+(moving?[0,1,2,1,0,7,6,7,0][Math.min(8,Math.floor(walk/520))]:0))%8;
  const step=moving?Math.max(0,walk-Math.max(0,now-frameMs-280))*[8,12,16,16,12][kind]/60:0;
  const theta=(dir+.5)*Math.PI/4;
  distance+=step;
  left+=step*S*Math.sin(theta);down+=step*K*S*Math.cos(theta);
  const zoom=build?2.53:mode===6?2.34:rolling?2.83:3.48;
  const at={x:build?454:320,y:build?301:rolling?220:mode===6?334:288};
  if(visible)floor(kind===3,at.x,at.y,zoom);
  if(visible&&build){
    const level=Math.min(3,1+Math.floor(now/1560));
    const progress=clamp((now-(level-1)*1560-125)/1250);
    const face=(turn+1)%8;
    if(variant){
      const pic=places.frame('facility',10+level,face)!;
      const previous=level>1?places.frame('facility',9+level,face):undefined;
      paintPlace(c,pic,'facility',228,302,2.32,
        {owner:1,color,progress,previous,parts:places.parts(1,level,face)});
    } else {
      paintEstate(c,{id:1,frame:face,owner:1,level,chain:false,mapId:0,color},236,313,2.55,progress);
    }
  }
  const toss=!rolling||release< -475||release>=158.4?undefined:
    release<0?1+release/475:1+release/316.8;
  const landing=mode===6&&now<2120?{progress:now/2120,color}:undefined;
  // Same 60 ms board tick as the game's default. The grid interpolates
  // between ticks but the actor changes its pose only on a tick boundary.
  const sleepwalking=mode===0 && variant===1;
  const frames=walkFrames(person,sleepwalking);
  const gait=mode===0 && now>=280 && walk<4600 ? {frame:Math.floor(walk/60)%frames,frames} : undefined;
  const event=mode===7?eventPose(18+variant):undefined;
  const tick=Math.floor((now-550)/60);
  const demolition=loader&&variant===2&&tick>=0&&tick<6?{frame:tick,frames:6}:undefined;
  pawns.draw(c,0,{now,x:distance,y:0,dir,rot:0,vehicle:kind,character:person,pace:1,toss,walk:gait,sleepwalking,event,demolition},at,zoom,landing);
  if(visible&&rolling){
    const values=loader?[5]:[[5],[1,4],[4,2,5]][variant];
    if(release>=0)paintDice(c,values,at,640,400,zoom,release,720,false,pawns.hand(0),variant+1);
    else if(toss!==undefined)paintGrip(c,values,at,640,400,zoom,toss,beat=>pawns.hand(0,beat),variant+1);
  }
}

function display(n:number){
  frame=n;seek.value=String(n);
  byId('time').textContent=(n*frameMs/1000).toFixed(2)+' s · '+String(n+1).padStart(3,'0')+' 帧';
  if(!ready)return;
  if(n<=last)last=-1;
  if(last<0&&n===0)show(1,false);
  if(last<0)distance=left=down=0;
  // No game state or random rolls are needed. Warm the tracked gait on a
  // one-pixel scratch canvas only when the user skips ahead or steps back.
  for(let k=last+1;k<n;k++)show(k,false);
  show(n,true);last=n;
}

function animate(now:number){
  raf=0;
  if(!ready||!playing||atlas.open||document.hidden)return;
  if(stamp)elapsed+=Math.min(90,now-stamp)*rates[rate];
  stamp=now;
  const steps=Math.floor(elapsed/frameMs);
  if(steps){
    elapsed-=steps*frameMs;
    display((frame+steps)%lengths[mode]);
  }
  raf=requestAnimationFrame(animate);
}
function play(run:boolean){
  playing=run;
  const label=run?'暂停':'播放';
  byId('toggle').setAttribute('aria-label',label);byId('toggle').title=label;
  byId('play-icon').setAttribute('d',run?'M5 4h5v16H5zm9 0h5v16h-5Z':'M5 3v18l16-9Z');
  stamp=elapsed=0;
  if(raf)cancelAnimationFrame(raf);
  if(ready&&run)raf=requestAnimationFrame(animate);
}
function skip(delta:number){
  play(false);
  display((frame+delta+lengths[mode])%lengths[mode]);
}
function rotate(delta:number){
  turn=(turn+delta+8)%8;
  last=-1;display(frame);
}
async function load(reset:boolean){
  const id=++request;
  lengths[8]=variant===0?324:variant===1?136:96;
  if(reset){last=-1;frame=playing?0:mode===6?95:42}
  seek.max=String(lengths[mode]-1);
  byId('label').textContent=names[person];
  for(const [name,n] of [['action',mode],['cast',person],['option',variant],['rate',rate]] as const)setChoice(name,n);
  ready=false;
  notice.hidden=true;
  const timer=setTimeout(()=>{
    if(id===request){notice.textContent='载入中…';notice.hidden=false}
  },280);
  const kind=vehicle(),hotel=mode===5&&variant===1;
  await Promise.all([pawns.prepare(0,person,kind),kind===3?pawns.prepareWater():null]);
  if(hotel){
    const levels=[1,2,3];
    levels.forEach(l=>places.parts(1,l,0));
    await Promise.all(levels.map(l=>places.preload('facility',10+l)));
    await waitForImages();
  }
  clearTimeout(timer);
  if(id!==request)return;
  if(!pawns.loaded(0,kind)||hotel&&[1,2,3].some(l=>!places.frame('facility',10+l,0)||!places.parts(1,l,0))){
    notice.textContent='未读到图集，请完整解压素材包后打开。';notice.hidden=false;return;
  }
  ready=true;last=-1;notice.hidden=true;
  display(frame);play(playing);
}
function select(n:number){
  mode=n;variant=0;
  buttons('option',options[n],i=>{variant=i;void load(true)});
  void load(true);
}

buttons('cast',names,n=>{person=n;void load(false)});
buttons('action',modes,select);
buttons('rate',rates.map(r=>r+'×'),n=>{rate=n;setChoice('rate',rate)});
byId('toggle').onclick=()=>play(!playing);
byId('left').onclick=()=>rotate(-1);byId('right').onclick=()=>rotate(1);
byId('back').onclick=()=>skip(-1);byId('next').onclick=()=>skip(1);
seek.oninput=()=>{play(false);display(seek.valueAsNumber)};
document.addEventListener('visibilitychange',()=>play(playing));
document.addEventListener('keydown',e=>{
  if(atlas.open||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();skip(e.key==='ArrowLeft'?-1:1)}
  if(e.code==='Space'&&!e.repeat){
    e.preventDefault();play(!playing);
  }
});

for(const [id,title] of ['台湾','中国大陆','日本','美国'].entries()){
  const btn=document.createElement('button'),plate=new Image();
  const model=document.createElement('span'),label=document.createElement('b');
  plate.className='plate';plate.src='./game/src/ui/coast/terrain/isle-'+id+'-preview.webp';
  plate.alt='';plate.loading='lazy';
  model.className='model';
  model.style.backgroundImage='url("./game/src/ui/coast/places/view-'+[246,203,238,150][id]+'.webp")';
  label.textContent=title;btn.append(plate,model,label);byId('maps').append(btn);
  btn.onclick=()=>{
    byId('mapname').textContent=title;
    const map=byId<HTMLImageElement>('landscape');
    map.alt=title+'地表原画';map.src=plate.src;
    byId<HTMLAnchorElement>('original').href=plate.src;
    atlas.showModal();
  };
}
byId('close').onclick=()=>atlas.close();
atlas.onclose=()=>play(playing);
ctx.scale(2,2);
select(mode);
