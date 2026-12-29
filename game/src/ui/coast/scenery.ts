/**
 * A painted boardwalk for the four road maps. Everything here is static, in
 * map pixels, and is stamped into GroundCache before pads, deeds and actors.
 * In particular, a change of owner never needs to invalidate the ground.
 */
import type { Board } from '../../core/board';
import type { Pt } from '../ground-cache';

interface Road extends Pt {
  start: Pt; end: Pt;
  u: number; v: number; // unit vector along the road
  half: number;
  seed: number;
}
interface Plot extends Pt {
  angle: number; half: number; seed: number;
}
interface Scenery { roads: Road[]; plots: Plot[] }
const cache = new WeakMap<Board, Scenery>();

// Node ids are not necessarily in driving order. Join consecutive strokes,
// keeping a single rounded turn instead of two overlapping round caps.
function joinRoads(roads: Road[]): Road[] {
  const pending = new Set(roads), ordered: Road[] = [];
  for (const first of roads) {
    let next: Road | undefined = first;
    while (next && pending.delete(next)) {
      ordered.push(next);
      const end: Pt = next.end;
      next = roads.find(r => (r.start === end || r.end === end) && pending.has(r));
      if (next?.end === end) [next.start, next.end] = [next.end, next.start];
    }
  }
  return ordered;
}

function layout(board: Board): Scenery {
  const known = cache.get(board);
  if (known) return known;
  const roads: Road[] = [], plots: Plot[] = [];
  const fronts = new Map<number, Pt[]>();
  for (const p of board.nodes) {
    if (p.ref) {
      const front = fronts.get(p.ref) ?? [];
      front.push(p);
      fronts.set(p.ref, front);
    }
    // Preserve the dirt trails and cobbles on the themed boards, as well
    // as the docks and ferry routes (noDrop) on the island boards.
    if (board.mapId > 3 || p.noDrop) continue;
    for (const id of p.adjacent) {
      if (id <= p.id) continue;
      const q = board.nodes[id - 1];
      if (!q || q.noDrop) continue;
      const dx = q.x - p.x, dy = q.y - p.y, length = Math.hypot(dx, dy);
      // Single street segments stop at 88 px. The 100+ px links between
      // special squares have their own ground art, sometimes off the road.
      if (length < 1 || length > 90) continue;
      roads.push({ start: p, end: q, x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, u: dx / length, v: dy / length,
        half: length / 2, seed: p.id * 137 + q.id * 73 });
    }
  }
  // Same centres, orientations and dimensions as BoardView.ownerPlates.
  // The middle of both adjacent stops gives the entrance to a large plot.
  function plot({ x, y, id }: Pt & { id: number }, ref: number, half: number) {
    const front = fronts.get(ref + id);
    if (!front) return;
    let dx = 0, dy = 0;
    for (const p of front) { dx += x - p.x; dy += y - p.y; }
    plots.push({ x, y, half, angle: Math.atan2(dy, dx), seed: id * 41 + board.mapId * 7 });
  }
  for (const l of board.lands) plot(l, 2000, 22);
  for (const f of board.facilities) plot(f, 4000, 43);
  const scene = { roads: joinRoads(roads), plots };
  cache.set(board, scene);
  return scene;
}

type Brush = CanvasRenderingContext2D;
function stroke(ctx: Brush, width: number, ink: string) {
  ctx.lineWidth = width;
  ctx.strokeStyle = ink;
  ctx.stroke();
}

const asphalt = ['#4b6072', '#505e70', '#535975', '#465e69'];

function streets(ctx: Brush, roads: Road[], down: Pt, mapId: number) {
  // Lay each coat across the entire junction. A separate casing per
  // segment would leave raised kerbs cutting through the bends and forks.
  ctx.lineCap = ctx.lineJoin = 'round';
  function run(depth: number) {
    ctx.beginPath();
    const dx = depth * down.x, dy = depth * down.y;
    let last: Pt | undefined;
    for (const { start, end } of roads) {
      if (start !== last) ctx.moveTo(start.x + dx, start.y + dy);
      ctx.lineTo(end.x + dx, end.y + dy);
      last = end;
    }
  }
  run(2.4);
  stroke(ctx, 48, 'rgba(30,47,45,.27)');
  run(1.1);
  stroke(ctx, 46.5, '#83603c');
  run(0);
  stroke(ctx, 46, '#ad8346');
  stroke(ctx, 44, '#ffe49d');
  stroke(ctx, 41, '#fff4c7');

  // Score the kerb stones before paving. At an acute turn the overlapping
  // asphalt then covers the seams that would otherwise run into the lane.
  ctx.lineCap = 'butt';
  ctx.beginPath();
  for (const { x, y, u, v, half } of roads) {
    const stones = Math.round(half / 6.8);
    for (let j = 1; j < stones; j++) {
      const t = half * (2 * j / stones - 1);
      for (const side of [-1, 1]) {
        const cx = x + u * t, cy = y + v * t;
        ctx.moveTo(cx - v * side * 20, cy + u * side * 20);
        ctx.lineTo(cx - v * side * 22.5, cy + u * side * 22.5);
      }
    }
  }
  stroke(ctx, 1.1, 'rgba(118,72,39,.48)');

  ctx.lineCap = 'round';
  run(0);
  stroke(ctx, 39.5, '#2b394c');
  stroke(ctx, 37, asphalt[mapId]);
  stroke(ctx, 32, 'rgba(221,231,245,.045)');
  stroke(ctx, 22, 'rgba(221,231,245,.035)');

  // Flecks of aggregate, fixed per segment. No calls to the game's RNG.
  ctx.lineCap = 'butt';
  ctx.beginPath();
  for (const { x, y, u, v, half, seed } of roads) {
    let k = seed;
    for (let i = 0; i < 14; i++) {
      k = Math.imul(k, 1664525) + 1013904223;
      const along = (k & 255) / 128 * half - half, across = ((k >> 8) & 255) / 8 - 16;
      const cx = x + along * u - across * v, cy = y + along * v + across * u;
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + u * 1.6, cy + v * 1.6);
    }
  }
  stroke(ctx, 1, 'rgba(241,237,215,.15)');
  // One ivory dash per step keeps even a diagonal street easy to count.
  ctx.beginPath();
  for (const { x, y, u, v, half } of roads) {
    const r = Math.min(8, half * .26);
    ctx.moveTo(x - u * r, y - v * r);
    ctx.lineTo(x + u * r, y + v * r);
  }
  stroke(ctx, 4, 'rgba(43,53,67,.4)');
  stroke(ctx, 2.8, '#fff1c3');
}

