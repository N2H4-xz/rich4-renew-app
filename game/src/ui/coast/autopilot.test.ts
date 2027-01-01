import { describe, expect, it } from 'vitest';
import { autoSeat } from './autopilot';

const ai = { human: false, bankrupt: false, autopilot: false };
const manual = { ...ai, human: true };
const auto = { ...manual, autopilot: true };

describe('local toolbar ownership', () => {
  it('can open only on the local turn, then cancel during another turn', () => {
    expect(autoSeat([ai, manual, ai], 0)).toBeUndefined();
    expect(autoSeat([ai, manual, ai], 1)).toBe(manual);
    for (const current of [0, 1, 2, 4, -1]) expect(autoSeat([ai, auto, ai], current)).toBe(auto);
  });
  it('never delegates or cancels on behalf of a different local player', () => {
    expect(autoSeat([ai, manual, auto], 1)).toBe(manual);
    expect(autoSeat([ai, manual, auto], 2)).toBe(auto);
    expect(autoSeat([ai, manual, auto], 0)).toBeUndefined();
    expect(autoSeat([auto, ai, auto], 1)).toBeUndefined();
  });
  it('ignores bankrupt players and computer-only seats', () => {
    for (const i of [0, 1]) expect(autoSeat([ai, { ...auto, bankrupt:true }], i)).toBeUndefined();
    expect(autoSeat([ai, ai], 0)).toBeUndefined();
  });
});
