/** An opening parachute and a short pendulum swing. Distances are in the
 * same board coordinates as a figure, before zoom. */
type Ctx = CanvasRenderingContext2D;
const {sin,cos,PI} = Math;
const unit = (n:number) => Math.max(0,Math.min(1,n));
const ramp = (t:number,a:number,b:number) => unit((t-a)/(b-a));
const smooth = (x:number) => x*x*(3-2*x);

export function arrivalPose(t: number, distance: number, direction = 1) {
  const u = ramp(t,0,.72), s = ramp(t,.72,.97);
  // Air drag progressively slows the descent. The payload swings through
  // the suspension point before settling over the exact stop.
  const envelope = 1 - smooth(u);
  const swing = direction * Math.sin(7.94*u - 1.47) * envelope;
  const speed = 1-u;
  const bounce = s < 1 ? 4.7 * sin(PI*s)**2 * (1-s) : 0;
  const lift = distance * speed * (.66 + .34*speed) + bounce;
  const drift = direction * 24 * envelope + swing * 18;
  const fold = smooth(ramp(t,.714,.941));
  return {
    lift, drift, tilt:-swing*.146,
    crown: drift-swing*21 + direction*fold*19,
    rope: 89 + 3.1*cos(7.94*u)*envelope - 20*fold,
    span: 49*(.78+.22*smooth(ramp(t,0,.22)))*(1-fold*.93),
    fold, contact: smooth(ramp(t,.648,.739)),
  };
}

function glow(ctx:Ctx, x:number, y:number, r:number, ink:string) {
  ctx.beginPath();ctx.moveTo(x,y-r);
  for (let i=0;i<4;i++) {
    const a=PI*i/2;
    ctx.quadraticCurveTo(x+(cos(a)+sin(a))*r*.15,y+(sin(a)-cos(a))*r*.15,x+cos(a)*r,y+sin(a)*r);
  }
  ctx.closePath();ctx.fillStyle=ink;ctx.fill();
}

/** Seven scalloped silk panels. The ends of the guy lines are the actual
 * rim positions on the changing, tilted ellipse of the parachute. */
