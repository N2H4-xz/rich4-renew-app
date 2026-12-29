/**
 * Harbour ground plates. Run with @napi-rs/canvas available in Node.
 * Everything is drawn here from curves, noise and the game's lot centres.
 * No input textures. Playable stops remain in board coordinates. The
 * foreground (roads, flags, buildings) is drawn live in the game's camera.
 */
const {createCanvas}=require('@napi-rs/canvas');
const {resolve}=require('node:path');
const {readFileSync, mkdirSync, writeFileSync}=require('node:fs');
const base=resolve(__dirname,'../..'), out=resolve(base,'src/ui/coast/terrain');
const W=2304, N=W/2, SCALE=2.25, T=576, U=T*SCALE;
const {round,floor,max,min,sin,cos,PI,sqrt}=Math, TAU=PI*2;
const clamp=v=>max(0,min(1,v));
const smooth=t=>t*t*(3-2*t);
const step=(a,b,v)=>smooth(clamp((v-a)/(b-a)));
const lerp=(a,b,x)=>a+(b-a)*x;
// Map coordinates on a 384-unit drawing grid. The far sides of the mainland
// extend past the board, while ferries lead to small, separate islands.
const shores=[
  [
    [203,19,233,6,247,7,254,15,275,15,294,28,288,39,299,54,295,78,282,108,
     276,135,266,165,263,183,251,213,251,248,239,267,217,279,218,297,202,317,
     199,347,189,372,180,372,168,351,158,355,146,339,145,311,127,294,119,279,
     97,264,97,245,94,225,103,198,103,183,114,161,129,147,131,129,148,109,
     151,85,163,66,171,47,188,33],
    [39,163,48,159,59,150,68,157,81,164,68,175,61,188,47,183,41,173,55,171],
    [293,317,302,307,311,309,311,320,302,331,284,332,285,324],
    [305,342,319,335,321,342,314,346],
    [210,351,215,347,219,355,216,359],
    [26,251,36,244,41,249,30,256]
  ],
  [
    [-60,-60,437,-60,430,84,395,101,375,83,356,106,331,136,366,128,387,143,
     352,165,373,177,367,191,377,209,371,224,380,244,365,253,367,275,353,286,
     344,321,315,329,314,339,295,334,268,351,251,345,231,359,211,343,207,377,
     166,430,-60,430],
    [365,285,373,279,374,305,363,316,357,309],
    [254,362,274,354,275,362,258,373]
  ],
  [
    [18,307,34,281,32,259,47,245,74,236,111,221,143,228,155,218,177,218,
     198,194,231,167,242,150,254,148,253,130,252,99,259,76,274,59,294,55,
     287,33,313,13,351,4,365,23,389,30,369,58,349,63,337,56,352,95,
     353,119,364,137,357,160,364,178,347,210,341,232,320,248,308,270,
     291,286,267,307,259,294,261,285,238,301,210,300,202,317,174,315,148,309,
     136,317,166,327,159,344,182,351,187,371,173,382,156,379,148,369,129,374,106,357,112,324,90,308,69,306,55,310,
     47,337,47,358,28,368,20,341,4,335],
    [204,323,217,317,230,323,216,330],
    [236,122,247,113,244,136,232,141],
    [71,369,92,356,89,377,76,383],
    [-27,351,7,365,14,412,-27,412]
  ],
  [
    [8,107,53,109,115,114,159,113,187,112,218,124,232,146,258,126,273,128,
     286,122,307,99,324,96,336,73,360,80,371,113,358,145,340,175,324,194,
     321,223,303,231,307,259,296,282,309,312,292,323,275,277,253,301,235,314,221,284,
     196,298,181,317,162,325,139,314,141,281,131,297,95,276,53,285,32,272,
     29,248,8,222,-4,215,-7,179,4,149],
    [321,259,330,241,334,257,321,263],
    [323,323,336,313,338,320,330,328],
    [72,336,89,339,112,353,101,355,78,347],
    [-52,-25,410,-30,416,51,385,55,343,92,308,118,298,142,259,157,247,135,
     236,136,228,146,224,116,189,133,82,124,19,129,-43,120]
  ]
];
const zones=[
  // x, y, radius X/Y, province. The same colour appears in islands of
  // meadow, with a softer second hue around their edges.
  [[183,270,23,87,1],[163,178,24,58,1],[133,234,16,25,1],
   [207,53,34,20,2],[171,320,35,63,2],[238,17,35,17,2],[231,120,38,31,1]],
  [[19,9,108,110,2],[56,346,90,88,1],[166,92,58,53,1],[266,123,38,48,2],
   [258,235,66,40,2],[345,265,47,58,1],[168,325,46,27,3],[266,61,32,21,3]],
  [[286,150,30,68,3],[229,249,53,38,3],[84,266,28,35,3],
   [306,26,48,26,4],[144,289,27,34,1],[256,214,37,22,1],[152,240,23,21,2]],
  [[60,192,41,74,2],[127,195,36,52,2],[176,199,42,40,2],[290,161,63,36,1],
   [94,280,53,24,2],[214,269,29,34,1],[184,0,229,90,4],[316,104,25,31,3]]
];

