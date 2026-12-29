/**
 * Small enamel miniatures for the seaside UI. They share a 64-unit grid, ink outline and
 * a light in the upper left. The surrounding button owns the label and interaction.
 */
const ink = '#112e60';
const white = '#fffef4';
const navy = '#174277';
const ochre = '#a04b18';
const paper = ['#ffffff', '#fffbea', '#ffd897'];
const palette = {
  gold: ['#fff7a1', '#ffcb2a', '#ff8514'],
  coral: ['#ffb475', '#ff5245', '#c31c48'],
  sea: ['#93fbff', '#23cfef', '#1872d7'],
  blue: ['#71ccff', '#307eef', '#233eb3'],
  mint: ['#afffd0', '#28d9aa', '#009982'],
  rose: ['#ffe1cc', '#ff90a4', '#ed456f'],
  steel: ['#ffffff', '#c5eaff', '#668ed1'],
  glass: ['#1367b5', '#123a7b', '#121c4d'],
  paper,
};
const gold = '@gold', coral = '@coral', sea = '@sea', blue = '@blue', mint = '@mint';
const rose = '@rose', steel = '@steel', glass = '@glass', cream = '@paper';

const paint = (fill: string, stroke: string, weight: number) =>
  `fill="${fill}" stroke="${stroke}" stroke-width="${weight}"`;
const path = (d: string, fill: string, stroke = ink, weight = 3) =>
  `<path d="${d}" ${paint(fill, stroke, weight)}/>`;
const fill = (d: string, color: string) => path(d, color, 'none', 0);
const line = (d: string, color = ink, weight = 3) => path(d, 'none', color, weight);
const shine = (d: string, weight = 2.4) => line(d, white, weight);
const oval = (x: number, y: number, rx: number, ry: number, color: string, stroke = ink, weight = 3) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" ${paint(color, stroke, weight)}/>`;
const dot = (x: number, y: number, r: number, color = white) => oval(x, y, r, r, color, 'none', 0);
const box = (x: number, y: number, w: number, h: number, r: number, color: string, stroke = ink, weight = 3) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" ${paint(color, stroke, weight)}/>`;
const group = (transform: string, ...shapes: string[]) => `<g transform="${transform}">${shapes.join('')}</g>`;
const sparkle = (x: number, y: number, size: number) => group(`translate(${x} ${y}) scale(${size / 20})`,
  path('M0 -10 Q1 -2 9 0 Q1 2 0 10 Q-1 2 -9 0 Q-1 -2 0 -10Z', '#ffec74', ochre, 2));
const star = (x: number, y: number, size: number, face = gold, edge = ochre) =>
  group(`translate(${x} ${y}) scale(${size / 24})`,
    path('M-1 -11 Q0 -13 1 -11 L4 -5 11 -4 Q13 -4 11 -2 L6 3 7 10 Q7 12 5 11 L0 8 -5 11 Q-7 12 -7 10 L-6 3 -11 -2 Q-13 -4 -11 -4 L-4 -5Z', face, edge, 2.1),
    shine('M-6 -2 L-2 -3 0 -7', 1.8));
const coin = (x: number, y: number, diameter: number) =>
  group(`translate(${x} ${y}) scale(${diameter / 40})`,
    oval(0, 0, 20, 20, gold), oval(0, 0, 15, 15, gold, '#d76c12', 2),
    shine('M-17 -3 Q-15 -13 -5 -17 M-1 -17.5 L2 -17.5'),
    star(0, 0, 21, '#fff3a3', '#d37613'));

