"""Original tabletop miniatures for the mainland map. Coordinates face -Y."""

from math import cos, sin, pi, tau
from render import (
    bar, cord, cushion, disk, egg, group, material, mesh, oval, pose, spin, wheel,
)

CREAM = 'FFF0C8'
PEARL = 'FAF8EA'
BUTTER = 'FFDA72'
GOLD = 'F5A525'
RED = 'D83E26'
WINE = '922A20'
WOOD = '994C27'
INK = '2D2940'
JADE = '118779'
TEAL = '186071'
BLUE = '2254A8'
MINT = '83DFBF'
GRASS = '8AC536'
PINE = '277952'
LEAF = '4EB94F'
WATER = '49C6DB'
STONE = '858B99'
SAND = 'E9AD67'
SIDES = (-1, 1)


def turned(profile, color, gloss=.34):
    # Throw a vessel or trim on a vertical lathe in the current local frame.
    mesh(('mainland lathe', tuple(profile)), lambda: spin(profile, 40),
         material(color, gloss), pose((0, 0, 0), (0, 0, 0)))


def island(color=GRASS, r=30, sy=.82):
    disk((0, 0, 1.6), r - 1, 3.2, '936143', sy=sy)
    disk((0, 0, 3), r, 3, color, sy=sy)
    egg((0, 0, 4.3), (r - .4, (r - .4) * sy, 1.3), color)


def pine(x, y, z, h=16, light=GRASS):
    with group((x, y, z), s=(h / 16,) * 3):
        bar((0, 0, 0), (.4, .3, 11), 1.5, WOOD)
        egg((0, 0, 9), (7, 5.6, 3.4), PINE, n=16)
        egg((-2.5, -.4, 10.8), (5.4, 4.4, 3.9), LEAF, n=16)
        egg((1.7, 1, 13), (4.9, 4.3, 3.8), light, n=16)


def cloud(x, y, z, size=1):
    with group((x, y, z), s=(size,) * 3):
        egg((0, 0, 0), (10, 3, 1.7), CREAM)
        egg((-3, 0, 1.5), (3.8, 3.6, 3.2), PEARL)
        egg((1, 0, 2.4), (4.4, 3.7, 4.2), PEARL)
        egg((5.2, 0, 1.4), (3, 2.8, 2.7), PEARL)


def leaves(x, y, z, size=1):
    with group((x, y, z), s=(size,) * 3):
        for i, col in enumerate((LEAF, GRASS, PINE)):
            egg((3.5 * (i - 1), 0, 3), (2.1, 1.7, 5.4),
                col, (-22, (i - 1) * 53, 0), n=16)


def saucer(r=29, rim=BLUE):
    with group(s=(r / 29, r / 29, 1)):
        turned([(0, 0), (20, 0), (23, 3), (29, 6), (29.2, 7),
                (27, 7), (22, 4), (0, 4)], PEARL, .23)
        wheel((0, 0, 6.7), 28.6, .85, rim)
        wheel((0, 0, 5.4), 24.6, .65, GOLD)


def roof(z, w, d, h, tile=TEAL, trim=GOLD):
    """Swept hip roof. Each corner lifts independently of the ridge."""
    ridge = max(.3, w - .83 * d)

    def point(x, y, t):
        return (x * (ridge + (w - ridge) * t), y * d * t,
                z + h * ((1 - t) ** 1.55 + .33 * (abs(x * y) * t) ** 3))

    def surface():
        edge = []
        # A shallow fluted surface catches the sun on individual tile rows.
        ribs = max(5, round(w / 2.3))
        count = 4 * ribs
        for side in range(4):
            for i in range(count):
                u = 2 * i / count - 1
                edge.append(((u, -1), (1, u), (-u, 1), (-1, -u))[side])
        levels = ((.04, -2), (.97, -2), (1, -1.2), (1, 0),
                  (.8, 0), (.56, 0), (.31, 0), (.12, 0), (0, 0))
        vs, fs = [], []
        for j, (t, offset) in enumerate(levels):
            for i, (x, y) in enumerate(edge):
                a, b, c = point(x, y, t)
                if 3 <= j <= 7:
                    c += .48 * cos(i * pi / 2) * min(t * 3.8, 1)
                vs.append((a, b, c + offset))
                if j:
                    n = len(edge)
                    k = j * n + i
                    m = j * n + (i + 1) % n
                    fs.append((k - n, m - n, m, k))
        return vs, fs

    mesh(('mainland roof', z, w, d, h), surface, material(tile, .31),
         pose((0, 0, 0), (0, 0, 0)))
    bar((-ridge - 1, 0, z + h), (ridge + 1, 0, z + h), 1.25, trim)
    for s in SIDES:
        egg((s * (ridge + .7), 0, z + h + .9), 1.55, trim)
        for k in SIDES:
            cord([point(s, k, t) for t in (0, .25, .5, .75, 1)], .9, trim)
        cord([point(t, s, 1) for t in (-1, -.7, 0, .7, 1)], .9, trim)


def hall(z, w, d, h, wall=RED, pillars=4):
    cushion((0, 0, z + h * .5), (w, d, h * .5), wall, curve=8)
    for side in SIDES:
        cushion((0, d * side, z + .5 * h), (.88 * w, .68, .34 * h), WINE, curve=7)
        for j in range(pillars):
            x = w * .89 * (2 * j / (pillars - 1) - 1)
            bar((x, (d + .5) * side, z), (x, (d + .5) * side, z + h), 1.22, RED)
            disk((x, (d + .5) * side, z + 1), 1.58, 1.7, CREAM)
        cushion((0, d * side, z + h - 1.1), (w, 1.56, 1.22), JADE, curve=5)
        cushion((0, (d + 1) * side, z + h - 2.8), (w, .64, .63), BUTTER)
    cushion((0, 0, z), (w + 1.5, d + 2, 1.1), CREAM, curve=7)


