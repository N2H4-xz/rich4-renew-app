"""Little enamel luck charms and board props, indexed by OBJECT_NAMES (1..18)."""
from math import cos, pi, sin, tau

from render import (
    CHROME, DARK, GOLD, INK, IVORY, MILK, NAVY, WHITE, bar, cord, cushion,
    disk, egg, flower, group, material, mesh, oval, pose, spin, wheel,
)


RED = 'E93233'
WINE = 'A81738'
PINK = 'FF7292'
PEACH = 'FFC489'
HONEY = 'FFCE45'
COPPER = 'B95B22'
SKY = '43CEFF'
LIGHT_BLUE = 'DAFAFF'
WALL = 'FFE2AA'
TEAL = '16C5B0'
LEAF = '66BD3D'
LIME = 'B9E63B'
PINE = '12795F'
PLUM = '554075'
LILAC = 'AB84E5'
BLUE = '408AD7'
COAL = '342E53'
MIST = 'AFDAF1'
OAK = '8C4024'
TOFFEE = 'DA874C'
ORANGE = 'FF7C19'


def _badge(p, outline, thickness, color, r=(0, 0, 0), metal=0):
    """Two-sided raised motifs. The outline lies in the local XZ plane."""
    def form():
        n = len(outline)
        points, faces = [], []
        # Small inset bevels catch the key light even on the side-on sprites.
        for scale, depth in ((.88, -.5), (1, -.29), (1, .29), (.88, .5)):
            points.extend((x*scale, thickness*depth, z*scale) for x, z in outline)
        faces.append(tuple(range(n)))
        faces.append(tuple(reversed(range(3*n, 4*n))))
        for row in range(3):
            for i in range(n):
                j, k = row*n+i, row*n+(i+1) % n
                faces.append((k, j, j+n, k+n))
        return points, faces
    # Counterclockwise in XZ points towards the street.
    if sum(x*z1-z*x1 for (x, z), (x1, z1) in zip(outline, outline[1:]+outline[:1])) < 0:
        outline = outline[::-1]
    mesh(('charm-badge', tuple(outline), thickness), form, material(color, .28, metal),
         pose(p, r), smooth=False)


def _star(p, radius, c, r=(0, 0, 0)):
    points = []
    for i in range(10):
        a, length = i*pi/5, radius*(.51 if i % 2 else 1)
        points.append((length*sin(a), length*cos(a)))
    _badge(p, points, radius*.42, c, r, .17)


def _coin(p, radius, rim=HONEY, face='E9881F', r=(0, 0, 0)):
    with group(p, r):
        disk((0, 0, 0), radius, radius*.44, face, (90, 0, 0), .23, .29)
        for s in (-1, 1):
            wheel((0, s*radius*.18, 0), radius*.874, radius*.14, rim, (90, 0, 0), .24, .3)
            cushion((0, s*radius*.223, 0), (radius*.36, radius*.1, radius*.36), rim, curve=6)
            cushion((0, s*radius*.26, 0), (radius*.245, radius*.12, radius*.245), OAK, curve=6)


def _eyes(mood, y=-8.81, z=.35, skin='FF8167'):
    for s in (-1, 1):
        with group((s*3.75, y, z), (0, 0, s*11)):
            egg((0, 0, 0), (1.49, .86, 2.1), INK, g=.31)
            egg((-.32, -.772, .69), (.53, .27, .65), WHITE)
            egg((.29, -.76, -.87), (.39, .19, .34), 'BD7E5C')
            if mood in ('angry', 'sad'):
                sign = 1 if mood == 'angry' else -1
                oval((-1.8*s, .29, 3.14-sign*.9), (1.63*s, 1.02, 3.14+sign*.9), .73, DARK)
            if skin:
                egg((s*2.37, .53, -1.95), (1.5, .69, .88), skin)
        if mood == 'sad':
            egg((s*4.43, y-.21, z-2.95), (.78, .63, 1.41), SKY, g=.2)
    if mood == 'grin':
        egg((0, y-.44, z-2.03), (2, .55, 1.61), '8B2432')
        egg((0, y-.86, z-2.71), (1.39, .34, .74), 'FF8A8B')
    else:
        middle = z-(1.4 if mood in ('angry', 'sad') else 2.6)
        cord([(-1.77, y-.48, z-2), (0, y-.64, middle), (1.77, y-.48, z-2)], .38, DARK)


