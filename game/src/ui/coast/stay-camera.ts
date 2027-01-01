/** Minimum temporary magnification for a seated figure near the boundary of the
 * rotated board. Only use it when the projected head would clip. Some angles
 * move the subject farther out as we zoom in, so keep the best valid view. */
export function stayScale(base: number, footY: (zoom: number) => number): number {
  let best = 1, most = -Infinity;
  for (let step = 0; step <= 18; step++) {
    const scale = 1 + step / 50, zoom = scale * base;
    // 76 above the feet, plus 8 for the marker's bounce and 1 for its stroke.
    const margin = footY(zoom) - 85 * zoom;
    if (margin > most) { most = margin; best = scale; }
    if (margin >= 10) break;
  }
  return best;
}

export interface StaySubject { x: number; y: number; zoom: number; building?: { x: number; y: number } }

/** Keep the usual two-thirds position if possible. Reserve room for the box's
 * crest, the pointer above the head and a little shadow below the feet. */
function usualNotice(
  width: number, height: number, w: number, h: number, pad: number,
  { x, y, zoom }: StaySubject,
) {
  const top = 34, bottom = Math.max(top, height - pad - h);
  const normal = Math.max(top, Math.min(bottom, 2 * height / 3 - h / 2));
  const head = y - 85 * zoom - 14, feet = y + 18 * zoom + 22;
  const clear = w / 2 + 42 * zoom + 12;
  if (Math.abs(width/2 - x) >= clear || normal + h <= head || normal >= feet) {
    return { top: normal, dx: 0 };
  }
  if (feet <= bottom) return { top: feet, dx: 0 };
  if (head - h >= top) return { top: Math.max(top, Math.min(head - h, height / 3 - h / 2)), dx: 0 };
  const room = Math.max(0, (width - w) / 2 - 10);
  const dx = x >= width/2 ? x - clear - width/2 : x + clear - width/2;
  if (Math.abs(dx) <= room) return { top: normal, dx };
  // A short portrait/landscape split view may not have a completely clear slot.
  return { top: head - top > bottom + h - feet ? top : bottom, dx: Math.sign(dx)*room };
}

/** In a rotated view the hospital or jail can be directly below the pawn.
 * Keep the normal position if clear, then try the nearest free edge. */
export function stayNotice(width: number, height: number, w: number, h: number, pad: number, subject: StaySubject) {
  const pos = usualNotice(width, height, w, h, pad, subject);
  const { x, y, zoom: z, building: b } = subject;
  if (!b) return pos;
  const obstacles = [
    { x, r: 42*z + 12, above: y - 85*z - 14, below: y + 18*z + 22 },
    { x: b.x, r: 54*z + 8, above: b.y - 88*z - 12, below: b.y + 32*z + 8 },
  ];
  const blocked = (cx: number, top: number) => obstacles.some(q =>
    Math.abs(cx - q.x) + .01 < w/2 + q.r && top + h > q.above + .01 && top < q.below - .01);
  const initial = width/2 + pos.dx;
  if (!blocked(initial, pos.top)) return pos;
  const xs = [initial, width/2], ys = [pos.top];
  for (const q of obstacles) {
    xs.push(q.x - q.r - w/2, q.x + q.r + w/2);
    ys.push(q.above - h, q.below);
  }
  let best = pos, cost = Infinity;
  for (const cx of xs) for (const top of ys) {
    if (cx < w/2 + 8 || cx > width - w/2 - 8 || top < 34 || top + h > height - pad || blocked(cx, top)) continue;
    const d = (cx-initial)**2 + (top-pos.top)**2;
    if (d < cost) { best = { dx: cx - width/2, top }; cost = d; }
  }
  return best;
}
