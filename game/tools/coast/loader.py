"""Shared, articulated wheel loader. Bake with the same rig as the roadster.

Rows 0–7 are the turntable. Rows 8–20 are the driver's throw. Rows 21–26
follow the existing five or six demolition ticks, including return to idle.
"""
from math import cos, radians, sin
import render as rig
from render import bar, cushion, disk, egg, group, oval, tile, wheel, IVORY, CHROME, NAVY, STEEL, TYRE

PAINT = 'FFB125'
EDGE = 'E66114'
PLATE = '395077'
RUBBER = '263047'
PIVOT = 'FFDC5D'
# The two arms and rams share the bucket's actual pin in each pose.
# Pin distance from front axle, pin height and bucket pitch.
ACTION = [(8.5, 9, -4), (9.8, 7.2, 8), (10.8, 11, -8),
          (8.2, 22, -25), (6.7, 24.5, 9), (8.5, 9, -4)]


def scoop(pose):
    distance, lift, pitch = ACTION[pose]
    reach = -17.7 - distance
    for side in (-1, 1):
        x = side * 14.25
        root = (x, 2, 19)
        joint = (x, reach, lift)
        # Painted lifting booms, extendible chrome piston, bronze pins.
        bar(root, joint, 2.45, PAINT)
        pivot = (x, .63 * reach, .63*lift + .37*19)
        base = (x, -3, 10)
        piston = tuple(.46*a+.54*b for a,b in zip(base,pivot))
        bar(base, pivot, 1.14, CHROME, .2, .62)
        bar(base, piston, 1.76, EDGE)
        for pt in (root, joint):
            disk(pt, 2.95, 5.5, EDGE, (0,90,0))
            disk(pt, 1.8, 6.3, STEEL, (0,90,0), .2, .42)
    with group((0, reach, lift), (pitch, 0, 0)):
        # An open steel scoop. The toothed lip catches the key light.
        cushion((0,-1,.3), (20.1,1.59,6.38), PAINT, (-8,0,0), curve=5)
        cushion((0,-3,-.36), (18.3,.65,5.52), PLATE, (-8,0,0), curve=4)
        cushion((0,-5,-4.79), (19.3,4.37,1.19), PLATE, curve=5)
        for side in (-1,1):
            cushion((side*19,-3.2,-.92), (1.42,4.88,5.7), EDGE, (-20,0,0), curve=4)
            bar((side*19,-5.26,4.1),(side*19,-9,-4.51),1.06,PAINT)
        bar((-19.35,-9,-4.64),(19.35,-9,-4.64),1.08,STEEL,.28,.54)
        for tooth in (-16,-8,0,8,16):
            cushion((tooth,-9.47,-4.6),(2.14,1.91,.81),PIVOT,curve=4)


def loader(yaw, toss=None, pose=0):
    cushion((0,1.3,10),(15.6,23.47,5.1),RUBBER,curve=4)
    cushion((0,1.5,14.27),(17.62,23.95,5.16),EDGE,curve=4)
    cushion((0,1.38,17.58),(16.8,23.63,4.86),PAINT,curve=4,g=.27)
    cushion((0,4,21),(12.3,12.81,2.4),RUBBER)
    cushion((0,18.9,20.72),(15.61,7.53,5.1),PAINT,curve=4,g=.26)
    cushion((0,25.34,18.71),(10.26,1.85,4.83),RUBBER,curve=4)
    for h in (16,18.57,21.14):
        bar((-8.7,27.17,h),(8.7,27.17,h),.62,STEEL,.26,.46)
    cushion((0,25.82,11.6),(14.78,2,2.13),PLATE)
    for x in (-9,-3,3,9):
        cushion((x,27.74,11.61),(1.33,.65,2.25),PIVOT,(0,24,0))
    for s in (-1,1):
        for y in (-17.7,17.7):
            rig.tyre(s*16.34,y,8.25)
            cushion((s*17.2,y,17.08),(3.71,9.82,1.32),PAINT)
            cushion((s*17.5,y,18.0),(3.29,8.62,.59),PIVOT)
        cushion((s*17.2,0,9.76),(2.72,7.92,1.32),RUBBER)
        cushion((s*17.2,0,10.58),(2.77,6.39,.74),STEEL)
        egg((s*12.75,25.38,20),(2.66,1.52,2.5),'E92626',g=.16)
        cushion((s*10.5,-19.38,20.59),(4.18,3.44,3.19),PLATE)
        egg((s*10.5,-22.43,20.52),(3.01,1.51,2.37),IVORY,g=.2)
    cushion((0,-16.43,21.2),(7.4,6.06,2.41),EDGE,curve=4)
    for x in (-3,0,3):
        cushion((x,-16.4,23.42),(.62,3.41,.46),NAVY)
    # Beacon and capped exhaust on opposite rear corners.
    disk((-12.98,19.5,27.34),2.69,4.5,PLATE)
    egg((-12.98,19.5,30.2),(2.52,2.52,3.28),'FF511A',g=.18)
    egg((-13.7,18.52,32.14),1.05,'FFF5A0')
    disk((12.98,19.5,27.8),1.43,9.8,RUBBER)
    disk((12.98,19.5,32.45),2.48,1.82,CHROME,g=.28,m=.6)
    scoop(pose)
    # Driver wears work gloves. Shoulders and steering wheel match releasePoint.
    cushion((0,10.84,25.28),(11.02,3.73,7.83),PLATE,(-6,0,0))
    egg((0,2.26,26), (9.44,6.77,10.7), EDGE)
    for s in (-1,1):
        oval((s*4.28,-3.54,22.3),(s*5.68,-3.34,32.24),1.2,IVORY)
        rig.rider_arm((s*7.28,1.66,31.33),(s*10,0,25.1),(s*7.56,-7.77,27.84),s,yaw,toss)
    with group((0,-8.6,27.28),(50,0,0)):
        wheel((0,0,0),7.33,1.02,TYRE)
        for a in (0,120,240):
            bar((0,0,0),(cos(radians(a))*7.36,sin(radians(a))*7.36,0),.69,STEEL)
        egg((0,0,0),1.44,PIVOT)


def bake():
    rig.person(0)
    rig.color, rig.deep, rig.trim = EDGE, NAVY, IVORY
    preview = 'check' in rig.args.what
    cells = [4,12,20,28,36,44,52,60, 168,176,184,192,200,208,128,134] if preview else range(216)
    if preview:
        rig.sheet(4,4,92,224)
    else:
        rig.sheet(8,27,92,144)
    for index,q in enumerate(cells):
        yaw = q*360/64 if q<64 else 22.5+(q%8)*45
        toss = (q-64)//8 if 64<=q<168 else None
        phase = (q-168)//8 if q>=168 else 0
        with tile(index,yaw,45,-10), group(s=(1,1,rig.Z_HEIGHT)):
            loader(yaw,toss,phase)
    rig.render('loader-check' if preview else 'loader-00',preview)


if __name__ == '__main__':
    bake()