def _wings(color=IVORY, trim=GOLD):
    for s in (-1, 1):
        with group((s*8.1, 1.77, -1)):
            for i in range(3):
                egg((s*(3.39-i*.62), .12*i, 2.5-i*2.28),
                    (3.63-i*.49, 1.59, 1.58), color, (0, s*(-38+i*18), -9*s))
            disk((s*1.15, -1.11, .3), 1.89, 1.51, trim, (90, 0, 0), .27, .14)


def _feet(c):
    for s in (-1, 1):
        egg((s*4.27, -1.5, -8.09), (3.16, 3.85, 2.41), c, (0, s*13, s*12))


def _body(color, face):
    cushion((0, 0, 0), (9.72, 7.76, 9.1), color, curve=2.67, g=.34)
    # A deep, smooth inset oval avoids nearly coincident coloured shells.
    egg((0, -4.77, -.15), (9.18, 4.41, 7.69), face, n=40)


def _wealth(big):
    _wings()
    _feet(WINE)
    _body(RED, 'FFDD83')
    _eyes('grin' if big else 'smile')
    wheel((0, 0, -6.17), 7.94, 1.04, GOLD, sy=.8)
    _coin((0, -6.46, -6.71), 2.64)
    # The ends of the gold ingot curve upwards, embracing a polished central bead.
    with group((0, .33, 8.7)):
        cushion((0, 0, 0), (7.93, 5.4, 2.53), 'F99016', g=.25, m=.24)
        egg((0, 0, 1.9), (5.13, 4.75, 4.47), HONEY, g=.21, m=.25)
        for s in (-1, 1):
            egg((s*6.68, .28, 1.55), (4.61, 4.76, 2.25), GOLD, (0, -s*41, 0), .22, .27)
            egg((s*8.8, .19, 3.98), (2.37, 3.89, 1.15), HONEY, (0, -s*19, 0), .25, .27)
        cord([(-9.73, -3.07, 4.36), (-6.18, -4.3, 1.33), (0, -5.08, .88),
              (6.18, -4.3, 1.33), (9.73, -3.07, 4.36)], .92, HONEY, .24, .16)
    if big:
        for s in (-1, 1):
            _coin((s*9.6, -.42, 5.04), 2.7, r=(0, 0, 22*s))
        egg((0, -5.38, 9), (1.73, 1.3, 1.58), RED, g=.2)


def _fortune(big):
    _wings('D0FFF0', PINE)
    _feet(PINE)
    _body(PINK, 'FFE0BB')
    # A split peach with a blush-coloured crown and a jade leaf collar.
    for s in (-1, 1):
        egg((s*3.47, 0, 2.54), (7.04, 7.47, 7.66), 'FF8DAB', (0, -15*s, 0))
        egg((s*5.06, -2, -5.85), (6.39, 4.4, 2.15), LEAF, (0, -22*s, 0))
    _eyes('grin', skin='FF6890')
    bar((0, 0, 7.8), (1, .76, 12), 1.13, OAK)
    for s in (-1, 1):
        egg((s*3.37, .15, 11.86), (5.12, 2.93, 1.82), LIME if s == 1 else LEAF, (0, -24*s, 13*s))
    if big:
        flower((-5.95, -5.02, 7.45), MILK, (66, -6, -17), .9)
        _star((0, -6.94, -6.77), 2.95, GOLD)
    else:
        egg((0, -6.8, -6.2), 1.92, GOLD)


def _poor(big):
    _wings('8CB2DF', NAVY)
    _feet(NAVY)
    _body('B4855B', 'E5B879')
    _eyes('sad', z=.55, skin='E1785D')
    # Ragged purse neck, darned patches and a chipped copper coin.
    for s in (-1, 1):
        egg((s*3.2, .89, 9.17), (4.75, 4.49, 2.51), 'C18F59', (0, -s*37, 0))
    wheel((0, .25, 7.22), 5.81, 1.47, NAVY, sy=.81)
    egg((1.1, -5.68, 7), 1.56, BLUE)
    with group((-4.53, -5.93, 5.77), (-14, 0, -22)):
        cushion((0, 0, 0), (2.68, .77, 1.67), IVORY, (0, -25, 0), curve=5)
        for x in (-1, 1):
            bar((x-.52, -.71, x*.43+.75), (x+.42, -.71, x*.43-.78), .27, OAK)
    cushion((5.8, -5.62, -5.34), (2.66, .88, 2.26), BLUE, (0, 19, 24), curve=4.4)
    if big:
        _coin((2.96, -.36, 11.32), 5.1, 'CB7A39', '8B4D37', (0, 18, 0))
        cord([(2.1, -1.76, 15.82), (1.78, -1.9, 14.48), (2.99, -1.99, 13.8),
              (2.46, -1.97, 12.81)], .52, COAL)


