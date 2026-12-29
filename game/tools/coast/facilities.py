"""Original toy-town facilities. Units match render.py, with the street at -Y."""
from math import cos, pi, sin

from render import (
    part,
    CHROME, GOLD, IVORY, MILK, NAVY, bar, cord, disk, egg, group,
    material, mesh, pose, spin, wheel,
)


CORAL = 'EE4531'
RED = 'AE2932'
TILE = 'EF5731'
OCHRE = 'C46728'
HONEY = 'FFCD4F'
WALL = 'FFE4AA'
STONE = 'EBC998'
TEAK = '9C472E'
GLASS = '24A9D1'
LAGOON = '136897'
LIGHT = '96F4F2'
GRASS = '93CC4C'
TEAL = '15B8A5'
SOIL = 'B47143'
PINE = '1D9370'
LEAF = '57B942'
LIME = 'AFD944'
PINK = 'FF7196'


def _block(p, size, color, radius=1.5, *, top=None, gloss=.36, metal=0):
    """A press-moulded rectangular prism. 'top' gives the span of a sloping roof."""
    w, d, h = size
    tw, td = top or (w, d)
    r = min(radius, min(w, d, tw, td) * .49)
    e = min(h * .32, r * .8, .84)

    def build():
        points, faces = [], []
        # Extra near-tangent samples keep broad panels flat under smooth shading.
        rim = ((1, 1), (-1, 1), (-1, -1), (1, -1))
        stops = (0, .09, .475, pi/4, 1.096, 1.48, pi/2)
        n = len(stops) * 4
        for index, (a, b, z, inset) in enumerate((
            (w, d, -h/2, e), (w, d, -h/2 + e*.26, e*.23), (w, d, -h/2 + e, 0),
            (tw, td, h/2 - e, 0), (tw, td, h/2 - e*.26, e*.23), (tw, td, h/2, e),
        )):
            for j, (sx, sy) in enumerate(rim):
                for t in stops:
                    alpha = t + j*pi/2
                    points.append((sx*(a/2-r) + cos(alpha)*(r-inset),
                                   sy*(b/2-r) + sin(alpha)*(r-inset), z))
            if index:
                for j in range(n):
                    u, v = n*index+j, n*index+(j+1) % n
                    faces.append((u-n, v-n, v, u))
        faces.extend((tuple(reversed(range(n))), tuple(range(5*n, 6*n))))
        return points, faces
    mesh(('estate-mould', w, d, h, r, tw, td), build, material(color, gloss, metal), pose(p, (0, 0, 0)))


def _turned(p, profile, color, gloss=.33, metal=0):
    mesh(('estate-turn', tuple(profile)), lambda: spin(profile, 32), material(color, gloss, metal), pose(p, (0, 0, 0)))


def _star(p, r, color=HONEY):
    # Slightly domed enamel star, facing the entrance.
    def build():
        points = [(0, -.31*r, 0), (0, .31*r, 0)]
        for i in range(10):
            a, k = i*pi/5, r * (.55 if i % 2 else 1)
            points.append((k*sin(a), 0, k*cos(a)))
        faces = []
        for i in range(10):
            f, t = 2+i, 2+(i+1) % 10
            faces.extend(((0, t, f), (1, f, t)))
        return points, faces
    mesh(('estate-star', r), build, material(color, .26, .14), pose(p, (0, 0, 0)), smooth=False)


def _pad(surface):
    _block((0, 0, 1.45), (81, 81, 2.9), SOIL, 7)
    _block((0, 0, 2.7), (81.2, 81.2, 1.3), IVORY, 7)
    _block((0, 0, 3.5), (78, 78, 1.5), surface, 6)


def _flowers(x, y, z=4, color=CORAL, span=11):
    _block((x, y, z+1.3), (span+2, 6.5, 2.6), TEAK, 2.1)
    for i in range(3):
        u = x+(i-1)*span*.31
        egg((u, y, z+3.5), (span*.235, 3.5, 3.1), LEAF if i != 1 else PINE, n=14)
        egg((u, y-.6, z+6), 1.5, color if i != 1 else MILK, n=12)