function bouquet(ctx: Brush, x: number, y: number, petal: string) {
  function dab(dx: number, dy: number, radius: number, color: string, height = radius, angle = 0) {
    ctx.beginPath();
    ctx.ellipse(x + dx, y + dy, radius, height, angle, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }
  dab(0, 0, 5.9, 'rgba(33,77,44,.45)', 5);
  dab(-3, 1, 4.2, '#24623c', 2.6, -.64);
  dab(1, 2, 4.4, '#368449', 2.9, .65);
  dab(1.5, -1.6, 4.4, '#8dc23c', 2.4, -.92);
  dab(-4, .6, 3.3, '#afdb58', 1.6, -.65);
  for (let i = 0; i < 5; ++i) {
    const a = Math.PI * .4 * i;
    dab(-1 + 1.65 * Math.cos(a), -1.6 + 1.65 * Math.sin(a), 1.55, petal);
  }
  dab(-1, -1.6, 1.2, '#ff9124');
  dab(2.4, 2.8, 1.7, '#fff8dc');
  dab(2.4, 2.8, .75, '#ffbb42');
}

function garden(ctx: Brush, p: Plot, down: Pt, petals: string) {
  const { x, y, angle, half: h, seed } = p;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  // Project the sun onto the local axes, so the raised rim stays lit
  // from the top of the screen when the board is turned.
  const c = Math.cos(angle), s = Math.sin(angle);
  const dx = down.x * c + down.y * s, dy = down.y * c - down.x * s;
  const rim = ctx.createLinearGradient(-dx * h, -dy * h, dx * h, dy * h);
  rim.addColorStop(0, '#fff5bf');
  rim.addColorStop(.48, '#f6dc91');
  rim.addColorStop(1, '#d2a65c');
  ctx.beginPath();
  ctx.roundRect(-h, -h, h * 2, h * 2, 4);
  // Translucent glaze retains the regional grass, sand and soil within.
  ctx.fillStyle = seed % 2 ? 'rgba(212,234,114,.11)' : 'rgba(170,220,116,.12)';
  ctx.fill();
  stroke(ctx, 4.3, 'rgba(55,73,38,.68)');
  ctx.lineWidth = 2.3;
  ctx.strokeStyle = rim;
  ctx.stroke();
  if (seed % 3 === 0 || h > 22) {
    bouquet(ctx, h - 7, (h - 7) * (seed % 2 ? 1 : -1), petals);
  }
  ctx.restore();
}

/** The supplied area is the four world-space corners of one cached chunk. */
export function paintScenery(ctx: Brush, board: Board, area: readonly Pt[]): void {
  if (board.mapId < 0 || board.mapId === 4 || board.mapId > 7 || board.levels || !area.length) return;
  const scene = layout(board);
  let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
  for (const { x, y } of area) {
    left = Math.min(left, x); right = Math.max(right, x);
    top = Math.min(top, y); bottom = Math.max(bottom, y);
  }
  const visible = ({ x, y }: Pt, pad: number) =>
    x + pad >= left && x - pad <= right && y + pad >= top && y - pad <= bottom;
  // Include the full stroke and shadow even if the centreline sits just
  // outside this tile. Adjacent chunks must see the same overhanging art.
  const roads = scene.roads.filter(r => visible(r, r.half + 28));
  const plots = scene.plots.filter(p => visible(p, p.half * Math.SQRT2 + 4));
  if (!roads.length && !plots.length) return;
  const { b, d } = ctx.getTransform(), norm = Math.hypot(b, d) || 1;
  const down = { x: b / norm, y: d / norm };
  ctx.save();
  const petals = board.mapId === 2 ? '#ffb2c0' : board.mapId === 1 ? '#ff977c' : '#ffec8b';
  for (const p of plots) garden(ctx, p, down, petals);
  if (roads.length) streets(ctx, roads, down, board.mapId);
  ctx.restore();
}
