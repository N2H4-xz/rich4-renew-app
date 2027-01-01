/** Painted miniatures for ordinary lots. Dimensions are in board units. */
export interface EstateSpec {
  id: number;
  mapId: number;
  frame: number;
  level: number;
  chain: boolean;
  color?: number;
  owner: number;
}

type Ctx = CanvasRenderingContext2D;
type Point = [number, number];
type Paint = string | CanvasGradient;
const S = 1.2175, K = Math.SQRT1_2;
const floorHeight = 15, plinth = 2.6, density = 3;
const ink = '#573634', cream = '#fff4cb', gold = '#ffb429';
const clamp = (p: number) => Math.min(1, Math.max(0, p));
const part = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const ease = (p: number) => p * p * (3 - 2 * p);
const wave = (p: number) => Math.sin(Math.PI * p);
const bounce = (t: number) => 4 * t * (1 - t);
const blend = (a: number, b: number, f: number) => {
  const channel = (i: number) => Math.round(((a >> i) & 255) * (1 - f) + ((b >> i) & 255) * f);
  return 'rgb(' + channel(16) + ',' + channel(8) + ',' + channel(0) + ')';
};

function gradient(ctx: Ctx, top: number, bottom: number, ...colors: string[]) {
  const fill = ctx.createLinearGradient(0, top, 0, bottom);
  colors.forEach((c, i) => fill.addColorStop(i / (colors.length - 1), c));
  return fill;
}

function finish(ctx: Ctx, fill?: Paint, stroke?: Paint, line = 1) {
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.lineWidth = line; ctx.strokeStyle = stroke; ctx.stroke(); }
}
function path(ctx: Ctx, points: Point[], fill?: Paint, stroke?: Paint, line = 1) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(...points[i]);
  if (fill) ctx.closePath();
  finish(ctx, fill, stroke, line);
}
function box(ctx: Ctx, x: number, y: number, w: number, h: number, r: number, fill: Paint, stroke?: Paint, line = 1) {
  r = Math.min(w / 2, h / 2, r);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  finish(ctx, fill, stroke, line);
}
function oval(ctx: Ctx, x: number, y: number, a: number, b: number, fill: Paint, stroke?: Paint, line = 1) {
  ctx.beginPath();
  ctx.ellipse(x, y, a, b, 0, 0, Math.PI * 2);
  finish(ctx, fill, stroke, line);
}
function star(ctx: Ctx, x: number, y: number, r: number, fill: Paint, stroke?: Paint) {
  const points: Point[] = [];
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5, l = i % 2 ? r * .53 : r;
    points.push([x + l * Math.sin(a), y - l * Math.cos(a)]);
  }
  path(ctx, points, fill, stroke, .95);
}

const styles = [
  { tile: 0xe4532e, wall: '#fff0c5', dark: '#edb27a', wood: '#994525' }, // Taiwan
  { tile: 0x228e96, wall: '#fff4ce', dark: '#dfa77b', wood: '#ae3823' },
  { tile: 0x426399, wall: '#fff9e3', dark: '#ddb992', wood: '#703928' }, // Japan
  { tile: 0x339394, wall: '#fffadc', dark: '#e8a26f', wood: '#90402a' },
];
const region = (map: number) => map >= 100 && map <= 104 ? 2 : map >= 1 && map <= 3 ? map : 0;
const size = (floor: number) => ({ w: floor < 3 ? 13.6 : floor === 3 ? 11.9 : 9.4, d: floor < 3 ? 11.8 : floor === 3 ? 10.6 : 8.7 });
const height = (n: number) => plinth + n * floorHeight;
const levels = (s: EstateSpec) => Math.max(0, Math.min(s.chain ? 1 : 5, s.level | 0));
const ownerColor = (s: EstateSpec) => !s.owner ? 0x447e8d : s.color ?? 0xd94838;

class Model {
  private readonly cos: number;
  private readonly sin: number;
  private readonly style;
  private readonly tint: number;
  private readonly coat: string;
  private readonly shadow: string;
  private readonly japan: boolean;

