/** World anchors projected into the minimap's 200 × 200 coordinate space. */
export interface Pin {
  id: number;
  x: number;
  y: number;
}
export const PIN_RADIUS = 7;
const GAP = 2 * PIN_RADIUS + 2;
const clamp = (n: number) => Math.max(8, Math.min(192, n));

/** Give the current seat first choice, then keep each neighbour as close as
 * possible to its real location. The original node stays the click target. */
export function mapPins(pins: Pin[], current: number) {
  const used: Array<Pin & { cx: number; cy: number }> = [];
  const clear = (x: number, y: number) => !(x < 58 && y < 33) &&
    used.every(p => (p.cx - x) ** 2 + (p.cy - y) ** 2 >= GAP ** 2);
  for (const p of [...pins].sort((a,b) => Number(b.id===current)-Number(a.id===current) || a.id-b.id)) {
    let cx = clamp(p.x), cy = clamp(p.y);
    if (!clear(cx,cy)) {
      // Half a circle on an edge, a quarter in a corner. Prefer horizontal
      // separation for coincident players and stay clear of rotate controls.
      outer: for (let d=2;d<=160;d+=2) for (let k=0;k<16;k++) {
        const angle = (k%4)*Math.PI/2 + Math.floor(k/4)*Math.PI/8;
        const x = clamp(p.x + d*Math.cos(angle)), y = clamp(p.y + d*Math.sin(angle));
        if (clear(x,y)) { cx=x; cy=y; break outer; }
      }
    }
    used.push({...p,cx,cy});
  }
  return used.reverse();
}

export function mapTarget(pins: ReturnType<typeof mapPins>, x: number, y: number) {
  const hit = pins.find(p => (x-p.cx)**2 + (y-p.cy)**2 <= (PIN_RADIUS+1)**2);
  return hit ? {x:hit.x, y:hit.y} : {x,y};
}