def arch(x, y, z, w, h, color=INK):
    cushion((x, y, z + h * .34), (w, 1.4, .34 * h), color, curve=7)
    disk((x, y, z + .65 * h), w, 2.7, color, (90, 0, 0))


# 203 天坛
def heaven():
    for j in range(3):
        z = 1.6 + j * 3.2
        disk((0, 0, z), 30 - 3 * j, 3.2, PEARL)
        wheel((0, 0, z + 1), 29.2 - 3 * j, .82, 'AFCDD1')
    for j in range(16):
        a = j * tau / 16
        disk((22 * cos(a), 22 * sin(a), 11), 1.2, 4.2, PEARL)
    wheel((0, 0, 12.7), 22, .87, CREAM)
    for j, (z, r, h) in enumerate(((9, 21, 15), (32, 17, 6), (46, 13, 5))):
        disk((0, 0, z + h / 2), .79 * r, h, WINE)
        for k in range(12):
            a = k * tau / 12
            disk((.8 * r * cos(a), .8 * r * sin(a), z + h / 2), 1.2, h, RED)
        disk((0, 0, z + h - 1), .9 * r, 3.3, JADE)
        wheel((0, 0, z + h - 2.2), .88 * r, .73, GOLD)
        with group((0, 0, z + h)):
            turned([(0, 0), (r, 0), (r + 1, 1.8), (r * .74, 4.5),
                    (r * (.4 if j == 2 else .68), 8), (0, 15 if j == 2 else 10)], BLUE)
            wheel((0, 0, .64), r + .35, .94, '48BACC')
            for i in range(12):
                a = i * tau / 12
                egg(((r + .9) * cos(a), (r + .9) * sin(a), 1.4), .91, GOLD, n=12)
    disk((0, 0, 65), 3.5, 3.2, GOLD)
    egg((0, 0, 69), (2.8, 2.8, 4.1), BUTTER, g=.24, m=.28)


# 204 熊猫
def panda():
    island(r=27)
    fur = '29263A'
    egg((0, 2, 20), (15, 13, 16), PEARL)
    egg((0, 1.5, 28), (16, 12, 9), fur)
    egg((0, 14, 14), 4.75, PEARL)
    with group((0, 0, 41), (-18, 0, 0)):
        egg((0, 0, 0), (19, 16, 16.5), PEARL)
        for s in SIDES:
            egg((s * 14, 1, 11), (6.4, 5, 6.5), fur)
            egg((s * 8, -13, 1), (5.4, 3, 7), fur, (-9, -s * 29, s * 13))
            egg((s * 7.5, -15.7, 2), (2.3, 1.28, 2.75), '191724')
            egg((s * 7.5 - .7, -16.8, 3), 1, PEARL)
            egg((s * 11, -12.2, -5.2), (3, 1.1, 1.4), 'FFAC88')
        egg((0, -15.1, -3.2), (5.7, 2, 4), CREAM)
        egg((0, -17.1, -2), (2.4, 1.3, 1.6), fur)
        cord([(-2.1, -17, -5), (0, -17.2, -5.7), (2.1, -17, -5)], .55, fur)
    for s in SIDES:
        egg((s * 10.2, -9.7, 11), (7.1, 7.6, 7.8), fur)
        egg((s * 10.7, -16.3, 11.1), (4, 1.25, 4), '846571')
    with group((-16, -12, 10), (3, -11, 0)):
        disk((0, 0, 14), 1.9, 30, JADE)
        for z in (6, 14, 22):
            disk((0, 0, z), 2.2, 1.4, GRASS)
        leaves(0, 0, 28, .9)
    oval((-12, -5, 25), (-17, -14, 23), 5.6, fur)
    oval((14, -4, 26), (6, -11, 19), 5.6, fur)
    leaves(19, 2, 4, .8)


# 205 小笼包
def dumplings():
    disk((0, 0, 8.3), 26.8, 16.6, 'E79239')
    for z in (1.6, 8, 15.7):
        wheel((0, 0, z), 26.5, 1.5, 'FFC966')
    for k in range(8):
        a = k * tau / 8
        bar((26.5 * cos(a), 26.5 * sin(a), 2), (26.5 * cos(a), 26.5 * sin(a), 16), 1, WOOD)
    disk((0, 0, 16), 24.9, 2, PINE)
    for x, y, angle in ((0, 11, 0), (-11.5, -7, 16), (11.5, -7, -14)):
        with group((x, y, 16.4), (0, 0, angle)):
            turned([(0, 0), (8, 0), (11.1, 3), (11.5, 7), (9, 12),
                    (4.5, 15.6), (3.3, 19.1), (0, 17)], 'FFDF96')
            for j in range(9):
                with group(r=(0, 0, j * 40)):
                    cord([(9.7, -2, 6), (8, -.4, 11), (4, .7, 15), (2.3, 1, 18)], 1.34, CREAM)
            disk((0, 0, 17.9), 1.8, 1, WOOD)
    for x in (-6, 6):
        cord([(x, 9, 37), (x - 2, 9, 41), (x + 1, 9, 46), (x, 9, 50)], 1.24, PEARL)