  constructor(private ctx: Ctx, private spec: EstateSpec) {
    // Local +Y faces the street. Board frame 0 looks southeast.
    const theta = -(spec.frame + .5) * Math.PI / 4;
    this.cos = Math.cos(theta);
    this.sin = Math.sin(theta);
    this.style = styles[region(spec.mapId)];
    this.japan = this.style === styles[2];
    this.tint = ownerColor(spec);
    this.coat = blend(this.tint, 0xffe791, .07);
    this.shadow = blend(this.tint, 0x361535, .45);
  }

  private p(x: number, y: number, z: number): Point {
    return [x * this.cos - y * this.sin, (x * this.sin + y * this.cos - z) * K];
  }
  private plane(z: number) {
    this.ctx.transform(this.cos, K * this.sin, -this.sin, K * this.cos, 0, -K * z);
  }

  /** Two visible wall planes, each with a left-to-right local x axis. */
  private walls(w: number, d: number, z: number, paint: (span: number, side: number, light: boolean) => void) {
    const { ctx, cos, sin } = this;
    const a = Math.sign(cos), b = Math.sign(sin);
    ctx.save();
    ctx.transform(a * cos, a * sin * K, 0, K, ...this.p(-a * w, a * d, z));
    paint(w * 2, a, a * sin > 0);
    ctx.restore();
    ctx.save();
    ctx.transform(b * sin, -b * cos * K, 0, K, ...this.p(b * w, b * d, z));
    paint(d * 2, 0, b * cos < 0);
    ctx.restore();
  }

  private slab(w: number, d: number, z: number, h: number, top: string, edge: string, rim = cream) {
    const { ctx } = this;
    this.walls(w, d, z, (span, _, light) => {
      box(ctx, 0, 0, span, h, .5, edge, ink, .85);
      if (!light) box(ctx, 0, 0, span, h, .4, '#3d22394c');
    });
    ctx.save();
    this.plane(z);
    box(ctx, -w, -d, w * 2, d * 2, 1.1, top, rim, .7);
    ctx.restore();
  }

  private garden(vacant: boolean) {
    const { ctx } = this;
    oval(ctx, 1.5, 1.2, 22, 11, '#34271e3d');
    this.slab(18, 18, 1.3, 1.2, '#8cc954', '#a87546', '#ddeb83');
    ctx.save();
    this.plane(1.4);
    if (!vacant) {
      box(ctx, -14.7, -12.8, 30.7, 27.3, 3, '#254f38a0');
      for (let i = 0; i < 3; i++) box(ctx, -4.9, 12.8 + 1.9 * i, 9.8, 1.75, .4, cream, '#b28c5b', .35);
    } else {
      box(ctx, -14, -14, 28, 28, 4, '#a7d95c', '#d6ed7a', .7);
      oval(ctx, 1, 0, 11, 8, '#4168277b');
    }
    ctx.restore();
    if (!vacant) this.slab(14.5, 12.7, plinth, 1.3, '#c49e7b', '#bf7961');
  }

