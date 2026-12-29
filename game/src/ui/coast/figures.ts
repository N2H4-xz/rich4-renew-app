/** Only URLs enter the bundle. The board decodes the vehicle in use on demand. */
const files = import.meta.glob<string>('./figures/*.webp', { eager: true, query: '?url', import: 'default' });
// Visual kinds only. Kind 3 is a launch on a water square, 4 the road loader.
export type Vehicle = 0 | 1 | 2 | 3 | 4;

export function figurine(kind: 'head' | 'portrait' | 'feet' | 'bike' | 'car' | 'skiff' | 'event' | 'loader', id: number): string | undefined {
  return files[`./figures/${kind}-${String(id).padStart(2, '0')}.webp`];
}

/** Bound decoded RGBA, including the gaps between animations, not the WebP
 * file sizes. At a crossing the shared launch is resident alongside land rigs.
 * Round down by whole even cells to avoid half-pixel bleed between poses. */
export function figureResolution(players: number, budget: number, water: boolean) {
  const full = { head: 208, feet: 144, vehicle: 176 };
  const body = Math.max(full.feet ** 2 * (16*19), full.vehicle ** 2 * (8*21), full.feet ** 2 * (8*27));
  const pixels = (full.head ** 2 * (8*6) + body + full.feet ** 2 * 8*3) * Math.max(players,1)
    + (water ? full.vehicle ** 2 * (8*21) : 0);
  const scale = Math.min(1, Math.sqrt(budget / (4*pixels)));
  const cell = (n: number) => 2 * Math.max(1, Math.floor(n * scale / 2));
  return { head: cell(full.head), feet: cell(full.feet), vehicle: cell(full.vehicle) };
}
