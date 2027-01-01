import { expect, it } from 'vitest';
import type { BoardNode } from './board';
import type { Player } from './types';
import { spreadStarts } from './landing';

const road = Array.from({ length: 36 }, (_, i) =>
  ({ id: i + 1, adjacent: [i, 0, 0, 0] } as BoardNode));
const first = { placed: true, landingNode: 1, node: 7 } as Player;
const waiting = { placed: false } as Player;

it('keeps distant ties random and avoids both the vacated start and the moving player', () => {
  const free = [1, 8, 13, 19, 32];
  expect(spreadStarts(road, free, [waiting, waiting])).toEqual(free);
  expect(spreadStarts(road, free, [first, waiting])).toEqual([19, 32]);
  expect(spreadStarts(road, [1, 8, 11], [first, waiting])).toEqual([11]);
});

it('preserves enough space for the last two or three arrivals on a short road', () => {
  const start = { ...first, node: 1 };
  expect(spreadStarts(road, [9, 13, 17], [start, waiting, waiting])).toEqual([17]);
  expect(spreadStarts(road, [9, 13, 17, 21, 25], [start, waiting, waiting, waiting])).toEqual([17, 25]);
});

it('relaxes spacing on crowded boards without expanding the legal drop zone', () => {
  expect(spreadStarts(road, [1, 6], [first, waiting])).toEqual([6]);
  expect(spreadStarts(road, [1], [first, waiting])).toEqual([1]);
});
