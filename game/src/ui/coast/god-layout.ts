import { GODS, OBJ } from '../../core/modules/objects';

/** World-pixel offsets in screen direction order. Keep bombs on their original path. */
const ATTACH = [[-10, -22], [-22, -10], [-22, 10], [-10, 22], [10, 22], [22, 10], [22, -10], [10, -22]];
const ATTACH_FAR = [[-18, -44], [-44, -18], [-44, 18], [-18, 44], [18, 44], [44, 18], [44, -18], [18, -44]];

export function attachmentOffset(type: number, dir: number, player: { god: number; bomb: number; traffic: number }): number[] {
  if (!GODS.has(type)) return (type === OBJ.TimeBomb && player.god > 0 ? ATTACH_FAR : ATTACH)[dir];
  const [x, y] = ATTACH[dir];
  const side = Math.sign(x) * (player.bomb ? -1 : 1);
  return [side * (player.traffic ? 46 : 41), -20 + y * .3];
}

/** Smaller members of a pair have more empty space around the face in their atlas cell. */
export function godScale(type: number, attached: boolean, zoom: number, legacyHeight?: number): number {
  if (!GODS.has(type)) return 1;
  const small = type <= OBJ.BigBadLuck && type % 2 === 1;
  const scale = small ? (attached ? 1.7 : 1.95) : (attached ? 1.5 : 1.7);
  const boost = Math.min(1.15, Math.max(1, 1 / zoom));
  // Special maps use tightly cropped sprites of varying heights.
  if (legacyHeight) return Math.max(1, Math.min(scale, (attached ? 46 : 52) / legacyHeight) * boost);
  return scale * boost;
}
