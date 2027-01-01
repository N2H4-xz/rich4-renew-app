import { expect, it } from 'vitest';
import { frameCrop, type Cam } from './film';

it('keeps the full height of the source within the same matte on any monitor', () => {
  const moves: Cam[] = ['push','pull','panl','panr','rise','sink','dive'];
  for (const cam of moves) for (const at of ['50% 50%', '75% 24%', '8% 94%']) {
    for (let n=0; n<=20; ++n) {
      const {x,y,w,h} = frameCrop({cam,at},n/20);
      expect(w/h).toBeCloseTo(1.5);
      expect(x<=0 && y<=0 && x+w>=864 && y+h>=576).toBe(true);
      if (cam !== 'dive') expect(h/576).toBeLessThan(1.09);
    }
    expect(frameCrop({cam,at},.73,true)).toEqual({x:0,y:0,w:864,h:576});
  }
});
