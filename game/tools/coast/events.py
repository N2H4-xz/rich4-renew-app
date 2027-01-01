"""Eight views of the board's three still reactions, using the same bodies as the walk.
The head is drawn by Pawns at runtime. Coordinates are in the foot atlas' local space.
"""
import render as rig
from render import args, bar, boot, egg, floor_throw, group, jacket, oval, sheet, sleeve, tile

LINEN = 'FDF6DB'
BLUE = '75BFCF'
SLATE = '37476B'


def seated():
    # Legs out in front, palms supporting the weight. Feet and gloves touch ground.
    with group((0, 0, 10), (-10, 0, 0)), group((0, 0, -20)):
        jacket(rider=True)
    for s in (-1, 1):
        hip, knee, ankle = (s*5, 0, 7), (s*7, -9, 8), (s*9, -16, 5)
        oval(hip, knee, 4.4, rig.deep)
        oval(knee, ankle, 3.8, LINEN)
        egg(knee, 4, rig.deep)
        boot(ankle, -61, s)
        sleeve((s*8, 1.5, 18), (s*11.8, 4, 11), (s*15, 4.6, 4.8), s)


def recovery():
    jacket()
    for s in (-1, 1):
        rig.leg((s*4.8, 0, 19), None, (s*5.57, -s*1.5, 4.13), 0, s)
    # A folded arm in a cotton sling. The cross is raised blue enamel on the cast.
    sleeve((-8, 0, 28), (-13, -5, 21), (-14, -5, 15), -1)
    sleeve((8, 0, 28), (11, -8, 18), (-3, -11, 18), 1)
    bar((-6, -6, 34), (7, -10, 19), 1.78, LINEN)
    oval((-4, -12, 18), (10, -11, 18), 4.3, LINEN)
    bar((1.5, -16, 18), (6.5, -16, 18), .96, BLUE)
    bar((4, -16, 15.5), (4, -16, 20.5), .96, BLUE)


def stripes():
    # Keep the same silhouette and footwear underneath a striped, oversized smock.
    jacket(rider=True)
    for z in (17, 21, 25, 29):
        r = 11.9 - (z-17)*.09
        rig.disk((0, 0, z), r, 4.4, SLATE if z in (17, 25) else LINEN, sy=.9)
    rig.egg((0, -10.5, 21), (2, 1, 2), rig.trim)
    for s in (-1, 1):
        rig.leg((s*4.8, 0, 19), None, (s*5.57, -s*1.5, 4.13), 0, s)
        sleeve((s*8, 0, 28), (s*14, -6, 20), (s*5, -12, 16), s)
        bar((s*14, -6, 20), (s*10, -9, 18), 3.86, LINEN)


def crawler(yaw, row):
    # All four supports stay down, including while recovering or waiting.
    floor_throw(yaw, 0)
    if row == 1:
        with group((0, 2.6, 15.43), (61, 0, 4.1)):
            egg((0, 0, -1), (10.85, 8.8, 11.86), 'FCFAF0')
            rig.wheel((0, 0, -4), 10.33, 1.12, BLUE, sy=.86)
            egg((0, -7.3, 3), (7.8, 2.9, 7.8), BLUE)
            bar((0, -10, 1), (0, -10, 6), .95, LINEN)
            bar((-2.5, -10, 3.5), (2.5, -10, 3.5), .95, LINEN)
        for s in (-1, 1):
            oval((s*9, -10, 5), (s*9, -8, 13), 4.7, 'FCFAF0')
    if row == 2:
        with group((0, 2.6, 15.43), (61, 0, 4.1)):
            for z in (-5, -1, 3):
                rig.disk((0, 0, z), 10.8, 4.1, LINEN if z == -1 else SLATE, sy=.9)


for who in args.ids:
    rig.person(who)
    sheet(8, 3, 80, 144)
    for row, dress in enumerate((seated, recovery, stripes)):
        for d in range(8):
            angle = 22.5 + 45*d
            with tile(8*row+d, angle, 45, -14), group(s=(1, 1, rig.Z_HEIGHT)):
                if rig.role == 'infant':
                    crawler(angle, row)
                else:
                    dress()
    rig.render(f'event-{who:02d}')
