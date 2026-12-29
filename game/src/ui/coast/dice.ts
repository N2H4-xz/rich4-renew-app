import { flight, layout, trajectory, type Face, type Point } from './flight';
export { liftAt, orientDice } from './flight';

type Ctx = CanvasRenderingContext2D;
export const pipPositions: readonly (readonly number[])[] = [[], [4], [0,8], [0,4,8], [0,2,6,8], [0,2,4,6,8], [0,2,3,5,6,8]];

// A warm ivory glaze with continuous shading as each face turns.
function ceramic(light: number, white: number) {
  const l = Math.min(1, Math.max(0, .36 + .72*light));
  const mix = (low: number, high: number) => Math.round((low*(1-l) + high*l)*(1-white)+255*white);
  return 'rgb(' + mix(184,255) + ',' + mix(122,249) + ',' + mix(86,230) + ')';
}

function drawFace(ctx: Ctx, {n,u,v,value}: Face, outline: boolean) {
  // A rounded stroke on the projected inner cube produces a continuous bevel
  // even when a face is edge-on (a scaled 2-D roundRect would leave seams).
  const r = .388;
  ctx.beginPath();
  for (const a of [-1,1]) for (const b of [-a,a]) {
    ctx.lineTo((n[0]+a*u[0]+b*v[0])*r,(n[1]+a*u[1]+b*v[1])*r);
  }
  ctx.closePath();
  ctx.lineJoin = 'round';
  if (outline) {
    ctx.lineWidth = .263; ctx.strokeStyle = '#804825'; ctx.stroke(); return;
  }
  const light = n[2]*.78 - n[1]*.53 - n[0]*.34;
  const glaze = ctx.createLinearGradient(-.18,-.52,.19,.62);
  glaze.addColorStop(0, ceramic(light,.46));
  glaze.addColorStop(.68, ceramic(light,.13));
  glaze.addColorStop(1, ceramic(light-.18,0));
  ctx.strokeStyle = ceramic(light-.14,.03); ctx.lineWidth = .224; ctx.stroke();
  ctx.fillStyle = glaze; ctx.fill();
  ctx.strokeStyle = glaze; ctx.lineWidth = .176; ctx.stroke();
  if (n[2] < .035) return;
  ctx.save();
  ctx.transform(u[0], u[1], v[0], v[1], n[0] * .499, n[1] * .499);
  const red = value === 1 || value === 4, radius = value === 1 ? .153 : .083;
  for (const cell of pipPositions[value]) {
    const x = ((cell % 3) - 1) * .252, y = (Math.floor(cell/3)-1) * .252;
    const inset = ctx.createLinearGradient(x, y-radius, x, y+radius);
    inset.addColorStop(0, red ? '#991826' : '#081332');
    inset.addColorStop(.4, red ? '#eb362a' : '#143567');
    inset.addColorStop(1, red ? '#ff7848' : '#376bb1');
    ctx.beginPath(); ctx.arc(x, y, radius, 0, 2*Math.PI);
    ctx.strokeStyle = '#fff9e1'; ctx.lineWidth = .022; ctx.stroke();
    ctx.fillStyle = inset; ctx.fill();
  }
  ctx.restore();
}

/** Show the same small dice in the exposed hand before the free flight.
 * Frame 8 is shared with the first instant of the ballistic animation. */
export function paintGrip(ctx: Ctx, values: number[], origin: Point, w: number, h: number,
                          zoom: number, progress: number, wrist: (beat: number) => Point | undefined, serial: number) {
  const beat = Math.round(progress*8);
  if (beat < 6 || beat > 8) return;
  const hand = wrist(beat);
  if (!hand) return;
  ctx.save();
  ctx.globalAlpha *= Math.min(1, Math.max(0, (progress-.6875)*10));
  paintDice(ctx,values,origin,w,h,zoom,0,1,false,hand,serial,true);
  ctx.restore();
}

