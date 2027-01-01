import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import joints from './figures/joints.json';
import { charmResolution, facilityKey, placeName } from './places';
import { figureResolution } from './figures';
import { FOOT_COLS, footRows } from './motion';
import { harborGround, harborMaps } from './terrain';

// These sheets use extended WebP for alpha. A missing row would otherwise
// silently become invisible during a turn, a throw or the last building level.
function check(file: string, cell: number, cols = 8, rows = 1, transparent = true) {
  const data = readFileSync(new URL(`./${file}.webp`, import.meta.url));
  expect(data.toString('ascii', 8, 16), file).toBe('WEBPVP8X');
  expect(data.readUInt32LE(4) + 8, file).toBe(data.length);
  if (transparent) expect(data[20] & 16, file).toBe(16);
  expect([data.readUIntLE(24,3) + 1, data.readUIntLE(27,3) + 1], file).toEqual([cell * cols, cell * rows]);
}

describe('board miniature sheets', () => {
  it('includes portraits, all directions, blinks and the full throwing sequence for each vehicle', () => {
    for (let i = 0; i < 12; i++) {
      const id = String(i).padStart(2, '0');
      check(`figures/portrait-${id}`, 256, 1);
      check(`figures/head-${id}`, 208, 8, 6);
      check(`figures/event-${id}`, 144, 8, 3);
      check(`figures/feet-${id}`, 144, FOOT_COLS, footRows(i));
      for (const kind of ['bike', 'car']) check(`figures/${kind}-${id}`, 176, 8, 21);
    }
    check('figures/skiff-00', 176, 8, 21);
    check('figures/loader-00', 144, 8, 27);
    expect(joints.still).toHaveLength(32 + 8 * 13);
    expect(joints.still.every(row => row.length === 4 && row.every(Number.isFinite))).toBe(true);
    expect(joints.walk).toHaveLength(12);
  });

  it('fits the land rigs and a shared launch inside each figure budget', () => {
    for (const count of [2,4,6,12]) for (const mb of [24,32,56,160]) {
      const budget = mb * 1024 * 1024;
      const {feet, vehicle, head} = figureResolution(count,budget,true);
      const hull = vehicle ** 2 * 8 * 21;
      const body = Math.max(feet ** 2 * FOOT_COLS * Math.max(...joints.walk.map((_,i) => footRows(i))), hull, feet ** 2 * 8 * 27);
      const bytes = 4 * ((body + head ** 2 * 8 * 6 + feet ** 2 * 8 * 3) * count + hull);
      expect(bytes).toBeLessThanOrEqual(budget);
      expect([feet,vehicle,head].every(n => n%2===0 && n>0)).toBe(true);
    }
  });

  it('covers each road map with a preview and sixteen correctly sized tiles', () => {
    for (const id of harborMaps) {
      const m = harborGround(id)!;
      expect(m.preview).toBeTruthy();
      expect(new Set(m.tiles.flat()).size).toBe(16);
      check(`terrain/isle-${id}-preview`,m.size,1,1,false);
      for (let y=0;y<4;y++) for (let x=0;x<4;x++) {
        check(`terrain/isle-${id}-${x}-${y}`,m.tile*m.scale,1,1,false);
      }
    }
    for (const id of [4,5,6,7,105]) expect(harborGround(id)).toBeUndefined();
  });

  it('includes all map views, firms and travelling objects', () => {
    for (const [lo, hi] of [[144,144], [149,159], [203,224], [233,259]]) {
      for (let i = lo; i <= hi; i++) check(`places/view-${i}`, 252);
    }
    for (let i = 134; i <= 143; i++) check(`places/firm-${i}`, 288);
    for (let i = 1; i <= 18; i++) check(`places/charm-${i}`, charmResolution(i));
  });

  it('pairs every finished facility with foundation, wall and roof sheets', () => {
    const keys = new Set<number>();
    for (let type = 0; type < 5; type++) {
      for (let level = 1; level <= 5; level++) keys.add(facilityKey(type, level));
    }
    expect(keys.size).toBe(17);
    for (const k of keys) {
      check(`places/${placeName('facility', k)}`, 288);
      check(`places/${placeName('parts', k)}`, 240, 8, 3);
    }
  });
});
