"""Harbour, mountain and downtown collectible landmarks. All colours are sRGB."""
from math import pi, sin, cos, tau, sqrt
from render import (bar, cord, disk, egg, wheel, group, cushion, oval,
                    mesh, spin, material, pose, IVORY, MILK, STEEL, CHROME, GOLD, NAVY, WHITE)
RED='EF4630'
TILE='D5342D'
RUST='B63F2B'
WALL='FFE5A3'
TEAL='0D949D'
CLOUD='D9F6FA'
BLUE='268FCC'
LAKE='1DBACD'
SEA='2494BE'
DEEP='27557B'
GLASS='2C9DD2'
WOOD='A65630'
HONEY='FFAC34'
SAND='F1B46F'
SUN='FFDB3A'
MOSS='248566'
LEAF='5EBC51'
GRASS='93D14C'
PINE='087D5D'
PLUM='EF6396'

def top(p,bottom,tip,h,c,n=32):
    def make():
        return spin([(0,0),(bottom*.94,0),(bottom,h*.05),(tip,h),(0,h)],n)
    mesh(('cup',bottom,tip,h,n),make,material(c,.41),pose(p,(0,0,0)))

def base(c=GRASS,r=33,h=2.1):
    disk((0,0,.25),r*.98,h,'BD7543' if c!=LAKE else '1D87BB',g=.41,sy=.92)
    disk((0,0,1.27),r,h,c,g=.38,sy=.92)

def tree(x,y,z=2,s=1,t=PINE,pine=False):
    with group((x,y,z),s=(s,s,s)):
        disk((0,0,4),1.52,8,WOOD)
        if pine:
            top((0,0,4),6.93,.85,11,t,12)
            top((0,0,9.1),5.28,.34,11.45,LEAF,12)
        else:
            first,second=(t,'FFB39C') if t==PLUM else (t,GRASS)
            egg((0,0,10),(7.51,6.41,7.24),first)
            egg((2,-.85,13.16),(5.84,5.74,5.63),second)
            egg((-4,-1.65,11.26),(4.06,4.1,4.38),first)

def palm(x,y,z=2,sz=1):
    with group((x,y,z),s=(sz,)*3):
        cord([(0,0,.5),(-.5,0,8),(1.19,0,18),(5,0,25)],1.84,WOOD)
        for i in range(8):
            with group((5,0,25),(0,0,45*i)):
                egg((6.12,0,1.37),(7.8,3.02,1.48),LEAF if i%2 else PINE,(0,-25 if i%2 else 10,0))
        for s in [-1,1]:egg((4.4+s*2.3,-2.1,23.11),2.71,'C27827')

def wave(x,y,z=2):
    cord([(x-3.74,y,z),(x-1.38,y+.88,z+.2),(x+1.22,y-.35,z),(x+3.4,y+.5,z)],.75,'9CF4FF')

def pennant(x,y,z,h,c=RED):
    bar((x,y,z),(x,y,z+h),.53,IVORY)
    cushion((x+3.8,y,z+h-2.36),(4,.54,2.58),c)
    egg((x,y,z+h+.39),1,GOLD)

def sailboat(x,y,z=2,sz=1):
    with group((x,y,z),s=(sz,)*3):
        egg((0,0,1.7),(10,4,3.24),RED)
        egg((0,0,3.8),(9.58,3.74,1.56),IVORY)
        bar((0,0,3.1),(0,0,18.85),.56,WOOD)
        for i in [-1,1]:
            def make():
                return [(i*.63,-.24,6),(i*.63,-.24,16-i),(i*7.71,-.24,6),
                        (i*.63,.24,6),(i*.63,.24,16-i),(i*7.71,.24,6)],[(0,1,2),(3,5,4),(0,2,5,3),(1,0,3,4),(2,1,4,5)]
            mesh(('sail',i),make,material(IVORY if i>0 else SUN),pose((0,0,0),(0,0,0)),False)

