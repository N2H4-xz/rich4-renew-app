"""Tick poses for the harbour figures. The actor selects one row per tick.

The sequences follow the original character slots, in the order of
src/core/characters.ts. Coordinates below belong to our 3-D models, in
board units, +Z up and -Y forward. No sprite images are read here.
"""
from dataclasses import dataclass
from math import cos, sin, pi, radians

# A beat describes the leading leg (+right, -left), the lifted foot
# (+right, -left), and the height of the belt relative to the idle pose.
# Contact and passing frames may each be held for more than one tick.
BEATS = [
    # Pilot: alternating steps and a pronounced counter-swing of the gloves.
    [(1,0,0),(.67,-.65,.2),(.15,-1,.85),(-.54,-.48,.6),(-1,0,-.3),
     (-.76,.47,.1),(-.16,1,.66),(.52,.71,.2),(.94,0,-.2)],
    # Captain: measured, broad steps with a short heel strike.
    [(1,0,-.6),(.8,-.5,-.4),(.27,-1,.25),(-.53,-.76,.6),(-1,0,-.36),
     (-.87,.41,-.15),(-.26,1,.43),(.48,.82,.31),(.91,0,-.4)],
    # Runner: the trailing foot comes up high. Both arms trail the body.
    [(1,-.83,0),(-.44,-.34,-1.15),(-1,.81,.06),(.17,.53,-.7),(.75,0,.92)],
    # Milliner: close feet and a small shoulder turn.
    [(.71,0,-.53),(.95,0,-.98),(.48,-.71,-.73),(-.16,-1,.08),(-.79,-.3,.65),
     (-1,0,.38),(-.53,.55,.03),(.05,.97,.75),(.52,.58,.16)],
    # Farmer: boots scuff the ground, one hand on the shoulder strap.
    [(.96,0,-.24),(.58,-.76,.15),(-.08,-1,.86),(-.68,-.53,.34),(-1,0,-.1),
     (-.84,.58,-.23),(-.28,1,.68),(.43,.82,.59),(.9,0,-.22)],
    # Pastry chef: hands together, short steps.
    [(1,0,-.12),(.13,-1,.54),(-.93,0,-.2),(-.22,.96,.45),(.7,.36,.18)],
    # Scout: bent knees into a wide stride.
    [(1,0,-.23),(.61,-.65,.35),(.04,-1,.97),(-.63,-.43,.48),(-1,0,-.54),
     (-.81,.37,-.2),(-.23,.91,.63),(.38,.88,.48),(.86,.11,-.19)],
    # Lemon: quick, light steps, elbows in.
    [(1,0,-.14),(.82,-.48,.24),(.43,-.9,.83),(-.25,-1,.91),(-.82,-.58,.36),
     (-1,0,-.22),(-.79,.49,.01),(-.34,.98,.66),(.37,.85,.44),(.91,.38,.1)],
    # Fox: a spring up on the third beat, then the shorter landing.
    [(.83,0,-1.22),(-.14,-.98,.15),(-1,.52,3.88),(.05,.96,-.84)],
    # Post: a skipping step, feet meet briefly between the two hops.
    [(1,-.82,.48),(.93,-.59,2.12),(.05,.72,-1.24),(-.91,.75,.33),(-1,.56,1.92),
     (-.08,-.37,-1.17),(.91,-.87,.34),(1,-.73,1.88),(.15,-.22,-1.28),(-.27,.24,-.81)],
    # Racer: two feet push off, tuck and reach for the next landing together.
    [(0,0,-1.75),(0,0,-3.04),(0,0,-2.56),(0,0,0),(0,0,2.38),
     (0,0,3.88),(0,0,2.65),(0,0,.8),(0,0,-1.05)],
    # Sailor: opposite hand and knee advance in pairs.
    [(1,0,0),(.79,-.55,.21),(.26,-1,.7),(-.3,-.97,.52),(-.81,-.54,.22),
     (-1,0,0),(-.79,.56,.23),(-.25,1,.72),(.31,.94,.52),(.84,.56,.2)],
]
# Reach, toe clearance, glove swing, shoulder pitch, hip shift.
STYLE = [
    (8.8,4.2,10.5,2,.63), (10.7,3.3,5.9,0,.87), (10.33,8.36,2.2,18,.39),
    (5.97,2.94,6.3,0,.51), (8.94,4.3,3.2,4,.65), (5.7,2.3,1.7,0,.39),
    (10.6,4.5,8.47,6,.79), (7.16,3.4,2.17,2,.58), (9.38,4.5,8.1,6,.41),
    (8.3,5.6,10,4,.36), (0,0,0,0,0), (0,0,0,0,0),
]


@dataclass
class Step:
    chest: tuple
    rotation: tuple
    head: tuple
    # Each limb contains a shoulder, elbow, glove, hip, knee (or IK),
    # ankle and pitch. Contacts are local ground points with shadow weights.
    limbs: list
    contacts: list

    def metadata(self):
        return {'head':[round(n,3) for n in self.head],
                'contacts':[[round(n,3) for n in pt] for pt in self.contacts]}