function field(ctx,nodes,edge) {
  for (const n of nodes) {
    ctx.beginPath();
    ctx.arc(n.x,n.y,edge,0,TAU);
    ctx.fill();
  }
}
function polygon(ctx,p) {
  ctx.beginPath();
  const m=p.length;
  ctx.moveTo((p[0]+p[m-2])*3,(p[1]+p[m-1])*3);
  for(let j=0;j<m;j+=2) {
    const u=p[(j+2)%m],v=p[(j+3)%m];
    ctx.quadraticCurveTo(6*p[j],6*p[j+1],3*(p[j]+u),3*(p[j+1]+v));
  }
  ctx.closePath();ctx.fill();
}

function distance(make) {
  // A signed chamfer distance to the inked coast for sand, foam, wave
  // crests and the underwater shelf. The two-pass solve runs only at bake time.
  const mask=createCanvas(N,N),ctx=mask.getContext('2d');
  ctx.scale(.5,.5);ctx.fillStyle='white';ctx.lineCap=ctx.lineJoin='round';
  make(ctx);
  const a=ctx.getImageData(0,0,N,N).data, d=new Float32Array(N*N);
  const inside=i=>a[4*i+3]>128;
  for(let y=0;y<N;y++) for(let x=0;x<N;x++) {
    const i=y*N+x, v=inside(i);
    const edge=(x&&v!==inside(i-1)) || (y&&v!==inside(i-N)) ||
      (x<N-1&&v!==inside(i+1)) || (y<N-1&&v!==inside(i+N));
    d[i]=edge?1:1200;
  }
  for(const k of [1,-1]){
    for(let y=k>0?1:N-2;y>0&&y<N-1;y+=k) for(let x=k>0?1:N-2;x>0&&x<N-1;x+=k){
      const i=y*N+x;
      d[i]=min(d[i],min(d[i-k],d[i-N*k])+2,min(d[i-N*k-1],d[i-N*k+1])+2.83);
    }
  }
  for(let i=0;i<d.length;i++) if (!inside(i)) d[i]=-d[i];
  return (x,y)=>{
    const u=min(N-2.01,max(1,x*.5-.5)),v=min(N-2.01,max(1,y*.5-.5));
    const p=floor(u),q=floor(v),j=q*N+p;
    return lerp(lerp(d[j],d[j+1],u-p),lerp(d[j+N],d[j+1+N],u-p),v-q);
  };
}
function random(seed) {
  let s=seed;
  return ()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);
}
function cloud(seed) {
  const rnd=random(seed), a=Float32Array.from({length:65536},()=>2*rnd()-1);
  return (u,v)=>{
    const x=floor(u),y=floor(v),p=smooth(u-x),q=smooth(v-y);
    const k=((y&255)<<8)+(x&255),l=((y&255)<<8)+((x+1)&255);
    return lerp(lerp(a[k],a[l],p),lerp(a[(k+256)&65535],a[(l+256)&65535],p),q);
  };
}