def _tree(x, y, height, shade=LEAF, light=LIME):
    with group((x, y, 4), s=(height/26,)*3):
        disk((0, 0, 5.6), 1.9, 12, TEAK)
        egg((0, 0, 14.2), (8.3, 8.3, 8.7), shade)
        egg((.6, .5, 19.1), (6.5, 6.4, 7.5), light)
        for s in (-1, 1):
            egg((3.5*s, -3.6, 14), (5, 4.6, 5.2), shade)


def _lamp(x, y):
    disk((x, y, 5.4), 2.45, 2.5, NAVY)
    disk((x, y, 11), .92, 11.4, TEAK)
    disk((x, y, 16.2), 2.25, 1.2, GOLD)
    egg((x, y, 19), (2.7, 2.7, 3.3), 'FFF7AC', g=.24)
    disk((x, y, 21.9), 2.42, 1.3, NAVY)
    egg((x, y, 22.9), 1.1, GOLD)


def _park():
    _pad(GRASS)
    for angle in (0, 90):
        with group(r=(0, 0, angle)):
            _block((0, 0, 4.25), (76, 13, .62), STONE, 2)
            for i in (-1, 1):
                _block((i*31.5, 0, 4.61), (1, 12, .17), IVORY, .4)
    disk((0, 0, 4.65), 25, .95, STONE)
    # Two bowls, four falling streams, and a jet cradling a brass star.
    part(1)
    disk((0, 0, 6.1), 21.9, 3.4, OCHRE)
    wheel((0, 0, 8.2), 20.7, 2.25, IVORY)
    disk((0, 0, 8.2), 19.8, 1.44, '20D1EE', g=.19)
    part(2)
    _turned((0, 0, 8), [(0, 0), (8, 0), (8, 2), (5, 4), (4, 9), (10, 11),
                           (11, 13), (11, 14), (0, 14)], WALL)
    wheel((0, 0, 21.6), 10.5, 1.15, GOLD)
    disk((0, 0, 22), 10.2, 1.1, '4BE0FC', g=.23)
    for angle in (0, 90, 180, 270):
        with group(r=(0, 0, angle)):
            cord([(6, 0, 22), (9.5, 0, 23.1), (13, 0, 20.8), (15.7, 0, 9)], 1.22, '74ECFF', .21)
            egg((15.6, 0, 9.1), (2.9, 2.9, 1.1), 'B8FFFF')
    egg((0, 0, 26), (3.8, 3.8, 6.8), GLASS)
    for angle in (0, 120, 240):
        with group(r=(0, 0, angle)):
            egg((4, 0, 29), (1.5, 1.5, 4.3), LIGHT, (0, 27, 0))
    with group((0, 0, 37.1), (-19, 0, 0)):
        _star((0, 0, 0), 9.31, GOLD)
    part(1)
    _tree(-27, 25, 33, 'EE648D', 'FFB0B2')
    _tree(27, 26, 29)
    _tree(29, -25, 24, PINE, LEAF)
    _tree(-31, -16, 20)
    _lamp(12, -32)
    _lamp(-12, 32)
    _flowers(-21, -33, span=15)
    _flowers(19, 34, color=GOLD)
    # Slatted benches at opposite sides of the pond.
    for angle in (90, 270):
        with group(r=(0, 0, angle)):
            for x in (-5, 5):
                _block((x, -30, 6), (1.6, 5, 4.5), NAVY)
            for y, z in ((-28.7, 8.2), (-31.3, 8.2), (-32.7, 10.6), (-32.7, 13)):
                _block((0, y, z), (16, 2.24, 2), 'EE8F3D', .76)


