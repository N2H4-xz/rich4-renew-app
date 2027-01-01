import { describe, expect, it } from 'vitest';
import { mapPins, mapTarget, PIN_RADIUS } from './map-pins';

describe('player markers on the two minimaps', () => {
  it('keeps the active seat at its node and draws it last', () => {
    const players = [{id:0,x:87,y:94},{id:1,x:89,y:94},{id:2,x:140,y:80}];
    const pins = mapPins(players,0);
    expect(pins.at(-1)).toMatchObject({id:0,cx:87,cy:94});
    expect(pins.find(p => p.id===2)).toMatchObject({cx:140,cy:80});
    expect(mapPins(players.slice().reverse(),0)).toEqual(pins);
    for (const p of pins) expect(mapTarget(pins,p.cx,p.cy)).toEqual({x:p.x,y:p.y});
    expect(mapTarget(pins,75,66)).toEqual({x:75,y:66});
  });
  it('separates shared squares even against the border or under the rotation controls', () => {
    for (const x of [1,25,100,199]) for (const y of [1,21,100,199]) {
      const pins = mapPins(Array.from({length:12},(_,id)=>({id,x,y})),3);
      for (const [i,p] of pins.entries()) {
        expect(Math.min(p.cx,p.cy,200-p.cx,200-p.cy)).toBeGreaterThan(PIN_RADIUS);
        expect(p.cx>=58 || p.cy>=33).toBe(true);
        for (const q of pins.slice(i+1)) {
          expect(Math.hypot(p.cx-q.cx,p.cy-q.cy)).toBeGreaterThanOrEqual(2*PIN_RADIUS+1.99);
        }
      }
    }
  });
});