const die = (red: boolean) => {
  const pip = red ? white : ink;
  return group(red ? 'translate(1 11) rotate(-15) scale(.85)' : 'translate(26 15) rotate(12) scale(.85)',
    path('M2 13 Q2 8 7 6 L21 1 Q25 0 29 1 L43 7 Q48 9 48 14 V31 Q48 36 43 38 L29 45 Q25 47 21 45 L6 38 Q2 36 2 31Z',
      red ? coral : cream, ink, 3.5),
    fill('M4 12 Q4 9 10 7 L22 3 Q25 2 28 3 L43 9 Q48 12 42 14 L28 19 Q25 20 21 19Z', red ? '#ff9270' : white),
    fill('M26 21 L46 14 V31 Q46 35 42 36 L28 43 Q26 44 26 42Z', red ? '#c82440' : steel),
    line('M5 13 L22 20 Q25 21 28 20 L45 13 M25 21 V43', red ? '#942848' : '#758bad', 2.3),
    red ? oval(25, 11, 6, 3.2, white, 'none') :
      oval(15, 10, 3.3, 2, ink, 'none') + oval(25, 11, 3.3, 2, ink, 'none') + oval(35, 12, 3.3, 2, ink, 'none'),
    red ? dot(9, 22, 2.5) + dot(18, 26, 2.5) + dot(9, 31, 2.5) + dot(18, 35, 2.5) :
      group('rotate(-15 13 28)', oval(13, 28, 5, 6, coral, '#b82035', 1.5), dot(12, 25, 1.5)),
    oval(32, 33, 2.8, 3.6, pip, 'none'), oval(41, 22, 2.8, 3.6, pip, 'none'),
    shine('M8 9 L19 5', 2.3));
};

// Each instance owns its gradient IDs. Identical buttons may be in two different dialogs.
let sequence = 0;
export function icon(name: string): string {
  return svgFor(Object.prototype.hasOwnProperty.call(drawings, name) ? drawings[name] : drawings.help);
}