def _windows(x, y, z, w=8, h=10):
    _block((x, y-.38, z), (w+1.8, 1.7, h+2), IVORY, .72)
    _block((x, y-1.1, z), (w, 1.1, h), LAGOON, .47, gloss=.24)
    _block((x, y-1.71, z-.85), (w-1.3, .48, h-2.6), GLASS, .2, gloss=.21)
    _block((x, y-1.86, z-1), (1.1, .68, h-1.45), WALL, .27)


def _entry(y, h=14):
    _block((0, y, 4.4+h/2), (17.8, 3, h), TEAK)
    for s in (-1, 1):
        _block((s*4, y-1.25, 4.6+h*.46), (7.3, 1.93, h*.94), LAGOON, .83)
        _block((s*4, y-2.17, 4.6+h*.42), (6, .8, h*.74), GLASS, .32)
        _block((s*1.9, y-2.7, 4.6+h*.49), (1, .8, 3.86), HONEY, .39)
    for i, w in enumerate((23, 20)):
        _block((0, y-3.9+i, 4.73+i), (w, 5.1, 1.24), IVORY)


def _hip(p, w, d, h, c=TILE):
    x, y, z = p
    _block((x, y, z), (w, d, 2.34), RED, 2.9)
    _block((x, y, z+1.17), (w+.33, d+.33, 1.45), HONEY, 2.9)
    _block((x, y, z+1+h/2), (w, d, h), c, 3, top=(w*.68, d*.49))
    _block((x, y, z+h+1.15), (w*.68, d*.49, 1.65), RED, 2.56)
    for sx in (-1, 1):
        for sy in (-1, 1):
            bar((x+sx*(w*.5-1.75), y+sy*(d*.5-1.75), z+1.68),
                (x+sx*(w*.34-1.75), y+sy*(d*.245-1.75), z+h+1), 1.04, HONEY)


def _hotel_sign(y, z):
    disk((0, y, z), 9.9, 3.6, GOLD, (90, 0, 0), m=.22)
    for s in (-1, 1):
        disk((0, y+1.82*s, z), 8.3, 1.1, RED, (90, 0, 0))
        for x, w, h in ((-3.1, 2.4, 10), (3.1, 2.4, 10), (0, 5.2, 2.1)):
            _block((x, y+2.45*s, z), (w, .95, h), MILK, .43)


