/**
 * Tabletop enamel markers. The map's aux number normally selects the illustration.
 * Nonstandard and era-specific squares keep their own artwork.
 */
import { icon } from './icons';

type Marker = number | 'ward';

/** Taiwan's hospital destination shares its artwork with the parks. It is
 * separate from the road event that sends a player to hospital. */
export function markerFor(n: { ref: number; event: number; aux: number }): Marker {
  return n.ref === 8001 && n.event === 0 && n.aux === 1 ? 'ward' : n.aux;
}

type Pair = [top: string, bottom: string];
const sky: Pair = ['#71edff', '#2587df'], gold: Pair = ['#fff9a4', '#ffae22'];
const berry: Pair = ['#ffa9a5', '#e53763'], jade: Pair = ['#b4ff85', '#03ad7a'];
const plum: Pair = ['#df9cff', '#7c51de'];
const badges: Record<number, [colors: Pair, subject: string]> = {
  1: [jade, 'park'], 3: [sky, 'news'], 5: [berry, 'fate'], 7: [sky, 'jail'], 9: [berry, 'cross'],
  11: [sky, 'game1'], 13: [jade, 'game3'], 15: [berry, 'game2'], 17: [gold, 'lotto'],
  19: [gold, '50'], 21: [jade, '30'], 23: [sky, '10'], 25: [plum, 'cards'],
  27: [gold, 'bank'], 29: [sky, 'tools'], 31: [plum, 'magic'], 33: [gold, 'dot'],
};

const shine = (x: number, y: number) =>
  `<path transform="translate(${x} ${y})" d="M0 -11 Q2 -1 9 0 Q2 1 0 11 Q-2 1 -9 0 Q-2 -1 0 -11" fill="#fffde8"/>`;
const label = (s: string, x: number, y: number, size: number, color = 'white', outline = '#133b73') =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-family="Arial, sans-serif" font-weight="900" font-size="${size}"
    paint-order="stroke" stroke="${outline}" stroke-width="${size * .14}" fill="${color}">${s}</text>`;
const orb = (x: number, y: number, r: number, fill: string) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="#153b65" stroke-width="3.4"/>
  <circle cx="${x}" cy="${y}" r="${r - 1}" fill="url(#light)"/>`;

// The toolbar and map use the same symbols. Give nested SVGs a fixed viewport.
const artwork = (name: string) => icon(name).replace('width="100%" height="100%"', 'width="64" height="64"');

function motif(name: string) {
  switch (name) {
    case 'dot': return `<ellipse cx="62" cy="42" rx="34" ry="24" fill="url(#light)" />
      <path d="M36 37 Q43 23 64 24" stroke="#fffbd9" stroke-width="7" fill="none"/>`;
    case '50': case '30': case '10':
      return label(name, 62, 62, 56, name === '50' ? '#843405' : '#fff', name === '50' ? '#fff6b2' : '#12396b');
    case 'ward':
      return `<g stroke="#134065" stroke-width="3">
        <path d="M28 36H96V65H28Z" fill="#d3f3ff"/>
        <path d="M26 33H98V39H26Z" fill="#46bbeb"/>
        <rect x="44" y="19" width="36" height="49" rx="4" fill="#fff9e2"/>
        <rect x="40" y="14" width="44" height="8" rx="3" fill="#43c2e4"/>
        <path d="M54 67V52H70V67Z" fill="#2587cf"/>
      </g>
      <path d="M57 25H67V32H74V42H67V49H57V42H50V32H57Z" fill="#e43752"/>
      <path d="M35 45V54M89 45V54" stroke="#3a8dcb" stroke-width="6"/>
      <path d="M29 66H95" stroke="#17436f" stroke-width="3"/>`;
    case 'park':
      return `<path d="M43 70 V44 M79 73 V40" stroke="#173a5d" stroke-width="12"/>
      <path d="M43 70 V44 M79 73 V40" stroke="#ffaf43" stroke-width="6"/>
      ${orb(44, 39, 20, '#d6ee3d')}${orb(77, 32, 23, '#58d65d')}
      <path d="M76 53 V42 M76 48 L83 41" fill="none" stroke="#1b724d" stroke-width="4"/>`;
    case 'jail':
      return `<rect x="30" y="17" width="64" height="50" rx="9" fill="#162c60" stroke="#fafaff" stroke-width="4"/>
      <path d="M41 18 V66 M55 18 V66 M69 18 V66 M83 18 V66" stroke="#beeafa" stroke-width="6"/>
      <path d="M29 18 H95 M29 66 H95" stroke="#17345a" stroke-width="9"/>
      <path d="M30 18 H94 M30 66 H94" stroke="#8cbbde" stroke-width="4"/>
      <path d="M69 51 V42 A10 10 0 0 1 89 42 V51" stroke="#152955" stroke-width="11" fill="none"/>
      <path d="M69 51 V42 A10 10 0 0 1 89 42 V51" stroke="#fff4c9" stroke-width="5" fill="none"/>
      <rect x="63" y="46" rx="5" width="32" height="25" fill="#ffca34" stroke="#143662" stroke-width="3"/>
      <path d="M79 56 V62" stroke="#663717" stroke-width="6"/>`;
    case 'cross':
      return `<path d="M51 13 H73 V31 H92 V52 H73 V71 H51 V52 H32 V31 H51Z" stroke="#9a284a" stroke-width="6" fill="white"/>
      <path d="M39 48 H55 V66 H69 V48 H85" stroke="#ffdccb" stroke-width="5" fill="none"/>`;
    case 'fate':
      return `<g transform="rotate(10 62 40)">${label('?', 61, 67, 75, '#fff68b', '#902148')}</g>${shine(30,32)}${shine(91,52)}`;
    case 'magic':
      return `<path d="M65 12 C25 6 18 67 60 70 Q81 71 90 51 C58 66 43 29 65 12Z" fill="#ffdf43" stroke="#442465" stroke-width="4"/>
      <path d="M80 10 L85 22 98 23 88 32 91 45 80 38 68 45 71 32 62 23 75 22Z" fill="#ffef73" stroke="#442465" stroke-width="3"/>
      ${shine(27,33)}${shine(99,48)}`;
    case 'lotto':
      return `${orb(44,31,21,'#ff5270')}${label('7',44,41,27)}${orb(82,31,21,'#58cafa')}${label('3',82,41,27)}
        ${orb(63,55,23,'#ffae28')}${label('8',63,66,30)}`;
    case 'game1': case 'game2': case 'game3':
      return `<path fill="#fffaf0" stroke="#153668" stroke-width="5"
        d="M24 36 Q28 20 44 20 H80 Q96 20 100 36 L105 60 Q105 78 88 69 L76 56 H48 L36 69 Q19 78 19 60 Z"/>
        <path d="M34 39 H52 M43 30 V48" stroke="#193e66" stroke-width="7"/>
        <circle cx="74" cy="43" r="6" fill="#1998e3"/><circle cx="87" cy="34" r="6" fill="#fc5060"/>
        ${label(name.slice(-1),62,77,32,'#ffed63')}`;
    case 'news':
      return `<g transform="translate(30 -1) scale(1 .87)">${artwork('news')}</g>${label('NEWS',62,70,23)}`;
    default: return `<g transform="translate(24 4) scale(1.19 1.09)">${artwork(name)}</g>`;
  }
}

