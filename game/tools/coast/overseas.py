"""Toy landmarks for the Japanese and American boards, keyed by raw landscape ID.

All dimensions are in board units. The renderer supplies camera rotation, tile
offset and projection stretch, so the buildings are modelled on all four sides.
"""
from math import cos, sin, pi, tau

from render import (
    GOLD, IVORY, MILK, NAVY, STEEL, bar, cord, cushion, disk, egg, group,
    material, mesh, oval, pose, spin, wheel,
)

RED = 'F13521'
OCHRE = 'CE6822'
PEACH = 'FF9C40'
OAK = '9D4B30'
BRICK = 'BB4937'
SHADOW = '32344B'
PANE = '155580'
SKY = '50D6F0'
SURF = '9CFCFA'
SEA = '16BBE4'
JADE = '06998A'
DARK_JADE = '0B605F'
PINE = '118251'
LIME = '8BD849'
FERN = '39AF47'
STONE = '98848B'
SAND = 'F5C57A'
ROSE = 'FF72A0'
BRASS = 'FFE264'


def _loft(tag, rings, colour, gloss=.39, metal=0, smooth=True, caps=(True, True)):
    """Join matching counterclockwise contours, lowest first."""
    def build():
        count = len(rings[0])
        faces = [tuple(reversed(range(count)))] if caps[0] else []
        for level in range(1, len(rings)):
            start = count * level
            for j in range(count):
                a = start + j
                b = start + (j + 1) % count
                faces.append((a-count, b-count, b, a))
        if caps[1]:
            faces.append(tuple(range(start, start + count)))
        return [p for ring in rings for p in ring], faces
    mesh(('coast-' + tag, tuple(map(tuple, rings)), smooth, caps), build, material(colour, gloss, metal),
         pose((0, 0, 0), (0, 0, 0)), smooth=smooth)