def crawl(lead, swing, rise):
    lateral = .84 * swing
    pose = Step((lateral,2.6,15.43+rise), (61,0,4.1*lead),
                (lateral,-9.4,38.7+rise), [], [])
    for s in [-1,1]:
        travel = s * lead
        palm = 4.63*max(0,s*swing)
        shoulder = (s*7.62+lateral,-3.1-travel,17.9+rise)
        glove = (s*10.12,-10.93-travel*6.7,4.9+palm)
        elbow = (s*11.63,-5.12-travel*1.77,10.5+rise+palm*.83)
        hip = (s*5.62+lateral,8.2+travel,13.6+rise)
        knee = (s*6.5,6.8+travel*5.05,4.01+max(0,-s*swing)*2.2)
        foot = (s*6.5,15.97+travel*4.38,8.96+max(0,-s*swing)*3)
        pose.limbs.append((shoulder,elbow,glove,hip,knee,foot,54))
        pose.contacts.extend([(knee[0],knee[1],.82),(glove[0],glove[1],1-palm/6.1)])
    return pose


def at(who, tick):
    lead, swing, rise = BEATS[who][tick]
    if who == 11:
        return crawl(lead,swing,rise)
    reach, height, arms, pitch, shift = STYLE[who]
    skip = who == 9
    drift = shift * swing
    twist = -lead * (4.3 if who in (4,5,7,9) else 7.4)
    lift = .0
    if who == 10:
        pitch = (7,16,14,9,1,-3,-5,-6,0)[tick]
        lift = (0,0,0,1.57,4.28,6.64,5.07,2.02,0)[tick]
    elif skip or who == 8:
        lift = max(0,rise-.28)
    shoulder_y = -sin(radians(pitch))*6.9
    neck_y = -sin(radians(pitch))*15-.25
    pose = Step((drift,0,24.45+rise),(pitch,0,twist),
                (drift,neck_y,53+rise-(1-cos(radians(pitch)))*18),[],[])
    for s in [-1,1]:
        foot_y = -s*lead*reach
        toe = max(0,s*swing)
        clearance = toe*height + lift
        roll = toe * (17 if foot_y>0 else -9)
        hand_y = -3.94+s*lead*arms
        hand_z = 16.79 + rise + 3.16*lead**2
        hand_x = 13.61
        if who == 2:
            hand_y, hand_z = 11.3+s*lead*arms, 25.19+rise
        elif who == 4 and s == -1:
            hand_y,hand_x,hand_z = -7.73,8.92,25.2+rise
        elif who in (5,7):
            hand_y,hand_x,hand_z = -10.6+s*lead*arms,6.25,21.7+rise
        elif skip:
            hand_x = 13.22 + abs(lead)*2
            hand_y,hand_z = -3.9 + s*lead*arms,17.12+rise+abs(lead)*4.68
        elif who == 10:
            foot_y = (2,4.1,6.43,8.32,6.24,.38,-6.15,-9.61,-6.42)[tick]
            roll = (0,3,12,20,17,0,-11,-12,-6)[tick]
            hand_y = -4+foot_y*.86
            hand_z = 17.5+rise+abs(foot_y)*.49
        foot = (s*5.57,foot_y,4.13+clearance+.066*abs(roll))
        hip = (s*4.82+drift,0,19.25+rise)
        shoulder = (s*8.43+drift,shoulder_y+s*sin(radians(twist))*8.43,28.65+rise)
        glove = (s*hand_x+drift,hand_y,hand_z)
        elbow = (s*12.77+drift,(shoulder[1]+hand_y)*.5+2.62,
                 (shoulder[2]+hand_z)*.5-1.83)
        pose.limbs.append((shoulder,elbow,glove,hip,None,foot,roll))
        pose.contacts.append((foot[0],foot_y-1.2,max(0,1-clearance/5.2)))
    return pose


# Slot 17 has its own cadence. A sleepwalker takes measured upright steps
# even if the ordinary movement is a crawl, skip, run or two-footed jump.
SLEEP_TICKS = (9,9,9,9,9,5,9,10,10,5,9,10)

def sleep_at(who, tick):
    phase = 2*pi * tick / SLEEP_TICKS[who]
    lead, swing = cos(phase), sin(phase)
    reach = (8.4,9,9.3,5.7,7.8,5.1,8.3,6.2,7,7.3,7.6,6.1)[who]
    rise = .72*swing*swing
    height = 21.4 if who == 11 else 24.45
    shift = .62*swing
    chest = (shift, 0, height+rise)
    pose = Step(chest, (6,0,2*lead), (shift,-2.65,height+27.9+rise), [], [])
    for s in [-1,1]:
        toe = max(0,s*swing)
        shoulder = (s*8.43+shift,.26*s*lead,height+4+rise)
        elbow = (s*10.11+shift,-8.72,height+2.56+rise)
        glove = (s*9.9+shift,-16.6+1.05*s*lead,height+4.05+rise)
        hip = (s*4.82+shift,0,height-5+rise)
        foot = (s*5.57,-s*reach*lead,4.13+3.73*toe)
        pose.limbs.append((shoulder,elbow,glove,hip,None,foot,11*toe))
        pose.contacts.append((foot[0],foot[1]-1.2,1-toe))
    return pose
