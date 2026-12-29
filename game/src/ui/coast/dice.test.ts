import { describe, it, expect } from 'vitest';
import { counterOffset, liftAt, orientDice } from './dice';

describe('remaining steps over a crowded road', () => {
  it('clears a face at the bottom edge and holds its lane for this movement', () => {
    const dx = counterOffset(490, 640, 72, 2, [{ x:490, y:705 }], 0);
    expect(Math.abs(dx)).toBeGreaterThanOrEqual(126);
    expect(counterOffset(490, 640, 72, 2, [], dx)).toBe(dx);
    expect(counterOffset(490, 640, 72, 2, [{x:490, y:330}], 0)).toBe(0);
  });
  it('avoids a second pawn and remains on screen when the viewport shrinks', () => {
    const dx = counterOffset(170, 475, 51, 1, [{x:170,y:485},{x:92,y:500}], 0);
    expect(dx).toBeGreaterThan(0);
    expect(dx).toBeLessThan(126);
    expect(counterOffset(110, 295, 43, 1, [], 150)).toBe(0);
  });
});

describe('dice projection', () => {
  for (let result=1; result<=6; result++) {
    it(`lands on the supplied ${result} for every slot`, () => {
      for (let index=0; index<5; index++) {
        const faces = orientDice(result,1,index);
        expect(faces).toHaveLength(3);
        expect(faces[2].value).toBe(result);
        expect(faces[2].n[2]).toBeGreaterThan(.95);
      }
    });
  }
  it('keeps perpendicular unit axes and never projects both opposing faces', () => {
    for (let i=0; i<=36; i++) {
      const faces = orientDice(i%6+1,i/36,i%5);
      for (const {n,u,v,value} of faces) {
        expect(Math.hypot(...n)).toBeCloseTo(1);
        expect(Math.hypot(...u)).toBeCloseTo(1);
        expect(Math.hypot(...v)).toBeCloseTo(1);
        expect(u[0]*v[0]+u[1]*v[1]+u[2]*v[2]).toBeCloseTo(0);
        expect(faces.some(f => f.value + value === 7)).toBe(false);
      }
    }
  });
  it('returns to the board at each impact, with decreasing bounce heights', () => {
    for (const t of [0,.63,.88,1]) expect(liftAt(t)).toBeCloseTo(0);
    expect(liftAt(.315)).toBeGreaterThan(liftAt(.755));
    expect(liftAt(.755)).toBeGreaterThan(liftAt(.94));
    for (let i=0;i<100;i++) expect(liftAt(i/100)).toBeGreaterThanOrEqual(0);
  });
});