# 206 天津甘栗
def chestnuts():
    turned([(0, 0), (17, 0), (19, 3), (24, 20), (22, 22), (0, 21)], RED)
    for z, r in ((3, 18.7), (18, 23), (21, 23.6)):
        wheel((0, 0, z), r, 1.15, BUTTER)
    for j in range(8):
        with group(r=(0, 0, j * 45)):
            cushion((0, -20.9, 10.5), (3.7, 1.25, 3.7), GOLD, (14, 45, 0))
    for i, (x, y, z, tilt) in enumerate(((-9, 9, 25, -12), (9, 9, 25, 13),
            (-10, -9, 25, -17), (10, -9, 25, 20), (0, -1, 37, -9))):
        with group((x, y, z), (-4, tilt, i * 11 - 22)):
            turned([(0, -7), (7, -7), (10.3, -3), (10.8, 2), (9, 6),
                    (3, 10), (1, 12), (0, 12)], 'A6471A', .22)
            egg((0, -.1, -5), (9.6, 9.5, 3.6), SAND)
            cord([(-6, -5.7, 6.8), (-3, -8.3, 6.7), (1, -9.2, 5), (5, -9, 2)], 1.32, BUTTER)
    leaves(-13, 9, 32, 1.3)


# 207 北京烤鸭
def roast_duck():
    saucer()
    for s in SIDES:
        leaves(18 * s, -8, 5.5, .92)
        for j in range(3):
            x = s * (18 + j * 2.4)
            bar((x, -5, 6.2), (x, 9, 6.2), 1.28, (PINE, CREAM, LEAF)[j])
    glazed, crisp = 'C85218', 'A33111'
    egg((0, 1, 16), (16.5, 19, 13.6), glazed, g=.23)
    for s in SIDES:
        egg((s * 14, 3, 17), (5.9, 12, 7.5), crisp, (-23, 0, s * -12), g=.25)
        egg((s * 10, -10, 13.6), (7.3, 9.6, 6.7), 'E5711D', (-19, 0, s * 13), g=.22)
        bar((s * 10, -14, 16), (s * 15, -20, 19), 2.1, glazed)
        egg((s * 15, -20, 19), 2.8, crisp)
    cord([(0, 10, 17), (5, 16, 26), (9, 14, 35), (7, 10, 39)], 4.5, crisp)
    egg((5, 10, 39), (8, 7, 6.9), glazed, g=.22)
    egg((0, 4.7, 38), (6, 7, 2.4), GOLD, (0, 0, -38))
    egg((6.3, 3.4, 40.8), 1.23, INK)
    egg((-1, 10, 41), 1.23, INK)


# 208 兵马俑
def warrior():
    clay, earth, dark = 'CC7746', '94442C', '603535'
    cushion((0, 0, 2.5), (20, 14, 2.5), SAND, curve=6)
    for s in SIDES:
        cushion((s * 6.5, -2, 7), (5.4, 9.1, 3.4), dark)
        disk((s * 6.5, 0, 15), 4.7, 13, earth)
    turned([(0, 15), (15.5, 15), (15.5, 18), (12, 30), (0, 30)], clay)
    wheel((0, 0, 18.3), 15.1, 1.1, earth)
    cushion((0, 0, 33), (13, 9.1, 10.7), earth, curve=4)
    for z in (31.8, 36.6, 41.4):
        for x in (-9, -4.5, 0, 4.5, 9):
            cushion((x, -8.5, z), (2.06, 1, 2.13), clay, curve=4)
            egg((x, -9.4, z + .4), .66, BUTTER, n=12)
    disk((0, 0, 27), 13.5, 4.2, dark, sy=.81)
    cushion((0, -11, 27), (4, 1.5, 2.1), JADE)
    for s in SIDES:
        oval((s * 12, 0, 39), (s * 16, -3, 29), 5.2, clay)
        oval((s * 16, -3, 29), (s * 4, -13, 30), 4.3, earth)
        egg((s * 3, -13, 30), (3.9, 3.7, 3.8), clay)
    bar((0, -13, 5), (0, -13, 34), 1.65, dark)
    disk((0, -13, 25.7), 4.8, 2, GOLD)
    egg((0, -13, 34), 2.5, BUTTER)
    disk((0, 0, 43), 8.5, 5, earth)
    with group((0, -.5, 53), (-13, 0, 0)):
        cushion((0, 0, 0), (11, 9.8, 11.3), clay, curve=2.8)
        egg((0, 1, 8.3), (11.8, 10.3, 5.9), dark)
        wheel((0, 0, 7.1), 11, 1.4, earth, sy=.91)
        cushion((-4, 2.1, 14.8), (5, 4.8, 4.1), earth, (0, -22, 0))
        egg((0, -9.9, -.8), (1.9, 1.7, 3.2), clay)
        for s in SIDES:
            egg((s * 10.8, 0, -.3), (1.9, 2.1, 3.9), clay)
            egg((s * 4.3, -9.45, 2.8), (3.2, .83, .91), dark, (0, -13 * s, 0))
            egg((s * 4.3, -9.6, 1), (1.1, .86, 1.37), INK)
            egg((s * 2.8, -9.4, -3.6), (3.9, 1.2, 1.4), dark, (0, 20 * s, 0))
        egg((0, -7.4, -8.5), (5, 2.3, 4.1), earth)


