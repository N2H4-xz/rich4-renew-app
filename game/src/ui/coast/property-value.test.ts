import { describe, expect, it } from 'vitest';
import { facilityAsset, landAsset } from './property-value';

describe('property values in the information sheet', () => {
  const hotel = { price:4000, level:1, fees:[400,400,850] };
  it('includes construction on top of the site price in both observed hotel portfolios', () => {
    const amount = facilityAsset(hotel);
    expect(amount).toBe(4400);
    expect(1500*4 + amount).toBe(181151 - 104600 - 66151);
    expect(2500+600+1200+1000 + amount).toBe(212666 - 82900 - 68850 - 51216);
  });
  it('distinguishes construction expense from the guest fee and respects map overrides', () => {
    expect(facilityAsset({...hotel,level:0})).toBe(4000);
    expect(facilityAsset({...hotel,level:2})).toBe(4800);
    expect(facilityAsset(hotel, 3700)).toBe(3700);
    expect(facilityAsset(hotel, 0)).toBe(0);
  });
  it('counts a chain once, and normal construction once per floor', () => {
    const lot={price:800,perLevel:100,level:3,chain:false};
    expect(landAsset(lot)).toBe(1100);
    expect(landAsset({...lot,chain:true})).toBe(900);
    expect(landAsset({...lot,level:0})).toBe(800);
  });
});