def _storm(big):
    # Thunderhead bumps and hanging raindrops give this pair a different outline.
    _body('8D72C7', 'AE98E7')
    for x, y, z, r in ((-8.72, .71, -.4, 5.33), (8.78, .72, .08, 5.44),
                        (-5.1, .81, 5.37, 5.97), (2.33, 1, 6.12, 6.54)):
        egg((x, y, z), r, LILAC if z > 3 else '7B5AC2')
    _eyes('angry', z=.61, skin='7551BB')
    for s in (-1, 1):
        egg((s*8.56, .51, -8.28), (1.93, 2.05, 3.28), SKY, (0, -s*16, 0), .25)
        egg((s*8.73, -1.2, -8.2), (.7, .55, 1.19), LIGHT_BLUE)
    bolt = [(-.8, 4.92), (3.18, 4.92), (.58, 1.2), (3.42, 1.2),
            (-2.71, -5.71), (-1, -.75), (-3.82, -.75)]
    _badge((0, -5.15, -8.06), bolt, 2.2, HONEY)
    if big:
        _badge((4.92, -3.87, 10.75), bolt, 2.53, HONEY, (0, 7, 0))
        egg((-9.48, -1.23, 6.18), 3.69, '9466CD')


def _angel():
    _body(IVORY, 'FFD3A1')
    _feet(HONEY)
    _wings(MILK, GOLD)
    _eyes('smile')
    # Ribbon curls, halo and a little enamel heart pendant.
    for i in range(-2, 3):
        egg((i*3.43, -4.2+abs(i)*.52, 6.67-abs(i)*.66), (2.94, 2.62, 2.78), HONEY)
    for s in (-1, 1):
        egg((s*8.11, -1.65, 2.2), (2.72, 4.2, 4.03), 'FFC349')
    wheel((0, 0, 12.77), 8.83, 1.26, GOLD, (17, 0, 0), .24, .27)
    wheel((0, -.12, 13.25), 8.85, .55, 'FFF5A6', (17, 0, 0), .22)
    wheel((0, 0, -6.32), 7.8, 1, SKY, sy=.8)
    _badge((0, -6.71, -6.7), [(0, 1.53), (1.64, 2.64), (3.18, 2.12), (3.66, .49),
                              (2.58, -1.14), (0, -3.26), (-2.58, -1.14),
                              (-3.66, .49), (-3.18, 2.12), (-1.64, 2.64)], 1.96, RED)


def _imp():
    _feet(PLUM)
    _body('CE2453', 'FF7B55')
    _eyes('angry', z=.64, skin='D93F53')
    for s in (-1, 1):
        with group((s*6.16, 0, 6.47), (0, s*26, 0)):
            def horn():
                return spin([(0, -1), (2.9, -.54), (3.21, .19), (2.86, 2.5),
                             (1.3, 6.2), (.44, 8.68), (0, 8.83)], 24)
            mesh(('charm-horn',), horn, material(COAL, .31), pose((0, 0, 0), (0, 0, 0)))
            wheel((0, 0, .63), 3.13, .69, GOLD)
        _badge((s*9.88, 1.3, -.76), [(s*x, z) for x, z in
               [(-3, 1), (1, 4.1), (5.05, 6.2), (4.2, 1.9), (4.8, -2.9),
                (2.03, -2.08), (.44, -4.44), (-1.51, -3.3), (-2.8, -4.91)]], 2.36, PLUM)
        egg((s*1.58, -9.22, -2.24), (.65, .59, 1.23), IVORY)
    cord([(-3, 3.3, -6.38), (-7.34, 5.41, -9.63), (-11.71, 2.18, -7.77)], .91, WINE)
    _badge((-11.36, 2, -6.86), [(0, 2.64), (2.71, -1.37), (0, -.95), (-2.71, -1.37)], 1.64, RED)
    _star((0, -6.89, -6.16), 2.62, HONEY)