def _hotel(level):
    _pad(GRASS)
    _block((0, 4, 4.6), (69, 56, 1.45), STONE, 4)
    _block((0, -30, 4.7), (16, 18, 1), GOLD)
    _block((0, -30, 5.3), (13, 18, .56), RED)
    for s in (-1, 1):
        _lamp(13*s, -35)
        _flowers(26*s, -24, color=PINK)
        _tree(30*s, -31, 19)
    part(1)
    eave = 25 + 12*(level-1)
    with group((0, 4, 0)):
        _block((0, 0, (4+eave)/2), (56, 42, eave-4), WALL, 3)
        for angle in (0, 180):
            with group(r=(0, 0, angle)):
                for x in (-19, 19):
                    _windows(x, -21, 14.86, 11, 12)
                if angle:
                    _windows(0, -21, 14.86, 11, 12)
            with group(r=(0, 0, angle+90)):
                for x in (-11, 0, 11):
                    _windows(x, -28, 14.86, 7.9, 12)
        _entry(-21, 16)
        # Red porte-cochère, with gilded posts and a curled valance.
        for s in (-1, 1):
            disk((s*11.3, -32, 12.84), 1.33, 16, IVORY)
            for z in (6.45, 19.5):
                disk((s*11.3, -32, z), 2, 2.5, GOLD)
        _block((0, -27, 20.66), (28, 17, 2.1), RED, 3.5)
        _block((0, -27, 22.6), (28, 17, 3.1), CORAL, 3.5, top=(22, 11))
        for x in (-9, -4.5, 0, 4.5, 9):
            egg((x, -34.5, 20.23), (2.32, 1.27, 1.74), GOLD if x == 0 else TILE)
        for i in range(1, level):
            z = 25 + (i-1)*12
            _block((0, 0, z-.6), (59.4, 45.4, 2.3), IVORY, 3.5)
            _block((0, 0, z+5.5), (57.5, 43.5, 8.68), LAGOON, 2.7, gloss=.23)
            _block((0, 0, z+4.78), (57.9, 43.9, 6.35), GLASS, 2.7, gloss=.2)
            for angle, n, pitch, d in ((0, 5, 10.6, 22), (90, 4, 9.91, 29),
                                        (180, 5, 10.6, 22), (270, 4, 9.91, 29)):
                with group(r=(0, 0, angle)):
                    for j in range(n+1):
                        _block(((j-n*.5)*pitch, -d, z+5.8), (2.26, 2.4, 11.3), IVORY, .85)
            if i % 2:
                _block((0, 0, z+1.3), (59.2, 45.2, 2.78), 'E98855', 3)
                _block((0, 0, z+2.62), (59.8, 45.8, .94), HONEY, 3)
        part(2)
        _hip((0, 0, eave), 63, 49, 11)
        if level >= 3:
            # Round corner suites with glazed caps become turrets at level four.
            for s in (-1, 1):
                h = eave + 2 + 5*(level-3)
                with group((s*24, -16, 0)):
                    part(1)
                    disk((0, 0, (h+5)/2), 8.3, h-5, IVORY)
                    for i in range(level):
                        z = 14 + i*12
                        disk((0, 0, z), 8.49, 7.6, LAGOON, g=.25)
                        disk((0, 0, z-1.34), 8.6, 4.7, GLASS, g=.21)
                        wheel((0, 0, z-4), 8.4, .84, GOLD)
                    part(2)
                    disk((0, 0, h), 9.6, 2.4, HONEY)
                    _turned((0, 0, h), [(0, 0), (9, 0), (9.6, 1), (9.1, 3.5),
                                           (7, 7), (3, 10), (1, 12), (0, 12)], TILE)
                    egg((0, 0, h+12), 1.75, GOLD)
        if level >= 4:
            _block((0, 0, eave+14), (28, 21, 7.5), IVORY, 2.5)
            _hip((0, 0, eave+17), 30, 22, 5)
        # The medallion follows the roof pitch so the H clears the eaves.
        with group((0, -13.6, eave+(21 if level >= 4 else 18.4)), (-16, 0, 0)):
            _hotel_sign(0, 0)
        if level == 5:
            for x in (-10, -5, 0, 5, 10):
                with group((x, -21.1, eave+5.34), (-42, 0, 0)):
                    _star((0, 0, 0), 2.64)


def _awning(x, y, z, count, pitch, c=CORAL):
    for i in range(count):
        with group((x+(i-(count-1)/2)*pitch, y, z)):
            shade = c if i % 2 == 0 else MILK
            with group((0, -3.66, 0), (23, 0, 0)):
                _block((0, 0, 0), (pitch+.1, 9.7, 2.48), shade, .9)
            egg((0, -7.75, -2.26), (pitch*.51, 1.23, 2.38), shade)


def _bag(p, yaw, factor, color):
    with group(p, (0, 0, yaw), s=(factor,)*3):
        _block((0, 0, 10.4), (23, 13, 21), color, 2.1, top=(28, 14.5), gloss=.26)
        _block((0, 0, 20.3), (28, 14.7, 2.22), HONEY, 2)
        _block((0, 0, 21.26), (24.5, 11.5, .55), TEAK, 1.96)
        for s in (-1, 1):
            y = s*4.8
            cord([(-7.2, y, 21), (-6.52, y, 27.6), (-4, y, 30.6), (0, y, 31.7),
                  (4, y, 30.6), (6.52, y, 27.6), (7.2, y, 21)], 1.53, IVORY)
            for x in (-7.2, 7.2):
                egg((x, y, 21.48), 1.82, GOLD)
            _star((0, s*7.3, 10.71), 8.15, MILK)


