/** Local world-space paintings. Roads and building masks stay in BoardView. */
const urls = import.meta.glob<string>('./terrain/*.webp', { eager: true, query: '?url', import: 'default' });
export const harborMaps = [0,1,2,3];
export const harborStyle = 'harbor';

export function harborGround(id: number) {
  if (!harborMaps.includes(id)) return;
  const file = (k: string) => urls[`./terrain/isle-${id}-${k}.webp`];
  const tiles = Array.from({length:4}, (_,y) => Array.from({length:4}, (_,x) => file(`${x}-${y}`)));
  const preview = file('preview');
  if (!preview || tiles.some(row => row.some(url => !url))) return;
  return { size:2304, scale:2.25, tile:576, cols:4, rows:4, tiles, preview };
}
