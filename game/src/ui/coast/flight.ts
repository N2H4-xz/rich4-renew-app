/** Pure presentation math. Each die has a single angular momentum axis and a
 * short, dissipative rebound. The supplied face is never sampled or changed. */
export type V = [number, number, number];
export type Face = { value: number; n: V; u: V; v: V };
export type Point = { x: number; y: number };
const X: V = [1,0,0], Y: V = [0,1,0], Z: V = [0,0,1];
const neg = ([x,y,z]: V): V => [-x,-y,-z];
const limit = (t: number) => Math.max(0, Math.min(1,t));
const lerp = (a: number, b: number, t: number) => a + (b-a)*t;
const { sin, cos, PI } = Math;
const rest = [[0,0], [0,0], [0,-1], [-1,0], [1,0], [0,1], [0,2]];

export interface Flight {
  first: number;
  second: number;
  end: number;
  axis: V;
  spin: number;
  twist: number;
  apex: number;
  stagger: number;
}

export function flight(index: number, serial = 0): Flight {
  // Pose variations are local to this view. Replays never advance the game RNG.
  const a = serial * 1.927 + index * 2.47 + .31;
  const tilt = .7 + .46 * cos(a), sign = (serial + index) % 2 ? 1 : -1;
  const axis: V = [cos(tilt), sin(tilt) * sign, .32 * sin(1.54*a)];
  const len = Math.hypot(...axis);
  return {
    first: .57 + .033 * sin(a), second: .824 + .025 * sin(a-1), end: .978 + .022 * cos(1.7*a),
    axis: [axis[0]/len,axis[1]/len,axis[2]/len],
    spin: 7.54 + 1.29 * cos(a*2.14), twist: sign * (.24 + .123 * sin(1.69*a)),
    apex: 1.96 + .29 * cos(a), stagger: .099 * sin(2.9*a),
  };
}

function angle(t: number, f: Flight) {
  // Free rotation until the first strike. On contact the speed drops, then
  // reverses very briefly as the die tips over its last bevel.
  if (t < f.first) return 1.31 + (1 - t / f.first) * f.spin;
  if (t < f.second) return lerp(1.31, -.184, (t-f.first)/(f.second-f.first));
  if (t < f.end) {
    const u = (t-f.second)/(f.end-f.second);
    return -.184 * (1-u)**2 * cos(4.66*u);
  }
  return 0;
}

/** A rigid basis. Opposite faces stay opposite even in edge-on projections. */
export function orientDice(result: number, progress: number, index: number, f = flight(index)): Face[] {
  const [rx,ry] = rest[result] ?? rest[1];
  const h = rx * PI/2, k = ry * PI/2;
  const spin = angle(limit(progress),f), c = cos(spin), s = sin(spin);
  const [u,v,w] = f.axis;
  const table = .298, yaw = f.twist;
  const turn = ([a,b,d]: V): V => {
    const e = b*cos(h) - d*sin(h), r = b*sin(h) + d*cos(h);
    const l = a*cos(k) + r*sin(k), m = r*cos(k) - a*sin(k);
    const x = l*cos(yaw) - e*sin(yaw), y = l*sin(yaw) + e*cos(yaw);
    const dot = (x*u + y*v + m*w) * (1-c);
    const xx = x*c + (v*m-w*y)*s + u*dot;
    const yy = y*c + (w*x-u*m)*s + v*dot;
    const zz = m*c + (u*y-v*x)*s + w*dot;
    return [xx, yy*cos(table)-zz*sin(table), yy*sin(table)+zz*cos(table)];
  };
  const x = turn(X), y = turn(Y), z = turn(Z);
  return [
    {value:1,n:z,u:x,v:y}, {value:6,n:neg(z),u:neg(x),v:y},
    {value:2,n:x,u:neg(z),v:y}, {value:5,n:neg(x),u:z,v:y},
    {value:3,n:neg(y),u:x,v:z}, {value:4,n:y,u:x,v:neg(z)},
  ].filter(f => f.n[2] > .00001).sort((a,b) => a.n[2] - b.n[2]);
}

/** Distance from centre to the lowest point, including the .112 round bevel. */
export function support(faces: Face[]) {
  const { n,u,v } = faces[faces.length-1];
  return .112 + .388 * (Math.abs(n[1]) + Math.abs(u[1]) + Math.abs(v[1]));
}

