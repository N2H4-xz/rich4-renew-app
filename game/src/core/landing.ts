import type { BoardNode } from './board';
import type { Player } from './types';

// Count physical road segments. A one-way sign changes travel, not how close two starts are.
export function spreadStarts(nodes: readonly BoardNode[], free: number[], players: readonly Player[]): number[] {
  const starts = players.flatMap(p => p.landingNode === undefined ? [] : [p.landingNode]);
  const occupied = players.filter(p => p.placed).map(p => p.node);
  if (free.length < 2 || (!starts.length && !occupied.length)) return free;
  const roads = new Map(nodes.map(n => [n.id, new Set<number>()]));
  for (const n of nodes) for (const next of n.adjacent) {
    if (!next || !roads.has(next)) continue;
    roads.get(n.id)!.add(next);
    roads.get(next)!.add(n.id);
  }

  // Multi-source breadth-first search. Ties at 12 or further stay random.
  const distances = (from: number[]) => {
    const queue = [...new Set(from)];
    const dist = new Map(queue.map(id => [id, 0]));
    for (const id of queue) {
      const d = dist.get(id)! + 1;
      if (d >= 12) break;
      for (const to of roads.get(id) ?? []) {
        if (dist.has(to)) continue;
        dist.set(to, d);
        queue.push(to);
      }
    }
    return dist;
  };
  const initial = distances(starts), current = distances(occupied);
  const unused = free.filter(id => initial.get(id) !== 0);
  if (!unused.length) return free;
  // If a board is crowded, avoid landing right next to a mover where possible.
  const clear = unused.filter(id => (current.get(id) ?? 12) >= 3);
  let candidates = clear.length ? clear : unused;
  // Don't split the last usable stretch of road. With two or three seats left
  // and limited space, check that the remaining seats can still fit, too.
  const left = players.filter(p => !p.placed).length;
  if (left === 2 || left === 3) {
    const spaced = candidates.filter(id => (initial.get(id) ?? 12) >= 8);
    if (spaced.length >= left && spaced.length <= 64) {
      const next = new Map(spaced.map(id => {
        const d = distances([id]);
        return [id, spaced.filter(other => (d.get(other) ?? 12) >= 8)];
      }));
      const fits = spaced.filter(id => {
        const options = next.get(id)!;
        if (left === 2) return options.length > 0;
        return options.some(other => next.get(other)!.some(last => options.includes(last)));
      });
      if (fits.length) candidates = fits;
    }
  }
  // Maximize the opening gap up to eight, then the buffer to both starts and live players.
  let bestStart = -1, bestGap = -1;
  const choices: number[] = [];
  for (const id of candidates) {
    const origin = initial.get(id) ?? 12;
    const closest = Math.min(origin, current.get(id) ?? 12);
    const start = Math.min(8, origin);
    if (start > bestStart || (start === bestStart && closest > bestGap)) {
      bestStart = start; bestGap = closest; choices.length = 0;
    }
    if (start === bestStart && closest === bestGap) choices.push(id);
  }
  return choices;
}