  private shrubs() {
    const { ctx } = this;
    // The two bushes on the far side are hidden by the walls.
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      const [x, y] = this.p(11 * sx, 14.4 * sy, 1.5);
      if (y < -2) continue;
      oval(ctx, x, y, 5, 1.9, '#345b30ad');
      for (const [dx, r] of [[-2.5, 2.4], [0, 3.4], [2.5, 2.1]]) {
        oval(ctx, x + dx, y - .75 * r, r, .95 * r, gradient(ctx, y - 2 * r, y, '#e7f365', '#74bc38', '#197754'), '#206440', .55);
      }
      oval(ctx, x - .8, y - 4.3, 1, 1, '#fff5a0');
      oval(ctx, x + .8, y - 3, .8, .8, '#ff8c62');
    }
  }

  private pane(x: number, y: number, w: number, h: number, door: boolean, bright: boolean, shop: boolean) {
    const { ctx, style } = this;
    const r = door ? 2.8 : this.japan || shop ? .45 : 1.3;
    box(ctx, x - .8, y - .8, w + 1.6, h + 1.6, r, cream, style.wood, .45);
    const glass = bright
      ? gradient(ctx, y, y + h, '#254877', '#47a1ca', '#8febed')
      : gradient(ctx, y, y + h, '#263457', '#3779a1', '#4fc3c7');
    box(ctx, x, y, w, h, r, glass, ink, .78);
    path(ctx, [[x + .5, y + h * .4], [x + w - .5, y + .8], [x + w - .5, y + h * .4], [x + .5, y + h * .73]], '#deffff55');
    if (door && !shop) {
      box(ctx, x - .3, y + h * .53, w + .6, h * .52, .4, style.wood, ink, .55);
      box(ctx, x + .7, y + h * .64, w - 1.4, h * .31, .45, this.coat, '#ffda8b', .58);
      oval(ctx, x + w - 1, y + h * .63, .78, .78, gold, ink, .38);
    } else {
      path(ctx, [[x + w / 2, y], [x + w / 2, y + h]], undefined, this.japan ? style.wood : cream, .85);
      if (this.japan || shop) path(ctx, [[x, y + 2.9], [x + w, y + 2.9]], undefined, style.wood, .8);
    }
    if (!door) box(ctx, x - .85, y + h, w + 1.7, 1.2, .4, bright ? cream : '#efba81', style.wood, .6);
  }

  private facade(span: number, side: number, light: boolean, i: number) {
    const { ctx, style, spec } = this;
    const h = floorHeight - 1.5;
    const wall = light ? gradient(ctx, 0, h, '#ca8554', style.wall, '#ffe2aa')
      : gradient(ctx, 0, h, '#97524a', style.dark, '#e4a172');
    box(ctx, 0, 0, span, h, .2, wall, ink, 1.1);
    for (const x of [0, span - 1.5]) box(ctx, x, 0, 1.5, h, .2, this.japan ? style.wood : '#a856344f');
    box(ctx, 0, 0, span, 1.9, .2, '#64342c4f');
    if (i === 0 && side === 1) {
      this.pane(span / 2 - 3.2, 3, 6.4, h - 3, true, light, spec.chain);
      for (const x of [3, span - 7.8]) this.pane(x, 4.4, 4.8, spec.chain ? 7.2 : 5.4, false, light, spec.chain);
      if (this.japan && !spec.chain) {
        oval(ctx, 9, 4.2, 1.65, 2.3, '#ff5838', ink, .6);
        box(ctx, 7.6, 4, 2.8, .68, .1, cream);
      }
    } else if (i === 4) {
      // A glazed lookout with a brass clock makes the fifth floor legible from the back.
      const mid = span / 2;
      for (const x of [1.9, span - 4.6]) {
        box(ctx, x, 3.5, 2.7, 8.8, 1.2, '#327792', style.wood, .72);
        box(ctx, x + .4, 5.8, 1.7, 5.3, .65, '#83edeb');
      }
      oval(ctx, mid, 7.8, 5.1, 5.5, gold, ink, .88);
      oval(ctx, mid, 7.8, 4, 4.4, cream, '#a84a20', .54);
      path(ctx, [[mid - 2.2, 6.1], [mid, 7.8], [mid + 1.8, 4.8]], undefined, '#57323a', 1.35);
      oval(ctx, mid, 7.8, .82, .82, '#da4625');
    } else {
      const count = span > 24 && i < 3 ? 3 : 2;
      const pitch = (span - 2.4) / count;
      for (let n = 0; n < count; n++) {
        this.pane(2.7 + n * pitch, 3.1, pitch - 3, spec.chain ? 8.2 : 6.5, false, light, spec.chain);
      }
      if (i >= 1 && side && i % 2 === 1) {
        box(ctx, 1.5, 9, span - 3, 4, .5, '#c75a3f', style.wood, .85);
        for (let x = 2.4; x < span - 2; x += 3) box(ctx, x, 9.4, 1.5, 3.4, .3, cream);
        box(ctx, .7, 8.7, span - 1.4, 1.35, .4, gold, ink, .7);
      } else if (i === 2) {
        box(ctx, .5, 10.3, span - 1, 2.8, .45, style.wood, ink, .4);
        for (let x = 2; x < span - 1; x += 3.1) {
          oval(ctx, x, 10.3, 2.1, 1.65, '#569544', '#345936', .42);
          oval(ctx, x - .3, 9.8, .95, .83, x % 2 < 1 ? '#ffe466' : '#fff4cd');
        }
      }
    }
  }

  private floor(i: number, progress = 1) {
    const { ctx } = this, { w, d } = size(i);
    const bottom = height(i), rise = ease(part(progress, 0, .83));
    if (!progress) return;
    this.walls(w, d, bottom + floorHeight - 1.5, (span, side, light) => {
      if (rise < 1) {
        ctx.beginPath();
        const h = floorHeight - 1.5;
        ctx.rect(-1, h * (1 - rise), span + 2, rise * h + 1);
        ctx.clip();
      }
      this.facade(span, side, light, i);
    });
    if (progress > .67) {
      const fit = part(progress, .67, 1);
      ctx.save();
      ctx.globalAlpha *= clamp(fit * 4);
      this.slab(w + .9, d + .9, height(i + 1) + 3 * (1 - fit ** 2), 1.45, '#e8be91', this.style.wood);
      ctx.restore();
    }
  }

  private awning(z: number) {
    const { ctx, spec, cos, sin } = this;
    const w = spec.chain ? 14.5 : 5.3, d = 11.8;
    const count = spec.chain ? 11 : 5;
    if (cos < 0) return;
    for (let n = 0; n < count; n++) {
      // Overdraw away from the nearest end of the canopy.
      const i = sin < 0 ? count - 1 - n : n;
      const a = w * (2 * i / count - 1), b = a + 2 * w / count;
      const color = i % 2 ? cream : spec.chain ? '#ed363b' : this.coat;
      const lip = this.p(a, d + 4.3, z - 1.7), end = this.p(b, d + 4.3, z - 1.7);
      path(ctx, [this.p(a, d, z), this.p(b, d, z), end, lip], color, ink, .36);
      ctx.beginPath();
      ctx.moveTo(...lip);
      ctx.lineTo(...end);
      ctx.bezierCurveTo(end[0], end[1] + 3.3, lip[0], lip[1] + 3.3, ...lip);
      finish(ctx, color, ink, .45);
    }
  }

  private roof(n: number, lift: number, flag = 1) {
    const { ctx, style } = this, { w, d } = size(n - 1);
    const z = height(n) + lift, W = w + 2.3, D = d + 2.3;
    const pitch = n === 5 ? 13.6 : this.japan ? 7.6 : n === 4 ? 9 : 10.8;
    const ridge = n === 5 ? .08 : W * (this.japan ? .62 : .47);
    const tile = n === 5 ? 0xcf4529 : style.tile;
    this.slab(W - .3, D - .3, z, 1.6, style.wood, style.wood);
    const low = [[-W, -D], [W, -D], [W, D], [-W, D]];
    const faces = low.map(([u, v], i) => {
      const [x, y] = low[(i + 1) % 4];
      const a = this.p(u, v, z), b = this.p(x, y, z);
      const c = this.p(Math.sign(x) * ridge, 0, z + pitch);
      const e = this.p(Math.sign(u) * ridge, 0, z + pitch);
      return { a, b, c, e, shade: (a[0] + b[0]) / (W + D), depth: a[1] + b[1] };
    });
    for (const { a, b, c, e, shade } of faces.sort((a, b) => a.depth - b.depth)) {
      const paint = shade > 0 ? blend(tile, 0x341b34, .34 * shade) : blend(tile, 0xffeb8e, -.47 * shade);
      path(ctx, [a, b, c, e], paint, ink, .96);
      const between = (p: Point, q: Point, k: number): Point => [p[0] + k * (q[0] - p[0]), p[1] + k * (q[1] - p[1])];
      // Course lines meet along the hips. Finish each hip in glazed ridge tiles.
      for (let row = 1; row < 4; row++) {
        const from = between(a, e, row * .25), to = between(b, c, row * .25);
        path(ctx, [from, to], undefined, '#301d3944', 1.3);
        path(ctx, [from, to], undefined, '#ffefa661', .45);
      }
      for (let j = 1; j < 6; j++) {
        path(ctx, [between(a, b, j / 6), between(e, c, j / 6)], undefined, '#ffedc62b', .75);
      }
      path(ctx, [a, e, c, b], undefined, blend(tile, 0x3f213f, .35), 1.6);
      path(ctx, [a, e, c, b], undefined, n === 5 ? '#ffdc76' : blend(tile, 0xffeeba, .49), n === 5 ? 1.3 : .85);
    }
    const peak = [this.p(-ridge - .8, 0, z + pitch), this.p(ridge + .8, 0, z + pitch)];
    path(ctx, peak, undefined, ink, 2.7);
    path(ctx, peak, undefined, blend(tile, 0xffeaba, .6), 1.55);
    if (n === 2 || n === 3) {
      const [x, y] = this.p(-8.8, -5.7, z + pitch * .52);
      box(ctx, x - 2.2, y - 9, 4.4, 9, .45, '#ac5236', ink, .85);
      box(ctx, x - 2, y - 9, 2, 8.7, .25, '#df8152');
      box(ctx, x - 3, y - 9, 6, 2.5, .7, cream, ink, .8);
      oval(ctx, x, y - 8.3, 1.75, .66, ink);
    }
    if (n === 5) {
      const [x, y] = this.p(0, 0, z + pitch);
      oval(ctx, x, y, 3.3, 2.15, gold, ink, .8);
    }
    this.pennant(this.p(0, 0, z + pitch), false, flag);
  }

  private store(lift: number, flag: number) {
    const { ctx } = this;
    const z = height(1) + lift;
    this.slab(15, 13, z + 3, 3.4, '#edb770', '#d03039');
    this.slab(14, 12, z + 4, 1.4, '#ffdf9b', this.coat);
    const [x, y] = this.p(0, 0, z + 4);
    oval(ctx, x, y, 9, 3.1, '#9e4b2e56');
    box(ctx, x - 3.3, y - 8, 6.6, 9, 1.1, '#e64a37', ink);
    oval(ctx, x, y - 10, 10.6, 10.6, '#c4402c', ink, 1.4);
    oval(ctx, x, y - 11, 10.3, 10.3, gradient(ctx, y - 21, y, '#fffdac', gold, '#eb7333'), ink);
    oval(ctx, x, y - 11, 8.3, 8.3, '#df3434', cream, .9);
    star(ctx, x, y - 10.5, 7.8, '#8b261b');
    star(ctx, x, y - 11.3, 7.4, gradient(ctx, y - 17, y - 5, '#fffac6', '#ffc52e'), '#fff4bb');
    oval(ctx, x - 5.4, y - 17.8, 2.1, .8, '#ffffffba');
    this.pennant([x + 10.3, y + 1], false, flag);
  }

  private pennant([x, y]: Point, deed: boolean, p: number) {
    if (!p || !this.spec.owner) return;
    const { ctx } = this;
    const f = ease(part(p, 0, .5)) + .12 * wave(part(p, .23, .65)) - .033 * wave(part(p, .65, .95));
    const h = (deed ? 23 : 10) * f, fold = ease(part(p, .28, .86));
    const w = (deed ? 23 : 11.7) * fold, drop = deed ? 15.3 : 8.2;
    const r = deed ? 2 : 1.25;
    ctx.save();
    ctx.translate(x, y);
    box(ctx, -.75 * r, -h, 1.5 * r, h + 1, .65, gold, ink, .94);
    path(ctx, [[-.32 * r, 0], [-.32 * r, -h]], undefined, cream, .68);
    if (fold > .05) {
      ctx.translate(.35 * r, -h + .8);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(.38 * w, -drop * .2, .73 * w, drop * .26, w, 0);
      ctx.lineTo(w * .86, drop * .49);
      ctx.lineTo(w, drop);
      ctx.bezierCurveTo(.62 * w, drop * 1.23, w * .45, drop * .82, 0, drop);
      ctx.closePath();
      finish(ctx, gradient(ctx, 0, drop, blend(this.tint, 0xfff6d3, .45), this.coat, this.shadow), ink, deed ? 1.3 : .94);
      if (fold > .45) {
        ctx.globalAlpha *= part(fold, .45, 1);
        path(ctx, [[1, .9], [w * .33, .72], [w * .75, 1.65]], undefined, '#fff4b9c9', .84);
        if (deed) {
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = '900 11.4px Arial, sans-serif';
          ctx.strokeStyle = '#381f37';
          ctx.lineWidth = 2;
          ctx.fillStyle = '#fffee3';
          const label = this.spec.owner + 'P';
          ctx.strokeText(label, w * .46, drop * .53);
          ctx.fillText(label, w * .46, drop * .53);
        } else star(ctx, w * .43, drop * .5, 3.6, '#fff3b1', this.shadow);
      }
    }
    ctx.restore();
    oval(ctx, x, y - h, r, r, gold, ink, .75);
    oval(ctx, x - .25 * r, y - h - .3 * r, r * .46, r * .43, cream);
  }

  private deed(p: number) {
    const { ctx } = this;
    const t = ease(part(p, 0, .32));
    if (!t) return;
    ctx.save();
    ctx.globalAlpha *= t;
    oval(ctx, 0, -1, 9.4, 4.8, this.shadow, ink);
    oval(ctx, 0, -3.4, 9.4, 4.6, this.coat, '#fff8c9', .9);
    oval(ctx, 0, -3.5, 6.5, 3, '#ffe4a2', ink, .8);
    this.pennant([-3, -3.7], true, p);
    ctx.restore();
  }

  /** Two scaffold rails and a moving striped guard sit outside the floor being built. */
  private scaffold(z: number, p: number) {
    const t = ease(part(p, .03, .29)) * (1 - ease(part(p, .57, .79)));
    if (!t) return;
    const { ctx } = this;
    const h = 22 * t;
    ctx.save();
    ctx.globalAlpha *= Math.min(1, t * 2.4);
    this.walls(16.5, 14.8, z + h, (span, _, light) => {
      for (const x of [0, span / 2, span]) {
        box(ctx, x - .62, 0, 1.24, h + 1, .38, light ? cream : '#adb7ca', '#474453', .55);
      }
      const rail = Math.min(h * .45, 4);
      path(ctx, [[0, rail], [span / 2, h], [span, rail]], undefined, '#595568', .86);
      box(ctx, -.8, rail, span + 1.6, 3, .33, gold, '#542a21', .8);
      for (let x = 0; x < span - 1; x += 5.5) {
        path(ctx, [[x, rail + 2.9], [x + 1.8, rail + .15]], undefined, '#57323a', 2.25);
      }
    });
    ctx.restore();
  }

  private crane(n: number, p: number) {
    const t = ease(part(p, .05, .37)) * (1 - ease(part(p, .85, 1)));
    if (!t) return;
    const { ctx } = this;
    const y = this.jib(n) * t;
    ctx.save();
    ctx.globalAlpha *= ease(part(t, .1, .7));
    const x = -23;
    const truss: Point[] = [];
    for (let i = 0; i * 5 <= -y; i++) truss.push([x + (i % 2 ? 2 : -2), -5 * i]);
    path(ctx, truss, undefined, '#7b4733', 1.6);
    path(ctx, truss, undefined, gold, .88);
    for (const dx of [-2, 2]) box(ctx, x + dx - .7, y, 1.4, -y, .35, '#ffbb24', ink, .54);
    path(ctx, [[x - 7, y], [x, y - 9], [5, y]], undefined, '#5b3940', 1);
    box(ctx, x - 8, y - 2, 37, 3.5, .68, '#feab27', ink, .88);
    box(ctx, x - 8, y - 1.9, 37, .7, .23, '#ffed9a');
    box(ctx, x - 8.1, y, 5.1, 4.9, .65, '#636477', ink, .9);
    box(ctx, x - 3.5, y - 7, 7.5, 8.3, .8, gold, ink, .84);
    box(ctx, x - 2.5, y - 6, 5, 4.3, .48, '#5bbfd7', '#663d3d', .55);
    path(ctx, [[x - 1, y - 2], [x + 1.8, y - 5.8]], undefined, '#fffedea8', .85);
    oval(ctx, x, y - 9, 1.23, 1.23, '#ed4232', ink, .6);
    ctx.restore();
  }
  private jib(n: number) { return -height(n) * K - (this.spec.chain ? 59 : 49); }
  private hoist(n: number, lift: number, p: number) {
    const t = ease(part(p, .4, .48)) * (1 - ease(part(p, .77, .85)));
    if (!t) return;
    const { ctx } = this, { w, d } = size(n - 1);
    const h = height(n) + lift + (this.spec.chain ? 4 : 0);
    const y = -h * K - (this.spec.chain ? 27 : 18);
    const x = 1.7 * wave(part(p, .41, .76));
    ctx.save();
    ctx.globalAlpha *= t;
    const ty = (this.jib(n) + 3) * (1 - t) + y * t;
    for (const dx of [-1, 1]) {
      const [u, v] = this.p(dx * Math.sign(this.cos) * (w + 1.5), -dx * Math.sign(this.sin) * (d + 1.5), h);
      const tip: Point = [u * t + x * (1 - t), v * t + ty * (1 - t)];
      path(ctx, [tip, [x, ty]], undefined, '#442d38', .93);
      oval(ctx, tip[0], tip[1], 1.1, 1.1, gold, ink, .63);
    }
    path(ctx, [[x, ty], [x, this.jib(n) + 1]], undefined, '#504052', 1.2);
    box(ctx, x - 3.2, ty - 3.8, 6.4, 5.4, 1.25, gold, ink, 1);
    oval(ctx, x, ty - 1.1, 1.15, 1.15, ink);
    ctx.restore();
  }

  private dust(p: number, z: number) {
    if (p <= 0 || p >= 1) return;
    const { ctx } = this;
    for (let j = 0; j < 10; j++) {
      const i = j * 71 + this.spec.id;
      const t = clamp((p - (i % 7) / 24) * 1.4);
      if (t <= 0 || t >= 1) continue;
      const x = ((j % 2) * 2 - 1) * (7 + (i % 12) + t * 8);
      const y = -z * K + 5 + (j % 6) - t * (5 + i % 9);
      const r = (2.8 + i % 3) * Math.sqrt(t);
      ctx.save();
      ctx.globalAlpha *= .79 * wave(t);
      oval(ctx, x, y, r, r * .9, '#fff6cc', '#d59a6b', .45);
      ctx.restore();
    }
  }

  private glints(p: number, top: number) {
    if (p <= 0 || p >= 1) return;
    const { ctx } = this;
    for (let j = 0; j < 7; j++) {
      const a = j * 2.47 + this.spec.id * .27;
      const t = clamp((p - j * .037) * 1.32);
      if (t <= 0 || t >= 1) continue;
      const x = Math.cos(a) * (15 + t * 16), y = top + Math.sin(a) * (7 + t * 9) - 24 * t + 13 * t ** 2;
      const r = (j % 2 ? 3.4 : 4.8) * wave(t);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(t * 2 + a);
      star(ctx, 0, 0, r, j % 3 ? '#ffdc39' : this.coat, '#fff6c8');
      ctx.restore();
    }
  }

  paint(p: number) {
    const { ctx, spec } = this;
    const n = levels(spec);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (!n) {
      ctx.globalAlpha *= ease(part(p, 0, .21));
      this.garden(true);
      this.deed(p);
      this.shrubs();
      this.dust(part(p, .05, .77), 4);
      this.glints(part(p, .34, 1), -13);
      return;
    }
    // Upgrades keep all lower floors planted while lifting off the old roof.
    if (p < 1) this.crane(n, p);
    const remove = ease(part(p, 0, .24));
    if (n === 1 && remove < 1) {
      this.garden(true);
      ctx.save();
      ctx.globalAlpha *= 1 - remove;
      ctx.translate(0, -5 * remove);
      this.deed(1);
      ctx.restore();
    }
    ctx.save();
    if (n === 1) ctx.globalAlpha *= remove;
    this.garden(false);
    ctx.restore();
    for (let i = 0; i < n - 1; i++) {
      this.floor(i);
      if (i === 0) this.awning(height(1) - 2.4);
    }
    if (n > 1 && remove < 1) {
      ctx.save();
      ctx.globalAlpha *= 1 - remove;
      this.roof(n - 1, 8 * remove);
      ctx.restore();
    }
    const build = part(p, .15, .66);
    this.floor(n - 1, build);
    if (n === 1 && build > .67) {
      ctx.save();
      ctx.globalAlpha *= ease(part(build, .67, 1));
      this.awning(height(1) - 2.4);
      ctx.restore();
    }
    this.shrubs();
    this.scaffold(height(n - 1), p);
    this.dust(part(p, .08, .54), height(n - 1));
    if (p >= .41) {
      const drop = part(p, .48, .76);
      const lift = 28 * (1 - drop ** 2) + 2.5 * bounce(part(p, .76, .85)) + .6 * bounce(part(p, .85, .92));
      ctx.save();
      ctx.globalAlpha *= ease(part(p, .41, .5));
      const flag = part(p, .745, .98);
      if (spec.chain) this.store(lift, flag);
      else this.roof(n, lift, flag);
      ctx.restore();
      this.hoist(n, lift, p);
    }
    this.dust(part(p, .73, 1), height(n));
    this.glints(part(p, .72, 1), -height(n) * K);
  }
}