# 209 金华火腿
def ham():
    saucer(28, JADE)
    leaves(-16, 1, 5, 1.2)
    leaves(14, -12, 6)
    for x, y, z in ((-8, 12, 5.3), (3, 13, 7.3), (13, 9, 9.3)):
        disk((x, y, z), 9, 2.25, CREAM)
        disk((x, y, z + 1.2), 7.85, .72, 'DF6554')
        disk((x, y, z + 1.6), 2.6, .63, BUTTER)
    with group((-6, -10, 21.4), (-57, 50, -13)):
        turned([(0, -9), (13, -9), (15, -7), (16, 1), (15, 8),
                (11, 16), (6.4, 24), (4.3, 30), (0, 30)], 'BA4922', .26)
        disk((0, 0, -9.3), 13.9, 1.5, CREAM)
        disk((0, 0, -10), 11.4, 1.5, 'E56253')
        disk((1.4, 1, -10.8), 3.5, 1.5, CREAM)
        disk((1.4, 1, -11.4), 1.6, .8, SAND)
        for s in SIDES:
            cord([(s * 4, -8, -10.8), (s * 7, -4, -10.8),
                  (s * 6, 2, -10.8), (s * 8, 5, -10.8)], .77, 'FFB899')
        disk((0, 0, 31), 3.8, 10, CREAM)
        for s in SIDES:
            egg((s * 2.8, 0, 36), (3.9, 4.4, 3.7), CREAM)
        for z in (23, 25.6):
            wheel((0, 0, z), 7.2, 1.5, RED)
        for s in SIDES:
            egg((s * 4.6, -6, 24), (5, 1.75, 3.2), RED, (0, s * -22, 0))
        egg((0, -7.5, 24), 2.35, GOLD)


# 210 青岛啤酒
def beer():
    with group((-4, 0, 0)):
        wheel((18, 0, 23), 12.8, 3.8, '8DCCDA', (90, 0, 0))
        disk((0, 0, 21.5), 18, 43, 'E78D11', g=.21)
        for i in range(13):
            with group(r=(0, 0, i * 360 / 13)):
                cushion((0, -17, 21), (3.4, 1.7, 15.5), 'FFB417', curve=4, g=.24)
        disk((0, 0, 3), 19.4, 6, 'BEDDE1', g=.2)
        wheel((0, 0, 5.2), 18.4, 1.6, CREAM)
        wheel((0, 0, 42), 18, 2.4, CREAM)
        egg((0, 0, 45), (18.3, 17.9, 8.4), PEARL)
        for j in range(9):
            a = j * tau / 9
            egg((14.9 * cos(a), 14.9 * sin(a), 44.4 + 1.7 * cos(3 * a)),
                (6.8, 6.6, 6.4), PEARL)
        egg((-6, 1, 49), (10, 9, 7), PEARL)
        egg((-6, -17, 39), (4.1, 4.2, 8.2), PEARL)
        egg((-11, -14.5, 41), (2.7, 3.7, 5.1), PEARL)
        disk((0, -18.4, 20), 10.1, 2, TEAL, (90, 0, 0))
        wheel((0, -19.5, 20), 9, 1, CREAM, (90, 0, 0))
        for i in range(3):
            for s in SIDES:
                egg((s * 2.6, -20.2, 16.3 + i * 3.5), (1.3, 1.3, 2.55), BUTTER, (0, s * 44, 0))
        egg((0, -20.1, 25.5), (1.4, 1, 2.6), GOLD)


# 211 瓷器
def porcelain():
    disk((0, 0, 2), 16.5, 4, WOOD)
    turned([(0, 3), (13.8, 3), (14.1, 6), (20, 17), (21.6, 24),
            (21, 32), (18.4, 38), (10, 43), (8.8, 47), (9.5, 56),
            (13.6, 59), (13.9, 61), (11.2, 61), (8, 56), (0, 50)], PEARL, .2)
    disk((0, 0, 57), 9, 1, TEAL)
    for z, r, b in ((5, 13.9, 1.2), (10.2, 16.5, .89), (38, 18.1, 1.3),
                    (46, 9, .94), (54, 9.4, 1.2), (61, 13, 1.1)):
        wheel((0, 0, z), r, b, BLUE)
    for k in range(6):
        with group(r=(0, 0, 60 * k)):
            cord([(-10.9, -18.1, 22), (-6, -20.6, 17), (0, -21.1, 18),
                  (7.3, -20.2, 22), (10.9, -18.1, 22)], .98, BLUE)
            for side in SIDES:
                egg((5 * side, -20.7, 25), (2.3, .96, 5.2), BLUE, (0, side * 45, 0))
            egg((0, -21.2, 28), (2.9, 1.22, 6.7), '2582CB')
            egg((0, -21.9, 24), (2.35, 1.2, 3.1), BLUE)
            egg((0, -17, 12.7), (1.1, 1.2, 1.2), BLUE)
            egg((0, -9.25, 50), (1.4, 1, 2.5), BLUE)


def bastion(z, w, d, h, color):
    cushion((0, 0, z + h * .5), (w, d, h * .5), color, curve=9)
    cushion((0, 0, z + h - 1), (w + .8, d + .8, 1.4), CREAM, curve=8)
    for side in SIDES:
        for i in range(9):
            x = (i - 4) * (w - 2.4) / 4
            cushion((x, (d - 1.5) * side, z + h + 1.4), (1.95, 1.6, 2.4), color, curve=5)
        for j in range(3):
            cushion(((w - 1) * side, (j - 1) * d / 2, z + h + 1.4),
                    (1.3, 1.95, 2.4), color, curve=5)


