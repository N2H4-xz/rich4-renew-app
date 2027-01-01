/** Original eight-view miniatures for the four road maps. Each strip only
 * contains the rotations of one item. A picking mask is its current cell. */
import { decodeImage, releasePic, type Pic } from '../decode';
import { memTier } from '../mem-tier';
import type { Frame } from '../sprites';

const files = import.meta.glob<string>('./places/*.webp', { eager: true, query: '?url', import: 'default' });
const url = (key: string) => files[`./places/${key}.webp`];
const sizes = {
  charm: { extent: 64, pivot: 44, resolution: 152 },
  view: { extent: 144, pivot: 96, resolution: 252 },
  firm: { extent: 156, pivot: 107, resolution: 288 },
  facility: { extent: 156, pivot: 107, resolution: 288 },
};
export type Category = keyof typeof sizes;
/** Cell sizes baked by tools/coast/places.py. Ordinary props keep the smaller strip. */
export function charmResolution(id: number) {
  return (id >= 1 && id <= 10) || id === 12 || id === 15 ? 248 : sizes.charm.resolution;
}
export function placeName(kind: Category | 'parts', id: number) {
  return kind + '-' + (kind === 'parts' || kind === 'facility' ? String(id).padStart(2,'0') : id);
}
export const facilityKey = (kind: number, level: number) => 10*kind + (kind === 0 || kind === 3 ? 1 : Math.min(5,level));
type Entry = { pending: Promise<void>; pic?: Pic; frames?: Map<number, Frame> };
type Ctx = CanvasRenderingContext2D;
type Parts = { img: Pic; dir: number; eave: number };

/** A view keeps its own map's atlases. Facing caches let multiple instances
 * of a miniature or a travelling mascot share a sheet and picking masks. */
export class Places {
  private readonly entries = new Map<string, Entry>();
  private destroyed = false;
  private readonly sites = new Map<number, Entry>();

  /** A separate bake per part keeps roofs, walls and little gardens intact
   * while the hook moves. Release older assemblies to cap the live footprint. */
  parts(kind: number, level: number, dir: number): Parts | undefined {
    const key = facilityKey(kind, level);
    let item = this.sites.get(key);
    const src = url(placeName('parts', key));
    if (!src || this.destroyed) return;
    if (!item) {
      const cell = memTier().name === 'high' ? 240 : 144;
      const entry: Entry = { pending: Promise.resolve() };
      entry.pending = decodeImage(src, cell === 240 ? undefined : { w:8*cell, h:3*cell }).then(p => {
        if (this.destroyed || this.sites.get(key) !== entry) releasePic(p);
        else entry.pic = p;
      }, () => {});
      this.sites.set(key, entry);
      item = entry;
    }
    if (!item.pic) return;
    const eave = [11, 25 + 12*(level-1), 27 + 10.2*(level-1), 32, 23 + 10*(level-1)][kind];
    return { img:item.pic, dir: dir&7, eave: eave * 1.12 * Math.SQRT1_2 };
  }

  releaseParts() {
    for (const item of this.sites.values()) if (item.pic) releasePic(item.pic);
    this.sites.clear();
  }

  preload(kind: Category, id: number) {
    const key = placeName(kind, id);
    const cached = this.entries.get(key);
    if (cached) return cached.pending;
    if (this.destroyed || !url(key)) return;
    const full = kind === 'charm' ? charmResolution(id) : sizes[kind].resolution, tier = memTier().name;
    const extent = tier === 'high' ? full : Math.round(full * (tier === 'mid' ? .75 : .54));
    const entry: Entry = { pending: Promise.resolve() };
    this.entries.set(key, entry);
    entry.pending = decodeImage(url(key), extent === full ? undefined : {w:extent*8, h:extent})
      .then(pic => { if (this.destroyed) releasePic(pic); else entry.pic = pic; }, () => {});
    return entry.pending;
  }