def _parcel(x, y, z):
    _block((x, y, z+6), (14, 13, 12), '875CD5', 1.57)
    _block((x, y, z+10.7), (15, 14, 2.91), PINK, 1.57)
    _block((x, y, z+6), (3.5, 14.8, 13), HONEY, 1.2)
    for s in (-1, 1):
        egg((x+s*3, y, z+14), (4, 1.8, 2.5), HONEY, (0, -22*s, 0))


def _mall(level):
    _pad('F1C993')
    for s in (-1, 1):
        _flowers(s*23, -33, span=15, color=PINK)
        _tree(s*32, 31, 18, PINE, LEAF)
    with group((0, 2, 0)):
        part(1)
        _block((0, 0, 14.2), (64, 50, 19.9), LAGOON, 8, gloss=.21)
        _block((0, 0, 12.4), (64.4, 50.4, 13.6), '40C6D4', 8.2, gloss=.21)
        for angle in (0, 90, 180, 270):
            with group(r=(0, 0, angle)):
                front = angle % 180 == 0
                d = 25 if front else 32
                for x in ((-24, -16, -8, 8, 16, 24) if front else (-18, -9, 0, 9, 18)):
                    _block((x, -d, 13.8), (1.75, 2.38, 19), IVORY, .83)
                _awning(0, -d, 19.2, 11 if front else 7, 4.68 if front else 5.28)
        _entry(-25)
        _block((0, 0, 23), (69, 55, 4.2), RED, 8)
        _block((0, 0, 25.44), (70, 56, 2.68), HONEY, 8)
        _block((0, 0, 26.74), (68, 54, 1.6), MILK, 8)
        # Setback galleries and a round-cornered panoramic glass ribbon per storey.
        z = 27
        for i in range(level-1):
            w, d = 62-4*i, 49-3*i
            _block((0, 0, z+4), (w, d, 8.7), LAGOON, 8.7, gloss=.21)
            _block((0, 0, z+3.3), (w+.4, d+.4, 5.5), '23BCD1', 8.7, gloss=.2)
            for angle in (0, 90, 180, 270):
                with group(r=(0, 0, angle)):
                    a, b = (w, d) if angle % 180 == 0 else (d, w)
                    for s in (-1, 1):
                        _block((s*(a/2-11), -b/2, z+4), (2.5, 2.17, 8.5), MILK, .9)
            _block((0, 0, z+8), (w+4, d+4, 3.1), CORAL if i % 2 == 0 else GOLD, 9)
            _block((0, 0, z+9.7), (w+4.9, d+4.9, 1.93), IVORY, 9)
            z += 10.2
        part(2)
        disk((0, 1, z+.9), 20.6, 2.1, TILE, sy=.83)
        disk((0, 1, z+2), 19.4, 1.1, GOLD, sy=.83)
        _bag((0 if level == 1 else -5, 2, z+2), -17, 1.04, CORAL)
        if level >= 2:
            _bag((13, -3.9, z+1.9), 19, .72, TEAL)
        if level >= 3:
            _parcel(-12, -12.7, z+1.8)
        if level >= 4:
            _parcel(9, 11.3, z+1.8)
        if level == 5:
            part(1)
            for s in (-1, 1):
                with group((s*30.6, 3, 0)):
                    disk((0, 0, 31), 5.44, 52, WALL)
                    for i in range(3):
                        disk((0, 0, 31.6+i*10), 5.62, 5.66, TEAL, g=.23)
                    disk((0, 0, 57), 6.39, 2.7, GOLD)
                    egg((0, 0, 61.4), (6, 6, 6.5), CORAL)
                    egg((0, 0, 68), 2, GOLD)