def plaque(y, z, w):
    cushion((0, y, z), (w, 1.4, 3.3), GOLD, curve=5)
    cushion((0, y - .42, z), (w - .68, 1.4, 2.57), TEAL, curve=5)
    for i in range(-2, 3):
        cushion((i * .34 * w, y - 1.93, z), (.8, .4, 1.37), BUTTER, curve=3)


# 212 山海关
def pass_gate():
    bastion(0, 28, 16, 19, STONE)
    for side in SIDES:
        arch(0, side * 16, 0, 6.9, 11.9, CREAM)
        arch(0, side * 16.8, 0, 5.2, 10.8)
        for j in range(4):
            for s in SIDES:
                cushion((s * (13 + 7 * (j % 2)), 15.6 * side, 4 + j * 3.3),
                        (3.4, .8, .9), 'BFC3C3')
    hall(20, 18, 9, 12, CREAM, 6)
    roof(32, 24, 14, 9, '256E80', BUTTER)
    hall(37, 14, 7, 9, CREAM)
    roof(46, 20, 12.5, 10)
    plaque(-11.3, 26, 10.3)


# 213 骆驼
def camel():
    island(SAND, 29)
    with group((0, 4, 0), (0, 0, 51)):
        fur, shade = 'E99B41', 'AC5830'
        for s in SIDES:
            for k in SIDES:
                x, y = 6.3 * s, 12 * k
                oval((x, y, 21), (x, y + k, 10), 3.7, fur)
                egg((x, y + k, 7.4), (4, 4.5, 3), shade)
        egg((0, 0, 24), (11.3, 19.4, 10.6), fur)
        for s in SIDES:
            egg((0, 9.7 * s, 31.7), (9, 7.6, 10.6), fur, (s * 7, 0, 0))
            egg((0, 8.7 * s, 39.6), (5.3, 4.7, 3.9), shade)
        cord([(0, -12, 26), (0, -20, 32), (0, -21, 43), (0, -25, 49)], 5.5, fur)
        for s in SIDES:
            egg((s * 4.2, -21.7, 53.7), (2.3, 2.9, 4.7), shade, (-22, s * 25, 0))
        egg((0, -25.3, 50), (7.8, 7.8, 7.5), fur)
        egg((0, -31, 47.5), (7.4, 6.2, 5.2), 'FCD298')
        for s in SIDES:
            egg((s * 5.6, -29.2, 52.2), (1.7, 1.38, 2.1), INK)
            egg((s * 5.5, -30.4, 53), .62, PEARL)
            egg((s * 3.6, -35.4, 48.6), 1.1, WOOD)
            cushion((s * 10.8, 0, 25), (1.4, 6.6, 7.2), RED)
            cushion((s * 11.8, 0, 25), (1.3, 5.3, 5.8), BUTTER)
            cushion((s * 12.8, 0, 25), (.8, 3.4, 3.4), TEAL, (45, 0, 0))
            egg((s * 11.7, 0, 17.7), 1.5, GOLD)
        cushion((0, 0, 32), (10.8, 6.4, 2.9), RED)
        cord([(0, 16, 25), (0, 22, 21), (0, 21, 14)], 1.5, fur)
        egg((0, 21, 14), (2, 2, 3.5), shade)
    leaves(-15, -11, 4, .8)


# 214 天安门
def tiananmen():
    cushion((0, 0, 1.8), (31, 16.6, 1.8), CREAM, curve=9)
    cushion((0, 0, 12), (30.5, 15.7, 9.8), RED, curve=9)
    for side in SIDES:
        for j in range(-2, 3):
            arch(j * 11.2, side * 15.5, 2, 3.2 if j else 4, 8 if j else 10, WINE)
        for s in SIDES:
            cushion((14 * s, 15.5 * side, 15), (8.3, 1, 1.45), CREAM, curve=6)
    cushion((0, 0, 21.3), (31, 16, 1.8), CREAM, curve=8)
    hall(23.3, 23.5, 10.5, 10.7, RED, 8)
    roof(34, 30, 16.5, 8.8, 'F99514', BUTTER)
    hall(39, 20, 8.3, 6, RED, 6)
    roof(45, 26.8, 14.1, 11, GOLD, 'FFDC5C')
    for s in SIDES:
        for j in (26, 29.5):
            bar((j * s, 0, 21), (j * s, 0, 33), .55, WOOD)
            cushion((j * s, 2.8, 31), (.6, 3.1, 2.1), RED, (-7, 0, 0))
        for x in (11, 19):
            egg((x * s, -13.5, 29), (2.3, 2.2, 3.2), 'FA3E1E')
            disk((x * s, -13.5, 26), 1, 1.8, GOLD)