function parachute(ctx:Ctx, p: ReturnType<typeof arrivalPose>, color:number, riding:boolean) {
  if (p.fold>=1) return;
  const {span:r,crown:x,tilt,lift,fold}=p, y=-p.rope-lift;
  const topX=x+tilt*r*.85, topY=y-34*(1-.52*fold);
  const pts=Array.from({length:8},(_,i)=>{
    const a=i*PI/7, u=-r*cos(a);
    return {x:x+u,y:y+sin(a)*r*.173-u*tilt*.66};
  });
  ctx.save();
  ctx.globalAlpha*=1-smooth(ramp(fold,.23,1));
  ctx.lineJoin=ctx.lineCap='round';
  const seam=(dark:boolean)=>{
    for(const i of [0,1,2,5,6,7]) {
      const start=pts[i],side=i<4?-1:1;
      const endX=p.drift+side*(riding?16.7:9.7);
      const endY=-lift-(riding?17:24);
      ctx.beginPath();ctx.moveTo(start.x,start.y);
      ctx.quadraticCurveTo((start.x+endX)/2+side*fold*13,(start.y+endY)/2+fold*16,endX,endY);
      ctx.lineWidth=dark?1.27:.56;
      ctx.strokeStyle=dark?'#543339b0':'#fff6cd';
      ctx.stroke();
    }
  };
  seam(true);seam(false);
  const tint='#'+color.toString(16).padStart(6,'0');
  const pale=ctx.createLinearGradient(x,topY,x,y+8);
  pale.addColorStop(0,'#fffcee');pale.addColorStop(.55,'#fff3c7');pale.addColorStop(1,'#e4b777');
  const silk=ctx.createLinearGradient(x,topY,x,y+8);
  silk.addColorStop(0,'#ffe5b5');silk.addColorStop(.31,tint);silk.addColorStop(.97,tint);
  const shade=ctx.createLinearGradient(x-r*.21,topY,x+r*.14,y+9);
  shade.addColorStop(0,'#ffffe628');shade.addColorStop(.46,'#fffacf14');
  shade.addColorStop(1,'#46142a6b');
  const outline=(a:typeof pts[number],b:typeof pts[number])=>{
    ctx.beginPath();ctx.moveTo(topX,topY);
    ctx.bezierCurveTo(a.x,topY,a.x,a.y-14,a.x,a.y);
    ctx.quadraticCurveTo((a.x+b.x)*.5,(a.y+b.y)*.5-8.9*(1-fold),b.x,b.y);
    ctx.bezierCurveTo(b.x,b.y-14,b.x,topY,topX,topY);
    ctx.closePath();
  };
  for(let i=0;i<7;i++){
    const a=pts[i],b=pts[i+1];
    outline(a,b);ctx.fillStyle=i%2?silk:pale;ctx.fill();
    ctx.fillStyle=shade;ctx.fill();
    ctx.strokeStyle='#703830c2';ctx.lineWidth=.72;ctx.stroke();
    ctx.beginPath();ctx.moveTo(a.x,a.y);
    ctx.quadraticCurveTo((a.x+b.x)*.5,(a.y+b.y)*.5-8.9*(1-fold),b.x,b.y);
    ctx.strokeStyle='#754026';ctx.lineWidth=1.85;ctx.stroke();
    ctx.strokeStyle='#ffca60';ctx.lineWidth=.82;ctx.stroke();
    ctx.beginPath();ctx.moveTo(topX,topY+.92);
    ctx.bezierCurveTo(a.x+.8,topY+.5,a.x+.8,a.y-13,a.x+.8,a.y-3.2);
    ctx.strokeStyle='#fff9d496';ctx.lineWidth=.64;ctx.stroke();
  }
  ctx.beginPath();ctx.ellipse(topX,topY,4.24,2.44,-tilt,0,2*PI);ctx.fillStyle='#ffbb31';ctx.fill();
  ctx.lineWidth=.86;ctx.strokeStyle='#713330';ctx.stroke();
  glow(ctx,(topX+x)/2,y-9,r*.133,'#fffae5');
  ctx.restore();
}

export function drawArrival(ctx:Ctx, progress:number, above:number, character:number, color:number, riding:boolean,
                            figure:(contact:boolean)=>void) {
  const p=arrivalPose(progress, Math.max(82,above+8), character%2?1:-1);
  if(p.contact<1) {
    ctx.save();
    ctx.translate(p.drift*.55,1);
    ctx.scale(1 + p.lift*.002,.62+p.lift*.0012);
    const w=riding?32:22;
    const s=ctx.createRadialGradient(0,0,w*.19,0,0,w);
    s.addColorStop(0,'#361c34a1');s.addColorStop(1,'#35203700');
    ctx.globalAlpha*=(1-p.contact)/ (1+.014*p.lift);
    ctx.fillStyle=s;ctx.fillRect(-w,-w,2*w,2*w);ctx.restore();
  }
  parachute(ctx,p,color,riding);
  ctx.save();ctx.translate(p.drift,-p.lift);ctx.rotate(p.tilt);
  figure(p.contact>.5);ctx.restore();
  const dust=ramp(progress,.708,.972);
  if(dust>0&&dust<1) {
    ctx.save();ctx.globalAlpha*=sin(PI*dust);
    for(let i=0;i<12;i++) {
      const a=2*PI*i/12,r=(riding?19:12)+dust*19;
      const x=cos(a)*r,y=sin(a)*r*.48-dust*(6+i%4);
      ctx.fillStyle='#fff0c5bb';ctx.beginPath();ctx.arc(x,y,3.47-1.94*dust,0,PI*2);ctx.fill();
      if(i%3===0)glow(ctx,x*1.06,y-4.2,3.67,'#fff8af');
    }
    ctx.restore();
  }
}
