import { describe, expect, it } from 'vitest';
import '../../core/game';
import { GODS, OBJ } from '../../core/modules/objects';
import { attachmentOffset, godScale } from './god-layout';
import { charmResolution } from './places';

describe('god visibility on the board', () => {
  it('enlarges all twelve gods without resizing other objects', () => {
    expect(GODS.size).toBe(12);
    for (let type = 1; type <= OBJ.TimeBomb; type++) {
      expect(charmResolution(type)).toBe(GODS.has(type) ? 248 : 152);
      const board = godScale(type, false, 1);
      const companion = godScale(type, true, 1);
      if (!GODS.has(type)) {
        expect([board, companion, godScale(type, false, .6)]).toEqual([1, 1, 1]);
        continue;
      }
      expect(board).toBeGreaterThan(companion);
      expect(companion).toBeGreaterThanOrEqual(1.5);
      expect(godScale(type, false, .6)).toBeCloseTo(board * 1.15);
      expect(godScale(type, false, 2, 60)).toBe(1);
    }
  });

  it('keeps the face beside the rider and away from the bomb in every facing', () => {
    for (const traffic of [0, 1, 2]) for (let dir = 0; dir < 8; dir++) {
      const player = { god: 2, bomb: 37, traffic };
      const [bx] = attachmentOffset(OBJ.TimeBomb, dir, player);
      const [x, y] = attachmentOffset(OBJ.BigWealth, dir, player);
      const [freeX] = attachmentOffset(OBJ.BigWealth, dir, { ...player, bomb: 0 });
      expect(x).toBe(-freeX);
      expect(Math.abs(x)).toBeGreaterThanOrEqual(traffic ? 45 : 40);
      expect(y).toBeLessThan(0);
      expect(x * bx).toBeLessThan(0);
      const [solo] = attachmentOffset(OBJ.TimeBomb, dir, { ...player, god: 0 });
      expect(Math.abs(bx)).toBe(Math.abs(solo) === 10 ? 18 : 44);
      expect(Math.sign(bx)).toBe(Math.sign(solo));
    }
  });
});
