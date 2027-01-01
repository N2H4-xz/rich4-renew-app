/** Positions are CSS pixels relative to the board, including the minimum
 * text size used when zooming out. The anchor is the bottom of each pawn. */
export type RollPawn = { x: number; y: number; zoom: number; countdownHeight?: number };
export type RollAnchor = RollPawn & { neighbours: RollPawn[] };
export const countdownSize = (zoom: number) => Math.max(12, Math.round(14 * zoom));

function bounds(p: RollPawn) {
  const radius = Math.max(18, 37 * p.zoom) + 4;
  return {
    left: p.x - radius, right: p.x + radius,
    top: p.y - Math.max(82 * p.zoom, (p.countdownHeight ?? 0) + 8),
    bottom: p.y + 12 * p.zoom + 5,
  };
}

/** Keep the usual GO position until it covers a label or a neighbouring
 * piece. The nearest free spot touches a safe edge of one of these boxes.
 * Include the blue grip (or the sailing switch) in the left-hand margin. */
export function rollPosition(at: RollAnchor, width: number, height: number, w: number, h: number, full: boolean) {
  const extra = w * (full ? .46 : 12 / 78);
  const right = Math.max(0, width - w), bottom = Math.max(0, height - h);
  const left = Math.min(right, extra);
  const boxes = [bounds(at), ...at.neighbours.map(bounds)];
  const cx = Math.max(left, Math.min(at.x - w / 2, right));
  const cy = Math.max(0, Math.min(boxes[0].top - h, bottom));
  let x = cx, y = cy, cost = Infinity;
  const tryAt = (u: number, v: number) => {
    const distance = (cx - u) ** 2 + (cy - v) ** 2;
    if (distance >= cost) return;
    let score = distance;
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      const dx = Math.min(u + w, b.right) - Math.max(u - extra, b.left);
      const dy = Math.min(v + h, b.bottom) - Math.max(v, b.top);
      if (dx > .01 && dy > .01) {
        // In very tight spaces keep the active player legible first.
        score += (i ? 1e8 : 1e11) + dx * dy * (i ? 1e4 : 100);
      }
    }
    if (score < cost) { x = u; y = v; cost = score; }
  };
  tryAt(cx, cy);
  if (cost) {
    const xs = [cx, left, right], ys = [cy, 0, bottom];
    for (const b of boxes) {
      if (b.right + extra <= right && b.right + extra >= left) xs.push(b.right + extra);
      if (b.left - w >= left && b.left - w <= right) xs.push(b.left - w);
      if (b.top - h >= 0 && b.top - h <= bottom) ys.push(b.top - h);
      if (b.bottom >= 0 && b.bottom <= bottom) ys.push(b.bottom);
    }
    for (const u of xs) for (const v of ys) tryAt(u, v);
  }
  return { x, y, w, h };
}
