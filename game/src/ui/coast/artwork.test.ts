import { describe, expect, it } from 'vitest';
import { pipPositions } from './dice';
import { icon, toolArtwork } from './icons';
import { markerFor, markerSvg } from './markers';

describe('board artwork', () => {
  it('keeps all 17 normal squares at their original footprints', () => {
    const dimensions = [[124,92], [123,91], [124,92], [124,92], [124,92],
      [62,47], [62,47], [62,47], [124,92], [46,34], [46,34], [46,34],
      [124,92], [124,92], [124,92], [124,92], [41,30]];
    dimensions.forEach(([width, height], index) => {
      const art = markerSvg(index*2+1)!;
      expect([art.width, art.height]).toEqual([width, height]);
      expect(art.svg).not.toMatch(/(undefined|NaN|@\w+)/);
      expect(markerSvg(index*2)).toBeUndefined();
    });
    for (const id of [34,35,36,41,43,58,9017]) expect(markerSvg(id)).toBeUndefined();
  });
  it('distinguishes the Taiwan ward from park pads and the hospital road event', () => {
    const ward = { ref: 8001, event: 0, aux: 1 };
    const art = markerSvg(markerFor(ward))!;
    expect(art.svg).not.toBe(markerSvg(1)!.svg);
    expect([art.width, art.height]).toEqual([124, 92]);
    expect(ward).toEqual({ ref: 8001, event: 0, aux: 1 });
    expect(markerFor({ ...ward, ref: 0 })).toBe(1);
    expect(markerFor({ ...ward, event: 5, aux: 9 })).toBe(9);
    expect(markerFor({ ...ward, aux: 33 })).toBe(33);
  });
  it('preserves the voucher amounts and the three mini-game IDs', () => {
    for (const [aux, value] of [[19,50],[21,30],[23,10],[11,1],[15,2],[13,3]]) {
      expect(markerSvg(aux)!.svg).toContain(`>${value}</text>`);
    }
  });
  it('every remote die has the right number of distinct pips in its own 3 × 3 grid', () => {
    for (let i = 1; i <= 6; ++i) {
      expect(new Set(pipPositions[i]).size).toBe(i);
      expect(pipPositions[i].every(p => Number.isInteger(p) && p >= 0 && p <= 8)).toBe(true);
    }
  });
  it('gives each instance its own set of gradients even when a tool is repeated', () => {
    const ids = new Set<string>();
    for (const art of [icon('tools'),icon('tools'), ...Array.from({length:15},(_,i) => toolArtwork(i+2))]) {
      expect(art).toContain('<svg');
      expect(art).not.toMatch(/(undefined|NaN|@\w+)/);
      const own = new Set([...art.matchAll(/id="([^"]+)"/g)].map(m => m[1]));
      expect(own.size).toBeGreaterThan(0);
      for (const m of art.matchAll(/url\(#([^)]+)\)/g)) expect(own.has(m[1])).toBe(true);
      for (const id of own) {
        expect(ids.has(id)).toBe(false);
        ids.add(id);
      }
    }
    for (const frame of [0,1,17,101]) expect(toolArtwork(frame)).toBe('');
  });
});