def _earth():
    _feet(OAK)
    _body(PINE, 'F9AD6E')
    _eyes('smile', z=1.46)
    egg((0, -5.13, -6.12), (4.41, 3.47, 5.38), IVORY)
    for s in (-1, 1):
        egg((s*2.67, -9.02, -2), (3.64, 1.57, 1.81), MILK, (0, s*16, 0))
        oval((s*1.76, -8.17, 4.28), (s*5.91, -6.92, 4.04), 1, IVORY)
    egg((0, -10.35, -.65), (1.83, 1.21, 1.44), 'EF7651')
    # A little hill with a seedling, and a crooked wooden staff.
    disk((0, .26, 7.23), 11.31, 2.29, COPPER, sy=.8)
    wheel((0, .26, 7.19), 10.88, .89, GOLD, sy=.8)
    egg((0, .39, 7.64), (8.61, 7.26, 4.73), LEAF)
    bar((0, 0, 10.3), (0, 0, 13.51), .87, PINE)
    for s in (-1, 1):
        egg((s*3.14, -.15, 14.14), (4.02, 2.08, 1.56), LIME, (0, -s*22, 0))
    _coin((0, -7.73, 7.46), 2.79)
    cord([(10.79, -1.3, -10.3), (11.4, -1.5, -.72), (12.97, -1.35, 5.9),
          (11.02, -1.26, 7.4), (9.71, -1.4, 5.15)], 1.27, OAK)
    egg((12.07, -1.43, 6.84), 2.21, GOLD)
    egg((10.83, -2.19, -1.52), 2.4, PEACH)


def _dog():
    fur, brow = 'BF642F', '622F29'
    for s in (-1, 1):
        for y in (-3.79, 6.18):
            egg((s*5.45, y, 4), (3.53, 3.42, 4), fur)
            egg((s*5.45, y-1.1, 2.65), (3.76, 4.28, 2.64), WALL)
    cord([(0, 8, 7), (.45, 12, 10), (3.3, 11.85, 14.76), (6.22, 9.27, 15.37)], 2.04, fur)
    egg((6.28, 9.17, 15.53), 2.2, WALL)
    egg((0, 2.51, 8.3), (8.39, 8.85, 7.57), fur)
    wheel((0, -1.29, 11.07), 8.69, 1.9, RED, sy=.83)
    disk((0, -10.22, 9.46), 2.83, 1.27, GOLD, (90, 0, 0))
    with group((0, -2.49, 18.34), (-18, 0, 0)):
        cushion((0, 0, 0), (10.89, 8.27, 8.96), fur, curve=2.68)
        for s in (-1, 1):
            with group((s*8.42, .91, 7.1), (0, s*23, 0)):
                def ear():
                    return spin([(0, -4), (3.45, -3.63), (4.54, -2), (4.28, .41),
                                 (2.37, 4.17), (1.04, 6.1), (0, 6.36)], 24)
                mesh(('charm-ear',), ear, material(brow), pose((0, 0, 0), (0, 0, 0)))
                egg((0, -2.4, .57), (2.55, 1.41, 3.75), 'EF8C6A', (-16, 0, 0))
            egg((s*6.46, -5.94, 1.69), (3.91, 2, 4.38), brow)
            egg((s*4.53, -7.69, 1.37), (2.41, 1.05, 2.57), MILK)
            egg((s*4.29, -8.41, 1.24), (1.59, .75, 1.99), INK)
            egg((s*4.11-.51, -9.07, 1.74), .53, WHITE)
            oval((s*1.83, -8.35, 2.71), (s*7.6, -7.13, 5.22), 1.31, DARK)
        egg((0, -7.87, -4.32), (5.41, 2.4, 3.23), DARK)
        egg((0, -9.69, -5.44), (2.44, .86, 1.62), PINK)
        for s in (-1, 1):
            egg((s*2.73, -8.58, -2.07), (3.86, 2.71, 2.76), WALL)
            egg((s*3.57, -10, -4.26), (.95, .87, 2.18), MILK)
        cushion((0, -10.51, -.63), (3.41, 1.78, 2.11), INK)
        egg((-.86, -12.1, -.11), (1.11, .42, .55), 'AEA1B3')