export function paintDice(ctx: Ctx, values: number[], origin: Point, w: number, h: number,
                          zoom: number, elapsed: number, duration: number, reduced: boolean,
                          hand?: Point, serial = 0, held = false) {
  const t = reduced ? 1 : Math.max(0, Math.min(1, elapsed / duration));
  const l = layout(values.length, origin, hand, w,h,zoom,serial);
  const poses = values.map((v,i) => trajectory(l,i,t,v,flight(i,serial)));
  // Draw all contact shadows first so a neighbouring die cannot cast a
  // painted oval across the one in front. Softness follows the height.
  if (!held) for (const p of poses) {
    const height = p.lift / l.size, footprint = l.size * p.growth;
    ctx.save();
    ctx.translate(p.x + footprint*.05 + p.lift*.08, p.floorY);
    ctx.scale(footprint*(.89 + .14*height), footprint*(.23 + .095*height));
    const g = ctx.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,'rgba(49,25,43,.71)'); g.addColorStop(1,'rgba(39,18,42,0)');
    ctx.globalAlpha *= 1 / (1 + height * 1.4);
    ctx.fillStyle = g; ctx.fillRect(-1,-1,2,2); ctx.restore();
  }
  for (const p of poses.sort((a,b) => a.floorY - b.floorY)) {
    ctx.save(); ctx.translate(p.x,p.y); ctx.scale(l.size*p.growth,l.size*p.growth);
    for (const f of p.faces) drawFace(ctx,f,true);
    for (const f of p.faces) drawFace(ctx,f,false);
    ctx.restore();
  }
}

type CounterActor = { x: number; y: number };

/** The lower counter must clear any pawn underneath it, including passengers.
 * Keep the chosen lane until the walk ends, even when the camera moves on. */
export function counterOffset(mid: number, y: number, size: number, zoom: number, people: CounterActor[], previous: number): number {
  const half = size * .75 + 4, margin = half + 34 * zoom;
  const limit = Math.max(0, mid - half - 5);
  const safe = (dx: number) => Math.abs(dx) <= limit && people.every(p =>
    Math.abs(mid + dx - p.x) >= margin || p.y < y - size * .7 || p.y > y + size * .55 + 78 * zoom);
  if (safe(previous)) return previous;
  if (safe(0)) return 0;
  for (let i = 1; i <= 3; i++) {
    const d = Math.min(limit, Math.ceil(margin * i));
    if (safe(-d)) return -d;
    if (safe(d)) return d;
    if (d === limit) break;
  }
  return Math.abs(previous) <= limit ? previous : 0;
}

/** A short, non-blocking spring on each new value. The movement clock belongs to the game. */
export class StepCounter {
  private offset = 0;
  private previous: number | null = null;
  private start = 0;

  draw(ctx: Ctx, count: number | null, x: number, y: number, height: number, zoom: number, people: CounterActor[] = []) {
    if (count === null || count <= 0) { this.previous = null; this.offset = 0; return; }
    const now = performance.now();
    if (this.previous !== count) {
      this.previous = count;
      this.start = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? -Infinity : now;
    }
    const t = Math.min(1, (now - this.start) / 175);
    const pulse = Math.sin(t * Math.PI) * (1 - t);
    const size = Math.min(72, Math.max(36, zoom * 51), height * .18);
    const value = String(count);
    ctx.save();
    const baseline = Math.min(y, height - size * .66);
    this.offset = counterOffset(x, baseline, size, zoom, people, this.offset);
    ctx.translate(x + this.offset, baseline - pulse * size * .10);
    ctx.scale(size * (1 - pulse * .08) / 100, size * (1 + pulse * .17) / 100);
    ctx.font = '1000 100px "Trebuchet MS", Arial, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.lineJoin = 'round';
    // Keep the old bright green readable against grass, roads and water.
    ctx.lineWidth = 19; ctx.strokeStyle = '#0e3051'; ctx.strokeText(value,0,40);
    ctx.lineWidth = 15; ctx.strokeText(value,0,35);
    ctx.lineWidth = 8; ctx.strokeStyle = '#fffde2'; ctx.strokeText(value,0,35);
    const gloss = ctx.createLinearGradient(0,-38,0,33);
    gloss.addColorStop(0,'#ffff8f'); gloss.addColorStop(.44,'#cdf837');
    gloss.addColorStop(.49,'#abeb24'); gloss.addColorStop(1,'#42b72e');
    ctx.fillStyle = gloss;
    ctx.fillText(value,0,35);
    ctx.restore();
  }
}