def _pump(x, y):
    _block((x, y, 6), (14, 9, 2.4), NAVY)
    _block((x, y, 11), (11, 7.3, 10), CORAL)
    _block((x, y, 18), (12, 8.3, 9), IVORY, 2.1)
    _block((x, y, 22.7), (12.7, 8.7, 2.8), RED)
    _block((x, y-4, 19.2), (8, 1.4, 4.2), NAVY, .66)
    _block((x, y-4.78, 19.5), (5.6, .36, 1.37), LIGHT, .16)
    for s in (-1, 1):
        egg((x+2.6*s, y-4.15, 15.2), .98, GOLD if s == 1 else CORAL)
    cord([(x+5.5, y, 21), (x+8, y, 22.4), (x+9, y, 14.2), (x+8.4, y-.9, 7.5),
          (x+6.2, y-3.8, 8), (x+5.6, y-4.6, 14.4)], .87, NAVY)
    bar((x+5.8, y-4.5, 13), (x+4.9, y-4.76, 16.7), 1.28, GOLD)


def _station():
    _pad('C5D5CE')
    for y in (4, -32):
        for x in (-28, -14, 0, 14, 28):
            _block((x, y, 4.36), (8, 1.95, .4), MILK, .69)
    part(1)
    # Roadside kiosk behind an open drive-through forecourt.
    _block((-4, 22, 15), (53, 23, 21.5), WALL, 3)
    _block((-4, 22, 16), (53.8, 23.6, 11.3), LAGOON, 3.4)
    _block((-4, 22, 14.5), (54.2, 24, 6.8), GLASS, 3.52, gloss=.2)
    _entry(10.7)
    _hip((-4, 22, 26), 58, 28, 7)
    _tree(31, 28, 21)
    _flowers(-28, 4, span=9)
    _block((0, -16, 5.16), (55, 13, 1.7), STONE, 4.5)
    for x in (-16, 16):
        disk((x, -10, 19), 2.6, 29, IVORY)
        for z in (7, 30):
            disk((x, -10, z), 3.4, 3.44, GOLD)
        _pump(x, -18)
    part(2)
    _block((0, -12, 32), (68, 29, 2.7), RED, 5.3)
    _block((0, -12, 34.1), (69, 30, 3.38), CORAL, 5.3)
    _block((0, -12, 36.4), (69, 30, 1.85), HONEY, 5.3)
    _block((0, -12, 37.5), (68, 29, 1.64), IVORY, 5.3)
    # A big enamel oil drop and a freestanding roadside prices totem.
    disk((0, -12, 39.2), 11.9, 2.51, LAGOON)
    disk((0, -12, 40.6), 10.63, 1.45, GOLD)
    _turned((0, -12, 41), [(0, 0), (5.4, 0), (8.4, 2.7), (9.54, 6.6),
                            (9.11, 11.5), (6.4, 16.6), (2, 23.6), (.6, 26.5), (0, 26.6)], 'FF891B', .23)
    egg((-4.6, -19.96, 51.2), (1.71, 1, 3.37), MILK, (0, 19, 32))
    egg((-2.2, -21, 46), 1.15, HONEY)
    part(1)
    with group((32, 10, 0)):
        disk((0, 0, 21), 1.6, 33.4, CHROME)
        disk((0, 0, 6), 4.2, 4.1, NAVY)
        _block((0, 0, 25), (14, 4.5, 17), LAGOON)
        for z in (19, 24, 29):
            _block((0, 0, z), (10, 5.24, 2.1), HONEY if z == 24 else MILK, 1)
        disk((0, 0, 41), 8.7, 4.73, CORAL, (90, 0, 0))
        for y in (-2.4, 2.4):
            _star((0, y, 41), 6.83)