export function liftAt(t: number, f: Pick<Flight,'first'|'second'|'end'> = {first:.63,second:.88,end:1}) {
  if (t <= 0 || t >= f.end) return 0;
  const [a,b] = t < f.first ? [0,f.first] : t < f.second ? [f.first,f.second] : [f.second,f.end];
  // A single gravitational acceleration gives successively shorter, lower arcs.
  return 4 * (t-a) * (b-t) / f.first**2;
}

export function layout(count: number, start: Point, hand: Point | undefined, w: number, h: number, zoom: number, serial: number) {
  const size = Math.min(70, Math.max(38, 40 * zoom), w / (count*1.625+1.12), h / 5.55);
  const spread = 1.625 * size;
  const margin = (count-1) * spread * .5 + .94 * size;
  const dir = hand && Math.abs(hand.x) > 4 ? Math.sign(hand.x) : serial % 2 ? -1 : 1;
  const offset = (count === 1 ? 1.94 : .24)*size;
  const cx = Math.max(margin, Math.min(w-margin, start.x + dir * offset));
  const floor = Math.min(h - .4 * size, Math.max(size*3.05, start.y + (count > 1 ? 2.18 : 1.92)*size));
  const sx = Math.min(w - .76 * size, Math.max(.76 * size, start.x + (hand?.x ?? (dir*12))*zoom));
  // The hand is a projected rig joint. A fixed offset would leave a visible
  // gap under a driver's glove, especially on a close camera.
  const release = (hand?.y ?? -17) * zoom;
  const sy = Math.max(.84*size, Math.min(h-.86*size, start.y + release));
  // A moving shadow starts on the road beside the wheels, below the wrist.
  const ground = Math.min(floor, Math.max(start.y + .18*size, sy + size*.42));
  // Keep a die in the hand proportional to the pawn, even when the
  // readable landed cube has a minimum screen size on a distant board.
  const grip = Math.min(1, 27*zoom/size);
  return {size, spread, cx, floor, sx, sy, ground, count, w, dir, grip};
}

export function trajectory(l: ReturnType<typeof layout>, index: number, t: number, result: number, f: Flight) {
  const {size,spread,cx,floor,sx,sy,count} = l;
  const k = index - (count - 1) * .5;
  const p = limit(t/f.first), q = limit((t-f.first)/(f.second-f.first)), r = limit((t-f.second)/(f.end-f.second));
  const travel = .797*p + .178*q + .025*(2*r-r*r);
  // Sideways separation uses one clock for the handful. Separate impact
  // times must not pull the inner die through its neighbour near a viewport edge.
  const reach = limit(t/.57), roll = limit((t-.57)/.37);
  const seed = (count === 1 ? .22 : count === 2 ? .136 : .095)*l.grip;
  const growth = seed + (1-seed) * (1 - (1-reach)**1.12);
  const fan = growth + .024 * Math.sin(PI * reach);
  const half = spread * fan * (count-1) * .5 + size * growth * .83;
  const middle = lerp(sx,cx,.8*reach + .2*(2*roll-roll*roll))
    + l.dir * size * (count === 1 ? .331 : .32) * 4 * reach * (1-reach)**2;
  // Start together at the throwing hand, then separate well before landing.
  const finalY = floor + size * f.stagger;
  const floorY = lerp(l.ground, finalY, travel);
  const faces = orientDice(result,t,index,f);
  const radius = support(faces) * growth * size;
  const x = Math.max(half, Math.min(l.w-half,middle)) + k * spread * fan;
  // During free flight the centre of mass follows a parabola, independent of
  // which corner is down. On the board the rotating hull follows its contact.
  const outward = k * l.dir;
  // Fan the inside dice towards the viewer, below the rider's eyeline. The
  // outside die has a taller visible arc alongside the silhouette.
  // A low underhand pitch travels out before it rises. The same lower
  // arc also clears the driver's cheek on a single-die turn.
  const depth = count === 1 ? .346*l.grip : outward < 0 ? .12 : .163 + .439 * limit(outward);
  const peak = Math.min(f.apex * size * depth, Math.max(0, (.68*sy + .32*finalY) - .99*size));
  const lift = liftAt(t,f) * peak;
  const impact = lerp(l.ground,finalY,.797) - size * support(orientDice(result,f.first,index,f));
  const airborne = lerp(sy,impact,p) - lift;
  const y = t < f.first ? Math.min(airborne, floorY-radius) : floorY-radius-lift;
  return { x, y, floorY, radius, lift, growth, faces };
}