def light(x,y,z,sz=1):
    with group((x,y,z),s=(sz,)*3):
        disk((0,0,2),12.6,4.5,'B77C4E')
        for i in range(5):
            top((0,0,3+i*8.4),10-i,9-i,8.56,IVORY if i%2==0 else RED)
        for n in range(3):
            egg((0,-9+n*1.8,10+n*14),(2.1,1.28,2.96),NAVY)
        disk((0,0,46),9.19,3.28,NAVY)
        wheel((0,0,50),8.04,.76,IVORY)
        disk((0,0,52),5.28,10,SUN,g=.24)
        for j in range(8):
            a=j*tau/8
            bar((8*cos(a),8*sin(a),47),(8*cos(a),8*sin(a),50),.57,IVORY)
            if not j%2:bar((5*cos(a),5*sin(a),47),(5*cos(a),5*sin(a),57),.7,NAVY)
        top((0,0,56),9,1.38,7.38,RED)
        egg((0,0,63.75),1.93,GOLD,g=.23)

def port(variant):
    base(LAKE)
    wave(16,-17,2.38);wave(-17,-19,2.39)
    cushion((0,12.13,3.12),(25.25,10.5,3.15),'CC8547')
    for x in [-19,-8,8,19]:
        disk((x,3.23,5.13),1.54,5.19,IVORY)
    with group((-11,10.64,6.18),(0,0,15)):
        cushion((0,0,2),(8.1,6.17,2.11),DEEP)
        for s in [-1,1]:
            bar((s*5.29,0,3.1),(0,0,32.42),1.57,HONEY)
            bar((s*3.58,-1.03,12),(s*-1.81,-1.03,23),.86,RED)
        cushion((0,0,30.43),(6.31,5.77,5.82),RED)
        cushion((0,-5.35,31.52),(4.51,1.26,2.63),CLOUD)
        bar((-7,.29,32.08),(25,.29,47.02),1.91,HONEY)
        bar((-7,.29,32.08),(2,.29,43.68),1.3,RED)
        bar((2,.29,43.68),(25,.29,47.02),1.19,RED)
        bar((24,0,47),(24,0,25),.57,NAVY)
        cushion((24,0,21),(6,3.04,4.04),TEAL)
        for x in range(21,29,3):bar((x,-3.07,18),(x,-3.09,24),.38,IVORY)
    with group((0,-7.13,3.7),(0,0,10)):
        egg((0,0,3),(25.23,8.96,6.31),[TILE,DEEP,TEAL][variant])
        cushion((0,0,6.68),(22.57,7.31,2.36),IVORY)
        cushion((-9,0,11.67),(7.81,6.44,4.4),MILK)
        cushion((-9,0,13.83),(8.22,6.65,1.22),NAVY)
        cushion((-9,0,16.16),(8.46,6.99,1.08),HONEY)
        disk((-11,0,20),2.49,7.24,RED)
        disk((-11,0,23.56),2.56,1.7,NAVY)
        egg((-13,0,27.41),2.76,IVORY);egg((-16,0,31.24),3.07,MILK)
        for i in range(3):
            cushion((3+i*5.12,0,11.81),(2.32,5.03,3.08),[GOLD,TILE,TEAL][(i+variant)%3])
        for x in [-14,-4,6,16]:disk((x,-7.46,5.38),1.47,1.53,NAVY,(90,0,0))

def pagoda(x,y,z,count,sz=1):
    with group((x,y,z),s=(sz,sz,sz)):
        for i in range(count):
            r=14-i*1.15;h=13*i
            cushion((0,0,h+5),(r-2,r-2,6),RUST)
            cushion((0,0,h+6.5),(r-1.33,r-1.33,2.48),WALL)
            for s in [-1,1]:
                for f in [-1,1]:
                    disk((s*(r-1.44),f*(r-1.44),h+5.83),1.26,11.36,TILE)
            cushion((0,0,h+10.63),(r+1,r+1,1.37),GOLD)
            with group((0,0,h+11.41),(0,0,45)):
                top((0,0,0),1.53*r,4.3,7.5,TEAL,4)
            for s in [-1,1]:
                for f in [-1,1]:
                    egg((s*(r+1),f*(r+1),h+12.32),1.37,GOLD)
        disk((0,0,13*count+7.5),1.15,6.46,GOLD)
        egg((0,0,13*count+11.6),2.26,GOLD,g=.23,m=.36)