  frame(kind: Category, id: number, dir: number): Frame | undefined {
    const key = placeName(kind, id);
    const entry = this.entries.get(key);
    if (!entry) { void this.preload(kind,id); return; }
    if (!entry.pic) return;
    const direction = dir & 7;
    const cells = entry.frames ??= new Map<number, Frame>();
    const cached = cells.get(direction);
    if (cached) return cached;
    const img = document.createElement('canvas');
    const { extent, pivot } = sizes[kind];
    const px = entry.pic.height;
    img.width = img.height = px;
    img.getContext('2d')!.drawImage(entry.pic, direction*px, 0, px, px, 0, 0, px, px);
    const scale = extent / px;
    const frame = { img, w:px, h:px, ax:px/2, ay:pivot/scale, scale };
    // Keep the two board facings and a spare frame without pinning every
    // high-resolution rotation after a god flies away.
    if ((kind !== 'charm' || charmResolution(id) > 152) && cells.size >= 3) cells.delete(cells.keys().next().value!);
    cells.set(direction, frame);
    return frame;
  }

  destroy() {
    this.destroyed = true;
    this.releaseParts();
    for (const entry of this.entries.values()) if (entry.pic) releasePic(entry.pic);
    this.entries.clear();
  }
}

const clamp = (v: number) => Math.max(0,Math.min(1,v));
function shadow(ctx: Ctx, r: number) {
  ctx.save(); ctx.translate(r*.049,1.3); ctx.scale(r,r*.62);
  const g = ctx.createRadialGradient(0,0,.39,0,0,1);
  g.addColorStop(0,'#3416308e'); g.addColorStop(.8,'#41233a4b'); g.addColorStop(1,'#44243900');
  ctx.fillStyle = g; ctx.fillRect(-1,-1,2,2); ctx.restore();
}

function show(ctx: Ctx, f: Frame) {
  ctx.drawImage(f.img,-f.ax*f.scale,-f.ay*f.scale,f.w*f.scale,f.h*f.scale);
}

/** A company or retail facility keeps a small pennant even at the lower
 * zoom levels, independently of the tinted deed already under its footprint. */
function pennant(ctx: Ctx, color: number, owner: number, t: number) {
  if (!owner || t <= 0) return;
  ctx.save();
  ctx.translate(25,19);
  ctx.scale(t,t);
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#61351d'; ctx.lineWidth=3.3;
  ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(0,-29); ctx.stroke();
  ctx.strokeStyle='#ffdb82'; ctx.lineWidth=1.61; ctx.stroke();
  ctx.beginPath(); ctx.arc(0,-29,2.11,0,2*Math.PI); ctx.fillStyle='#ffe175'; ctx.fill();
  ctx.beginPath(); ctx.moveTo(0,-27);ctx.quadraticCurveTo(8,-30,17,-27);
  ctx.lineTo(17,-14);ctx.quadraticCurveTo(8,-17,0,-14);ctx.closePath();
  ctx.fillStyle='#'+color.toString(16).padStart(6,'0');ctx.fill();
  ctx.strokeStyle='#fffaec';ctx.lineWidth=1.32;ctx.stroke();
  ctx.font='900 10px Arial'; ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.lineWidth=2.12;ctx.strokeStyle='#47202a';ctx.fillStyle='#fff';
  ctx.strokeText(owner+'P',8.5,-21); ctx.fillText(owner+'P',8.5,-21);
  ctx.restore();
}

interface PlaceOptions {
  progress?: number; owner?: number; color?: number; flash?: number;
  previous?: Frame;
  parts?: Parts;
  alpha?: number;
  bob?: number;
}