def _observatory(z, level):
    disk((0, 0, z), 24.9, 3.8, '224888')
    wheel((0, 0, z+1.62), 23.2, 1.25, GOLD)
    egg((0, 0, z+1.86), (22.87, 22.87, 19.6), '317ACC', g=.26, n=36)
    # Raised seams on the hemispherical sliding panels.
    for angle in range(0, 360, 60):
        with group(r=(0, 0, angle)):
            cord([(22.86*cos(i*pi/12), 0, z+1.8+19.6*sin(i*pi/12)) for i in range(7)],
                 .82, CHROME, .26, .22)
    disk((0, 0, z+21.62), 5.2, 1.94, IVORY)
    egg((0, 0, z+23), (3.72, 3.72, 2.7), GOLD)
    with group((0, 0, z+4), (55, 0, -28)):
        disk((0, 0, 19.6), 10.31, 8.5, NAVY)
        disk((0, 0, 28.7), 7.6, 15.4, IVORY)
        for t in (23, 33.5):
            disk((0, 0, t), 8.46, 2.35, GOLD)
        disk((0, 0, 37), 9.15, 6.54, NAVY)
        disk((0, 0, 40.11), 8.98, 1.84, HONEY)
        egg((0, 0, 40.7), (7.4, 7.4, 2.6), GLASS, g=.17, m=.22)
        egg((-2.5, 2.7, 42.88), (2, 1.36, .71), LIGHT)
    if level == 5:
        # A miniature orbital model caps the fully upgraded instrument.
        disk((0, 0, z+27.5), .89, 9.33, GOLD)
        egg((0, 0, z+32.8), 4.1, CORAL)
        for a in (-44, 44):
            wheel((0, 0, z+32.8), 9.45, .78, HONEY, (35, a, 0))
        egg((6.7, 0, z+39.4), 1.97, MILK)


def _lab(level):
    _pad('8BC9A4')
    disk((0, 1, 4.5), 35.72, 1.47, STONE)
    _block((0, -32, 4.42), (21, 12, 1.12), IVORY)
    for s in (-1, 1):
        _flowers(24*s, -30, color='FFE754')
    with group((0, 1, 0)):
        part(1)
        disk((0, 0, 12.95), 29.77, 15.89, IVORY)
        disk((0, 0, 14.27), 30.45, 8.93, LAGOON, g=.23)
        disk((0, 0, 13.12), 30.69, 5.6, GLASS, g=.23)
        disk((0, 0, 20.48), 32.4, 4.35, IVORY)
        disk((0, 0, 22.45), 32.66, 1.74, TEAL, g=.24)
        for angle in range(30, 360, 30):
            with group(r=(0, 0, angle)):
                _block((0, -30.13, 14), (2.85, 3.2, 12), MILK, 1.3)
        _entry(-29, 13.7)
        _block((0, -31, 19.92), (22, 9, 2.56), GOLD, 3.2)
        z = 23
        for i in range(level-1):
            radius = 27.4 - i*1.16
            disk((0, 0, z+4.1), radius, 9, LAGOON, g=.23)
            disk((0, 0, z+3), radius+.1, 5.8, '2CC4D5', g=.22)
            for angle in range(0, 360, 36):
                with group(r=(0, 0, angle)):
                    disk((0, -radius, z+4), 1.47, 8.8, IVORY)
            disk((0, 0, z+8.4), radius+2.3, 3.49, MILK)
            wheel((0, 0, z+9.1), radius+1.9, .94, TEAL if i % 2 == 0 else GOLD)
            z += 10
        part(2)
        _observatory(z, level)
        part(1)
        # Outlying instrument pods and radio aerials.
        for s in (-1, 1):
            with group((s*30, 16, 0)):
                top = 12 + 7*level + (4 if s == 1 else 0)
                disk((0, 0, (top+4)/2), 8.44, top-4, IVORY)
                disk((0, 0, top-6), 8.72, 6, LAGOON)
                disk((0, 0, top), 9.34, 2.11, GOLD)
                egg((0, 0, top), (8.92, 8.92, 8.4), TEAL, g=.26)
                if level >= 2 and (s == -1 or level >= 4):
                    disk((0, 0, top+13), .97, 14.5, CHROME)
                    egg((0, 0, top+20), 2.47, CORAL)


def facility(kind, level):
    """Place a park, hotel, shopping centre, petrol station or lab at the local origin."""
    part(0)
    if kind == 0:
        _park()
    elif kind == 1:
        _hotel(level)
    elif kind == 2:
        _mall(level)
    elif kind == 3:
        _station()
    elif kind == 4:
        _lab(level)
    else:
        raise ValueError(f'Unknown facility kind {kind}')