interface EstateSprite {
  img: HTMLCanvasElement;
  w: number;
  h: number;
  ax: number;
  ay: number;
  scale: number;
}

// Physical pixels, not entries, bound the memory for high-rise neighborhoods.
const cache = new Map<string, EstateSprite>();
const budget = 4_800_000;
let pixels = 0;

/** The alpha hit mask and the drawn sprite share one raster and anchor. */
export function estateSprite(spec: EstateSpec): EstateSprite {
  const count = levels(spec);
  const key = [spec.frame & 7, region(spec.mapId), count, +spec.chain, ownerColor(spec), spec.owner].join('/');
  const hit = cache.get(key);
  if (hit) {
    cache.delete(key);
    cache.set(key, hit);
    return hit;
  }
  const img = document.createElement('canvas');
  const ax = 32 * density, ay = (spec.chain ? 51 : count ? 31 + count * 13 : 38) * density;
  const w = img.width = ax * 2, h = img.height = ay + 25 * density;
  const ctx = img.getContext('2d')!;
  ctx.setTransform(S * density, 0, 0, S * density, ax, ay);
  new Model(ctx, spec).paint(1);
  while (pixels + w * h > budget && cache.size) {
    const key = cache.keys().next().value!;
    const old = cache.get(key)!;
    pixels -= old.w * old.h;
    cache.delete(key);
  }
  const sprite = { img, w, h, ax, ay, scale: 1 / density };
  cache.set(key, sprite);
  pixels += w * h;
  return sprite;
}

export function paintEstate(ctx: Ctx, spec: EstateSpec, x: number, y: number, zoom: number, progress = 1) {
  ctx.save();
  if (progress >= 1) {
    const sprite = estateSprite(spec);
    const s = zoom * sprite.scale;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(sprite.img, x - sprite.ax * s, y - sprite.ay * s, sprite.w * s, sprite.h * s);
  } else {
    ctx.translate(x, y);
    ctx.scale(S * zoom, S * zoom);
    new Model(ctx, spec).paint(clamp(progress));
  }
  ctx.restore();
}
