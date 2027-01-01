/** The board shares its existing projection, timing, decoder and picking code
 * with these figurines. The atlases are baked by tools/coast/render.py. */
import { decodeImage, releasePic, type Pic } from '../decode';
import { memTier } from '../mem-tier';
import { drawArrival } from './arrival';
import { figureResolution, figurine, type Vehicle } from './figures';
import joints from './figures/joints.json';
import { FOOT_COLS, footRows, K, PawnTrack, releasePoint, type MotionInput, type Pose } from './motion';

type Ctx = CanvasRenderingContext2D;
type Pt = { x: number; y: number };
type Atlas = { head: Pic; body: Pic; event?: Pic };
interface Slot {
  vehicle: Vehicle;
  character: number;
  walk: PawnTrack;
  loading: Promise<void>;
  atlas?: Atlas;
  pose?: Pose;
  boat?: Pic;
  frozen?: boolean;
  reduced?: boolean;
  facing: number;
}
const kinds = ['feet', 'bike', 'car'] as const;
const tau = 2 * Math.PI;
const Z = 1.12;

// The centre of every cell is a calibrated 3D anchor. Only the active means
// of transport is decoded, at a lower physical resolution on memory-limited phones.
async function load(character: number, vehicle: 0 | 1 | 2 | 4, sizes: ReturnType<typeof figureResolution>) {
  const head = figurine('head', character);
  const body = vehicle === 4 ? figurine('loader', 0) : figurine(kinds[vehicle], character);
  if (!head || !body) return;
  const cell = vehicle === 1 || vehicle === 2 ? sizes.vehicle : sizes.feet;
  const full = vehicle === 1 || vehicle === 2 ? 176 : 144;
  const cols = vehicle ? 8 : FOOT_COLS;
  const rows = vehicle === 4 ? 27 : vehicle ? 21 : footRows(character);
  const face = sizes.head;
  const event = figurine('event', character);
  const [facePic, bodyPic, reaction] = await Promise.all([
    decodeImage(head, face === 208 ? undefined : { w: face * 8, h: face * 6 }).catch(() => null),
    decodeImage(body, cell === full ? undefined : { w: cell * cols, h: cell * rows }).catch(() => null),
    event ? decodeImage(event, sizes.feet === 144 ? undefined : { w: sizes.feet * 8, h: sizes.feet * 3 }).catch(() => undefined) : undefined,
  ]);
  if (facePic && bodyPic) return { head: facePic, body: bodyPic, event: reaction };
  if (reaction) releasePic(reaction);
  if (facePic) releasePic(facePic);
  if (bodyPic) releasePic(bodyPic);
}
function dispose(atlas?: Atlas) {
  if (atlas) { releasePic(atlas.head); releasePic(atlas.body); if (atlas.event) releasePic(atlas.event); }
}

function cell(ctx: Ctx, img: Pic, i: number, n: number, size: number, pivot: number) {
  const u = img.width / n;
  ctx.drawImage(img, (i % n) * u, Math.floor(i / n) * u, u, u, -size * .5, -pivot, size, size);
}

function shadow(ctx: Ctx, x: number, y: number, rx: number, ry: number, alpha: number) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(rx, ry);
  const g = ctx.createRadialGradient(0, 0, .21, 0, 0, 1);
  g.addColorStop(0, '#3b2444'); g.addColorStop(.64, '#4829409a'); g.addColorStop(1, '#44213f00');
  ctx.globalAlpha *= alpha; ctx.fillStyle = g; ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