/** Three solid components share the same projection and ground anchor. */
function assemble(ctx: Ctx, f: Frame, t: number, parts: Parts | undefined, previous?: Frame) {
  const ease = (t: number) => t*t*(3-2*t);
  const stage = (a: number, b: number) => clamp((t-a)/(b-a));
  const swing = (a: number, b: number) => Math.sin(stage(a,b)*Math.PI);
  const visible = ease(stage(0,.15)) * (1 - ease(stage(.79,.98)));
  const walls = stage(.085,.37), roof = stage(.34,.74);
  const lift = 29*(1-roof**2) + 2.3*swing(.74,.828) + .47*swing(.828,.9);
  const eave = -(parts?.eave ?? 20);
  const beam = (x1:number,y1:number,x2:number,y2:number,c:string,w:number) => {
    ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);
    ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke();
  };
  const arm = eave - 70;
  ctx.save();
  ctx.globalAlpha *= visible;
  ctx.lineCap = 'round';
  for(const x of [-52,-44]) beam(x,1,x,arm-4,'#845025',3.34);
  const braces = Math.ceil(-arm/12), step = arm/braces;
  for(let j=0;j<braces;j++) {
    beam(-52,step*j,-44,step*(j+1),'#ffaf2b',2.16);
    beam(-44,step*j,-52,step*(j+1),'#ffc148',2.16);
  }
  beam(-62,arm,31,arm,'#704527',6.7);beam(-62,arm,31,arm,'#ffd557',4);
  ctx.fillStyle='#f57929';ctx.fillRect(-56,arm-5,15,13);
  ctx.fillStyle='#205178';ctx.fillRect(-51,arm-3,8,6);
  ctx.restore();

  if (previous && t < .3) {
    ctx.save();ctx.globalAlpha*=1-ease(stage(.12,.3));show(ctx,previous);ctx.restore();
  }
  if (parts && t < .92) {
    const px = parts.img.height / 3;
    const component = (row:number, y:number, a:number) => {
      if (a <= 0) return;
      ctx.save();ctx.globalAlpha*=a;
      ctx.drawImage(parts.img,parts.dir*px,row*px,px,px,-78,-107+y,156,156);
      ctx.restore();
    };
    component(0, 0, ease(stage(0,.19)));
    component(1, -12*(1-walls*walls)-1.1*swing(.37,.46), ease(stage(.085,.27)));
    component(2, -lift, ease(stage(.16,.32)));
  } else {
    ctx.save();ctx.globalAlpha*=ease(stage(.11,.33));show(ctx,f);ctx.restore();
  }

  if (visible > 0) {
    ctx.save();ctx.globalAlpha*=visible;
    const hook = eave - lift - 29 - 7*ease(stage(.76,.94));
    beam(0,arm+2,0,hook,'#693a25',1.7);
    ctx.fillStyle='#ffbe27';ctx.fillRect(-3,hook-4,6,6);
    ctx.globalAlpha *= 1-ease(stage(.735,.79));
    for (const side of [-1,1]) {
      beam(0,hook,side*16,eave-lift,'#65402b',1.6);
      beam(.4,hook,side*16+.4,eave-lift,'#ffda77',.77);
      beam(side*12,eave-lift,side*18,eave-lift,'#ffa724',2.33);
    }
    ctx.restore();
  }
  for (const [start, end, y] of [[.35,.56,0],[.73,.99,eave]]) {
    if(t<=start || t>=end) continue;
    const q=stage(start,end);
    ctx.save();ctx.globalAlpha *= Math.sin(Math.PI*q)*.79;
    for (let j=0;j<14;j++) {
      const a=tau*j/14;
      ctx.fillStyle=j%2?'#fff7d8':'#ffcf73';ctx.beginPath();
      ctx.arc(Math.cos(a)*(30+14*q),y+Math.sin(a)*17-13*q,1.43+(j%4)*(1-q),0,tau);ctx.fill();
    }
    ctx.restore();
  }
}
const tau = Math.PI*2;

export function paintPlace(ctx: Ctx, f: Frame, kind: Category, x: number, y: number, zoom: number, opts: PlaceOptions = {}) {
  ctx.save();
  ctx.translate(x,y); ctx.scale(zoom,zoom);
  ctx.globalAlpha *= opts.alpha ?? 1;
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  shadow(ctx,kind==='charm'?16:kind==='view'?38:55);
  ctx.translate(0,opts.bob ?? 0);
  const t=opts.progress ?? 1;
  if (t < 1) assemble(ctx,f,t,opts.parts,opts.previous);
  else show(ctx,f);
  if (opts.flash) {
    ctx.save(); ctx.globalAlpha *= Math.abs(opts.flash)/31;
    ctx.filter=opts.flash>0?'brightness(3.5)':'brightness(0)';
    show(ctx,f); ctx.restore();
  }
  pennant(ctx,opts.color ?? 0,opts.owner ?? 0,clamp((t-.75)*4));
  ctx.restore();
}
