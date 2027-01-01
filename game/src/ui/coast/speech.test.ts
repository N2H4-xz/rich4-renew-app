import { describe, expect, it } from 'vitest';
import { speechLayout, speechPointer } from './speech';

describe('speech clouds', () => {
  it('moves off the neighbouring car without covering the speaker', () => {
    for(const dx of [-105,105]){
      const neighbour = {x:865+dx,y:339};
      const {cx,cy,z} = speechLayout(865,450,1731,896,2,false,[neighbour]);
      expect(cx+147*z<=neighbour.x-70 || cx-130*z>=neighbour.x+70 || cy+109*z<neighbour.y-164).toBe(true);
      expect(cy+109*z<450-164 || cx+147*z<865-70 || cx-130*z>865+70).toBe(true);
    }
  });
  it('points back to the speaker when the panel moves away from a car on either side', () => {
    for (const sign of [-1,1]) {
      const {cx,cy,z} = speechLayout(865,450,1731,896,2,false,[{x:865+105*sign,y:339}]);
      const bx = cx + 8*z;
      const p = speechPointer((865-bx)/z,(450-108-cy+5*z)/z);
      expect(p.side).toBe(0);
      expect(Math.abs(bx+p.tipX*z-865)).toBeLessThan(20);
      expect(Math.abs(p.base)).toBeLessThanOrEqual(63);
    }
  });
  it('keeps the pointer in the panel bounds and aims sideways for a nearby speaker', () => {
    for (const sign of [-1,1]) {
      const p = speechPointer(sign*240,-35);
      expect(p.side).toBe(sign);
      expect(p.tipX).toBe(129*sign);
      expect(p.tipY).toBe(-35);
      expect(Math.abs(p.base)).toBeLessThanOrEqual(20);
    }
    expect(speechPointer(0,220)).toEqual({side:0,tipX:0,tipY:102,base:0});
  });
  it('preserves the usual position if another player is several squares away', () => {
    expect(speechLayout(865,450,1731,896,2,false,[{x:360,y:200}])).toEqual(speechLayout(865,450,1731,896,2,false));
  });
  it('caps the size and clears a standing character and a neighbour at desktop zoom', () => {
    for (const zoom of [1.2,2,2.6,3.2]) {
      const {cx,cy,z} = speechLayout(865,450,1731,896,zoom,false);
      expect(271*z).toBeLessThan(320);
      expect(cy+107*z).toBeLessThan(450-zoom*80);
      expect(cx).toBe(865);
    }
  });
  it('uses the space below both vehicles on a 320px portrait board', () => {
    const result = speechLayout(160,182,320,332,.92,false,[{x:208,y:131}]);
    expect(result.below).toBe(true);
    const {cy,z,ratio} = result;
    expect(z*17).toBeGreaterThan(13);
    expect(cy-109*ratio*z).toBeGreaterThan(182+9.2);
    expect(cy+94*ratio*z).toBeLessThanOrEqual(332.00001);
  });
  it('keeps text, tail, and optional quotation in view near every edge', () => {
    for (const [w,h] of [[1731,896],[660,301],[312,220],[280,526]]) {
      for (const x of [1,w/2,w-1]) for (const y of [1,h/2,h-1]) for (const quote of [false,true]) {
        const {cx,cy,z,below,ratio} = speechLayout(x,y,w,h,1.8,quote);
        expect(cx-127*z).toBeGreaterThanOrEqual(0);
        expect(cx+144*z).toBeLessThanOrEqual(w);
        const body = 92*ratio + (quote ? 24 : 0), tail = 107*ratio;
        expect(cy-(below ? tail : body)*z).toBeGreaterThanOrEqual(0);
        expect(cy+(below ? body : tail)*z).toBeLessThanOrEqual(h);
      }
    }
  });
});
