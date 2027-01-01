import { expect, it } from 'vitest';
import { remoteTray } from './remote-tray';

it('leaves the centre of a wide map free for the car and its next squares', () => {
  for (const w of [780, 980, 1704]) {
    const layout = remoteTray(w, 760, 68, 175, 12);
    expect(layout.side).toBe(true);
    const width = 68 + 3*layout.size + 24;
    expect(w/2-width).toBeGreaterThan(80);
  }
});

it('uses the side on landscape phones and a low row when the side is too narrow', () => {
  const landscape = remoteTray(576,214,46,109,6);
  expect(landscape.side).toBe(true);
  expect(2*landscape.size+109+6).toBeLessThanOrEqual(214);
  const row = remoteTray(412,214,46,109,6);
  expect(row).toEqual({side:false,cols:6,size:56});
});

it('preserves the board on a 320 pixel wide phone with the small tray', () => {
  const layout = remoteTray(292,278,30,78,4);
  expect(layout).toEqual({side:false,cols:6,size:40});
});
it('keeps all six controls inside compact map areas', () => {
  for (const [w,h] of [[290,400],[360,550],[400,227],[542,212],[640,310]]) {
    const {cols,size} = remoteTray(w,h,46,109,6);
    const rows = 6 / cols;
    expect(46+cols*size+6*(cols-1)).toBeLessThanOrEqual(w);
    expect(109+rows*size+6*(rows-1)).toBeLessThanOrEqual(h);
    expect(size).toBeGreaterThanOrEqual(38);
  }
});
