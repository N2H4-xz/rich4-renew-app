import { expect, it } from 'vitest';
import { wrapParticle } from './weather-wrap';

it('keeps all snow rows distinct through fast pans and tiny viewports', () => {
  for (const height of [115, 648, 982]) {
    const step = (height + 24) / 200;
    let snow = Array.from({ length: 200 }, (_, i) => -12 + step * (i + .1));
    for (const delta of [200, 197, 168, 134, -222, -219, 41, 310, -33]) {
      snow = snow.map(y => wrapParticle(y + delta, height, 12)).sort((a,b) => a-b);
      expect(snow.every(y => y >= -12 && y < height + 12)).toBe(true);
      expect(snow.slice(1).every((y,i) => Math.abs(y - snow[i] - step) < 1e-6)).toBe(true);
    }
  }
});