def crag(x,y,rad,h,c,cap,baseZ=2):
    with group((x,y,baseZ)):
        top((0,0,0),rad,rad*.74,h*.41,c,10)
        top((0,0,h*.36),rad*.8,rad*.32,h*.48,c,10)
        top((0,0,h*.68),rad*.53,rad*.12,h*.32,cap,10)
        egg((0,0,h-.54),(rad*.23,rad*.23,1.07),cap)
        for s in [-1,1]:
            oval((s*rad*.62,-rad*.44,1.69),(s*rad*.26,-rad*.38,h*.65),rad*.17,cap if cap==LEAF else MOSS)

def peak(code):
    snow=code==250
    base(MOSS if snow else GRASS)
    crag(-9,2,22,57 if snow else 41,'517FA6' if snow else PINE,IVORY if snow else LEAF)
    crag(13,7,17,34 if snow else 31,'689895' if snow else MOSS,IVORY if snow else GRASS)
    for i in [-1,1]:tree(i*17,-12,3,.82,PINE,snow or code==251)
    tree(2,-17,3,.64,PLUM if code==243 else PINE)
    for x,y,z in [(-9,2,29),(12,-3,19)]:
        if not snow and x<0:continue
        egg((x,y-12,z),(13.2,3.12,2.81),CLOUD)
        egg((x-5,y-12,z+2.2),(5.13,3.38,3.3),MILK)
    if code==251:
        # Red mountain railway and its trestles.
        for k in range(-2,3):
            x=k*7
            disk((x,-19,8),.86,14,WOOD)
        bar((-17,-19,15),(17,-19,15),1.27,WOOD)
        for x in [-11,0,11]:
            cushion((x,-19,20),(5.23,3.3,4.68),RED)
            cushion((x,-19,21.06),(5.11,3.45,1.54),IVORY)
            cushion((x,-19,24.01),(5.57,3.65,1.24),NAVY)

def institution(prison):
    base(GRASS)
    col=DEEP if prison else TEAL
    cushion((0,0,11),(23.88,14.86,10.52),WALL,curve=6)
    cushion((0,0,20.46),(24.31,15.56,2.1),col,curve=5)
    for fl in (7,15):
        for s in [-1,1]:
            for x in (-19,-12,12,19):
                cushion((x,s*14.8,fl),(2.55,.8,2.99),GLASS)
                bar((x,s*15.68,fl-3.04),(x,s*15.68,fl+3.04),.42,IVORY)
            for y in [-8.5,0,8.5]:
                cushion((s*23.72,y,fl),(1.11,3.05,2.99),GLASS)
    cushion((0,0,20),(10.14,16.72,19.58),IVORY,curve=5)
    cushion((0,0,40.77),(10.98,17.17,1.96),col)
    for s in [-1,1]:
        cushion((0,s*16.56,9),(6.24,1,6.89),GLASS)
        cushion((0,s*20.33,15.41),(9.43,4.7,1.45),RED if not prison else DEEP)
        bar((0,s*17.55,2.86),(0,s*17.55,15),.73,IVORY)
        for x in [-7,7]:disk((x,s*23,8.12),.82,12.31,MILK)
        disk((0,s*17.01,28.18),8.54,2.06,col if prison else IVORY,(90,0,0))
        if prison:
            for x in (-4,0,4):bar((x,s*18.1,23.4),(x,s*18.1,33.04),1,CHROME)
            disk((s*16.83,6,30.12),5.49,21,STEEL)
            disk((s*16.83,6,41.68),7.31,5.15,BLUE)
            top((s*16.83,6,44),8.47,.93,5.49,DEEP,12)
            pennant(s*16.83,6,48,7,GOLD)
        else:
            cushion((0,s*18.4,28.18),(2.47,1.03,7.51),RED)
            cushion((0,s*18.4,28.18),(7.51,1.05,2.41),RED)
        egg((s*21,-16.37,4.22),(4.11,4.22,3.27),LEAF)
    if not prison:
        disk((0,0,43.2),9.39,1.72,IVORY)
        cushion((0,0,44.16),(2.24,7.1,.86),TILE)
        cushion((0,0,44.16),(7.1,2.21,.83),TILE)