def cascade(golden=False):
    # A fan of falling streams. Crest, ledges and foam differ between
    # Longmen's narrow warm gorge and the wide curtain of Huangguoshu.
    sea, light = ('E99A38', 'FFE5A0') if golden else ('36C0D3', 'ACFAF3')
    rock, bright = ('B14D28', 'E58E49') if golden else ('536E76', PINE)
    island(sea, 31)
    for s in SIDES:
        h = (34 if s == 1 else 44) if golden else (42 if s == 1 else 34)
        x = s * (17 if golden else 21)
        cushion((x, 5, 4 + h / 2), (11, 13, h / 2), rock, (0, s * -6, 0), 3.8)
        for j in range(3):
            cushion((x + s * .5, -6, 10 + j * 6),
                    (10, 6.5, 4.8), (bright, rock, bright)[j], (0, -s * 8, 0), 4)
        egg((x - 1.5 * s, 4, h + 2.6), (10.1, 11.3, 4.1), bright)
        pine(x - s, 6, h + 3, 13 if golden else 17, 'F7B42E' if golden else GRASS)
        leaves(s * 21, -10, 5, .9)
    height = 36 if golden else 42
    width = 10 if golden else 17
    cushion((0, 9, height / 2), (width + 1, 8, height / 2), rock, curve=5)
    cushion((0, 8, height - 2), (width, 9, 3.4), sea, curve=4)
    n = 7 if golden else 11
    for j in range(n):
        x = width * (2 * j / (n - 1) - 1)
        bump = sin(j * 2.8)
        cord([(x, 9, height - 1), (x, .4, height), (x, -3.3, height - 5),
              (x * .95, -5.1 + bump, height * .48), (x * 1.18, -11, 6)],
             2.8, light if j % 3 == 0 else sea, .22)
        egg((x * 1.18, -12, 7 + bump), (4.4, 5, 3.3 + bump), PEARL)
    for j in range(3):
        egg((-8 + j * 7.5, -18, 5.5), (5.1, 2.4, 1.3), light)
    pine(-11, 16, 4, 16, 'F8C947' if golden else GRASS)
    pine(8, 16, 4, 13)
    pine(14, 17, 3.7, 9)
    for x in (-5, 1, 6):
        bar((x, 8, height + 1.5), (x + .2, 14, height + 1.5), .88, light)


# 215 龙门瀑布
def longmen():
    cascade(True)
    with group((1, -14, 21), (-12, 27, 0)):
        egg((0, 0, 0), (4.2, 3.3, 8.7), 'FD5722')
        egg((0, -2.4, 1), (3.3, 1.3, 6.7), BUTTER)
        for s in SIDES:
            egg((3.1 * s, 0, -8.8), (2.3, 1.9, 5.1), RED, (0, -s * 42, 0))
            egg((2.9 * s, -1.8, 4.3), 1.27, INK)
        egg((0, 0, 8.1), (2, 1.9, 1), RED)


# 216 少林寺
def shaolin():
    island(r=31)
    with group((0, 4, 0)):
        cushion((0, 0, 6.5), (21, 14, 3.3), 'C4C5BD', curve=6)
        for i in range(4):
            cushion((0, -17 + i * 1.6, 4.7 + i * 1.4), (10, 3.2, 1.1), PEARL, curve=5)
        hall(10, 17, 8, 14, 'F2BC64')
        arch(0, -9.1, 10, 3.6, 10, WINE)
        roof(24, 23.8, 13.2, 10, '305369', JADE)
        hall(30, 11, 6, 9, CREAM)
        roof(39, 17, 11.6, 9, '305369', JADE)
        hall(44, 7, 5, 9, CREAM)
        roof(53, 13.3, 10.2, 10.6, '305369', JADE)
        disk((0, 0, 65), 1.6, 8, GOLD)
        egg((0, 0, 68), 2.35, BUTTER)
        plaque(-9.6, 21, 8.1)
    pine(-20, -8, 3, 21)
    pine(21, -7, 4, 18)
    # Cast bell suspended inside its own red timber stand.
    with group((14, -15, 5)):
        for s in SIDES:
            disk((s * 5, 0, 7.5), 1, 15, RED)
        bar((-6.9, 0, 14), (6.9, 0, 14), 1.2, WINE)
        disk((0, 0, 12), 1.2, 4, GOLD)
        turned([(0, 3), (4.6, 3), (4.6, 4), (3.4, 5), (3.2, 10), (2, 11), (0, 11)], GOLD)


def peak(x, y, z, w, d, h, shade, lean=0):
    """A faceted granite peak with a steep cliff and an uneven summit."""
    def granite():
        vs, fs = [], []
        rings = ((0, .76), (.22, 1), (.61, .72), (.76, .54), (.95, .31), (1, .09))
        for j, (level, radius) in enumerate(rings):
            for i in range(9):
                a = tau * i / 9
                r = radius * (1 + .13 * sin(5 * a + level))
                vs.append((w * r * cos(a) + lean * level, d * r * sin(a),
                           h * (level + .057 * cos(4 * a) * sin(level * pi))))
                if j:
                    k, l = 9 * j + i, 9 * j + (i + 1) % 9
                    fs.append((k - 9, l - 9, l, k))
        fs.append(tuple(range(len(vs) - 9, len(vs))))
        return vs, fs
    mesh(('mainland granite', w, d, h, lean), granite, material(shade, .51),
         pose((x, y, z), (0, 0, 0)), smooth=False)


def kiosk(x, y, z, size=1, tile=RED):
    with group((x, y, z), s=(size,) * 3):
        cushion((0, 0, 1), (8, 8, 1.9), CREAM, curve=5)
        for s in SIDES:
            for k in SIDES:
                disk((5 * s, 5 * k, 7), 1.1, 11.8, RED)
        roof(12, 9.6, 9.6, 7.4, tile, GOLD)
        egg((0, 0, 20), 1.55, GOLD)