function contact(ctx: Ctx, p: Pose, vehicle: Vehicle, reduced: boolean) {
  const c = Math.cos(p.yaw), s = Math.sin(p.yaw);
  ctx.save();
  ctx.transform(c, -K*s, -s, -K*c, 0, 0);
  if (vehicle === 3) {
    shadow(ctx, .82, 2.27, 21.8, 38, .34);
    // A widening double wake, broken into short wavelets. It follows the
    // same distance clock as the hull, so mooring the launch stops the foam.
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(side * 3,-28);
      ctx.quadraticCurveTo(side * 18, -16, side * 17, 13);
      ctx.lineWidth = 2; ctx.strokeStyle = '#c8faffbd'; ctx.stroke();
      if (!reduced && p.speed > 0) {
        for (let i = 0; i < 4; i++) {
          const t = (p.wheel / tau + i * .25) % 1;
          const y = 5 + t * 45, x = side * (14 + t * 13);
          ctx.save();
          ctx.globalAlpha *= Math.sin(t * Math.PI) * p.speed;
          ctx.strokeStyle = '#f7ffff'; ctx.lineWidth = 3 - t;
          ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x+side*1.6,y+4,x+side*4.2,y+7); ctx.stroke();
          ctx.fillStyle = '#c7f7ff'; ctx.beginPath(); ctx.arc(x+side*6, y, 1.7-t, 0, tau); ctx.fill();
          ctx.restore();
        }
      }
    }
  } else if (!vehicle) {
    shadow(ctx, 1.2, 2.2, 21, 17, .31);
    const supports = p.step ?? p.floorToss;
    if (supports) {
      for (const [x,y,weight] of supports.contacts) {
        if (weight > 0) shadow(ctx,x,y,7,10.8,.49 * weight);
      }
    } else {
      for (const sign of [1,-1]) shadow(ctx,5.57 * sign,-sign * 1.5 - 1.2,7,10.8,.49);
    }
  } else {
    const car = vehicle === 2 || vehicle === 4;
    shadow(ctx, .85, 1.8, car ? 29 : 16.5, 36, .43);
    for (const x of (car ? [-16.3,16.3] : [0])) {
      for (const y of [17.77,-17.77]) shadow(ctx, x, y, 6.5, 10, .52);
    }
    // Two short-lived puffs behind the outside tyre during a hard corner.
    if (!reduced && p.speed * Math.abs(p.turn) > .12) {
      ctx.fillStyle = '#fff6dc';
      for (let i = 0; i < 3; i++) {
        const t = (p.wheel / tau + i / 3) % 1;
        ctx.save();
        ctx.globalAlpha *= .51 * Math.sin(Math.PI * t) * Math.abs(p.turn);
        ctx.beginPath();
        ctx.arc((car ? 15 : 3) * Math.sign(p.turn) + i - 1, 22 + t * 20, 1.2 + t * 4.7, 0, tau);
        ctx.fill(); ctx.restore();
      }
    }
  }
  ctx.restore();
}

function projection(yaw: number, x: number, y: number, z: number): Pt {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return { x: c*x - s*y, y: -K * (s*x + c*y + Z*z) };
}

function hubs(ctx: Ctx, p: Pose, car: boolean) {
  const s = Math.sin(p.yaw), c = Math.cos(p.yaw);
  if (Math.abs(s) < .24) return;
  const near = -Math.sign(s);
  for (const end of [-1,1]) {
    const center = projection(p.yaw, near * (car ? 20.23 : 3.89), end * (car ? 17.7 : 17.93), 8.25);
    ctx.save();
    // Project the wheel's Y/Z plane, then rotate its three hub spokes in
    // that plane. The distance-to-angle ratio is the actual tyre radius.
    ctx.transform(-s, -K*c, 0, -K*Z, center.x, center.y);
    ctx.rotate(p.wheel);
    ctx.globalAlpha *= Math.min(1, (Math.abs(s) - .24) * 2.3);
    ctx.strokeStyle = '#fff4cd'; ctx.lineWidth = 1.23; ctx.lineCap = 'round';
    for (let j=0; j<3; j++) {
      ctx.rotate(tau/3);
      ctx.beginPath(); ctx.moveTo(1.36,0); ctx.lineTo(3.5,.44); ctx.stroke();
    }
    ctx.restore();
  }
}

function paint(ctx: Ctx, slot: Slot, contactShadow: boolean) {
  const { atlas, pose: p } = slot;
  const vehicle = p?.eventCell !== undefined ? 0 : slot.boat ? 3 : slot.vehicle;
  if (!atlas || !p) return;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.translate(p.dx,p.dy);
  if (contactShadow) contact(ctx, p, vehicle, !!slot.reduced);
  if (slot.frozen) ctx.filter = 'saturate(.34) brightness(.88)';
  ctx.rotate(p.lean);
  let head: Pt;
  if (!vehicle) {
    if (p.eventCell !== undefined && atlas.event) cell(ctx, atlas.event, p.eventCell, 8, 80, 54);
    else cell(ctx, atlas.body, p.body, FOOT_COLS, 80, 54);
    if (p.step) {
      const [x,y,z] = p.step.head;
      head = projection(p.yaw, x,y,z);
    } else {
      const [x,y] = p.floorToss?.anchor ?? joints.still[p.body];
      head = {x,y};
    }
  } else {
    const car = vehicle === 2 || vehicle === 4;
    ctx.translate(0, p.ride);
    cell(ctx, slot.boat ?? atlas.body, p.body, 8, 92, 56);
    if (!slot.boat) hubs(ctx, p, car);
    head = slot.boat ? projection(p.yaw, 0, 5.2, 56) : projection(p.yaw, 0, car ? 2.6 : 1.8, car ? 56 : 58);
  }
  ctx.translate(head.x, head.y + p.heave);
  ctx.rotate(p.roll);
  cell(ctx, atlas.head, p.head, 8, 64, slot.character === 8 ? 35 : 32);
  ctx.restore();
}