def landmark(resource):
    if resource in (144,224,242):institution(resource!=144)
    elif resource in (243,250,251):peak(resource)
    elif resource in (246,255,256):port([246,255,256].index(resource))
    elif resource in (244,252):
        base('F6C278')
        palm(9,6,2,1.17)
        palm(17,-3,2,.72)
        bar((-11,-6,1),(-11,-6,21),.96,WOOD)
        for i in range(8):
            with group((-11,-6,17),(0,0,i*45)):
                egg((6.05,0,.19),(7.87,4.4,1.86),RED if i%2 else IVORY,(0,20,0))
        egg((-11,-6,20.53),1.58,GOLD)
        wheel((1,-13,4.09),5.16,1.73,RED)
        if resource==252:
            with group((5,9,1.6),(0,-19,0)):
                egg((0,0,15.82),(4.12,1.37,16.24),BLUE)
                bar((0,-1.3,3.62),(0,-1.3,28.25),.65,IVORY)
        else:
            egg((-7,4,3.67),(13.96,6.67,2.58),MILK)
    elif resource==245:
        base('D58850')
        for x,y,r,h in [(-15,1,12,29),(2,7,12,49),(15,-6,9,22),(-4,-14,7,15)]:
            top((x,y,2.05),r,r*.48,h*.72,SAND,12)
            egg((x-r*.04,y,h*.69),(r*1.04,r*.94,r*.89),'AF592F')
            egg((x-r*.07,y,h*.8),(r,r*.94,r*.62),'E99646')
            egg((x-r*.06,y+.32,h*.85),(r*.81,r*.83,r*.61),WALL)
    elif resource==247:
        base(LAKE)
        for x in range(-20,21,10):
            with group((x,x*x*.013,2),(0,0,x*.88)):
                cushion((0,0,14),(5.2,5.98,14),'7A9AB3',curve=4.8)
                cushion((0,0,28.5),(5.54,6.86,1.59),IVORY)
                if abs(x)<20:
                    cushion((0,-7.32,12.13),(3.46,2.32,14.69),'5DDBFF',(-12,0,0))
                    egg((0,-10.71,1.52),(6,4.9,3.33),MILK)
                else:tree(0,0,28.31,.67,PINE,True)
        for x in [-13,4,11]: wave(x,-19,2.61)
    elif resource in (248,259):
        base(LAKE)
        egg((-2,4,4.87),(24.6,15.47,6.8),SAND)
        if resource==248:
            egg((-4,4,12),(19.6,14.61,13.61),PINE)
            egg((19,3,12.67),(9.83,9.9,9.29),LEAF)
            for x,y,z in [(-4,4,25),(-17,3,21.3),(5,-3,21.81),(1,10,23.7)]:
                disk((x,y,z),5.56,1.72,GRASS)
            for s in [-1,1]:
                egg((24,3+s*6.94,15),1.48,NAVY)
                egg((0,s*15.5,4.53),(7.81,7.88,2.62),LEAF)
        else:
            top((0,4,7.26),14.91,9.25,11.88,PINE,12)
            disk((0,4,19.1),9.64,2.54,GRASS)
            institutionColor='F7C985'
            for i in [-1,1]:
                cushion((i*5,4,23.33),(4.06,6.31,4.38),institutionColor)
                cushion((i*5,4,28.12),(4.46,6.81,1.45),RUST)
                for j in [-1,1]:cushion((i*5+j*1.44,-2.32,23.8),(.92,.98,1.91),DEEP)
            disk((0,7.89,30.84),3.47,10.45,IVORY)
            top((0,7.89,36.04),4.72,.77,4.59,DEEP)
            tree(-16,2,7,.88)
        wave(13,-16,2.5);wave(-9,-18,2.5)
    elif resource in (249,257,258):
        base(LAKE if resource==257 else GRASS)
        if resource==257:
            egg((1,5,2.71),(18,13,2.47),LEAF)
            pagoda(1,4,4.77,2,.8);sailboat(-12,-14,2.39,.71)
            wave(11,-17,2.51);tree(21,7,2,.74)
        elif resource==249:
            crag(-1,2,21,15,MOSS,LEAF)
            # Carved golden mountain keeper, in a lotus seat.
            egg((0,0,16.63),(16.32,12.81,5.42),RUST)
            egg((0,0,18.68),(15.13,12.04,4.71),GOLD)
            egg((0,0,28.16),(10.54,9.5,13.22),'DEA034')
            egg((0,-1.17,43.98),(9.03,8.92,10.48),'FFD378')
            egg((0,0,50.3),(9.28,9.16,7.24),DEEP)
            egg((0,0,57.41),3.77,DEEP)
            for s in [-1,1]:
                oval((s*8.86,-2,33),(s*3.51,-10.27,29),3.69,GOLD)
                oval((s*2.46,-9.7,44.16),(s*4.43,-9.07,44.24),.53,WOOD)
                tree(s*18,6,3,.78,PINE,True)
        else:
            pagoda(0,3,2.41,4,.97)
            for s in [-1,1]:
                tree(s*19,3,2.45,.98,PINE,True)
                tree(s*12.6,-14,2.28,.67,PLUM)
    elif resource==253:
        base(LAKE)
        egg((0,0,3.3),(22.31,18.53,4.51),LEAF)
        light(-3,4,6.5,.93)
        tree(12,-7,5,.82)
        wave(-13,-16,2.5)
    elif resource==254:
        # Offshore buoy, small enough to leave the water and coast unobstructed.
        sailboat(0,0,-.91,1.29)
        for x in [-8,5]:wave(x,-6.6,.5)
    else: raise ValueError(resource)