# 217 华山
def huashan():
    island(PINE)
    peak(-13, 8, 3, 14.3, 13, 51, '8896AB', -2)
    peak(7, 6, 3, 17.2, 13.7, 56, 'BCD2D3', 1)
    peak(16, -6, 3, 12.7, 12.2, 36, '748994', 4)
    peak(-8, -7, 3, 16, 14, 37, 'A7BCC2', -3)
    kiosk(7, 7, 56, .79)
    pine(-18, -7, 20, 15)
    pine(21, -5, 35, 12)
    pine(-12, 13, 22, 16)
    pine(17, 8, 5, 18)
    pine(-14, -12, 7, 11)
    # Little brass chains lead to the temple above the cloud line.
    path = [(-13, -18, 9), (-5, -17, 15), (1, -12, 23), (0, -8, 31),
            (6, -5, 39), (7, -1, 47), (7, 3, 55)]
    for x, y, z in path:
        bar((x, y, z - 5), (x, y, z + 1), 1, RED)
    cord(path, .82, GOLD)
    cloud(-11, -12, 31, 1.02)
    cloud(14, -12, 19, .8)


# 218 万里长城
def wall():
    island(LEAF, 31)
    egg((0, 3, 8), (28, 19, 8), GRASS)
    # Rising sections of stone rampart, each with paired embrasures.
    for i, (x, y, yaw) in enumerate(((-22, -10, -16), (-13, -14, -9), (-6, -15, 7),
            (1, -12, 48), (4, -5, 94), (1, 2, 98), (3, 9, 53), (10, 13, 18), (17, 13, 0))):
        h = 13.5 + min(i, 7) * 2
        with group((x, y, 0), (0, 0, yaw)):
            cushion((0, 0, 3 + (h - 3) / 2), (5.5, 7.3, (h - 3) / 2), STONE, curve=7)
            cushion((0, 0, h), (5.2, 7, 1), SAND, curve=6)
            for side in SIDES:
                cushion((0, side * 6, h + 1), (5.2, 1.6, 2.3), 'B6B9B6', curve=7)
                cushion((0, side * 6, h + 4), (2.4, 1.5, 1.9), CREAM, curve=6)
    for x, y, span in ((-22, -10, .52), (14, 13, .94)):
        with group((x, y, 4), s=(span,) * 3):
            cushion((0, 0, 16), (12.7, 11, 16), '999DAB', curve=7)
            for side in SIDES:
                for j in (-1, 0, 1):
                    arch(j * 7, 10.8 * side, 21, 1.8, 6, INK)
                cushion((12.3 * side, 0, 23), (1.3, 2.5, 3), INK)
            cushion((0, 0, 31), (13.3, 12, 1.6), CREAM, curve=7)
            roof(33, 14.9, 13.6, 10, '405C6B', '779D96')
            disk((0, 0, 48), .78, 12, WOOD)
            cushion((5, 0, 52), (5.4, .68, 3.1), RED, (0, 7, 0))
    pine(-16, 7, 7, 18)
    pine(-9, 11, 9, 13)
    pine(18, -8, 5, 16)
    pine(24, -1, 4, 10)


# 219 乐山大佛
def buddha():
    terra, light, shade = 'D3773A', 'ED9950', 'A84826'
    island(PINE)
    for side in SIDES:
        x = side * 17
        peak(x, 9, 4, 12, 10, 34 if side == 1 else 42, shade)
        pine(x + side * 1.9, 9, 33 if side == 1 else 41, 12)
        pine(side * 22, -6, 5, 14)
    cushion((0, 6, 18), (17, 13, 15), shade, curve=4)
    egg((0, 3, 33), (16.7, 12, 17.8), terra)
    for s in SIDES:
        egg((s * 8.1, -11, 17), (7.8, 8.7, 12.4), terra)
        egg((s * 8, -17, 7), (7.3, 7.6, 3.9), light)
        oval((s * 14, 1, 40), (s * 12, -7.5, 27), 5.2, terra)
        oval((s * 11.8, -7, 29), (s * 9, -14, 27), 4.5, light)
    for i in range(3):
        cord([(-12, -3.5, 43 - i * 2), (-5, -8.2, 34 - i * 2),
              (3, -8.5, 33 - i * 2), (13, -4.1, 41 - i * 2)], 1.17, shade)
    with group((0, -.5, 53), (-11, 0, 0)):
        egg((0, 0, 0), (13.6, 11.2, 15.5), light)
        egg((0, 1.3, 7.2), (13.8, 10.9, 10.2), '473A39')
        for i in range(11):
            a = i * tau / 11
            egg((11.6 * cos(a), 9.2 * sin(a) + .5, 9.2), 2.9, '534342', n=16)
        for i in range(7):
            a = i * tau / 7
            egg((7.4 * cos(a), 6.4 * sin(a) + .8, 14.4), 2.76, '5B4841', n=16)
        egg((0, .9, 16), (5.3, 4.8, 3.7), '493939')
        for s in SIDES:
            egg((s * 13, -1.6, -1.2), (2.9, 2.8, 7.7), light)
            cord([(s * 2.1, -11, 1.2), (s * 5.1, -10.4, 3), (s * 8.4, -8.8, 2.8)], .71, shade)
            cord([(s * 2.8, -11, -.55), (s * 5, -10.4, -1.3), (s * 7.2, -9.5, -.85)], .68, '693120')
        egg((0, -11, -2), (1.91, 1.9, 3.3), light)
        cord([(-3, -10.1, -6), (0, -10.5, -6.7), (3, -10.1, -6)], .67, shade)