def _box(p, size, colour, edge=.8, rotation=(0, 0, 0), top=1):
    """A lacquered block with a small rounded bevel. Size is full width/depth/height."""
    x, y, z = (q/2 for q in size)
    r = min(edge, .95*x*min(1, top), .95*y*min(1, top), .95*z)
    with group(p, rotation):
        rings = []
        for scale, level, t in [(1, -z, .02), (1, -z+r*.25, .71), (1, -z+r, 1),
                                (top, z-r, 1), (top, z-r*.25, .71), (top, z, .02)]:
            row = []
            for k, (sx, sy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
                for f in (0, .5, 1):
                    a = (k + f) * pi/2
                    row.append((sx*(x*scale-r)+r*t*cos(a), sy*(y*scale-r)+r*t*sin(a), level))
            rings.append(row)
        _loft('block', rings, colour)


def _lathe(p, profile, colour, gloss=.34, metal=0, sides=32):
    mesh(('coast-lathe', tuple(profile), sides), lambda: spin(profile, sides),
         material(colour, gloss, metal), pose(p, (0, 0, 0)))


def _pool(x=0, y=0, w=32, d=23, colour=SEA):
    # Irregular, lens-shaped patch of resin, a pair of reflected glints on the lip.
    egg((x, y, 1.7), (w, d, 1.65), colour, g=.24)
    for dx, dy, l in ((-.33, -.76, .16), (.42, .68, .23)):
        egg((x+dx*w, y+dy*d, 2.62), (w*l, .95, .44), SURF, g=.23)


def _bush(x, y, z, size, c=FERN):
    egg((x, y, z+size*.62), (size, size*.92, size*.82), c, n=16)
    egg((x-size*.62, y+size*.16, z+size*.38), (size*.64, size*.6, size*.54), LIME, n=16)


def _tree(x, y, z, size, c=FERN, highlight=LIME):
    with group((x, y, z), s=(size,)*3):
        bar((0, 0, 0), (0, 0, 13), 1.55, OAK)
        for sign in (-1, 1):
            bar((0, 0, 5.5), (sign*4, 1, 12), 1.0, OAK)
        egg((0, 0, 15), (6.8, 6.1, 7.8), c, n=18)
        egg((4.2, 1, 12.3), (5.3, 5.6, 5.4), c, n=18)
        egg((-4.3, -1, 13), (5.1, 5.3, 5.7), highlight, n=18)
        egg((.4, -2, 18.3), (4.8, 4.2, 5.1), highlight, n=18)


def _fir(x, y, z, scale):
    with group((x, y, z), s=(scale,)*3):
        disk((0, 0, 4), 1.7, 8, OAK)
        for h, w, c in [(4, 6.3, PINE), (10, 5.2, FERN), (15, 4.1, LIME)]:
            _lathe((0, 0, h), [(0, 0), (w-1, 0), (w, 1), (w-.2, 2),
                               (1.1, 10.5), (0, 11)], c, sides=16)


def _palm(x, y, z, scale, turn=0):
    with group((x, y, z), (0, 0, turn), (scale,)*3):
        cord([(0, 0, 1.7), (2, 0, 10), (2.3, 0, 21), (0, 0, 30)], 1.85, OAK)
        for i in range(8):
            with group((0, 0, 30), (0, 0, 45*i)):
                # Split canopy, alternating high and low curved palm leaves.
                a = 4 if i % 2 else 0
                cord([(0, 0, 0), (4, 0, 4+a), (9, 0, 3+a), (13, 0, -2+a)],
                     1.55, LIME if i % 2 else FERN)
                egg((7, 0, 3+a), (6.5, 3.2, 1.5), FERN if i % 2 else PINE, (0, 14, 0), n=16)
        for dx, dy in ((1.9, 0), (-1.5, 1.7), (-1.4, -1.7)):
            egg((dx, dy, 29.5), 2.25, PEACH, n=16)


def _roof(z, x, y, height, colour, trim=GOLD, ridge=0):
    """A swept hip roof, with a rolled edge that rises at the four corners."""
    with group((0, 0, z)):
        def ring(f, h):
            row = []
            for i in range(4):
                for j in range(6):
                    k = (i+j/6)*pi/2
                    dx = max(-1, min(1, cos(k)*1.42))
                    dy = max(-1, min(1, sin(k)*1.42))
                    level = h + (abs(dx*dy)**4)*(f**1.5)*height*.31
                    row.append(((f*x+(1-f)*ridge)*dx, f*y*dy, level))
            return row
        _loft('eaves', [ring(.9, -1.75), ring(.99, -1.5), ring(1, -.65), ring(.98, .05)], trim)
        _loft('roof', [ring(.97, -.3), ring(1, 0), ring(.95, .8), ring(.55, height*.32),
                       ring(.14, height*.84), ring(.04, height)], colour)
        if ridge:
            bar((-ridge-1, 0, height), (ridge+1, 0, height), 1.4, colour)


def _ripples(x, y, z, w, d):
    wheel((x, y, z), w, .74, SURF, sy=d/w)


def _kyoto():
    # Golden pavilion over a garden pond, topped with a tiny gilded bird.
    _pool(0, -2, 32, 24)
    egg((1, 6, 3.5), (29, 19, 3.2), FERN)
    with group((-3, 2, 0)):
        for x in (-14, 0, 14):
            for y in (-11, 11):
                disk((x, y, 5.7), 1.6, 6, OAK)
        for i, (w, d, z) in enumerate([(17, 13, 9), (15, 11.5, 23), (11, 9, 37)]):
            _box((0, 0, z), (w*2+3, d*2+3, 3), BRASS if i else OAK)
            _box((0, 0, z+6), (w*2, d*2, 10), GOLD if i else IVORY)
            _box((0, 0, z+6.7), (w*2+.25, d*2+.25, 5.2), SHADOW, .3)
            for sign in (-1, 1):
                for t in (-.89, -.31, .31, .89):
                    _box((w*t, sign*d, z+6.5), (1.7, 1.4, 8.6), BRASS if i else RED)
                _box((w*sign, 0, z+6.5), (1.6, 2, 9), GOLD)
            _roof(z+11, w+4, d+4, 7.6, DARK_JADE, GOLD, 0 if i == 2 else 7)
        egg((0, 0, 56.8), (1.5, 1.7, 2.3), GOLD, g=.27, m=.3)
        for sign in (-1, 1):
            oval((0, 0, 57), (sign*5, 1, 60), 1.5, BRASS)
    _tree(21, -8, 3, 1.1, ROSE, 'FFC6CE')
    _tree(-23, 11, 3.2, .88, PINE, FERN)
    _bush(22, 1, 4, 5)


def _cone(rows, seed, n=36):
    """Loft each coloured section of a fluted peak, sharing the outline at joins."""
    def ring(r, z, wave):
        vv = []
        for i in range(n):
            a = tau*i/n
            h = .6*sin(a*5+seed)+.34*sin(a*9)+.21*cos(a*3)
            v = r*(1+.065*cos(a*9)+.035*sin(a*4))
            vv.append((v*cos(a), v*sin(a)*.87, z+wave*h))
        return vv
    for i, (c, form) in enumerate(rows):
        _loft('summit', [ring(*point) for point in form], c, caps=(i == 0, i == len(rows)-1))


def _aso():
    _cone([(FERN, [(28, 0, 0), (30, 2, 1), (26, 10, 2), (22, 16, 3)]),
           (LIME, [(22, 16, 3), (19, 22, 2.4), (15, 27, 1.2)]),
           ('D28752', [(15, 27, 1.2), (14, 29, 1), (12, 30, 1.1), (10, 29, 1)]),
           (OAK, [(10, 29, 1), (8.8, 24, .4), (8, 20, 0)])], 1)
    disk((0, 0, 27.5), 9.75, 1.7, JADE, sy=.87)
    wheel((0, 0, 29.3), 11.8, 1.45, 'ECAC62', sy=.87)
    for x, y, z, r in [(-2, 1, 32, 2.4), (-1, 3, 37, 3.6), (3, 4, 42, 4.7),
                       (9, 4, 46, 6.4), (15, 4, 46, 4.1), (18, 5, 51, 3.4)]:
        egg((x, y, z), (r*1.2, r, r*.96), MILK)
    for x, y, s in [(-17, -17, .64), (-23, -12, .82), (18, -17, .57),
                    (21, 14, .75), (17, 17, .48)]:
        _fir(x, y, 5, s)
    egg((0, -20, 4.8), (14, 8, 4.8), LIME)
    egg((-11, 18, 4), (13, 7, 4), LIME)


def _kobe():
    _pool(0, 0, 32, 21)
    _box((-8, 2, 4), (39, 26, 5), IVORY, 2)
    # Twisted vermilion lattice of the port tower.
    with group((-10, 2, 5)):
        disk((0, 0, 2), 15.7, 5, RED)
        disk((0, 0, 5), 14, 2.3, IVORY)
        disk((0, 0, 25), 2.6, 44, PANE)
        for i in range(10):
            with group(r=(0, 0, 36*i)):
                for sign in (-1, 1):
                    bar((13, 0, 5), (-9.1, sign*5.6, 49), .92, RED)
        for r, z in [(8.4, 14), (4.7, 33), (8.8, 44)]:
            wheel((0, 0, z), r, 1, RED)
        for z, r, h, c in [(49, 12, 4, RED), (52, 11, 4, PANE), (55, 13, 3, IVORY),
                           (58, 12, 3, PANE), (61, 14, 3, RED), (63, 11, 2, GOLD)]:
            disk((0, 0, z), r, h, c)
    # Crescent-shaped hotel on the far shore.
    with group((17, 0, 3)):
        for i in range(6):
            d = 19 - 2.5*i
            _box((0, 2.45*i, 3+4*i), (16-i, d*2, 4.2), IVORY, 1.5)
            _box((0, 2.45*i, 3.7+4*i), (16.3-i, d*2+.3, 1.8), SKY, .8)
    _palm(14, -16, 3, .69)


def _tosho():
    # Ebony and gilt double gate with a scalloped lintel, drum lanterns and cedars.
    for i in range(3):
        _box((0, 0, 1.6+3*i), (46-3*i, 35-4*i, 3.2), 'E4C7A0')
    for x in (-16, -9, 9, 16):
        for y in (-9, 9):
            disk((x, y, 18), 2.35, 21, IVORY)
            disk((x, y, 11), 2.6, 4, RED)
            disk((x, y, 26), 2.7, 4, GOLD)
    _box((0, 0, 27), (40, 26, 5), RED)
    _roof(31, 23, 16, 8, NAVY, BRASS, 9)
    _box((0, 0, 37.7), (31, 21, 10), IVORY)
    _box((0, 0, 38.8), (32, 21.5, 6), SHADOW)
    for sign in (-1, 1):
        for x in (-14, -6, 6, 14):
            _box((x, sign*11, 38), (2.5, 2.1, 10), RED)
        _box((0, sign*11.5, 39), (8, 1.6, 9), GOLD)
        disk((0, sign*12.5, 38.7), 2.2, 1, RED, (90, 0, 0))
        for x in (-13, 13):
            egg((x, sign*13, 19.9), (3.4, 3.4, 5.4), RED)
            disk((x, sign*13, 16.2), 2.2, 1.9, GOLD)
    _roof(44, 23.5, 16.5, 11, SHADOW, GOLD, 10)
    for s in (-1, 1):
        with group((0, s*11, 44), (0, 0, 90)):
            _roof(0, 6, 13, 8.5, NAVY, GOLD, 4)
        ys = [.8, .98, 1, .98, .8]
        cord([(x, s*16*y, 44+h) for x, y, h in zip((-14, -6, 0, 6, 14), ys, (0, 3, 9, 3, 0))],
             1.7, GOLD, .31, .16)
        egg((s*11, 0, 56), 2.45, GOLD)
        _fir(s*25, 9, .2, 1.04)
        disk((s*21, -15, 7), 1.45, 10, STONE)
        egg((s*21, -15, 14), 3.2, BRASS)
        disk((s*21, -15, 17.5), 4, 2, SHADOW)


def _miyajima():
    _pool(0, 0, 32, 20)
    for s in (-1, 1):
        x = s*16
        _ripples(x, 0, 3.1, 8, 13)
        for y in (-9, 0, 9):
            h = 40 if y == 0 else 17
            r = 3.2 if y == 0 else 1.85
            disk((x, y, h/2+3), r, h, RED)
            disk((x, y, 4.8), r+.22, 4, SHADOW)
        _box((x, 0, 18.8), (4.4, 24, 3.8), RED)
        _box((x, 0, 42.3), (9, 10, 3), SHADOW)
    _box((0, 0, 32), (51, 4.8, 4.4), RED)
    _box((0, 0, 38), (8.5, 4.9, 11), GOLD)
    _box((0, 0, 38), (6, 5.2, 8.8), NAVY)
    for z, c, r in [(44, RED, 3.15), (47, GOLD, 2.05), (49.3, SHADOW, 2.7)]:
        cord([(x, 0, z+4*(x/28)**4) for x in range(-28, 29, 7)], r, c)
    for s in (-1, 1):
        egg((28*s, 0, 48), (2.9, 3.1, 3.2), GOLD)
    egg((23, 8, 3), (6, 5, 3), STONE)
    _bush(23, 8, 5, 4.1)


def _fuji():
    _cone([('305B95', [(29, 0, 0), (31, 2, 0), (27, 9, 2.7), (21, 17, 4)]),
           ('438ED0', [(21, 17, 4), (16, 29, 6.4)]),
           ('ADDDF9', [(16, 29, 6.4), (14.5, 33, 6.5)]),
           (MILK, [(14.5, 33, 6.5), (10, 46, 1.3), (9, 47, .8), (6.5, 48, .5)])], 2.1)
    disk((0, 0, 48), 4.9, .68, STEEL, sy=.88)
    for x, y, z, k in [(18, -6, 29, .93), (-13, 10, 35, .90)]:
        egg((x, y, z), (16*k, 4*k, 1.85*k), MILK)
        egg((x+3, y, z+1.4), (6*k, 4.2*k, 3*k), MILK)
    _tree(-22, -16, 3, 1.09, ROSE, 'FFD1D3')
    _bush(-11, -23, 3, 5)
    _bush(16, -20, 3, 6, PINE)
    _bush(21, 15, 4, 5)


def _matsushima():
    _pool(0, 0, 32, 26)
    for x, y, k in [(-14, 7, 1.23), (16, -5, .95), (11, 15, .6)]:
        with group((x, y, 3), s=(k,)*3):
            _ripples(0, 0, .15, 12, 9)
            cushion((0, 0, 5.7), (9, 7.3, 6.8), 'E3B785', curve=3)
            egg((0, 0, 11), (11.8, 8, 3.9), 'F3DBA2')
            egg((0, 0, 13), (11.7, 8.1, 3), LIME)
            cord([(-2, 0, 13), (1, 0, 18), (-2, 0, 23), (2, 0, 30)], 1.6, OAK)
            bar((0, 0, 19), (7, 1, 23), 1.2, OAK)
            bar((-1, 0, 22), (-6, 1, 26), 1.3, OAK)
            for a, b, c in [(7, 23, PINE), (-7, 26, FERN), (1, 31, PINE)]:
                egg((a, 0, b), (7.2, 6.2, 3.6), c)
                egg((a-2, -1, b+1.6), (5.1, 4.2, 2.7), FERN)
    with group((-7, -11, 5), (0, 0, -25)):
        for s in (-1, 1):
            cord([(x, s*3.2, 6-4*(x/14)**2) for x in range(-14, 15, 7)], 1.45, RED)
            for x in (-14, 0, 14):
                disk((x, s*3.2, 3-2*(x/14)**2), .9, 6, RED)
        cord([(x, 0, 3-4*(x/14)**2) for x in range(-14, 15, 7)], 2.9, OAK)


def _osaka():
    _box((0, 0, 6), (48, 42, 12), '927980', 2, top=.82)
    for j in range(3):
        w = 23.5-j*1.38
        for s in (-1, 1):
            for x in (-.75, -.25, .25, .75):
                _box((x*w, (w-3.25)*s, j*3.7+2), (.48*w, 2.4, 3.5), 'C3A18F')
                _box(((w-.4)*s, x*(w-3), j*3.7+2), (2.4, .48*(w-3), 3.5), 'C3A18F')
    for i in range(4):
        w = 18-i*2.7
        d = w*.8
        z = 15+11*i
        _box((0, 0, z+1), (2*w, 2*d, 13), IVORY)
        for sign in (-1, 1):
            for x in (-.65, 0, .65):
                _box((x*w, sign*d, z+1), (3.6, 1, 4.6), NAVY)
            for y in (-.48, .48):
                _box((sign*w, y*d, z+1), (1, 3.8, 4.6), NAVY)
        _roof(z+6, w+5, d+4, 8, JADE, GOLD if i in (1, 3) else DARK_JADE, w*.62)
        if i in (0, 2):
            for s in (-1, 1):
                with group((0, s*(d+1.3), z+5), (0, 0, 90)):
                    _roof(0, 5, w*.63, 8, JADE, GOLD, 4)
    for s in (-1, 1):
        cord([(s*4, 0, 62), (s*8, 0, 64), (s*7, 0, 68)], 1.65, GOLD)
        _bush(21*s, -14, 2, 5)


def _tokyo():
    disk((0, 0, 2), 25, 4, IVORY)
    for i in range(4):
        with group(r=(0, 0, i*90)):
            _box((16, 16, 3), (9, 9, 6), SHADOW)
            bar((16, 16, 4), (7, 7, 27), 2.25, RED)
            bar((7, 7, 27), (4.8, 4.8, 40), 1.65, IVORY)
            bar((4.8, 4.8, 40), (3, 3, 50), 1.65, RED)
            for z1, z2, w1, w2, c in [(9, 17, 14, 11, RED), (17, 26, 11, 7, IVORY),
                                        (31, 40, 6.5, 4.8, IVORY), (40, 50, 4.8, 3, RED)]:
                if z1 != 9:
                    bar((w1, w1, z1), (-w1, w1, z1), 1.1, c)
                for sign in (-1, 1):
                    if z1 == 9:
                        bar((w1*sign, w1, z1), (sign*3, w2, z2), 1.6, c)
                    else:
                        bar((w1*sign, w1, z1), (-w2*sign, w2, z2), 1.04, c)
    for z, w, h, c in [(26, 22, 3, RED), (29, 20, 4, PANE), (32, 23, 3, IVORY),
                        (51, 11, 5, RED), (54, 10, 2, NAVY), (56, 12, 2.6, IVORY)]:
        _box((0, 0, z), (w, w, h), c)
    for i in range(5):
        disk((0, 0, 58+i*3.5), 2.5-i*.33, 3.55, RED if not i % 2 else IVORY)
    egg((0, 0, 74.5), 1.5, GOLD)
    for x, y, h in [(-25, 6, 17), (-24, -5, 9), (23, 10, 14)]:
        _box((x, y, h/2), (11, 10, h), SKY)
        for z in range(h-1, 3, -5):
            _box((x, y, z), (11.4, 10.4, 1.6), IVORY)
    _bush(4, -21, 1.4, 6)


def _washington():
    # The Capitol's ribbed dome and colonnaded portico.
    egg((0, 0, 2), (32, 25, 2), FERN)
    _box((0, 0, 5), (54, 24, 6), SAND)
    _box((0, 0, 13), (51, 21, 14), IVORY)
    for s in (-1, 1):
        for x in (-21, -16, 16, 21):
            _box((x, 10.5*s, 13), (3.4, 1.6, 7.7), PANE)
        for y in (-6.4, -.2, 6):
            _box((25.5*s, y, 13), (1.3, 3.4, 7.7), PANE)
        _box((s*19.5, 0, 20), (16, 23, 3), MILK)
        _box((s*19.5, 0, 22), (14, 21, 3.2), '78869D', top=.75)
        _bush(s*23, -13, 3, 5)
        for i in range(3):
            _box((0, s*(19-3*i), 3.5+i*1.8), (22, 6, 2), IVORY)
        _box((0, s*11, 14), (24, 4.5, 15), PANE)
        for x in (-11, -6.6, -2.2, 2.2, 6.6, 11):
            disk((x, s*15, 15), 1.58, 15, MILK)
        _box((0, s*13, 23), (28, 10, 3.6), IVORY)
        for side in (-1, 1):
            bar((14*side, s*16, 24), (0, s*16, 29.3), 1.52, MILK)
    for z, r, h, c in [(24, 15.5, 4, IVORY), (30, 12, 10, PANE), (36, 15, 3.5, MILK),
                        (38.4, 13, 2.1, GOLD)]:
        disk((0, 0, z), r, h, c)
    for i in range(18):
        a = tau*i/18
        disk((13*cos(a), 13*sin(a), 30), 1.36, 10, IVORY)
    egg((0, 0, 38), (12.6, 12.6, 16.5), 'F7EAD4')
    for i in range(12):
        with group(r=(0, 0, 30*i)):
            cord([(12.45, 0, 39), (11.6, 0, 45), (8, 0, 50.7), (3, 0, 54)], .65, MILK)
    disk((0, 0, 55), 3.4, 6, IVORY)
    disk((0, 0, 58), 4.1, 1.7, GOLD)
    egg((0, 0, 61), (1.7, 1.7, 3.3), '695449')


def _new_york():
    # Copper patina, seven rays, raised torch and a tablet.
    copper, cloth, shade = '55D7B0', '35BA9F', '177D7F'
    _pool(0, 0, 28, 21)
    _box((0, 0, 5), (36, 31, 6), 'AB795B', top=.86)
    _box((0, 0, 10), (24, 22, 8), 'D9A170', top=.82)
    _box((0, 0, 8), (27, 25, 2.4), SAND)
    for sign in (-1, 1):
        for x in (-6, 0, 6):
            _box((x, sign*10, 11.7), (2.6, 1.8, 3), OAK)
            _box((sign*10.7, x, 11.7), (1.8, 2.6, 3), OAK)
    _box((0, 0, 15), (23, 21, 3.5), IVORY)
    _box((0, 0, 17.3), (19, 18, 3), shade)
    _lathe((0, 0, 17), [(0, 0), (9.8, 0), (10.5, 1.6), (7, 20), (8.3, 25),
                        (7.2, 28), (0, 29)], cloth)
    for i in range(8):
        with group(r=(0, 0, 45*i)):
            cord([(8.7, 2, 20), (7.3, 0, 27), (6.5, -2, 37)], 1.6, copper)
    oval((-8, -2, 44), (5, -6, 36), 3.7, copper)
    oval((-7, 3, 44), (4, 5, 36), 3.4, copper)
    # Bent elbow clasping the tablet.
    oval((6, 0, 42), (10, -4, 33), 4.5, cloth)
    _box((11, -8, 36), (8, 5.5, 13), 'B8E5C9', 1.2, (-15, 6, -23))
    egg((11, -9, 33.2), (3.4, 2.8, 3.7), copper)
    oval((-7, 0, 41), (-14, 0, 51), 4, cloth)
    bar((-14, 0, 51), (-17, 0, 60), 2.4, copper)
    egg((-17, 0, 60), 3.3, copper)
    disk((-17, 0, 64), 2, 8, shade)
    _lathe((-17, 0, 64), [(0, 0), (2.8, 0), (5.8, 3), (5.6, 4.4), (0, 4.4)], GOLD)
    egg((-17, 0, 70.4), (3.8, 3.3, 4.6), PEACH, (0, 13, 0))
    egg((-17, -1.8, 70.2), (2.2, 2.1, 3.7), BRASS, (0, -19, 0))
    egg((0, .7, 50.5), (10.8, 10, 10.6), shade)
    egg((0, -3, 50), (9.5, 8.8, 9.7), copper)
    egg((0, 3, 53.6), (11, 9.5, 8.1), cloth)
    for s in (-1, 1):
        egg((s*4, -11, 50), (1.1, 1.1, 2), NAVY)
        egg((s*9, -.4, 49.8), (2.6, 4.6, 6.9), cloth)
    cord([(-1.7, -11.1, 46.8), (0, -11.2, 46), (1.7, -11.1, 46.8)], .52, shade)
    disk((0, 0, 57.2), 11.7, 4.2, shade)
    wheel((0, 0, 55.6), 11.3, 1.15, copper)
    wheel((0, 0, 59.1), 11.3, 1.3, copper)
    for i in range(7):
        with group(r=(0, 0, i*360/7)):
            with group((0, -9.4, 59), (57, 0, 0)):
                _lathe((0, 0, 0), [(0, 0), (2.5, 0), (2.7, 1), (.6, 9.8), (0, 10)], copper, sides=12)


def _cambridge():
    # A red-brick college quadrangle condensed to a bell tower, clock and two wings.
    _box((0, 0, 2), (50, 29, 4), 'DCAE79')
    _box((0, 0, 14), (49, 25, 22), BRICK)
    for s in (-1, 1):
        for i in (-2, -1, 1, 2):
            for z in (10, 19):
                _box((i*9.6, s*12.6, z), (5, 1.4, 6.6), IVORY)
                _box((i*9.6, s*13, z+.33), (3.2, 1.3, 4.5), PANE)
        _box((0, s*13, 10), (9, 3, 14), IVORY)
        _box((0, s*14.5, 9.2), (5, 1.8, 11), OAK)
        _box((0, s*16, 3), (12, 5, 3), 'D6B58F')
        _box((s*18, 0, 30), (4, 5, 14), BRICK)
        _box((s*18, 0, 37), (5.3, 6, 2.8), IVORY)
    _box((0, 0, 25), (52, 27, 2.6), IVORY)
    _box((0, 0, 29), (53, 28, 8), NAVY, top=.65)
    _box((0, 0, 37), (16, 15, 18), BRICK)
    for i in range(4):
        with group(r=(0, 0, 90*i)):
            disk((0, -8, 38), 5, 1.6, IVORY, (90, 0, 0))
            cord([(-2.6, -9, 38.5), (0, -9, 38), (0, -9, 41)], .74, NAVY)
            _box((7, 7, 38), (2, 2, 15), IVORY)
    _box((0, 0, 46), (18, 17, 3.3), IVORY)
    disk((0, 0, 50.5), 5.4, 8, NAVY)
    for i in range(8):
        a = i*pi/4
        disk((6*cos(a), 6*sin(a), 51), 1, 7, MILK)
    disk((0, 0, 55), 7.6, 2.1, MILK)
    _lathe((0, 0, 56), [(0, 0), (7.5, 0), (6, 2), (3, 5), (1, 13), (0, 14)], DARK_JADE)
    egg((0, 0, 70), 1.75, GOLD)
    _tree(-22, -15, 1, 1.03, 'D44329', 'FF8238')
    _tree(22, 15, 1, .97, PEACH, GOLD)


def _shuttle():
    # The orbiter's delta wing and canopy read against the tangerine external tank.
    disk((0, 0, 2.5), 24, 5, SHADOW)
    for x in (-13, 13):
        disk((x, 6, 24), 4.35, 42, IVORY)
        for z in (8, 15, 37, 43):
            disk((x, 6, z), 4.6, 2.2, SHADOW)
        _lathe((x, 6, 45), [(0, 0), (4.35, 0), (4, 3), (1, 10.5), (0, 11)], IVORY)
    _lathe((0, 6, 6), [(0, 0), (9.1, 0), (9.5, 2), (9.5, 49), (8, 55.5),
                        (2, 67), (0, 68)], 'F17729')
    for z in (19, 42, 46, 51):
        disk((0, 6, z), 9.75, 1.7, 'D5541B')
    with group((0, -5, 8)):
        outline = [(-23, 5), (-5, 3), (0, 5), (5, 3), (23, 5), (23, 9), (9, 27),
                   (6, 35), (0, 36), (-6, 35), (-9, 27), (-23, 9)]
        with group(r=(90, 0, 0)):
            _loft('delta', [[(x, y, z) for x, y in outline] for z in (-1, 1)], MILK, smooth=False)
            for s in (-1, 1):
                cord([(s*22, 6, .6), (s*22, 9, .6), (s*8, 27, .6), (s*6, 34, .6)], 1.1, NAVY)
        _lathe((0, -1, 1), [(0, 0), (6.4, 0), (7, 3), (7, 34), (6.3, 38),
                           (4.7, 42), (2, 45), (0, 45.8)], MILK)
        egg((0, -4, 37.6), (6.6, 4.4, 3.9), NAVY)
        egg((0, -4.9, 41), (5.25, 3.78, 2.3), MILK)
        for s in (-1, 1):
            disk((s*3.7, -2, 1), 3.6, 5, SHADOW)
            _box((s*13.5, .1, 10.8), (4.4, 3.3, 2.8), SKY)
        oval((0, -5, 15), (0, -19, 5), 3.3, NAVY)
    for i in range(10):
        a = tau*i/10
        egg((20*cos(a), 18*sin(a), 7), (8.3, 7.7, 5.5 + 1.2*sin(a*3)), MILK, n=18)


def _miami():
    _pool(0, 0, 31, 24)
    egg((0, 2, 3.5), (30, 19, 3), 'FFE2A1')
    # Streamline Moderne hotel with a rounded corner and stepped coral fins.
    with group((-3, 4, 5)):
        _box((0, 0, 16), (35, 20, 32), 'FF9981', 2)
        for i in range(4):
            z = 4+i*8
            _box((0, 0, z+1), (36, 20.5, 4), JADE)
            _box((0, 0, z+4), (39, 24, 2.4), IVORY, 1.1)
            disk((9, -7, z), 9, 7, SKY)
            disk((9, -7, z+3.8), 10.7, 2.4, IVORY)
            wheel((9, -7, z+3.8), 10.4, .66, RED)
        for j in range(3):
            x = -12+j*4.6
            h = 39 + (7 if j == 1 else 0)
            _box((x, -10, h/2), (4.6, 6.5, h), ROSE if j == 1 else IVORY)
            _box((x, -13.5, h*.62), (1.7, 1.4, h*.6), RED if j == 1 else PEACH)
        _box((0, 0, 34), (22, 11, 5), 'F68179', 2)
        _box((0, 0, 37), (23, 12, 2), IVORY)
    _palm(20, -6, 4, .89, 160)
    _palm(-22, -5, 4, .76, 23)
    for i, c in enumerate((GOLD, SEA)):
        egg((i*5-6, -17, 12), (2.5, 1.4, 10), c, (-15, 9+i*6, 0))


def _pier():
    _pool(0, 0, 33, 23)
    # Broadside cruise ship, flared bow and twin funnels beside the pier.
    for i in range(7):
        _box((6*i-18, 14, 5), (5.65, 8.4, 2), 'D38142')
    for x in (-18, 0, 18):
        disk((x, 16, 5), 1.4, 9, OAK)
        disk((x, 16, 9), 1.5, 1.3, IVORY)
    with group((0, -4, 2)):
        def hull(z, k):
            return [(x*k, y*k, z) for x, y in ((-27, -6), (-24, -10), (10, -10), (20, -8),
                    (30, -1), (30, 1), (20, 8), (10, 10), (-24, 10), (-27, 6))]
        _loft('liner', [hull(0, .82), hull(2.2, .89), hull(11, 1)], NAVY)
        _loft('trim', [hull(10, 1), hull(12.5, 1.01)], RED)
        _loft('deck', [hull(12, 1), hull(15, 1.02)], IVORY)
        for sign in (-1, 1):
            for x in range(-19, 13, 6):
                disk((x, sign*9.6, 7.4), 1.45, .96, GOLD, (90, 0, 0))
            for x in (-14, -5, 4):
                egg((x, sign*9, 17), (3.8, 1.65, 1.55), PEACH)
        for i in range(3):
            w = 40-i*8
            _box((-3+i, 0, 17+5*i), (w, 16-2*i, 6), MILK, 1.6)
            _box((-3+i, 0, 18+5*i), (w+.55, 16.5-2*i, 2.1), PANE)
        for x in (-9, 1):
            disk((x, 0, 34), 4, 10, RED, (0, -9, 0))
            disk((x-.8, 0, 39), 4.1, 3.4, NAVY, (0, -9, 0))
        disk((12, 0, 29), .8, 18, IVORY)
        bar((8, 0, 35), (16, 0, 35), .72, IVORY)
        egg((12, 0, 39), 1.4, GOLD)
    _ripples(-24, -4, 3.1, 6, 12)


def _los_angeles():
    # A golden twin-reel movie camera, velvet carpet and California palms.
    disk((0, 0, 2), 27, 4, OCHRE, sy=.8)
    disk((0, 0, 4), 25.5, 2.6, RED, sy=.8)
    for i in range(3):
        with group(r=(0, 0, i*120)):
            bar((0, 0, 22), (0, -15, 6), 2.1, GOLD)
            egg((0, -15, 6), (2.9, 2.9, 1.6), SHADOW)
    disk((0, 0, 21), 6, 5, GOLD)
    _box((-4, 0, 33), (33, 18, 24), NAVY, 3.8)
    _box((-4, 0, 33), (28, 19, 19), PANE, 3)
    for sign in (-1, 1):
        disk((-4, sign*9.7, 32), 6.7, 1.6, GOLD, (90, 0, 0))
        egg((-4, sign*10, 32), (4.5, 1.5, 4.5), RED)
    for x in (-15.5, 7.5):
        with group((x, 0, 52), (90, 0, 0)):
            disk((0, 0, 0), 11.5, 9, SHADOW)
            for sign in (-1, 1):
                disk((0, 0, 4.8*sign), 11.4, 2.2, GOLD)
                disk((0, 0, 6*sign), 2.4, 1.3, IVORY)
                for i in range(5):
                    a = tau*i/5
                    disk((6.4*cos(a), 6.4*sin(a), 5.9*sign), 2.5, 1.1, SHADOW)
    with group((11, 0, 33), (0, 90, 0)):
        _lathe((0, 0, 0), [(0, 0), (6, 0), (6.5, 7), (12, 14), (12, 16), (0, 16)], SHADOW)
        wheel((0, 0, 16), 11, 1.6, GOLD)
        egg((0, 0, 16), (8.8, 8.8, 3), SKY, g=.17, m=.27)
    _palm(-21, 11, 1, .81)
    _palm(17, 13, 2, .82, 145)


def _orlando():
    # The observation wheel, striped gondolas and a low promenade.
    _pool(0, 0, 31, 21)
    _box((0, 0, 5), (39, 20, 5), IVORY)
    _box((0, 0, 8), (34, 17, 2.5), SKY)
    for s in (-1, 1):
        for j in (-1, 1):
            bar((s*14, j*8, 8), (0, j*5, 36), 1.7, RED)
        wheel((0, s*2.2, 36), 24, 1.72, IVORY, (90, 0, 0))
        wheel((0, s*2.2, 36), 19.6, .9, GOLD, (90, 0, 0))
    for i in range(12):
        a = i*tau/12
        x, h = 25*cos(a), 36+25*sin(a)
        bar((0, 0, 36), (x, 0, h), .9, IVORY)
        with group((x, 0, h)):
            c = (RED, GOLD, JADE, 'FA6182')[i % 4]
            _box((0, 0, -1.7), (6.7, 8.6, 4.7), c, 1.6)
            _box((0, 0, .7), (5.8, 7.2, 4.4), PANE)
            _box((0, 0, 3), (6.9, 8.8, 2), c)
    disk((0, 0, 36), 5.8, 14, GOLD, (90, 0, 0))
    for s in (-1, 1):
        egg((0, s*7, 36), (4.3, 2, 4.3), RED)
        _palm(s*20, s*12, 3, .7)


def _salt_lake():
    # Six spired towers, backed by a snow ridge.
    _pool(0, 0, 32, 24)
    for x, y, k in [(-13, 15, .57), (1, 14, .7), (14, 15, .55)]:
        with group((x, y, 3), s=(k, k, k*1.29)):
            _cone([('739FC1', [(24, 0, 0), (12, 27, 2)]),
                   (MILK, [(12, 27, 2), (1, 46, .3)])], 1.5, 18)
    with group((0, -5, 4)):
        _box((0, 0, 2), (45, 26, 5), 'B7A695')
        _box((0, 0, 15), (37, 20, 24), IVORY)
        _box((0, 0, 28), (37, 22, 7), '53758D', top=.7)
        _box((0, 0, 32), (28, 6, 3), 'C3E4DD', top=.82)
        for sign in (-1, 1):
            for x in (-8, -3, 3, 8):
                _box((x, sign*10, 15), (2.6, 1, 12), PANE)
                _box((x, sign*10, 22), (2.7, 1, 2), GOLD)
            for j in (-1, 0, 1):
                h = 48 if j == 0 else 32
                x, y = sign*16, j*9
                _box((x, y, h*.5), (8.7, 8.7, h), 'F6E5C5')
                _box((x, y, h-5), (9.2, 9.2, 5), PANE)
                _box((x, y, h), (10.5, 10.5, 4), IVORY)
                _box((x, y, h+7), (9.5, 9.5, 13), '4198A8', top=.15)
                egg((x, y, h+14), 1.7, GOLD)
            _fir(22*sign, -11, 0, .77)


def _seattle():
    egg((0, 0, 2.5), (27, 18, 2.5), LIME)
    disk((0, 0, 5), 17, 5, IVORY)
    disk((0, 0, 8.4), 13, 3, SEA)
    disk((0, 0, 29), 2.2, 42, OCHRE)
    for i in range(3):
        with group(r=(0, 0, i*120)):
            for sign in (-1, 1):
                cord([(13, 4*sign, 7), (9, 2*sign, 18), (6, sign, 35), (11, 3*sign, 48)], 1.6, IVORY)
    for z, r, h, c in [(21, 10, 3, IVORY), (23, 10, 2, PANE), (24.4, 10.8, 1.2, IVORY),
                        (46, 14, 3, IVORY), (48, 17, 2, DARK_JADE),
                        (49, 21, 2.7, IVORY), (52.4, 18.5, 5.2, PANE), (55.6, 20.2, 2.4, IVORY)]:
        disk((0, 0, z), r, h, c)
    _lathe((0, 0, 56.6), [(0, 0), (19.8, 0), (18.5, .9), (10, 3.6), (5, 4.5), (0, 4.5)], PEACH)
    for i in range(12):
        a = tau*i/12
        disk((18.4*cos(a), 18.4*sin(a), 52.4), .55, 5.2, MILK)
    disk((0, 0, 61.6), 6.2, 2, MILK)
    disk((0, 0, 63), 4.4, 2, NAVY)
    disk((0, 0, 68), 1, 12, IVORY)
    egg((0, 0, 74), 1.7, RED)
    _fir(-18, -6, 3.6, 1.25)
    _fir(-12, -12, 3, .81)
    _fir(18, 9, 2, .76)


def _canyon():
    # The river lies in a gap between two irregular stacks of sediment.
    egg((0, 0, 2.8), (32, 25, 2.8), SAND)
    cord([(-26, -11, 4), (-16, -13, 5.7), (-7, -11, 5.9), (2, 3, 6),
          (10, 9, 5.6), (25, 9, 4.25)], 3.9, SEA, .22)
    for x, y, r, h, seed in [(-11, 6, 17, 34, .44), (14, -9, 14.6, 25, 1.87),
                             (-22, -1, 8.8, 21, 1.45), (19, 1, 8.6, 15, 2.95)]:
        with group((x, y, 4), s=(r, r, h)):
            def contour(z, size):
                row = []
                for i in range(14):
                    a = tau*i/14
                    w = size*(1+.1*sin(6*a+seed)+.14*cos(3*a))
                    row.append((w*cos(a), .83*w*sin(a), z))
                return row
            last = (0, 1)
            for top, w, c in [(.18, .96, 'C15735'), (.27, .82, 'FFB051'),
                (.4, .71, 'DF7040'), (.49, .78, 'A23A2C'), (.62, .66, 'FF984B'),
                (.86, .58, 'DA5130'), (.94, .62, 'FF8043'), (1, .59, 'FFBF64')]:
                _loft('strata', [contour(*last), contour(top, w)], c, smooth=False, caps=(last[0] == 0, top == 1))
                last = (top, w)
    for x, y, k in [(2, -18, 1), (11, 15, .74)]:
        with group((x, y, 4), s=(k,)*3):
            oval((0, 0, 0), (0, 0, 13), 2, PINE)
            for s in (-1, 1):
                cord([(0, 0, 4+s), (s*4, 0, 4+s), (s*4.5, 0, 9+s)], 1.27, FERN)
            egg((0, 0, 13.5), 1.35, RED)


_SCENES = {
    149: _washington, 150: _new_york, 151: _cambridge, 152: _shuttle, 153: _miami,
    154: _pier, 155: _los_angeles, 156: _orlando, 157: _salt_lake, 158: _seattle, 159: _canyon,
    233: _kyoto, 234: _aso, 235: _kobe, 236: _tosho,
    237: _miyajima, 238: _fuji, 239: _matsushima, 240: _osaka, 241: _tokyo,
}


def landmark(resource):
    _SCENES[resource]()