export function markerSvg(key: Marker) {
  const aux = key === 'ward' ? 1 : key;
  const info = badges[aux];
  if (!info) return;
  const [[top, bottom], subject] = info;
  const [width, height] = aux === 33 ? [41, 30] : aux >= 19 && aux <= 23 ? [46, 34]
    : aux >= 11 && aux <= 15 ? [62, 47] : aux === 3 ? [123, 91] : [124, 92];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${4*width}" height="${4*height}" viewBox="0 0 124 92"
    stroke-linejoin="round" stroke-linecap="round"><defs>
    <linearGradient id="face" x2=".15" y2="1"><stop stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>
    <linearGradient id="rim" x2=".1" y2="1"><stop stop-color="#ffffd9"/><stop offset=".6" stop-color="#ffe895"/><stop offset="1" stop-color="#ffb431"/></linearGradient>
    <radialGradient id="light" cx=".32" cy=".21" r=".78"><stop stop-color="white" stop-opacity=".95"/>
      <stop offset=".28" stop-color="white" stop-opacity=".15"/><stop offset=".6" stop-color="white" stop-opacity="0"/>
      <stop offset="1" stop-color="#35103f" stop-opacity=".24"/></radialGradient>
    </defs>
    <ellipse cx="62" cy="52" rx="59" ry="39" fill="#16244c" opacity=".36"/>
    <ellipse cx="62" cy="48" rx="57" ry="39" fill="#be601e" stroke="#673417" stroke-width="2"/>
    <ellipse cx="62" cy="43" rx="57" ry="39" fill="url(#rim)" stroke="#9d5316" stroke-width="2"/>
    <ellipse cx="62" cy="43" rx="50" ry="33.5" fill="url(#face)" stroke="#975322" stroke-width="1.8"/>
    <path d="M11 39 Q28 -1 88 10" stroke="#fff" opacity=".83" fill="none" stroke-width="3"/>
    <path d="M19 48 Q12 13 64 11 Q93 11 106 31 Q61 24 19 48" fill="white" opacity=".22"/>
    ${motif(key === 'ward' ? 'ward' : subject)}
  </svg>`;
  return { width, height, svg };
}

// A small set of stamps in memory (under 8 MiB at 4×) lets a
// crowded view draw many repeated squares without parsing paths or text in the frame loop.
type Stamp = { width: number; height: number; canvas?: HTMLCanvasElement };
const cache = new Map<Marker, Stamp>();

export function prepareMarker(aux: Marker) {
  const cached = cache.get(aux);
  if (cached) return cached;
  const art = markerSvg(aux);
  if (!art) return;
  const stamp: Stamp = { width: art.width, height: art.height };
  cache.set(aux, stamp);
  const image = new Image();
  image.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
    const surface = canvas.getContext('2d');
    if (!surface || !canvas.width || !canvas.height) return;
    surface.drawImage(image, 0, 0);
    stamp.canvas = canvas;
  };
  image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(art.svg);
  return stamp;
}

/** Keep the existing fallback while decoding or if SVG is unavailable. */
export function drawMarker(ctx: CanvasRenderingContext2D, aux: Marker, x: number, y: number, scale: number) {
  const marker = prepareMarker(aux);
  if (!marker?.canvas) return false;
  const w = marker.width * scale, h = marker.height * scale;
  ctx.drawImage(marker.canvas, x - w/2, y - h/2, w, h);
  return true;
}