/** Owned by a single view, so leaving the game releases the active figures. */
export class Pawns {
  private slots = new Map<number, Slot>();
  private launch?: Pic;
  private launchReady?: Promise<void>;
  private closed = false;
  private sizes: ReturnType<typeof figureResolution>;

  constructor(players: number, water: boolean) {
    this.sizes = figureResolution(players, memTier().figureBytes, water);
  }

  prepareWater() {
    // One shared boat per map. Keep the land vehicle ready on a crossing.
    const url = figurine('skiff', 0);
    if (!url) return;
    const cell = this.sizes.vehicle;
    return this.launchReady ??= decodeImage(url, cell === 176 ? undefined : {w:8*cell, h:21*cell})
      .then(p => { if (this.closed) releasePic(p); else this.launch = p; }, () => {});
  }

  prepare(id: number, character: number, vehicle: Vehicle) {
    const old = this.slots.get(id);
    if (vehicle === 3) {
      void this.prepareWater();
      if (old?.character === character) return old.loading;
      vehicle = 0;
    }
    if (old?.character === character && old.vehicle === vehicle) return old.loading;
    dispose(old?.atlas);
    const slot: Slot = { character, vehicle, facing: 0, walk: new PawnTrack(), loading: Promise.resolve() };
    this.slots.set(id, slot);
    slot.loading = load(character, vehicle, this.sizes).then(atlas => {
      if (this.slots.get(id) === slot) slot.atlas = atlas;
      else dispose(atlas);
    });
    return slot.loading;
  }

  loaded(id: number, vehicle: Vehicle) {
    return !!this.slots.get(id)?.atlas && (vehicle !== 3 || !!this.launch);
  }

  draw(ctx: Ctx, id: number, input: MotionInput, at: Pt, zoom: number,
       arrival?: { progress: number; color: number }) {
    // A reaction has its own clothes in every atlas. Never discard a driver's
    // loaded rig just for the brief still between a blast and the ambulance.
    if (!input.event || this.slots.get(id)?.character !== input.character) void this.prepare(id, input.character, input.vehicle);
    const slot = this.slots.get(id)!;
    slot.pose = slot.walk.sample(input);
    slot.facing = (input.dir - input.rot) & 7;
    slot.boat = input.vehicle === 3 ? this.launch : undefined;
    if (!slot.atlas || (input.vehicle === 3 && !slot.boat) || (input.event && !slot.atlas.event)) return false;
    slot.frozen = input.frozen;
    slot.reduced = input.reduced;
    ctx.save(); ctx.translate(at.x, at.y); ctx.scale(zoom, zoom);
    if (arrival) {
      drawArrival(ctx, arrival.progress, at.y/zoom, input.character, arrival.color, !!input.vehicle,
        contact => paint(ctx, slot, contact));
    } else paint(ctx, slot, true);
    ctx.restore();
    return true;
  }

  hand(id: number, beat = 8) {
    const slot = this.slots.get(id);
    if (!slot?.pose || !slot.atlas) return;
    return releasePoint(slot.character, slot.boat ? 3 : slot.vehicle, slot.facing, beat);
  }

  ready() {
    return Promise.all([this.launchReady, ...Array.from(this.slots.values(), s => s.loading)]);
  }

  /** A picker only needs one alpha mask per presented pose, without its shadow. */
  mask(id: number) {
    const slot = this.slots.get(id);
    if (!slot?.pose || !slot.atlas) return;
    // A glow and an edge label need only the bounds. Pay for an alpha mask
    // once, when an actual tap reaches this piece, never on every idle frame.
    let mask: HTMLCanvasElement | undefined;
    const actor = slot;
    return {
      get img() {
        if (!mask) {
          mask = document.createElement('canvas');
          mask.width = 192; mask.height = 216;
          const ctx = mask.getContext('2d')!;
          ctx.setTransform(2,0,0,2,96,152);
          paint(ctx, actor, false);
        }
        return mask;
      },
      w: 192, h: 216, ax: 96, ay: 152, scale: .5,
    };
  }

  destroy() {
    for (const s of this.slots.values()) dispose(s.atlas);
    this.slots.clear();
    this.closed = true;
    if (this.launch) releasePic(this.launch);
  }
}
