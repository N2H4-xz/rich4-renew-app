import type { PickSpot } from '../../core/types';
import type { Shape } from '../pick-hit';

export type ShowTargets = (indices: number[], shapes: (Shape | null)[], w: number, h: number) => void;

type Target = { i: number; x: number; y: number; rx: number; ry: number; top: number };
type Tag = { i: number; x: number; y: number; arrow: string };

const width = 100, height = 36, pad = 6;
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));

/** Only place labels for allowed actors with a cropped ring or head. Leave room for the cancel strip. */
export function edgePicks(targets: Target[], w: number, h: number): Tag[] {
  const tags: Tag[] = [];
  const right = w - width - pad, bottom = h - height - pad, top = Math.min(58, bottom);
  for (const t of targets) {
    const dx = Math.min(t.x - t.rx, w - t.x - t.rx);
    const dy = Math.min(t.top, h - t.y - t.ry);
    if (Math.min(dx, dy) >= 0) continue;
    const side = dx < dy;
    const left = t.x < w / 2, above = t.top < h - t.y - t.ry;
    const arrow = side ? (left ? '◀' : '▶') : (above ? '▲' : '▼');
    const x = side ? (left ? pad : right) : clamp(Math.round(t.x - width / 2), pad, right);
    const y = side ? clamp(Math.round(t.y - t.ry - height / 2), top, bottom) : (above ? top : bottom);
    // Nearest free slot along this edge first. Corner labels belonging to adjoining edges cannot overlap.
    const free = (x: number, y: number) => tags.every(o => Math.abs(x - o.x) >= width + pad || Math.abs(y - o.y) >= height + pad);
    const slots = [{ x, y }];
    if (!free(x, y)) {
      for (let u = 0; u <= right - pad; u += width + pad) {
        for (let v = 0; v <= bottom - top; v += height + pad) {
          slots.push({ x: left ? pad + u : right - u, y: above ? top + v : bottom - v });
        }
      }
      slots.sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
    }
    const pos = slots.find(p => free(p.x, p.y));
    if (pos) tags.push({ ...pos, i: t.i, arrow });
  }
  return tags;
}

/** Reuse the map picker's visibility decision and its normal stacked-target confirmation. */
export function edgeButtons(stage: HTMLElement, spots: PickSpot[], choose: (i: number) => void) {
  const buttons = new Map<number, HTMLButtonElement>();
  let previous = '';
  const show: ShowTargets = (indices, shapes, w, h) => {
    const actors: Target[] = [];
    for (const i of indices) {
      const s = shapes[i];
      if (!s || spots[i].at !== 'actor') continue;
      actors.push({ i, ...s.glow, top: s.pieces[0]?.y ?? s.glow.y - s.glow.ry });
    }
    const positions = edgePicks(actors, w, h);
    const key = positions.map(p => [p.i, p.x, p.y, p.arrow].join(',')).join('|');
    if (key === previous) return;
    previous = key;
    for (const [i, b] of buttons) {
      if (!positions.some(t => t.i === i)) { b.remove(); buttons.delete(i); }
    }
    for (const { i, x, y, arrow } of positions) {
      let b = buttons.get(i);
      if (!b) {
        b = document.createElement('button');
        b.className = 'pick-edge';
        b.title = spots[i].label;
        b.textContent = spots[i].label;
        b.addEventListener('click', e => { e.stopPropagation(); choose(i); });
        stage.append(b);
        buttons.set(i, b);
      }
      b.dataset.arrow = arrow;
      b.style.cssText = `left:${x}px;top:${y}px;width:${width}px;height:${height}px`;
    }
  };
  return { show, remove: () => buttons.forEach(b => b.remove()) };
}
