import { describe, expect, it } from 'vitest';
import { edgePicks } from './edge-picks';

function target(i: number, x: number, y: number) {
  return { i, x, y, rx: 32, ry: 16, top: y - 78 };
}

describe('map picks near the edge of the screen', () => {
  it('labels a sliver of a ring, a head below the viewport, and a cropped face', () => {
    const taps = [target(3, -23, 280), target(8, 520, 740), target(5, 740, 60), target(7, 966, 140)];
    expect(edgePicks(taps, 960, 700).map(t => [t.i, t.arrow])).toEqual([[3, '◀'], [8, '▼'], [5, '▲'], [7, '▶']]);
  });
  it('leaves a fully visible actor alone and never adds candidates', () => {
    expect(edgePicks([target(0, 340, 320)], 800, 620)).toEqual([]);
    expect(edgePicks([], 360, 440)).toEqual([]);
  });
  it('keeps overlapping markers separate and below the hint on a small screen', () => {
    const spots = Array.from({ length: 12 }, (_, i) => target(i, 8, 60));
    const tags = edgePicks(spots, 340, 375);
    expect(tags).toHaveLength(spots.length);
    for (const a of tags) {
      expect(a.x >= 6 && a.x + 100 <= 334 && a.y >= 58 && a.y + 36 <= 369).toBe(true);
      for (const b of tags) if (a.i !== b.i) expect(Math.abs(a.x - b.x) >= 106 || Math.abs(a.y - b.y) >= 42).toBe(true);
    }
  });
});
