import { describe, expect, it } from 'vitest';
import { stayNotice, stayScale } from './stay-camera';

describe('temporary framing at a map boundary', () => {
  it('preserves normal views, including smaller screens', () => {
    expect(stayScale(1, () => 220)).toBe(1);
    expect(stayScale(2, () => 180)).toBe(1);
  });
  it('seeks just enough clearance above the seated pawn', () => {
    const y = (z: number) => 121 + 275 * (z - 2.04);
    const k = stayScale(2.04, y);
    expect(k).toBeCloseTo(1.18);
    expect(y(2.04 * k) - 85 * 2.04 * k).toBeGreaterThanOrEqual(10);
  });
  it('never moves an already clipped face farther offscreen or overrides the zoom limit', () => {
    expect(stayScale(2, z => 115 - z)).toBe(1);
    expect(stayScale(2, z => 87 * z)).toBeCloseTo(1.36);
  });
});

describe('status message framing', () => {
  it('clears the JP prison and its marker on all eight camera angles', () => {
    const feet = [[832,121],[1170,200],[1397,309],[1381,616],[900,776],[562,697],[335,588],[351,282]];
    for (const [x,y] of feet) {
      const {top,dx} = stayNotice(1732,898,324,135,14,{x,y,zoom:2.04});
      expect(top).toBeGreaterThanOrEqual(34);
      expect(top+135).toBeLessThanOrEqual(884);
      expect(top+135 < y-85*2.04 || top-16 > y+18*2.04 || Math.abs(x-866-dx)>162+42*2.04).toBe(true);
    }
  });
  it('keeps both arrival and remaining-days text clear of the hospital below the player', () => {
    for (const h of [100, 135]) {
      const p = { x: 866, y: 421, zoom: 2, building: { x: 776, y: 590 } };
      const { top, dx } = stayNotice(1732, 895, 326, h, 16, p);
      expect(top).toBeGreaterThanOrEqual(34);
      expect(top + h).toBeLessThanOrEqual(879);
      expect(top >= 650 || top + h <= 414 || Math.abs(dx + 90) >= 271).toBe(true);
    }
  });

  it('uses the side when a short landscape has no room above or below', () => {
    const {top,dx} = stayNotice(844,320,320,138,14,{x:403,y:194,zoom:1});
    expect(top).toBeGreaterThanOrEqual(34);
    expect(dx).toBeGreaterThan(0);
    expect(422+dx+160).toBeLessThanOrEqual(834);
  });
  it('fits a narrow screen even when there is no completely clear slot', () => {
    const pos = stayNotice(300,314,280,138,14,{x:129,y:229,zoom:1.35});
    expect(pos.dx).toBe(0);
    expect(pos.top).toBeGreaterThanOrEqual(34);
    expect(pos.top+138).toBeLessThanOrEqual(300);
  });
});
