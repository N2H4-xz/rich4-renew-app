import { describe, expect, it } from 'vitest';
// Start the game's module graph at its usual entry point. Cards and the
// black market both read the shared deck during module initialization.
import '../../core/game';
import type { Game } from '../../core/game';
import { cardBox } from '../screens/card-result';

const game = {
  board: { lands: [{ name: '高雄市' }, { name: '高雄市' }, { name: '臺南市' }] },
  isPlayerId: (id: number) => id >= 0 && id <= 1,
  name: (id: number) => id === 0 ? '阿土伯' : '莎拉公主',
} as unknown as Game;

function swap(card: 4 | 5, b = 2002) {
  return cardBox(game, {
    t: 'fx', kind: card === 4 ? 'swap-land' : 'swap-house', p: 0,
    data: { card, a: 2001, b, ownerA: 1, ownerB: 2, levelA: 1, levelB: 0 },
  })!;
}

describe('swap card results', () => {
  it('identifies same-name lots by location and shows the correct new owners', () => {
    const box = swap(4);
    expect(box.head).toBe('阿土伯交換了高雄市兩塊地的所有權');
    expect(box.lines?.[0]).toMatchObject({ p: 1, text: '腳下地塊　阿土伯 → 莎拉公主' });
    expect(box.lines?.[1]).toMatchObject({ p: 0, text: '目標地塊　莎拉公主 → 阿土伯' });
  });

  it('distinguishes a building swap from an ownership swap', () => {
    const box = swap(5);
    expect(box.head).toBe('阿土伯交換了高雄市兩塊地的房屋');
    expect(box.lines?.[0]).toMatchObject({ p: 0, text: '腳下地塊的房屋　1級 → 0級' });
    expect(box.lines?.[1]).toMatchObject({ p: 1, text: '目標地塊的房屋　0級 → 1級' });
  });

  it('keeps both street names when they differ', () => {
    const box = swap(4, 2003);
    expect(box.head).toBe('阿土伯交換了高雄市與臺南市的地主');
    expect(box.lines?.[0].text).toContain('高雄市');
    expect(box.lines?.[1].text).toContain('臺南市');
  });
});