function svgFor(art: string): string {
  const prefix = 'coast' + (++sequence) + '-';
  const used = new Set<keyof typeof palette>();
  const body = art.replace(/@([a-z]+)/g, (_, key: keyof typeof palette) => {
    used.add(key);
    return `url(#${prefix}${key})`;
  });
  let defs = '';
  for (const key of used) {
    const [top, mid, bottom] = palette[key];
    defs += `<linearGradient id="${prefix}${key}" x2="22%" y2="100%"><stop stop-color="${top}"/><stop offset=".52" stop-color="${mid}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="100%" height="100%" aria-hidden="true" focusable="false" pointer-events="none" stroke-linejoin="round" stroke-linecap="round"><defs>${defs}</defs>${body}</svg>`;
}

const drawings: Record<string, string> = {
  help: group('translate(3 .8) scale(.95) rotate(-8 32 32)',
    path('M16 49 Q4 42 5 28 C5 14 15 5 31 5 C47 5 57 15 57 29 C57 44 46 54 30 54 L14 60Z', blue),
    fill('M8 27 C11 9 25 6 34 7 Q48 8 53 21 C41 33 18 28 8 37Z', sea),
    shine('M12 21 Q16 12 27 11 M32 10 L34 10'),
    line('M21 24 C21 12 44 12 41 25 C40 31 30 30 30 37', ink, 11),
    line('M21 23 C21 11 44 11 41 24 C40 30 30 29 30 36', white, 7),
    oval(30, 45, 4.8, 4.8, gold, ink, 2.2), sparkle(53, 13, 15)),

  system: group('rotate(8 32 32)',
    path('M28 4 H36 Q38 4 38 6 L39 11 44 13 49 10 Q51 9 52 11 L57 17 Q58 18 57 20 L53 25 54 28 59 29 Q61 29 61 31 V37 Q61 39 59 39 L53 40 51 45 54 50 Q55 51 53 53 L48 57 Q47 58 45 57 L40 54 36 55 35 60 H26 L24 54 19 52 14 55 7 48 11 42 9 37 4 36 4 27 10 25 12 20 9 15 16 8 22 12 26 10Z', blue),
    path('M27 4 H37 L39 11 44 13 50 9 56 16 52 22 54 27 60 28 V35 L53 37 51 42 54 47 47 54 41 50 36 52 34 57 H26 L25 51 19 49 14 52 9 47 13 41 11 35 5 34 V27 L11 25 14 20 10 15 16 10 22 14 26 11Z', sea, 'none'),
    shine('M13 28 L16 21 M20 17 Q24 13 30 13 M31 8 L34 8'),
    oval(32, 31, 15, 15, '#efffff', navy, 2.5),
    oval(32, 31, 10, 10, gold, navy, 2.5),
    shine('M26 30 Q27 26 31 25')),

  auto: group('translate(.6 3) scale(.97) rotate(-5 32 32)',
    line('M32 19 V11', ink, 5), oval(32, 9, 5.5, 5.5, coral, ink, 2.5), dot(30, 7, 1.7),
    box(3, 27, 58, 18, 6, gold), box(9, 16, 46, 39, 13, steel),
    box(10, 16, 44, 35, 12, cream, 'none'), shine('M15 26 Q17 20 23 20 H33'),
    box(14, 23, 36, 22, 10, glass, ink, 2.3),
    line('M24 31 V36 M40 31 V36', '#74fff2', 5),
    line('M28 49 H36', navy, 2.6), dot(18, 47, 1.8, '#ff7758'), dot(46, 47, 1.8, '#ff7758')),

  load: group('rotate(-6 32 32)',
    path('M6 48 V15 Q6 10 11 10 H24 Q27 10 31 17 H52 Q56 17 56 22 V49 Q56 54 51 54 H12 Q6 54 6 48Z', gold),
    group('rotate(13 37 23)', box(17, 10, 33, 32, 5, cream, navy, 2.6),
      line('M23 17 H42 M23 23 H35', '#5c98d1', 3)),
    path('M7 48 L12 29 Q13 25 17 25 H56 Q61 25 60 30 L55 50 Q54 55 49 55 H12 Q6 55 7 48Z', gold),
    shine('M14 40 L16 32 Q16 29 20 29 H27'),
    path('M31 22 H41 V35 H48 Q50 35 48 38 L37 49 Q36 50 34 49 L23 38 Q21 35 24 35 H31Z', mint, ink, 2.8),
    shine('M34 26 V35', 2)),

  save: group('rotate(6 32 32)',
    path('M8 12 Q8 7 14 7 H45 L56 18 V51 Q56 57 50 57 H14 Q8 57 8 51Z', blue),
    path('M16 7 H43 V24 Q43 27 40 27 H19 Q16 27 16 24Z', steel, ink, 2.4),
    box(32, 10, 7, 13, 1.8, navy, 'none'), shine('M20 12 V21'),
    box(15, 32, 34, 23, 4, cream, ink, 2.5),
    line('M21 40 H42 M21 47 H35', '#4689bd', 3),
    dot(50, 26, 2.5, '#ffdc36'), shine('M12 15 V27 M12 32 V34')),

  map: group('translate(2 3.4) scale(.97) rotate(5 32 32)',
    path('M7 16 L23 9 40 15 55 9 Q58 8 58 12 L60 48 41 55 23 50 6 57 Q4 58 4 54Z', cream),
    fill('M9 19 L22 14 21 47 8 52Z M43 18 L54 14 56 45 43 50Z', mint),
    fill('M24 14 L39 19 39 50 24 46Z', gold),
    line('M10 37 L21 27 32 38 42 41 54 29', white, 5),
    line('M23 13 V47 M41 18 V52', navy, 2),
    oval(36, 39, 6, 2, '#b0783a', 'none'),
    path('M36 39 Q21 24 21 17 A15 14 0 0 1 51 17 Q51 24 36 39Z', coral),
    oval(36, 17, 6, 6, cream, '#ad2141', 2), shine('M25 15 Q27 9 32 8', 2.2)),

  info: group('translate(-.5 1) scale(.96) rotate(-6 32 32)',
    path('M39 46 L47 38 57 49 Q63 56 57 60 Q53 63 49 59Z', coral),
    line('M47 44 L55 53', '#ffd291', 2.6),
    path('M33 42 L42 33 50 40 40 50Z', gold),
    oval(27, 26, 22, 22, gold), oval(27, 26, 16.5, 16.5, sea, navy, 2.8),
    fill('M12 27 A15 15 0 0 1 39 17 Q26 18 18 37 Q13 34 12 27Z', '#bffaff'),
    shine('M16 25 Q17 18 24 16 M27 15 L29 15', 3), shine('M36 32 L33 35', 2.5)),

  tools: group('translate(-.5 6) scale(.93) rotate(38 32 32)',
    box(26, 19, 13, 42, 6, gold), shine('M30 30 V43'),
    box(24, 42, 17, 19, 6, coral), line('M26 49 H39 M26 55 H39', '#a0233c', 2.2),
    path('M7 13 Q7 9 11 9 H41 Q52 9 57 23 Q58 26 55 25 L44 21 40 27 H11 Q7 27 7 22Z', steel),
    box(8, 6, 10, 24, 3, blue), shine('M12 10 V18'), shine('M23 13 H38'),
    box(28, 12, 8, 12, 2, gold, navy, 2.2)),

  cards: group('rotate(3 32 32)',
    group('rotate(-20 25 31)', box(9, 8, 32, 44, 5, cream),
      box(13, 12, 24, 36, 3, sea, 'none'), dot(18, 17, 2.4), dot(18, 42, 2.4)),
    group('rotate(11 40 36)', box(22, 11, 33, 45, 5, cream),
      box(26, 15, 25, 37, 3, coral, 'none'), dot(30, 20, 1.8), dot(47, 47, 1.8),
      star(38.5, 33, 22, gold, '#ac2641'), shine('M45 18 H48 V22', 1.8))),

  market: group('translate(0 1)',
    box(10, 23, 44, 32, 4, glass),
    path('M13 8 Q14 6 17 6 H47 Q50 6 51 8 L60 24 Q60 34 51 32 Q47 32 45 28 Q39 37 32 28 Q26 37 19 28 Q16 33 11 32 Q4 32 4 24Z', blue),
    path('M22 7 L18 24 Q19 32 25 32 Q32 32 32 24 V7Z M42 7 L45 24 Q46 32 52 32 Q60 32 60 24 L50 7Z', sea, ink, 2.3),
    line('M6 24 H58', navy, 2.5), shine('M17 11 L14 17 M26 11 L24 17 M47 11 L50 17'),
    box(7, 43, 50, 13, 3, gold), line('M11 49 H53', '#db6618', 2),
    coin(32, 43, 29)),

  stocks: group('rotate(-5 32 32)',
    box(6, 12, 50, 43, 6, cream), line('M13 25 H49 M13 36 H49', '#ffdea6', 2),
    box(13, 39, 7, 10, 1.5, sea, navy, 2.1),
    box(26, 34, 7, 15, 1.5, sea, navy, 2.1),
    box(39, 29, 7, 20, 1.5, mint, navy, 2.1),
    path('M10 30 L22 19 Q24 17 26 19 L32 24 44 13 40 9 Q38 7 41 7 L57 6 Q60 6 59 9 L56 25 Q56 27 54 25 L50 20 34 34 Q32 36 30 34 L24 29 15 36 Q12 38 10 35 Q8 32 10 30Z', coral, ink, 2.6),
    shine('M36 25 L48 14 M48 10 H54', 1.8)),

  cash: group('translate(.5 3) rotate(-6 32 32)',
    coin(22, 25, 34), coin(38, 38, 39), sparkle(50, 11, 17)),

  bank: group('translate(.5 .5) scale(.97) rotate(-6 32 32)',
    coin(31, 16, 24),
    line('M13 34 Q2 35 4 26 Q6 21 10 26 Q12 31 4 32', ink, 2.6),
    path('M10 38 C10 22 26 17 40 21 L49 15 Q53 13 52 19 L51 27 Q57 31 57 40 Q57 46 48 50 L47 56 Q47 59 42 59 H38 Q36 59 35 54 H27 Q26 59 23 59 H18 Q14 59 15 51 Q10 46 10 38Z', rose),
    line('M24 25 Q30 22 36 24', '#a22952', 3), shine('M16 35 Q17 31 20 29'),
    oval(47, 34, 2.2, 3.2, ink, 'none'), dot(39, 41, 3, '#fa576e'),
    box(49, 36, 12, 11, 5, '#ffafac', ink, 2.4),
    line('M53 40 V43 M57 40 V43', '#af3257', 1.8)),

  total: group('rotate(5 32 32)',
    path('M23 20 L15 10 Q13 5 20 6 L26 8 Q32 0 39 7 L47 5 Q52 5 49 10 L41 20 C58 29 68 58 40 58 H22 C-5 58 7 29 23 20Z', gold),
    line('M26 9 L29 16 M40 9 L37 15', '#df7914', 2.8),
    box(20, 15, 25, 7, 3.5, coral, ink, 2.5),
    shine('M13 41 Q15 33 23 28 M13 46 L14 48', 3),
    oval(33, 39, 14, 14, '#fff1a5', '#d67a15', 2.2),
    star(33, 39, 20, gold, '#de7118'), sparkle(53, 20, 14)),

  land: group('translate(1 3) scale(.97)',
    box(9, 25, 45, 30, 3, cream), box(44, 9, 8, 18, 2, gold),
    fill('M11 32 L31 18 52 34 V39 L31 26 11 39Z', '#f6b961'),
    path('M4 27 L27 7 Q32 3 37 7 L60 27 Q62 29 59 32 L56 35 Q54 37 51 34 L32 18 12 34 Q9 37 6 34 L4 32 Q1 30 4 27Z', coral),
    shine('M10 27 L28 11 Q31 8 34 10'),
    box(16, 36, 12, 18, 3, sea, ink, 2.5), dot(25, 45, 1.6, white),
    box(35, 35, 12, 12, 2.5, sea, ink, 2.5), shine('M38 41 L41 38', 1.8),
    line('M7 55 H57', ink, 3.4)),

  shop: group('translate(0 -1)',
    box(10, 21, 44, 36, 3.5, gold),
    box(15, 34, 17, 16, 2.5, sea, ink, 2.5),
    box(38, 34, 10, 22, 2.5, glass, ink, 2.5), dot(41, 46, 1.4, white),
    shine('M19 43 L24 38 M24 45 L28 41', 2.4),
    path('M5 23 L12 9 Q13 7 17 7 H47 Q51 7 52 9 L59 23 Q59 32 52 32 Q47 32 45 28 Q38 36 32 28 Q26 36 19 28 Q16 33 11 32 Q5 32 5 23Z', coral),
    path('M22 8 L16 23 Q16 32 26 31 L29 30 Q27 27 27 23 L29 8Z M36 8 L37 23 Q37 29 35 30 Q46 35 48 23 L42 8Z', cream, ink, 2.1),
    line('M6 23 H58', ink, 2.4), shine('M16 11 L12 18 M46 11 L50 18'),
    line('M7 57 H57', ink, 3.4)),

  factory: group('translate(0 0)',
    path('M8 53 L11 13 H21 L23 53Z', steel),
    path('M24 53 L27 8 H37 L39 53Z', steel),
    box(9, 10, 14, 8, 2, coral, ink, 2.6), box(25, 5, 14, 8, 2, gold, ink, 2.6),
    path('M6 35 L23 24 Q25 23 25 26 V34 L39 24 Q41 23 41 26 V34 L55 24 Q58 22 58 27 V54 Q58 57 54 57 H10 Q6 57 6 54Z', mint),
    box(12, 40, 9, 10, 2, cream, ink, 2.4), box(27, 40, 9, 10, 2, cream, ink, 2.4),
    box(42, 40, 9, 10, 2, cream, ink, 2.4), shine('M10 36 L20 30 M45 35 L53 30', 2)),

  ticket: group('translate(2 2) scale(.94) rotate(-22 32 32)',
    path('M10 13 H54 Q58 13 58 17 V25 A7 7 0 0 0 58 39 V47 Q58 51 54 51 H10 Q6 51 6 47 V39 A7 7 0 0 0 6 25 V17 Q6 13 10 13Z', coral),
    line('M40 14 V20 M40 26 V30 M40 36 V40 M40 46 V50', '#952143', 2.5),
    line('M48 21 V25 M48 39 V43', '#ffde90', 3),
    star(26, 32, 23, gold, '#9e283f'), shine('M12 18 H29 M12 45 H16', 2)),

  loan: group('translate(1 0) scale(.97) rotate(-12 32 32)',
    box(5, 13, 52, 34, 5, mint),
    path('M11 24 Q17 24 17 18 H45 Q45 24 51 24 V36 Q45 36 45 42 H17 Q17 36 11 36Z', '#bcffca', '#087562', 2.4),
    coin(28, 30, 21), dot(16, 30, 2.5, '#099a73'),
    group('rotate(12 44 45)', oval(44, 45, 15, 15, gold), oval(44, 45, 11, 11, cream, '#be6722', 2),
      line('M44 38 V45 L50 48', navy, 3.3), dot(44, 45, 2, ink))),

  insurance: group('rotate(5 32 32)',
    path('M32 4 Q41 11 57 12 C57 34 54 51 32 60 C10 51 7 34 7 12 Q22 11 32 4Z', gold),
    path('M32 11 Q39 16 50 17 C50 37 45 47 32 53 C19 47 14 37 14 17 Q25 16 32 11Z', blue, navy, 2.4),
    fill('M32 13 L32 50 Q16 42 16 19 Q24 18 32 13Z', sea),
    line('M22 32 L29 39 43 24', ink, 10), line('M22 31 L29 38 43 23', white, 6.3),
    shine('M11 16 Q22 15 30 9', 2.2), sparkle(52, 12, 15)),

  rank: group('translate(2 3.5) scale(.94)',
    path('M18 13 H8 Q4 13 5 18 Q7 35 25 34 M46 13 H56 Q60 13 59 18 Q57 35 39 34', 'none', ink, 9),
    line('M18 13 H8 Q4 13 5 18 Q7 35 25 34 M46 13 H56 Q60 13 59 18 Q57 35 39 34', '#ffbc22', 4.2),
    path('M27 35 Q32 45 21 48 V52 H43 V48 Q32 45 37 35Z', gold),
    path('M14 8 H50 Q51 40 32 40 Q13 40 14 8Z', gold),
    box(12, 5, 40, 8, 3.5, gold, ink, 2.5),
    star(32, 24, 19, '#fff7ba', '#cb6a0d'), shine('M18 8 H39 M19 17 Q19 24 22 29'),
    box(15, 48, 34, 11, 4, blue), box(23, 51, 18, 5, 1.5, gold, 'none'),
    sparkle(52, 8, 15)),

  album: group('rotate(-9 32 32)',
    box(10, 8, 44, 49, 6, blue), box(11, 44, 42, 10, 5, cream, ink, 2.4),
    path('M10 49 V13 Q10 6 17 6 H48 Q53 6 53 11 V43 H17 Q11 43 10 49Z', sea),
    line('M19 8 V41', navy, 2.5), shine('M14 15 V35 M23 10 H36'),
    box(24, 14, 24, 23, 3, cream, ink, 2.2), star(36, 25, 17, gold, '#c56b1d'),
    path('M32 48 H44 V61 L38 57 32 61Z', coral, ink, 2.2)),

  edit: group('translate(-1.5 2.5) scale(.96)',
    group('rotate(7 29 33)', box(8, 10, 40, 46, 5, cream),
      line('M15 21 H36 M15 29 H29 M15 37 H23', '#438cbe', 3),
      box(15, 5, 25, 9, 3, sea, navy, 2.6)),
    group('rotate(39 42 32)',
      path('M35 9 Q35 5 39 5 H46 Q50 5 50 9 V45 L43 58 35 45Z', gold),
      path('M35 44 H50 L43 58Z', cream, ink, 2.3),
      fill('M39 51 H47 L43 58Z', ink),
      box(35, 5, 15, 12, 3, coral, ink, 2.5), box(34, 15, 17, 6, 2, steel, ink, 2.3),
      shine('M39 24 V39'))),

  party: group('translate(0 1.5)',
    path('M4 46 Q4 31 21 31 Q38 31 38 46 Q38 52 21 52 Q4 52 4 46Z', sea),
    oval(21, 23, 12, 13, gold), shine('M13 21 Q14 16 19 15'),
    line('M18 23 V25 M25 23 V25', ochre, 2.9),
    path('M25 52 Q25 37 42 37 Q59 37 60 52 Q60 58 42 58 Q25 58 25 52Z', coral),
    oval(42, 28, 13, 14, cream), line('M38 28 V31 M46 28 V31', ink, 3),
    path('M32 18 L42 4 Q44 1 46 5 L52 21 Q43 16 32 18Z', coral, ink, 2.6),
    line('M38 12 L47 9', '#ffe97f', 3.3), dot(43.5, 5.5, 3, '#ffcf3c'),
    shine('M30 50 Q31 46 34 45'), sparkle(9, 9, 12)),

  play: group('translate(-1 3) scale(.95)', die(true), die(false), sparkle(53, 10, 16)),

  news: group('translate(1 1) rotate(-15 32 32)',
    path('M12 31 L24 29 28 51 Q29 56 23 56 H20 Q17 56 16 52Z', blue),
    box(4, 19, 26, 19, 6, gold), shine('M9 24 H15'),
    path('M18 20 Q30 19 44 6 V51 Q31 39 18 37Z', cream),
    fill('M20 34 Q34 33 42 29 V46 Q32 38 20 36Z', '#ffc477'),
    oval(43, 28.5, 8, 23, coral), oval(44, 28.5, 4, 14, '#be263d', '#98223d', 1.5),
    line('M43 24 V32', '#ffb68a', 3.5), shine('M39 16 Q40 11 42 10', 2),
    line('M54 18 L57 15 M55 27 H61 M54 36 L57 39', ink, 3.3)),

  exit: group('translate(-2 -.5)',
    box(7, 7, 40, 46, 4, gold), box(13, 13, 28, 40, 2, glass),
    path('M13 13 L29 6 Q32 5 32 8 V56 Q32 60 29 59 L13 53Z', sea),
    dot(26, 33, 3, ink), dot(25.5, 32, 1.5, '#fff291'), shine('M17 16 L27 12 M17 21 V40'),
    path('M36 27 H46 V20 Q46 17 49 20 L60 30 Q62 32 60 34 L49 45 Q46 48 46 45 V38 H36Z', coral, ink, 2.6),
    shine('M40 30 H49', 2)),

  rotate: group('translate(1.4 3.7) scale(.97) rotate(-8 32 32)',
    path('M47 10 L54 4 Q56 2 57 5 L60 25 Q61 29 57 29 L37 27 Q34 27 36 24 L42 19 Q31 10 20 20 C10 30 17 48 31 48 Q42 48 47 39 Q49 34 54 37 Q60 40 56 46 Q48 60 30 59 C4 58 -5 25 14 11 Q29 -1 47 10Z', sea),
    shine('M11 28 Q16 10 32 10 M37 10 L40 11 M49 15 L54 10 M47 45 L50 41', 2.4)),
};

// Inventory artwork uses the same outlines as the toolbar. Numbers are local
// frame identifiers for Panel 11 (2..14, plus the two dismount actions).
const tire = (x: number, y: number) => group('translate(' + x + ' ' + y + ')',
  oval(0, 0, 9, 9, glass), oval(0, 0, 4, 4, steel, navy, 1.5), dot(-3,-5,1.3));
const fins = (face: string, tip: string) => group('rotate(36 32 32)',
  path('M24 30 L13 43 V55 L26 50 M40 30 L51 43 V55 L38 50', tip),
  path('M24 48 Q10 18 32 2 Q54 18 40 48Z', face),
  path('M21 16 Q24 7 32 2 Q40 7 43 16Z', tip),
  oval(32, 27, 7, 7, sea), shine('M29 26 L32 23'),
  box(21, 42, 22, 7, 3, steel),
  path('M25 50 Q26 57 32 62 Q38 57 39 50Z', gold, ochre, 2));
const van = group('rotate(-6 32 32)',
  path('M4 43 V34 Q4 30 12 28 L18 16 Q20 12 27 12 H42 Q47 12 52 28 Q60 30 60 37 V45 Q60 49 56 49 H8 Q4 49 4 43Z', coral),
  path('M18 27 L23 17 H32 V27Z M37 17 H43 L48 27 H37Z', sea, navy, 2.3),
  shine('M10 34 H28'), box(48,33,10,7,3,gold,ochre,2),
  tire(17,47), tire(47,47));
const scooter = group('rotate(-7 32 32)',
  tire(14,47),tire(50,47),path('M6 40 Q8 27 19 27 H27 L31 40 H37 L42 19 H48 L52 38 H46 L42 45 H28Z', sea),
  box(8,24,20,6,3,coral),line('M39 13 H45 L49 25',ink,4), oval(51,16,7,7,gold), shine('M12 34 L18 32'));
const stop = (vehicle: string) => group('translate(0 2)',
  group('translate(3 3) scale(.91)',vehicle),
  oval(32,30,26,26,'none','#bc203c',7),line('M13 12 L51 48','#cf213f',7),
  line('M14 12 L50 46','#ff6645',3),line('M12 16 Q20 4 35 5','#fff5ca',2));
const hardHat = group('translate(2 0)',
  path('M8 35 Q8 11 30 11 Q52 11 52 35Z',gold),
  box(24,7,12,26,4,gold,ochre,2.4),shine('M28 11 V21'),shine('M13 27 Q14 20 20 18'),
  box(3,31,54,9,4,gold),path('M26 17 H35 V26 H26Z',white,'none'),line('M30 18 V25 M27 21.5 H33','#0a9973',3));
const gear: Record<number,string> = {
  2: group('rotate(-9 32 32)',
    oval(31,52,12,7,steel),box(4,32,56,16,8,gold),
    path('M11 39 Q11 18 32 18 Q53 18 53 39 V46 Q32 59 11 46Z',mint),
    line('M32 19 V10',ink,4),oval(32,9,5,5,coral),dot(30,7,1.6),
    box(17,26,30,17,8,glass),line('M25 32 V37 M38 32 V37','#fff39a',4),shine('M17 24 Q21 21 26 21')),
  3: group('rotate(-4 32 32)',
    box(9,26,8,31,2,steel),box(47,26,8,31,2,steel),
    box(4,52,18,6,3,gold),box(42,52,18,6,3,gold),
    box(9,6,10,13,4,coral),box(45,6,10,13,4,coral),shine('M12 10 V13'),shine('M48 10 V13'),
    box(3,17,58,23,4,gold),path('M6 32 L16 20 H25 L11 37 H6Z M21 37 L35 20 H44 L30 37Z M40 37 L54 20 H58 V26 L49 37Z',glass,'none')),
  4: group('rotate(-9 32 32)',
    path('M25 17 L32 3 39 17 54 10 49 26 62 33 49 40 54 55 39 49 32 62 25 49 9 55 15 40 2 33 15 26 10 10Z',steel),
    oval(32,33,20,20,glass),shine('M17 28 Q20 21 27 19'),oval(32,34,7,7,coral,'#79c8f5',2),dot(30,32,2)),
  5: group('rotate(8 32 32)',
    line('M18 16 C21 4 31 1 39 10',ink,5),sparkle(41,10,15),
    box(6,14,18,40,7,coral),box(40,14,18,40,7,coral),box(21,12,21,44,7,coral),
    box(5,27,54,14,4,glass),oval(32,34,16,16,cream),line('M32 24 V34 L40 37',navy,3.6),
    dot(32,34,3,'#da2032'),shine('M10 22 V20 M45 20 H49')),
  6: scooter,
  7: van,
  8: fins(steel,coral),
  9: group('rotate(-15 32 32)',
    line('M41 18 L53 7',ink,4),oval(54,7,4,4,coral),
    box(10,13,45,43,9,gold),box(10,10,45,41,9,cream),
    oval(32.5,30,9,9,coral,'#bc2039',2.4),shine('M27 28 Q28 25 32 25'),
    dot(18,18,2.4,navy),dot(47,18,2.4,navy),dot(18,43,2.4,navy),dot(47,43,2.4,navy)),
  10: group('rotate(6 32 32)',box(13,26,38,30,12,steel),box(17,33,30,17,7,glass),
    line('M25 40 V44 M39 40 V44','#8dfff5',4),hardHat),
  11: group('rotate(-11 32 32)',
    path('M14 10 H50 Q50 25 38 32 Q50 41 50 54 H14 Q14 41 26 32 Q14 25 14 10Z',steel),
    path('M20 20 H44 L32 33Z M32 37 L46 51 H18Z',gold,ochre,2),
    box(9,4,46,10,5,coral),box(9,50,46,10,5,coral),shine('M14 8 H37 M15 54 H30'),sparkle(51,26,16)),
  12: group('translate(0 1)',
    oval(32,49,28,10,blue),oval(32,47,22,7,mint,white,2),
    path('M15 44 H49 L60 10 H4Z','#97fcffe0','none'),
    path('M27 45 V24 H18 L32 7 46 24 H37 V45Z',gold),shine('M25 21 L32 13'),sparkle(51,27,17),sparkle(10,38,14)),
  13: group('rotate(-4 32 32)',
    box(8,19,32,26,3,gold),box(10,12,29,9,4,coral),box(18,22,19,16,3,sea),
    box(5,39,44,15,7,glass),dot(14,46,4),dot(25,46,4),dot(36,46,4),
    path('M48 23 H55 Q48 44 61 53 H45 Q36 40 48 23Z',gold),shine('M45 34 V42')),
  14: group('translate(1 -2)',fins(gold,glass),star(14,16,20)),
  15: stop(scooter),
  16: stop(van),
};

export function toolArtwork(frame: number) {
  return gear[frame] ? svgFor(gear[frame]) : '';
}