def _gift():
    cushion((0, 0, 9), (11.71, 10.24, 9), TEAL, curve=8, g=.29)
    cushion((0, 0, 16.13), (12.77, 11.22, 3.18), '39D9BB', curve=7, g=.3)
    for angle, half in ((0, 11.35), (90, 12.96)):
        with group(r=(0, 0, angle)):
            cushion((0, 0, 9.78), (2.35, half-.91, 9.76), HONEY, curve=9)
            cushion((0, 0, 16.16), (2.5, half, 3.4), GOLD, curve=8)
    for s in (-1, 1):
        with group((s*5.58, 0, 23.23), (56, -s*21, 0)):
            wheel((0, 0, 0), 4.69, 1.92, RED, sy=.73)
            wheel((0, 0, .84), 4.69, 1.24, PINK, sy=.73)
        with group((s*5.83, -4.37, 20.27), (0, -s*3, 32*s)):
            cushion((0, 0, 0), (2.37, 6.15, .88), WINE, curve=5)
    cushion((0, -.72, 22.39), (3.78, 3.17, 3.42), RED, g=.22)
    _star((0, -3.69, 22.4), 2.46, HONEY)
    _star((6.99, -10.63, 9), 3.41, MILK)


def _chest():
    # Gold hoops follow the round lid, with a dark keyhole on the clasp.
    cushion((0, 0, 7.2), (13.14, 9.55, 7.17), 'B45128', curve=8)
    for z in (2.21, 12.92):
        cushion((0, 0, z), (13.69, 10.12, 1.68), GOLD, curve=8, g=.27, m=.21)
    cushion((0, 0, 14.34), (13.52, 9.98, .61), DARK, curve=9)
    disk((0, 0, 14.51), 9.59, 26.32, 'CB5729', (0, 90, 0))
    for x in (-10.38, 10.38):
        cushion((x, 0, 7.67), (2.07, 10.21, 7.07), GOLD, curve=8, m=.17)
        disk((x, 0, 14.49), 10.1, 4.05, GOLD, (0, 90, 0), .27, .2)
        for j in range(5):
            a = j*pi/4
            egg((x, -10.12*cos(a), 14.48+10.12*sin(a)), .96, 'FFE28B', m=.21)
        for y in (-10.24, 10.24):
            egg((x, y, 6.9), 1.11, HONEY)
    cushion((0, -10.34, 13), (4.59, 1.86, 5.07), 'FFCB42', curve=4, m=.16)
    disk((0, -12.2, 14.2), 1.83, .65, DARK, (90, 0, 0))
    cushion((0, -12.13, 12.33), (1.05, .51, 2.43), DARK)
    _star((0, -1, 24.16), 4.15, HONEY, (85, 0, 0))


def _reaper():
    # A soft hood, scalloped hem and crescent staff.
    disk((0, 1, 1.54), 8.62, 2.41, COAL, sy=.8)
    egg((0, 1, 8.77), (8.62, 6.5, 7.4), PLUM)
    for x in (-5.64, 0, 5.64):
        egg((x, -2.1, 4.84), (3.52, 4.35, 4.55), COAL)
    with group((-.72, 0, 18.46), (-21, 0, 0)):
        egg((0, 1.51, .98), (11.26, 9.64, 11.3), COAL)
        egg((0, -4.1, -.35), (10.66, 5.05, 9.78), PLUM)
        egg((0, -5.46, -.28), (9.64, 4.7, 8.89), INK)
        egg((0, -7.4, .66), (8.34, 4.34, 6.78), IVORY)
        for x in (-2.52, 0, 2.52):
            cushion((x, -9.56, -5.23), (1.08, 1.52, 1.6), IVORY)
        for s in (-1, 1):
            egg((s*3.24, -11.21, .47), (2.33, .96, 2.86), INK)
            egg((s*3.15, -12.13, .46), (.82, .31, 1.2), LILAC)
        egg((0, -11.51, -2.12), (.93, .62, 1.17), DARK)
        _star((0, -6.87, 8.31), 2.24, LILAC)
    bar((9.67, -2.19, 1.37), (11.4, -1.4, 27.24), 1.02, OAK)
    _badge((10.83, -1.56, 27.08), [(1.73, -1.33), (1.45, 1.57), (-2.65, 4.07),
                                    (-7.67, 4.22), (-12.34, 1.54), (-15.2, -1.93),
                                    (-10.3, .31), (-6.14, .61), (-2.63, -.24)],
           1.98, CHROME, metal=.35)
    egg((11.36, -1.76, 27.54), 2.23, GOLD)
    egg((10.51, -2.45, 11.92), (2.69, 2.41, 2.12), IVORY)


