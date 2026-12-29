/**
 * The cloud shares the sidebar portrait. Reactions are drawn as separate
 * marks, so switching expression never switches clothes or hairstyle.
 */
import { ASSETS } from './assets';
import { figurine } from './coast/figures';

const FACES = 8;
const cache = new Map<string, HTMLImageElement | null>();

function load(character: number, expr: number): HTMLImageElement | null {
  const key = figurine('portrait', character) ?? `${ASSETS}/maps/remake/faces/${character}-${expr}.webp`;
  if (cache.has(key)) return cache.get(key)!;
  const img = new Image();
  img.decoding = 'async';
  cache.set(key, null);
  img.onload = () => { img.decode().then(() => cache.set(key, img), () => cache.set(key, img)); };
  img.src = key;
  return null;
}

/** Starts loading every expression of these characters. */
export function preloadFaces(characters: readonly number[]) {
  for (const c of new Set(characters)) for (let e = 0; e < FACES; e++) load(c, e);
}

/** The redrawn face when it is loaded (and starts loading it when not). */
export function faceImage(character: number, expr: number): HTMLImageElement | null {
  if (character < 0 || character > 11 || expr < 0 || expr >= FACES) return null;
  return load(character, expr);
}
