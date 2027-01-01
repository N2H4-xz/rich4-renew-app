/** Render at the source resolution even when the player has a very wide,
 * high-DPI monitor. A single picture surface replaces many composited full-screen layers. */
export type Cam = 'push' | 'pull' | 'panl' | 'panr' | 'rise' | 'sink' | 'dive';
export type Fx = 'sparks' | 'fall' | 'speed' | 'glow' | 'beam' | 'swirl' | 'flash' | 'flicker' | 'aim' | 'shake' | 'quake' | 'sepia';
export interface Shot { cam: Cam; fx?: Fx[]; c?: string; ms?: number; at?: string; title?: [string, string?]; sfx?: number }
const W = 864, H = 576, tau = Math.PI * 2;
type Ctx = CanvasRenderingContext2D;
const clamp = (n: number) => Math.max(0, Math.min(1, n));

/** A small move inside the original 3:2 picture, independent of the display's aspect ratio. */
export function frameCrop(shot: Shot, progress: number, reduced = false) {
  if (reduced) return { x:0, y:0, w:W, h:H };
  const t = clamp(progress), ease = t*t*(3-2*t);
  const [x,y] = shot.at ? shot.at.split(' ').map(n => parseFloat(n)/100) : [.5,.42];
  let z = 1.065, u = x, v = y;
  switch (shot.cam) {
    case 'push': z = 1.005 + .077 * ease; break;
    case 'pull': z = 1.08 - .08 * ease; break;
    case 'panl': u = .08+.84*ease; break;
    case 'panr': u = .92-.84*ease; break;
    case 'rise': v = .92-.84*ease; break;
    case 'sink': v = .08+.84*ease; break;
    case 'dive': z = 1.01+.22*t*t*t; break;
  }
  const w = W*z, h = H*z;
  return { x:(W-w)*u, y:(H-h)*v, w,h };
}

function particles(c: Ctx, time: number, falling: boolean) {
  const count = falling ? 30 : 26;
  for (let i=0; i<count; ++i) {
    const t = (time/(falling ? 2100 : 1600) + (i*.61803)%1) % 1;
    const x = ((i*37)%101)/100*W + Math.sin(i*2 + t*4)*16;
    const y = (falling ? t : 1-t)*H;
    const r = 1.2 + i%5*.42;
    c.globalAlpha = Math.sin(t*Math.PI)*.26;
    c.beginPath(); c.arc(x,y,2.1*r,0,tau); c.fill();
    c.globalAlpha *= 3;
    c.beginPath(); c.arc(x,y,r,0,tau); c.fill();
  }
}

/** The caller owns the four shot clocks and the skip button. No additional timer. */
export class CinemaFrame {
  readonly surface = document.createElement('canvas');
  private readonly c: Ctx;
  private readonly reduced = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  private raf = 0;
  private previous?: HTMLCanvasElement;

  constructor() {
    this.surface.width = W;
    this.surface.height = H;
    this.surface.className = 'tc-film';
    this.c = this.surface.getContext('2d', {alpha:false})!;
  }

  show(image: HTMLImageElement, shot: Shot, duration: number, blend: boolean) {
    this.stop();
    if (blend && !this.reduced) {
      const p = this.previous ??= document.createElement('canvas');
      if (p.width !== W) { p.width=W; p.height=H; }
      p.getContext('2d')!.drawImage(this.surface,0,0);
    }
    const c = this.c, start = performance.now(), fx=shot.fx ?? [], tint=shot.c ?? '#ffcf72';
    let last = -Infinity;
    const draw = () => {
      const now = performance.now(), ms = now - start;
      if (!this.reduced && ms < duration) this.raf = requestAnimationFrame(draw);
      if (now - last < 1000/32 && ms < duration) return;
      last = now;
      const box = frameCrop(shot,ms/duration,this.reduced);
      c.save();
      if (!this.reduced && (fx.includes('shake') || fx.includes('quake'))) {
        const r = fx.includes('quake') ? 4 : 1.7;
        const amp = r * (1 - clamp(ms/duration));
        box.x += amp * Math.sin(ms*.067) - r; box.y += amp*Math.cos(ms*.053) - r;
        box.w += 2*r; box.h += 2*r;
      }
      if (fx.includes('sepia')) c.filter = 'sepia(.65) saturate(1.15)';
      c.drawImage(image,box.x,box.y,box.w,box.h);
      c.restore();
      if (this.reduced) return;
      for (const effect of fx) {
        c.save();
        c.fillStyle = tint;
        if (effect === 'sparks' || effect === 'fall') particles(c,ms,effect==='fall');
        if (effect === 'glow') {
          const g = c.createRadialGradient(W*.5,H*.55,0,W*.5,H*.55,260);
          g.addColorStop(0,tint); g.addColorStop(1,tint+'00');
          c.globalAlpha = .08 + .03*Math.sin(ms*.006); c.fillStyle=g;
          c.fillRect(170,48,524,528);
        }
        if (effect === 'flash' || effect === 'flicker') {
          c.globalAlpha = effect === 'flash' ? .75*(1-clamp(ms/380))**2 : .19*Math.max(0,Math.sin(ms*.058))*(1-clamp(ms/530));
          if (effect === 'flash') c.fillStyle='#fff';
          if (c.globalAlpha > .001) c.fillRect(0,0,W,H);
        }
        if (effect === 'beam') {
          const r = 112*Math.sin(clamp(ms/740)*Math.PI*.55);
          if (r>.01) {
            const g=c.createLinearGradient(W/2-r,0,W/2+r,0);
            g.addColorStop(0,tint+'00'); g.addColorStop(.44,tint); g.addColorStop(.5,'#fff');
            g.addColorStop(.56,tint); g.addColorStop(1,tint+'00');
            c.fillStyle=g; c.globalAlpha=.48; c.fillRect(W/2-r,0,r*2,H);
          }
        }
        if (effect === 'aim') {
          c.translate(W/2,H*.58); c.strokeStyle='#ef4433'; c.lineWidth=3;
          const r=62+6*Math.cos(ms*.014);
          c.beginPath(); c.arc(0,0,r,0,tau); c.stroke();
          c.beginPath(); c.moveTo(-94,0); c.lineTo(94,0); c.moveTo(0,-94); c.lineTo(0,94); c.stroke();
        }
        if (effect === 'speed' || effect === 'swirl') {
          const speed = effect === 'speed', count = speed ? 40 : 12;
          c.translate(W/2,H/2); c.rotate(ms*(speed ? .00035 : .0024));
          c.globalAlpha = speed ? .16 : .09;
          if (speed) c.fillStyle='#fff';
          c.beginPath();
          for (let i=0; i<count; ++i) {
            c.moveTo(speed ? 128+(i%7)*19 : 38,0);
            c.lineTo(550,speed ? -6 : -39); c.lineTo(550,speed ? 6 : 39);
            c.closePath(); c.rotate(tau/count);
          }
          c.fill();
        }
        c.restore();
      }
      if (blend && ms < 165 && this.previous) {
        c.save(); c.globalAlpha=1-ms/165; c.drawImage(this.previous,0,0); c.restore();
      }
    };
    draw();
  }

  stop() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }
}