// The two tones in each meadow are mixed at several scales. The fields
// remain quiet at the size of a pawn, leaving contrast for pieces and dice.
const grass=[
  [[91,175,102],[181,219,107]],
  [[92,168,99],[197,222,123]],
  [[82,177,122],[177,226,138]],
  [[83,171,117],[193,220,117]]
];
const tints=[null,[[51,145,104],[124,198,115]],[[224,166,106],[255,221,140]],
  [[231,170,134],[255,221,176]],[[153,202,222],[246,253,247]]];
const seas=[
  [[34,115,189],[46,184,217],[99,220,217]],
  [[44,127,187],[56,185,214],[101,219,211]],
  [[39,113,182],[53,176,217],[122,224,226]],
  [[42,117,181],[58,178,205],[117,217,212]]
];
// APARTMENT HOTEL 11 is seeded decoration. These six candidate plots in ah11-spots.ts
// aren't in map-2.json. Reserve the whole plinth whichever ones the game draws.
const hotelPlots=[[1654,1094],[1446,1286],[246,1582],[606,1622],[622,1838],[1014,2198]]
  .map(([x,y])=>({x,y}));
function paintPlate(id,board) {
  const rnd=random(26083+id*1013),noise=cloud(782+id);
  const hotels=id===2?hotelPlots:[];
  // Offshore islands, piers, gates in the surf and decorative boats have water bases.
  const shoreBuildings=board.landscapes.filter(p=>p.name &&
    !['基隆港','台中港','高雄造船','龜山','宮島','松島','紐約','百老匯碼頭'].includes(p.name));
  const land=board.nodes.filter(n=>n.status<2147483648),wet=board.nodes.filter(n=>n.status>=2147483648);
  function network(ctx,w,water=false){
    ctx.strokeStyle='white';
    ctx.lineWidth=w;
    ctx.beginPath();
    for(const n of board.nodes) for (const k of n.adjacent) {
      if (!k || n.id>k) continue;
      const q=board.nodes[k-1];
      if (water !== (n.status>=2147483648 || q.status>=2147483648)) continue;
      ctx.moveTo(n.x,n.y);ctx.lineTo(q.x,q.y);
    }
    ctx.stroke();
  }
  const shore=distance(c=>{
    for(const p of shores[id]) polygon(c,p);
    network(c,91);
    field(c,land,44);field(c,board.lands,52);
    field(c,board.facilities,77);field(c,board.companies,51);
    field(c,hotels,84);field(c,shoreBuildings,56);
    // A ferry channel always stays open even where two headlands approach.
    c.globalCompositeOperation='destination-out';
    field(c,wet,31);
    for(const n of wet) for (const k of n.adjacent) {
      if(!k || k<n.id || board.nodes[k-1].status<2147483648) continue;
      const p=board.nodes[k-1];
      c.lineWidth=60;c.strokeStyle='white';
      c.beginPath();c.moveTo(n.x,n.y);c.lineTo(p.x,p.y);c.stroke();
    }
  });
  const clear=distance(c=>{
    network(c,53);network(c,64,true);
    field(c,board.nodes.filter(n=>n.type_aux),54);
    field(c,board.lands,32);field(c,board.facilities,62);
    field(c,board.companies,47);field(c,board.landscapes,45);
    field(c,hotels,72);
  });
  const biome=(x,y)=>{
    let high=0,winner=0;
    for(const [u,v,w,h,k] of zones[id]) {
      const a=(x/6-u)/w,b=(y/6-v)/h,r=1-a*a-b*b;
      if(r>high){high=r;winner=k;}
    }
    return high>.18 ? winner : 0;
  };
  const coast=(x,y)=>{
    const d=shore(x,y);
    if(d>70 || d< -138) return d;
    const rough=noise(x/36,y/36)*6.5+noise(x/12,y/12)*2.9+noise(x/4.8,y/4.8)*1.32;
    return d+rough;
  };
  const paper=createCanvas(W,W), b=paper.getContext('2d');
  const map=b.createImageData(W,W), pix=map.data;
  const tint=grass[id], [blue,aqua,lagoon]=seas[id];
  const baseShade=[0,0,0];
  const set=(a,b,t)=>{
    baseShade[0]=lerp(a[0],b[0],t);baseShade[1]=lerp(a[1],b[1],t);baseShade[2]=lerp(a[2],b[2],t);
  };
  const mix=(color,p)=>set(baseShade,color,p);
  const tc=(pair,val,p)=>{
    for(let k=0;k<3;k++) baseShade[k]=lerp(baseShade[k],lerp(pair[0][k],pair[1][k],val),p);
  };
  for(let y=0;y<W;y++)for(let x=0;x<W;x++){
    const i=(y*W+x)*4,d=coast(x,y),free=-clear(x,y);
    const fine=noise(x/5.2,y/5.2),broad=noise(x/183,y/183),bristle=noise((x+y*.53)/24,(y-x*.44)/9);
    const n=noise((x+9)/65,y/62)*.184+broad*.194+bristle*.053+fine*.032;
    const h=clamp(.53+n);
    if(d<0){
      // Warm, shallow bands over a darker watercolour wash.
      const ripple=noise((x+y*.37)/95,(y-x*.36)/14);
      const m=d+bristle*1.91+ripple*2.48;
      set(blue,aqua,clamp(.16+n+.54*step(-397,-68,d)+.19*step(-183,-91,m)+ripple*.034));
      mix(lagoon,.58*step(-135,-44,m)+.26*step(-91,-87,m));
      mix([180,236,212],.59*step(-56,-49,m)+.21*step(-43,-7,d));
      mix([255,255,234],step(-5.8,-2.3,m)*.86);
      mix([249,255,239],.52*step(2.7,.45,Math.abs(m+16+7*bristle))*step(-.6,.4,ripple));
    } else {
      set(tint[0],tint[1],clamp(h+noise(x/39,y/43)*.072+step(65,-18,free)*.13));
      const u=x/6+bristle*1.4+3.6*noise(y/65,x/60);
      const v=y/6+fine*.7+4.3*noise(x/82,y/86);
      for(const [cx,cy,w,hgt,z] of zones[id]){
        const dx=(u-cx)/w,dy=(v-cy)/hgt;
        const amount=step(-.27,.65,1-dx*dx-dy*dy+n*.89);
        if(amount>0) tc(tints[z],h,amount*.91);
      }
      mix([196,219,121],.29*step(14,-27,free));
      // A raised turf lip, sandy strip and dab of white foam at tide level.
      const rim=d-26-9*noise(x/53,y/53)-bristle*3.1;
      mix([71,134,77],.63*step(5,-.1,rim));
      mix([149,118,63],.78*step(.9,-1.7,rim));
      const sand=step(-1.7,-4.7,rim);
      if(sand)tc([[244,188,106],[255,236,172]],h,sand);
      mix([255,236,182],.32*step(17,3,d));
      mix([255,255,228],.96*step(4.4,.41,d+fine*1.4));
    }
    const light=(rnd()-.5)*(d>0?5.6:3.3)+fine*1.65;
    pix[i]=baseShade[0]+light;pix[i+1]=baseShade[1]+light;pix[i+2]=baseShade[2]+light;pix[i+3]=255;
  }
  b.putImageData(map,0,0);
  const boardArt=createCanvas(W*SCALE,W*SCALE),ctx=boardArt.getContext('2d');
  ctx.scale(SCALE,SCALE);ctx.imageSmoothingQuality='high';ctx.drawImage(paper,0,0);
  ctx.lineJoin=ctx.lineCap='round';
  const pen=(ink,w)=>{ctx.strokeStyle=ink;ctx.lineWidth=w;ctx.stroke();};
  const fill=ink=>{ctx.fillStyle=ink;ctx.fill();};
  const egg=(x,y,w,h,ink,a=0)=>{
    ctx.beginPath();ctx.ellipse(x,y,w,h,a,0,TAU);fill(ink);
  };
  const dot=(x,y,r,ink)=>egg(x,y,r,r,ink);
  function radial(x,y,r,lo,hi){
    const grad=ctx.createRadialGradient(x,y,r*.04,x,y,r);
    grad.addColorStop(0,lo);grad.addColorStop(1,hi);
    return grad;
  }
  function crest(x,y,r,a){
    ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.scale(r,r);
    const ink=rnd()<.73?'#ccfff38c':'#fdfff4d1';
    ctx.beginPath();ctx.moveTo(-.99,.08);
    ctx.bezierCurveTo(-.65,.13,-.38,-.21,-.08,-.13);
    ctx.bezierCurveTo(.43,.12,.48,.22,1,-.06);
    ctx.bezierCurveTo(.71,.27,.46,.3,-.07,.09);
    ctx.bezierCurveTo(-.47,-.09,-.58,.18,-.99,.08);
    fill(ink);
    if(r>.5&&rnd()<.63)egg(-.11,.31,.22,.046,ink);
    ctx.restore();
  }
  function star(x,y,r) {
    ctx.save();ctx.translate(x,y);ctx.rotate(.39);ctx.scale(r,r);
    ctx.beginPath();ctx.moveTo(0,-1.21);
    for(let i=0;i<4;i++){
      ctx.quadraticCurveTo(.11,-.13,1.21,0);ctx.rotate(PI/2);
    }
    fill('#fffef4ed');ctx.restore();
  }

  function flower(x,y,s,z){
    const petals=z===3?'#fff8f9':rnd()<.58?'#fff9da':rnd()>.5?'#ffb670':'#f88c8e';
    ctx.save();ctx.translate(x,y);ctx.scale(s,s);
    egg(1,1.6,2.65,1.84,'#32512148',.23);
    egg(1.7,.85,1.97,.85,'#509339',-.11);
    egg(-1.47,.98,1.77,.69,'#64a933',.36);
    for(let i=0;i<5;i++){
      dot(0,-1.22,1.18,petals);ctx.rotate(TAU/5);
    }
    dot(.02,0,.89,'#ec912c');
    ctx.restore();
  }
  // Shrubs are convex from every rotation. Tiny painted leaves keep the
  // large shapes readable underneath the diorama's buildings and markers.
  const glades=[
    ['#287362','#3f9f59','#75bf46','#bfe552'],
    ['#246365','#318865','#56af66','#9cd861'],
    ['#9f5737','#c17835','#e7a340','#ffe37a'],
    ['#a75664','#df7489','#ffa6b1','#ffddc6'],
    ['#427a83','#6db2ba','#c3e2da','#fffded']
  ];
  function bush(x,y,s,z){
    const [ink,low,mid,high]=glades[z];
    ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.rotate(.39);
    egg(.04,.25,1.17,1.03,'#213f354a');
    dot(0,.09,1.03,ink);dot(0,0,.954,low);
    const n=6+floor(rnd()*4),a=rnd();
    for(let j=0;j<n;j++){
      const u=j*TAU/n+a,r=.42+rnd()*.19;
      const l=cos(u)*.69,h=sin(u)*.62;
      dot(l,h+.052,r+.062,ink);
      dot(l,h,r,low);
      dot(l-r*.13,h-.19*r,r*.81,mid);
      if(h+l*.3<.2) dot(l-.22*r,h-.38*r,r*.68,high);
    }
    dot(-.02,-.17,.79,radial(-.26,-.48,.98,high,mid));
    for(let j=0;j<12;j++) {
      const a=rnd()*TAU,d=.8*sqrt(rnd());
      const u=d*cos(a),v=d*sin(a);
      egg(u,v,.056,.134, j%2 ? '#fffbb654' : '#2159322e',a);
    }
    if(rnd()<.27){
      for(let j=0;j<3;j++){
        const u=rnd()-.62,v=rnd()-.67;
        dot(u,v+.033,.096,ink);dot(u,v,.091,z===3?'#fff5f3':'#ff8750');
      }
    }
    ctx.restore();
  }
  function pebble(x,y,r,sand=false) {
    const tone=sand?['#bf8c4c','#eabd78','#ffe4a7']:['#596977','#93a59d','#d3d6b9'];
    ctx.save();ctx.translate(x,y);ctx.rotate(.32+rnd()*.73);ctx.scale(r,r);
    egg(.1,.23,1.08,.83,'#29413a40');
    egg(0,0,1,.75,tone[0]);
    egg(-.02,-.124,.94,.67,tone[1]);
    egg(-.06,-.27,.76,.48,tone[2]);
    egg(-.33,-.47,.28,.1,'#ffffff85',-.16);ctx.restore();
  }
  for(let j=0;j<56000;j++) {
    const x=rnd()*W,y=rnd()*W,d=coast(x,y),a=.39+noise(x/233,y/193)*.21;
    if(d< -6){
      if(j<3800&&clear(x,y)<-16) {
        if (rnd()<.34) crest(x,y,5+rnd()*10,a);
        else {
          for(let k=0;k<4;k++) {
            const p=rnd()*46;
            egg(x+p,y+p*.41+rnd()*24,2.3+rnd()*8,.5+rnd(),rnd()<.67?'#cffdf04d':'#00589236',a);
          }
        }
      }
      if(j<440 && clear(x,y)<-35) {
        star(x,y,2.7+rnd()*4.3);if(rnd()<.38)star(x+9,y-5,1.8);
      }
      if(d> -35 && rnd()<.44)dot(x,y,.4+rnd()*1.65,'#fffef490');
      continue;
    }
    if(d<=29){
      if(d>6&&rnd()<.29) {
        egg(x,y,.69+rnd()*1.83,.51+rnd(),rnd()<.5?'#c789514d':'#fffae085',rnd()*PI);
        if (j<1700)pebble(x,y,1.76+rnd()*2,true);
      }
      continue;
    }
    const w=1.5+rnd()*4.7;
    const tone=rnd()<.5?'#fff6a52f':'#2c744825';
    egg(x,y,w,w*.43,tone,rnd()*2.8);
    if (j<16500) {
      ctx.beginPath();
      ctx.moveTo(x-2,y-2.5);ctx.quadraticCurveTo(x-1,y-2.1,x+.24,y+.05);
      ctx.quadraticCurveTo(x+.49,y-2.34,x+1.64,y-3.1);
      pen(j%2?'#4981454d':'#fff9ae59',.69+rnd()*.71);
    }
  }
  // Soft painted groves follow the terrain. No map label is baked into the
  // ground, so nothing rotates upside down or competes with text on a deed.
  for(let i=0;i<1000;i++) {
    const x=rnd()*W,y=rnd()*W;
    if(coast(x,y)<33 || clear(x,y)>-8)continue;
    const z=floor(biome(x,y));
    if(rnd()<.62) {
      for(let j=0,n=3+floor(7*rnd());j<n;j++){
        const p=x+36*rnd()-18,q=y+24*rnd()-12;
        if(clear(p,q)<-2 && coast(p,q)>29)flower(p,q,.58+rnd()*.73,z);
      }
    }else{
      for(let j=0;j<4;j++)pebble(x+rnd()*14,y+rnd()*13,1.07+rnd()*3.33,z===2);
    }
  }
  const batch=[];
  for(let j=0;j<1950;j++){
    const x=rnd()*W,y=rnd()*W,free=-clear(x,y);
    if(free<18 || coast(x,y)<39)continue;
    const z=floor(biome(x,y));
    const density=noise((x+50)/121,(y-106)/127)+noise(x/55,y/42)*.4;
    if(density<(z===1||z===3?-.16:.37))continue;
    const n=3+floor(rnd()*10);
    for(let k=0;k<n;k++){
      const a=rnd()*TAU,d=sqrt(rnd())*53;
      const u=x+d*cos(a),v=y+d*sin(a),r=6+16*rnd();
      if(clear(u,v)>-r*1.16 || coast(u,v)<r+22)continue;
      batch.push([u,v,r,z&&rnd()<.8?z:rnd()<.5?0:1]);
    }
  }
  batch.sort((a,b)=>a[1]-.39*a[0]-b[1]+.39*b[0]);
  for(const item of batch) bush(...item);
  // Small, dotted sea lanes. A pier runs only along a land-to-water edge
  // and points towards the next navigable stop.
  for(const n of wet) for(const k of n.adjacent) {
    if(!k)continue;
    const q=board.nodes[k-1],isWet=q.status>=2147483648;
    if(isWet&&n.id>k)continue;
    const dx=n.x-q.x,dy=n.y-q.y,len=Math.hypot(dx,dy);
    ctx.save();ctx.translate(q.x,q.y);ctx.rotate(Math.atan2(dy,dx));
    if(!isWet) {
      const long=min(61,len*.84);
      ctx.fillStyle='#894e34';ctx.fillRect(-10,-13.5,long+10,27);
      for(let i=0;i<7;i++){
        const w=(long+10)/7,u=i*w-10;
        ctx.fillStyle=i%2?'#e59c59':'#f2b66b';ctx.fillRect(u+.55,-12,w-1.1,24);
        ctx.fillStyle='#ffe2a2';ctx.fillRect(u+.45,-12,1,23);
        for(const y of [-10,10])dot(u+w*.45,y,.85,'#964d32');
      }
      for(const p of [6,long-5]) for(const a of [-12.7,12.7]){
        dot(p,a,3.9,'#764831');dot(p-.5,a-.5,3.1,'#fac175');dot(p-.5,a-.5,1.96,'#955631');
      }
    }
    for(let i=isWet?10:64;i<len-4;i+=14){
      dot(i,0,2.8,'#2081a883');dot(i,-.6,2.4,'#e0ffffc4');
    }
    ctx.restore();
  }
  // The overview and distant maps use these same connected paths. At normal
  // zoom, live kerbstones, tyre marks and ownership borders sit over them.
  const lane=(stroke,width)=>{
    ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.beginPath();
    for (const n of land)for(const k of n.adjacent){
      if(k<=n.id)continue;
      const q=board.nodes[k-1];if(q.status>=2147483648)continue;
      ctx.moveTo(n.x,n.y);ctx.lineTo(q.x,q.y);
    }
    ctx.stroke();
  };
  lane('#edce8c',42);lane('#546679',38);
  ctx.setLineDash([9,12]);lane('#fff5ce',1.81);ctx.setLineDash([]);
  return boardArt;
}
function bake(id){
  const data=JSON.parse(readFileSync(resolve(base,`public/assets/maps/map-${id}.json`),'utf8').replace(/^\uFEFF/,''));
  const plate=paintPlate(id,data);
  const preview=createCanvas(W,W),c=preview.getContext('2d');
  c.imageSmoothingQuality='high';c.drawImage(plate,0,0,W,W);
  const save=(can,label,q)=>writeFileSync(resolve(out,`isle-${id}-${label}.webp`),can.toBuffer('image/webp',q));
  save(preview,'preview',90);
  const square=createCanvas(U,U),g=square.getContext('2d');
  for(let row=0;row<4;row++) for(let col=0;col<4;col++){
    g.drawImage(plate,-col*U,-row*U);
    save(square,`${col}-${row}`,93);
  }
  console.log('Wrote map',id,data.name);
}
mkdirSync(out,{recursive:true});
for(const id of (process.argv.length>2?process.argv.slice(2).map(Number):[0,1,2,3]))bake(id);
