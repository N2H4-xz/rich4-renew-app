import { describe, expect, it } from 'vitest';
import { countdownSize, rollPosition, type RollPawn } from './roll-placement';

describe('GO over a crowded board', () => {
  it('preserves the default anchor when there is nothing in the way', () => {
    const at = { x: 400, y: 310, zoom: 1.25, neighbours: [] };
    expect(rollPosition(at, 800, 550, 104, 80, false)).toEqual({ x: 348, y: 127.5, w: 104, h: 80 });
  });

  it('keeps a readable gap above the countdown even at minimum text size', () => {
    for (const zoom of [.42, .64, 1, 1.55, 2, 3.1]) {
      const height = 80 * zoom + countdownSize(zoom) + Math.max(2, zoom);
      const at = { x: 700, y: 540, zoom, countdownHeight: height, neighbours: [] };
      const g = rollPosition(at, 1400, 900, 182, 140, false);
      expect(g.y + g.h).toBeLessThanOrEqual(at.y - height - 7);
    }
  });

  it('clears both helmets and both timers through eight views, with room for the grip', () => {
    for (const [width, height, zoom, w] of [[1720, 900, 2.12, 176], [1060, 710, 1.58, 138], [390, 510, 1.05, 103], [320, 336, .8, 92], [568, 242, .62, 99]]) {
      const pawn = (x: number, y: number): RollPawn => ({ x, y, zoom, countdownHeight: 80 * zoom + countdownSize(zoom) + 2 });
      const hero = pawn(width * .5, height * .59);
      for (let dir = 0; dir < 8; dir++) {
        const angle = Math.PI * dir / 4;
        const other = pawn(hero.x + 65 * zoom * Math.cos(angle), hero.y + 46 * zoom * Math.sin(angle));
        const g = rollPosition({ ...hero, neighbours: [other] }, width, height, w, w * 60 / 78, false);
        const left = g.x - w * 12 / 78;
        expect(left).toBeGreaterThanOrEqual(0);
        expect(g.x + w).toBeLessThanOrEqual(width + .01);
        expect(g.y).toBeGreaterThanOrEqual(0);
        expect(g.y + g.h).toBeLessThanOrEqual(height + .01);
        for (const q of [hero, other]) {
          expect(g.x + w <= q.x - 36 * zoom || left >= q.x + 36 * zoom ||
            g.y + g.h <= q.y - q.countdownHeight! - 6 || g.y >= q.y + 10 * zoom).toBe(true);
        }
      }
    }
  });

  it('keeps the full speed switch on the board when panning or zooming out', () => {
    for (const x of [-300, 0, 12, 280, 650]) {
      const g = rollPosition({ x, y: 32, zoom: 1.3, neighbours: [] }, 320, 390, 102, 78, true);
      expect(g.x).toBeGreaterThanOrEqual(102 * .46);
      expect(g.x + g.w).toBeLessThanOrEqual(320);
      expect(g.y).toBeGreaterThanOrEqual(0);
    }
  });
});