def company(resource):
    """Institution colours and silhouettes, independent of any real logos."""
    i=resource-134
    main=[TEAL,PLUM,HONEY,TEAL,BLUE,RED,'1372B7',TILE,'F2AB39',RED][i]
    lights=[GLASS,'535AA7',DEEP,GLASS,'2F64B3',TEAL,GLASS,NAVY,TEAL,TEAL][i]
    floors=[6,4,5,6,7,4,5,4,3,5][i]
    h=12+7.8*floors
    cushion((0,0,1.12),(38,38,1.44),WOOD,curve=6)
    cushion((0,0,2.94),(37.2,37.2,1.2),WALL,curve=6)
    for x in [-28,28]:
        cushion((x,3,4.06),(7.7,28.43,1.18),GRASS)
        for y in [-18,4.8,23.84]:tree(x,y,5.24,.7 if y<5 else .87,PINE)
    cushion((0,0,10),(25,23,6.82),MILK,curve=5)
    cushion((0,0,16.1),(25.49,23.5,1.94),main)
    for j in range(floors):
        r=21.2-(max(0,j-floors+3)*2.6 if i in (0,1,3,4,6) else 0)
        z=19+j*7.8
        if i in (1,3,5,7):
            disk((0,1.14,z),r,7.07,lights,g=.26,sy=.92)
            disk((0,1.12,z+3.32),r+.46,2.22,IVORY,sy=.92)
        else:
            cushion((0,1,z),(r,18.14,4.13),lights,curve=5.3,g=.26)
            cushion((0,1,z+3.41),(r+.46,18.64,1.1),MILK,curve=5.3)
        for s in [-1,1]:
            for X in (-12,0,12):
                xx=-(sqrt(max(0,r*r-X*X))*.92) if i in (1,3,5,7) else -17.74
                bar((X,s*xx+1,z-3.51),(X,s*xx+1,z+3.52),.88,WALL)
    topH=h+5
    if i in (1,3,5,7):disk((0,1,topH),r+.32,4.11,main,sy=.94)
    else:cushion((0,1,topH),(r+.72,19,2.32),main,curve=5)
    # Glass doors and gilt awning.
    for s in [-1,1]:
        cushion((s*4.59,-23.17,9.17),(4.3,1.05,5.71),lights)
        cushion((s*15.23,-22.59,10.05),(4.2,.86,3.81),lights)
        bar((s*10,-26,4),(s*10,-26,15),.98,main)
    cushion((0,-26,15.42),(11.81,6.47,1.31),main)
    for j in range(3):cushion((0,-25-j*3.09,4.27-j*.71),(9.71,3.65,1.05),IVORY)
    with group((0,1,topH+2.21)):
        if i==8: # bank
            for s in [-1,1]:
                for x in [-17,-10,10,17]:
                    disk((x,20*s,-11.46),1.5,21.43,IVORY)
            top((0,0,-.7),23.86,2.89,9.98,GOLD,8)
            disk((0,-16,4.84),9.56,2.54,GOLD,(80,0,0))
            wheel((0,-17,4.84),7.92,.78,IVORY,(80,0,0))
            cushion((0,-18,4.84),(2.66,.84,2.77),WALL)
        elif i==5: # department store
            for s in [-1,1]:
                cushion((s*8.43,-1,7.17),(7.31,8.83,7.12),PLUM if s>0 else GOLD)
                wheel((s*8.43,-1,14.17),4.82,1.36,IVORY,(90,0,0))
        elif i==6:
            egg((0,0,8.14),(3.78,21.04,3.87),MILK)
            egg((0,-1.75,9.68),(21.93,5.81,1.74),IVORY)
            egg((0,15.46,13.16),(1.86,5.75,8.5),TILE,(-17,0,0))
            egg((0,-15.71,9.83),(3.17,2.85,2.18),DEEP)
            for s in [-1,1]:egg((s*10.64,-4,7),(2.22,4.1,2.18),GOLD)
        elif i==9:
            for s in [-1,1]:
                disk((s*10,1,8),5.23,15.2,IVORY)
                disk((s*10,1,13.53),5.24,4.86,TILE)
                egg((s*10,1,18.86),3.44,CLOUD)
                egg((s*10+3,1,24.16),4.49,MILK)
            egg((0,-10,8.14),(5.51,4.28,6.41),GOLD)
            top((0,-10,8.14),5.51,.35,11.2,GOLD)
        elif i==7:
            cushion((0,0,4),(16.42,8.37,4.05),GOLD)
            cushion((0,.6,9.46),(9.95,7.51,5.07),RED)
            cushion((0,.59,9.71),(8.52,7.68,3.21),CLOUD)
            for x in [-10,10]:
                for s in [-1,1]:
                    disk((x,s*7,3.21),4.04,3.8,NAVY,(90,0,0))
                    disk((x,s*8.71,3.21),1.98,1.4,CHROME,(90,0,0))
        elif i==2:
            disk((0,0,12.16),2.26,26.48,HONEY)
            bar((-13,0,24),(24,0,24),1.82,RED)
            bar((0,0,31),(24,0,24),.89,GOLD)
            bar((0,0,31),(-13,0,24),.89,GOLD)
            bar((21,0,24),(21,0,9),.63,NAVY)
            cushion((21,0,5),(3.62,3.72,4.11),HONEY)
        else:
            disk((0,0,1),10,3.38,IVORY)
            egg((0,0,6.72),(9.46,9.46,9.88),GOLD if i==1 else CYAN)
            wheel((0,0,7.16),10.96,.86,IVORY,(37,20,0))
            bar((0,0,13),(0,0,21),.79,main)
            egg((0,0,21),1.95,GOLD)
CYAN='32D9EC'