def _roadblock():
    for x in (-9.3, 9.3):
        cushion((x, 0, 2.06), (3.29, 7.27, 2.06), COAL, curve=5.2)
        for s in (-1, 1):
            bar((x, s*5.48, 3.11), (x, 0, 16.92), 1.57, ORANGE)
        disk((x, 0, 17.38), 2.69, 1.42, NAVY)
        egg((x, 0, 19.76), (2.21, 2.21, 2.86), GOLD, g=.23)
    cushion((0, 0, 11), (14.45, 2.93, 5.97), RED, curve=8)
    for x in (-9.45, 0, 9.45):
        cushion((x, 0, 11), (2.03, 3.14, 5.95), MILK, (0, 23, 0), curve=6)
    disk((0, 0, 22.65), 7.93, 3.28, IVORY, (90, 0, 0))
    disk((0, 0, 22.65), 6.87, 4.02, RED, (90, 0, 0), .29)
    cushion((0, 0, 22.65), (4.99, 2.26, 1.32), MILK, curve=7)


def _mine():
    # An exaggerated spring-loaded arcade-token silhouette.
    disk((0, 0, 2.66), 13.98, 5.26, COAL, g=.31)
    wheel((0, 0, 4.6), 12.9, 1.12, GOLD)
    disk((0, 0, 6.2), 12.11, 3.46, NAVY)
    for i in range(8):
        with group(r=(0, 0, i*45)):
            egg((0, -10, 8.1), (1.77, 1.77, 1.68), CHROME, g=.21, m=.4)
    disk((0, 0, 8.27), 8.07, 3.24, INK)
    disk((0, 0, 10.49), 7.31, 3.17, RED)
    egg((0, 0, 11.66), (7.16, 7.16, 2.24), RED)
    for angle in (-45, 45):
        cushion((0, 0, 13.91), (1.1, 4.64, .53), MILK, (0, 0, angle), curve=4.5)


def _timer():
    egg((0, .24, 11.46), (11.55, 11.51, 11.45), COAL, g=.26)
    wheel((0, .3, 10.11), 11.23, 1.25, RED)
    with group((0, -7.76, 14.38), (-21, 0, 0)):
        disk((0, 0, 0), 8.79, 4.28, GOLD, (90, 0, 0), .23, .2)
        disk((0, -2.24, 0), 7.51, 1.08, IVORY, (90, 0, 0))
        for i in range(12):
            a = i*tau/12
            egg((6.21*cos(a), -2.96, 6.21*sin(a)), .68 if i % 3 == 0 else .43, DARK)
        cord([(-3.58, -3.21, 1.76), (0, -3.21, 0), (1.75, -3.21, 4.39)], .73, NAVY)
        egg((0, -3.8, 0), .94, RED)
    disk((0, .44, 22.64), 3.51, 3.3, ORANGE)
    cord([(0, .4, 23.1), (.62, .18, 25.63), (3.36, .1, 27.56), (6.97, .17, 27.29)], .96, OAK)
    _star((7.66, .1, 27.16), 4.66, GOLD)
    egg((7.35, -.06, 27.23), 2.2, ORANGE)


def charm(kind):
    """Place one freestanding model on the local Z=0 board plane."""
    if 1 <= kind <= 8:
        big = kind % 2 == 0
        with group((0, 0, 14.57 if big else 12), (-21, 0, 0), ((1 if big else .8),)*3):
            (_wealth, _fortune, _poor, _storm)[(kind-1)//2](big)
    elif kind in (9, 10, 12):
        with group((0, 0, 14.63), (-21, 0, 0)):
            {9: _angel, 10: _imp, 12: _earth}[kind]()
    elif kind == 11:
        _dog()
    elif 13 <= kind <= 18:
        (_gift, _chest, _reaper, _roadblock, _mine, _timer)[kind-13]()
    else:
        raise ValueError(f'Unknown charm {kind}')