# 220 桂林山水
def guilin():
    island(WATER, 31)
    for x, y, w, h, tilt, color in ((-16, 7, 11, 38, 6, JADE), (0, 10, 13, 55, -3, PINE),
            (15, 6, 11, 43, -5, '179E80'), (-9, 0, 9, 27, -7, '59AB4D')):
        with group((x, y, 4), (0, tilt, 0)):
            turned([(0, 0), (w, 0), (.88 * w, .41 * h), (.69 * w, .81 * h),
                    (.55 * w, .95 * h), (0, h)], color)
            egg((0, 0, h * .92), (.65 * w, .74 * w, 5.8), GRASS)
            egg((-.31 * w, -.22 * w, .84 * h), (.47 * w, .66 * w, 5.1), LEAF)
            egg((.48 * w, -.27 * w, .72 * h), (.34 * w, .48 * w, 5.6), PINE)
            egg((.29 * w, .35 * w, .48 * h), (.5 * w, .64 * w, 7.3), JADE)
            egg((-.24 * w, .51 * w, .67 * h), (.48 * w, .46 * w, 4.6), LEAF)
    for p in ((-24, -4, 10), (21, -4, 11), (11, -3, 12)):
        egg(p, (5, 5, 7), LEAF)
    cloud(-12, -4, 33)
    cloud(14, -6, 24, .72)
    with group((2, -14, 6), (0, 0, 11)):
        for y in (-3, -1, 1, 3):
            bar((-14, y, 0), (14, y, 0), 1.18, SAND)
        for x in (-9, 9):
            bar((x, -4.1, .8), (x, 4.1, .8), .7, WOOD)
        egg((-4, 0, 4), (3, 2.6, 4.1), RED)
        egg((-4, 0, 8), 2.3, CREAM)
        with group((-4, 0, 9.3)):
            turned([(0, 0), (5.2, 0), (5.1, 1), (0, 4.3)], BUTTER)
        bar((-11, -5, -.9), (4, -2.7, 10), .69, WOOD)


# 221 泰山
def taishan():
    island(GRASS, 31)
    peak(2, 6, 3, 23, 15.2, 39, STONE, 2)
    peak(-15, 1, 4, 12.4, 13, 29, '6D8079', -2)
    for x, y, z, h in ((-19, -9, 5, 16), (19, -8, 6, 20), (-17, 7, 18, 16)):
        pine(x, y, z, h, 'FFA924')
    for j in range(11):
        cushion((0, -20 + j * 2.37, 5.4 + j * 2.68), (9.8 - j * .25, 2.9, 1.94),
                'E1DACA' if j % 2 else 'BFB9AC', curve=6)
    for s in SIDES:
        bar((s * 9, -21, 9), (s * 6.7, 4, 36), 1.2, CREAM)
        for j in range(6):
            disk((s * (9 - j * .44), -20 + j * 4.74, 8 + j * 5.36), 1.2, 6, CREAM)
    with group((0, 9, 34)):
        cushion((0, 0, 0), (18, 10, 2.2), CREAM, curve=5)
        hall(2, 15, 6, 12.5)
        arch(0, -7.1, 2, 4.1, 9)
        roof(15, 20, 11, 10, JADE, BUTTER)
        plaque(-7.2, 12.4, 7.6)
    disk((0, 20, 51), 13, 4, 'FF7127', (90, 0, 0))
    cloud(13, 20, 47, .79)


# 222 黄果树瀑布
def huangguoshu():
    cascade()
    cloud(-13, 0, 40, .64)
    for side in SIDES:
        pine(22 * side, -5, 22, 10)
        for j in range(3):
            egg((23 * side + j * 1.4, -9.2, 30.5 + sin(j * 3.7)), 1.26, 'FF895F')


# 223 太湖
def taihu():
    island('32B7C2', 31)
    # A curved moon bridge over open water, with short stone balusters.
    for j in range(-6, 7):
        x, z = j * 3.3, 17.6 - .33 * j * j
        cushion((x, -5, z), (2.78, 5.6, 1.93), CREAM, (0, j * 8, 0), 4)
        if j % 2 == 0:
            for y in (-10, 0):
                disk((x, y, z + 3.2), 1.02, 6.4, PEARL)
                egg((x, y, z + 6.6), 1.25, PEARL)
    for y in (-10, 0):
        cord([(j * 3.3, y, 22.9 - .33 * j * j) for j in range(-6, 7, 2)], 1.12, PEARL)
    egg((10, 10, 6), (16.4, 12, 4.6), GRASS)
    kiosk(11, 11, 10, 1.26, TEAL)
    pine(-20, 9, 4, 20)
    pine(-12, 10, 5, 15)
    for x, y in ((-14, -15), (-3, -19), (10, -16)):
        disk((x, y, 5.4), 4.6, .93, LEAF)
        for i in range(5):
            a = i * tau / 5
            egg((x + 1.57 * cos(a), y + 1.57 * sin(a), 7),
                (1.6, 1.6, 2.2), 'FF94A7', n=16)
        egg((x, y, 8.1), 1.3, BUTTER, n=16)


_LANDMARKS = {
    203: heaven, 204: panda, 205: dumplings, 206: chestnuts, 207: roast_duck,
    208: warrior, 209: ham, 210: beer, 211: porcelain, 212: pass_gate, 213: camel,
    214: tiananmen, 215: longmen, 216: shaolin, 217: huashan, 218: wall,
    219: buddha, 220: guilin, 221: taishan, 222: huangguoshu, 223: taihu,
}


def landmark(resource):
    """Build one model from the map's raw landscape resource number."""
    _LANDMARKS[resource]()
