"""Bake the original Harbour figurines for the HTML canvas. Blender 5.1 bpy.

    python -m pip install bpy==5.1.2
    python tools/coast/render.py --what gallery
    python tools/coast/render.py --what portraits heads feet car bike

Units are board pixels before perspective. Poses and lights are generated here,
so the game needs neither Blender nor a 3D graphics context.
"""
import argparse, math, os, sys, time, json
from math import sin, cos, pi, sqrt, radians, tau
from pathlib import Path
from contextlib import contextmanager
import bpy
from mathutils import Matrix, Vector, Euler
import steps

BASE = Path(__file__).resolve().parents[2]
OUT = BASE / 'src/ui/coast/figures'
TEMP = BASE / '.cache/figurines'
for path in (OUT, TEMP):
    path.mkdir(exist_ok=True, parents=True)

parser = argparse.ArgumentParser()
parser.add_argument('--what', nargs='+', default=['gallery'])
parser.add_argument('--ids', type=int, nargs='+', default=list(range(12)))
parser.add_argument('--samples', type=int, default=14)
device=parser.add_mutually_exclusive_group()
device.add_argument('--cpu', action='store_true')
device.add_argument('--gpu', help='Require a Cycles GPU matching this name, e.g. A1000')
args = parser.parse_args()

# A high chroma band paired with a darker enamel and a warm accent for each club.
# skin, blush, hair, highlight, colour, deep colour, trim, costume
CAST = [
 ('E89E67','DA6655','553025','9A4B25','CB6C22','794124','FFC342','rancher'),
 ('FFBD86','FF8358','533635','573537','FFFCDF','28466B','FFB92E','merchant'),
 ('FFD2A4','FE8676','37254C','594470','49376D','202038','F6B844','ninja'),
 ('FFCEA3','FF7A73','5D2150','852959','C939AA','6E246F','FFE065','heiress'),
 ('B76A41','C74943','E7D9BC','652E24','F6B629','974319','FFE98B','elder'),
 ('FFDBC0','FF8C82','D37331','FCAD46','FF93A8','E33668','FFEFC7','princess'),
 ('FFD19B','F58165','682C1F','9A4721','35CA70','137560','FFE332','swordsman'),
 ('FFCA92','F27A56','EDAE32','BA522E','FFDB47','EA7738','FFFFE4','candy'),
 ('EAA472','F26C51','8C3821','76254B','FF842A','B3331E','FFEEAB','explorer'),
 ('FFD09E','FF7766','5D2A27','90381F','F13234','B51A35','FFCC38','ribbon'),
 ('FEBC81','E9644A','50292D','823920','265BF5','22359A','FFDC38','racer'),
 ('FFCEA0','FF7D67','864630','426099','14C4BA','146597','FFE95D','infant'),
]
IVORY='FFF6D7'
MILK='FFFCF3'
WHITE='FFFFFF'
DARK='2F1C2B'
INK='22182B'
STEEL='A6CCDE'
NAVY='2C3861'
GOLD='FFB824'
LEAF='49C35C'

def person(idx):
    global skin, blush, hair, shine, color, deep, trim, role
    skin, blush, hair, shine, color, deep, trim, role = CAST[idx]

def srgb(c):
    def lin(v):
        x=int(v,16)/255
        return x/12.92 if x <= .04045 else ((x+.055)/1.055)**2.4
    return tuple(lin(c[i:i+2]) for i in (0,2,4)) + (1,)

def material(c, gloss=.37, metal=0):
    key=(c,gloss,metal)
    if key in mats: return mats[key]
    m=bpy.data.materials.new(name=c)
    m.use_nodes=True
    n=m.node_tree.nodes.get('Principled BSDF')
    n.inputs['Base Color'].default_value=srgb(c)
    n.inputs['Roughness'].default_value=gloss
    n.inputs['Metallic'].default_value=metal
    n.inputs['Specular IOR Level'].default_value=.24 if gloss>.33 else .46
    if c==WHITE:
        n.inputs['Emission Color'].default_value=srgb(c)
        n.inputs['Emission Strength'].default_value=.42
    mats[key]=m
    return m

mat=Matrix.Identity(4)
tr=Matrix.Translation
def rot(a): return Euler(tuple(map(radians,a)),'XYZ').to_matrix().to_4x4()
def scale(v): return Matrix.Diagonal((*v,1.0))
def pose(p,r):
    return mat @ tr(p) @ (r if isinstance(r,Matrix) else rot(r))

@contextmanager
def group(p=(0,0,0),r=(0,0,0),s=(1,1,1)):
    global mat
    save=mat
    mat=pose(p,r) @ scale(s)
    try: yield
    finally: mat=save

# Optional assembly passes for construction. 0 = pad, 1 = walls, 2 = roof.
render_part=None
model_part=0
def part(n):
    global model_part
    model_part=n

def mesh(key, build, m, trans, smooth=True):
    if render_part is not None and model_part!=render_part: return
    k=(key,m)
    if k not in meshes:
        v,f=build()
        data=bpy.data.meshes.new(key[0])
        data.from_pydata(v,[],f)
        data.update()
        if smooth: data.polygons.foreach_set('use_smooth',[True]*len(f))
        data.materials.append(m)
        meshes[k]=data
    ob=bpy.data.objects.new(key[0],meshes[k])
    collection.objects.link(ob)
    ob.matrix_world=trans
    return ob

# Revolution profiles run from south to north. Parametric rings are also used
# for tyres, hat piping and the broad rolled edges of the lacquered car.
def spin(profile,n=32,loop=False):
    v=[]; f=[]; rows=[]
    for rr,z in profile:
        row=[]
        if abs(rr)<1e-6:
            row=[len(v)]*n
            v.append((0,0,z))
        else:
            for j in range(n):
                a=tau*j/n
                row.append(len(v))
                v.append((rr*cos(a),rr*sin(a),z))
        rows.append(row)
    if loop: rows.append(rows[0])
    for aa,bb in zip(rows,rows[1:]):
        for j in range(n):
            k=(j+1)%n
            q=tuple(dict.fromkeys((aa[j],aa[k],bb[k],bb[j])))
            if len(q)>2:f.append(q)
    return v,f

def egg(p,rad,c,r=(0,0,0),g=.39,m=0,n=24):
    if isinstance(rad,(int,float)):rad=(rad,rad,rad)
    def build():
        a=[j*pi/(n//2) for j in range(n//2+1)]
        return spin([(sin(t),-cos(t)) for t in a],n)
    return mesh(('pearl',n),build,material(c,g,m),pose(p,r)@scale(rad))

def wheel(p,rad,hole,c,r=(0,0,0),g=.31,m=0,sy=1):
    def build():
        return spin([(rad+hole*cos(t*tau/12),hole*sin(t*tau/12)) for t in range(12)],40,True)
    return mesh(('ring',rad,hole),build,material(c,g,m),pose(p,r)@scale((1,sy,1)))

def disk(p,rad,h,c,r=(0,0,0),g=.35,m=0,sy=1):
    bevel=min(rad*.35,h*.25,.75)
    def build():
        z=h*.5; b=bevel
        return spin([(0,-z),(rad-b,-z),(rad-.23*b,-z+.23*b),(rad,-z+b),(rad,z-b),
                     (rad-.23*b,z-.23*b),(rad-b,z),(0,z)],36)
    return mesh(('disk',rad,h),build,material(c,g,m),pose(p,r)@scale((1,sy,1)))

def bar(a,b,rr,c,g=.38,m=0):
    axis=Vector(b)-Vector(a)
    disk((Vector(a)+Vector(b))/2,rr,axis.length+.03,c,axis.to_track_quat('Z','Y').to_matrix().to_4x4(),g,m)

def oval(a,b,rr,c,g=.38):
    axis=Vector(b)-Vector(a)
    egg((Vector(a)+Vector(b))/2,(rr,rr,axis.length*.5+rr*.42),c,axis.to_track_quat('Z','Y').to_matrix().to_4x4(),g)

def cord(points,rr,c,g=.38,m=0):
    # Round-ended strokes. Catmull-Rom interpolation keeps the corners of the smiles soft.
    def build():
        v=[]; f=[]; path=list(map(Vector,points)); path=[path[0],*path,path[-1]]
        rings=[]
        for a,b,d,e in zip(path,path[1:],path[2:],path[3:]):
            for i in range(4):
                t=i/4
                rings.append(.5*((2*b)+(d-a)*t+(2*a-5*b+4*d-e)*t*t+(-a+3*b-3*d+e)*t*t*t))
        rings.append(path[-1])
        n=10; normal=None
        for i,p in enumerate(rings):
            tangent=(rings[min(i+1,len(rings)-1)]-rings[max(i-1,0)]).normalized()
            if normal is None: normal=tangent.orthogonal()
            perp=tangent.cross(normal).normalized()
            normal=perp.cross(tangent).normalized()
            for j in range(n):
                a=tau*j/n
                v.append(tuple(p+rr*(cos(a)*normal+sin(a)*perp)))
                if i>0:
                    k=i*n+j; h=i*n+(j+1)%n
                    f.append((k-n,h-n,h,k))
        return v,f
    mesh(('spline',tuple(map(tuple,points)),rr),build,material(c,g,m),mat)
    for p in [points[0],points[-1]]:
        egg(p,rr,c,g=g,m=m,n=12)

def reset():
    global scene, mats, meshes, collection, camera, mat
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mat=Matrix.Identity(4); mats={}; meshes={}
    scene=bpy.context.scene; collection=scene.collection
    scene.render.engine='CYCLES'
    if not args.cpu:
        pref=bpy.context.preferences.addons['cycles'].preferences
        for mode in ['OPTIX','CUDA']:
            try:
                pref.compute_device_type=mode
                pref.refresh_devices()
                for d in pref.devices:
                    d.use=d.type==mode and (not args.gpu or args.gpu.lower() in d.name.lower())
                if any(d.use for d in pref.devices):
                    scene.cycles.device='GPU'
                    scene.cycles.denoising_use_gpu=True
                    print('CYCLES',mode,[d.name for d in pref.devices if d.use],'GPU denoise',scene.cycles.denoising_use_gpu,flush=True)
                    break
            except (TypeError,RuntimeError): pass
    if args.gpu and scene.cycles.device!='GPU':
        raise RuntimeError('Cycles could not select '+args.gpu)
    scene.render.threads_mode='FIXED'
    scene.render.threads=12
    scene.cycles.samples=args.samples
    scene.cycles.use_denoising=True
    scene.cycles.max_bounces=3
    scene.cycles.diffuse_bounces=2
    scene.cycles.glossy_bounces=2
    scene.cycles.sample_clamp_indirect=3.0
    scene.render.film_transparent=True
    scene.render.resolution_percentage=100
    scene.view_settings.view_transform='Standard'
    scene.view_settings.exposure=-.22
    scene.world=bpy.data.worlds.new('soft daylight')
    scene.world.use_nodes=True
    bg=scene.world.node_tree.nodes.get('Background')
    bg.inputs[0].default_value=(.75,.81,1,1)
    bg.inputs[1].default_value=.60
    for pos,energy,col,angle in [((-.56,.74,.94),2.14,(1,.91,.78),.49),
                                ((.55,-.33,.86),1.1,(1,.94,.94),.80),
                                ((.25,.83,-.25),2.95,(1,.87,.70),.43)]:
        light=bpy.data.lights.new('studio','SUN')
        light.energy=energy;light.color=col;light.angle=angle
        ob=bpy.data.objects.new('light',light);collection.objects.link(ob)
        ob.rotation_euler=(-Vector(pos)).to_track_quat('-Z','Y').to_euler()
    camera=bpy.data.cameras.new('ortho')
    camera.type='ORTHO';camera.clip_end=1600
    cam=bpy.data.objects.new('lens',camera);collection.objects.link(cam)
    cam.location=(0,0,600)
    scene.camera=cam

def sheet(cols,rows,cell,pixels):
    global columns, rows_n, cellsize
    reset()
    columns,rows_n,cellsize=cols,rows,cell
    scene.render.resolution_x=cols*pixels
    scene.render.resolution_y=rows*pixels
    camera.ortho_scale=max(cols,rows)*cell

def tile(index,yaw=0,pitch=20,off=0):
    x=(index%columns-(columns-1)*.5)*cellsize
    y=(.5*(rows_n-1)-index//columns)*cellsize+off
    return group((x,y,0),(pitch-90,0,0)) if yaw==0 else oriented(x,y,yaw,pitch)

@contextmanager
def oriented(x,y,yaw,pitch):
    with group((x,y,0),(pitch-90,0,0)), group(r=(0,0,yaw)):
        yield

def render(name,test=False):
    file=(TEMP if test else OUT)/(name+('.png' if test else '.webp'))
    scene.render.image_settings.file_format='PNG' if test else 'WEBP'
    scene.render.image_settings.color_mode='RGBA'
    scene.render.image_settings.quality=96
    scene.render.filepath=str(file)
    started=time.time()
    print('BEGIN',name,len(collection.objects),flush=True)
    bpy.ops.render.render(write_still=True)
    print('DONE',name,round(time.time()-started,2),file.stat().st_size,flush=True)

def flower(p,c,r=(78,0,0),size=1):
    with group(p,r,(size,)*3):
        for k in range(6):
            with group(r=(0,0,k*60)):
                egg((0,2.46,0),(1.86,2.67,1.06),c,g=.31)
        egg((0,0,1),(2.26,2.26,1.42),GOLD,g=.24,m=.14)

def wings(p,cc=IVORY):
    with group(p):
        for s in (-1,1):
            for j in range(3):
                egg((s*(4.6-j*.81),.65,-j*1.22+1.35),(3.9-j*.65,.87,.94),cc,(0,-s*18,-s*7))
        disk((0,-.28,0),3.07,1.1,GOLD,(90,0,0),.26,.25)
        egg((0,-1.05,0),(1.83,.62,1.83),cc,g=.26)

def catEar(side,c,inner):
    with group((side*13.89,-2.53,20.12),(0,side*22,0)):
        def cone():
            return spin([(0,-6),(6.6,-5.5),(7,-4),(5.6,-.1),(1.99,7.46),(.92,8.49),(0,8.78)],28)
        mesh(('ear',),cone,material(c),mat@scale((1,.63,1)))
        egg((0,-2.98,1.86),(3.83,1.16,5.91),inner,(-17,0,0))

def cap(brim,band,button=True):
    egg((0,1.65,11),(20.4,19.48,12.25),color,g=.34,n=40)
    wheel((0,1.45,9.4),19.63,.97,band,sy=.95)
    if button:
        egg((0,1.8,23.12),(2.27,2.22,1.07),trim,g=.27)
    if brim:
        egg((0,-14.3,10.72),(16.53,7.85,1.6),brim,(7,0,0),g=.30,n=36)
        egg((0,-14.11,11.42),(16.52,7.71,1.49),color,(7,0,0),g=.36,n=36)

def bow(p,c,r=(0,0,0),size=1):
    with group(p,r,(size,)*3):
        for s in (-1,1):
            egg((s*3.39,0,.49),(4.24,2.21,3.47),c,(0,-s*17,0))
            egg((s*2.9,-1.74,.51),(2.2,.76,.76),deep,(0,-s*17,0))
        egg((0,-1,0),(2,2.2,2.42),c)
        egg((0,-2.82,0),1.03,GOLD,g=.26,m=.35)

def infant_head(blink):
    # Slightly fuller cheeks below the equator, one continuous surface.
    def skull():
        profile=[]
        for j in range(41):
            t=j*pi/40
            profile.append((19.54*sin(t)*(1+.045*cos(t)),-20.66*cos(t)))
        return spin(profile,64)
    mesh(('skull',),skull,material(skin,.52),pose((0,-1.16,1.16),(0,0,0)))
    for s in [-1,1]:
        egg((s*18.22,-1.42,-4.2),(3.39,2.54,3.91),skin)
        egg((s*19.47,-3.25,-4.22),(1.6,.91,2.15),'EC936F',(0,0,27*s))
        with group((s*7.56,-17.23,-3.46),(0,0,s*24)):
            if blink:
                cord([(-2.85,-1.27,.21),(0,-1.53,-.46),(2.85,-1.27,.21)],.63,DARK)
            else:
                egg((0,-.66,0),(4.02,1.33,4.42),'FFFDF3',n=32)
                egg((-.34*s,-1.51,.27),(3.31,1.26,4.02),'553625',g=.29,n=32)
                egg((-.32*s,-2.04,-.56),(2.82,.96,3.14),'328891',g=.28)
                egg((-.36*s,-2.63,.51),(2.22,.72,2.75),'24223C',g=.26)
                egg((-1,-3.29,1.48),(.98,.39,1.12),WHITE)
                egg((.77,-3.07,-1.23),.49,WHITE)
            cord([(-2*s,-1.66,5.94),(.12,-1.65,6.47),(1.94*s,-1.23,6.02)],.49,'A25632')
        with group((s*12.16,-13.71,-8.48),(-19,0,42*s)):
            egg((0,0,0),(3.14,.72,1.84),'FF947E')
            for j in [-.83,.29]:egg((j,-.71,0),(.19,.1,.68),'FFD6BE',(0,21,0))
    egg((0,-19.58,-6.33),(1.61,1.31,1.28),'FFB086')
    with group((0,-17.86,-10.25),(-24,0,0)):
        for s in [-1,1]:egg((s*2,0,.44),(3.53,1.43,3.4),'FFF9E5')
        egg((0,-1.22,.14),(3.73,1.85,3.22),color,g=.24)
        wheel((0,-2.47,-2.53),2.64,.81,trim,(89,0,0))
        egg((0,-2.98,.22),1.46,'FFF7D7')
    # A swept lock gives the bare crown a readable silhouette in back view.
    for k in [0,1]:
        cord([(-3.8+k*2,-5.8,19.18),(-5+k*1.87,-6,22.5),(-2.7+k*1.6,-6,24.53),
              (1+k,-5.7,24.12),(3.8+k,-4.6,21.07)],.97 if not k else .67,'8D4D28' if not k else 'B36932')

def hairpiece(idx):
    if role=='rancher':
        with group((0,.5,.6),(2,-5,0)):
            egg((0,0,9.12),(26.53,23.77,2.01),'7B3B21',n=40)
            egg((0,0,9.9),(26.24,23.5,1.84),'C0783B',n=40)
            for s in [-1,1]:egg((s*21,0,11.54),(6.01,13.23,2.22),'B66B30',(0,-s*25,0))
            cushion((0,1,15.28),(18.9,17.96,8.45),'AB592C',curve=2.96)
            wheel((0,1,13.24),19.12,1.97,'5B2E21',sy=.95)
            with group((0,-18.54,13.62),(72,0,0)):
                disk((0,0,0),3.43,1.31,GOLD,m=.38)
                egg((0,0,1),(1.92,2.29,.94),'239D9D',g=.21)
    elif role=='merchant':
        for s in (-1,1):
            egg((s*17.8,3,1.42),(5.06,14.83,16.33),IVORY,(0,-s*7,0))
            egg((s*13.86,10.76,-4.1),(7.45,10.74,14.4),'F2E5CC')
            cord([(19*s,-8,10),(20*s,-7,-1),(22*s,-3,-10)],.87,GOLD)
        egg((0,1,13),(21.56,20.44,10.87),MILK,n=40)
        for i in (-1,1):
            wheel((0,.91,12.7+i*1.88),20.59,2.14,IVORY if i==1 else 'F9E9CF',(0,i*9,0),sy=.955)
        wheel((0,1,9),20.31,1.49,'523326',sy=.959)
        egg((0,-19.57,12.6),(3.76,1.81,4.16),GOLD,m=.44)
        egg((0,-20.91,12.6),(2.41,1.61,2.94),'408CAF',g=.19)
    elif role=='ninja':
        egg((0,3.56,5.9),(21.15,19.3,17.18),color,n=40)
        for s in [-1,1]:
            egg((s*16,0,1),(5.21,11.62,12.54),color)
        egg((0,-2,-10.74),(18.5,16.86,9.37),deep,n=40)
        egg((0,-16.46,-10.94),(13.67,3.97,5.78),color)
        wheel((0,1.55,10.32),19.21,2.68,deep,sy=.97)
        with group((0,-17.76,10.31),(14,0,0)):
            cushion((0,0,0),(11.63,1.86,4.46),'B8CED2',curve=4,m=.49)
            for s in [-1,1]:egg((s*9,-1.76,0),.9,GOLD)
            cushion((0,-1.84,0),(2.04,.58,2.04),deep,(0,45,0))
        for s in [-1,1]:
            egg((s*3.71,18.96,13+s*3.95),(3,7.83,3.09),'E34248',(s*23,0,-s*25))
    elif role=='heiress':
        egg((0,6,14),(17.68,14.61,8.67),hair)
        egg((-2,8,19.51),(11.3,10.19,7.9),'45213A')
        wheel((-2,8,18.6),10.88,.94,GOLD,sy=.93)
        for i in range(5):
            a=i*.43-1.01
            egg((13*sin(a)-1,5-10.86*cos(a),19.99),1.52,IVORY,g=.22)
        bar((3,3,17),(18,0,23),.77,GOLD)
        flower((15,-1,21),'F14764',(66,1,42),1.22)
        for s in [-1,1]:
            egg((s*18.25,-3.11,-9.06),(1.78,1.6,2.69),IVORY,g=.24)
    elif role=='elder':
        with group((0,0,1.32),(1,-3,0)):
            shape=[(0,7),(27.96,7),(28.56,8),(26.03,10.83),(7.66,22.87),(3.28,24.32),(0,24.74)]
            mesh(('straw',),lambda:spin(shape,64),material('EBA541',.62),mat)
            for rad in (10,15.6,21.4,26.15,28.21):
                wheel((0,0,8.22+(28.21-rad)*.678),rad,.45,'AD612D' if rad>26 else 'F9C961')
            for i in range(16):
                a=i*pi/8
                bar((5*cos(a),5*sin(a),24.11),(27.52*cos(a),27.52*sin(a),9.38),.35,'D08A36')
            egg((0,0,24.4),(3.44,3.44,1.4),'914524')
    elif role=='princess':
        for s in [-1,1]:
            for i in range(3):
                egg((s*(16.81+i*1.58),3.71,-2-i*5.13),(5.8,6.72,6.59),hair,(0,-s*14,0))
                egg((s*(18+i*1.46),-.33,-2.73-i*5.12),(3.85,3.15,4.5),'FCB758')
        with group((0,-2.04,14.6),(5,-5,0)):
            disk((0,0,3.1),11.83,6.87,'F9A921',m=.36)
            wheel((0,0,1.05),11.72,1.26,GOLD)
            for i in range(7):
                a=i*tau/7
                with group((0,0,0),(0,0,i*360/7)):
                    cushion((0,-10.06,6.21),(4.23,1.84,4.23),GOLD,(0,45,0),2.32,m=.34)
                    egg((0,-10.05,11.36),1.52,IVORY)
                    egg((0,-11.95,5.76),(1.84,.91,2.17),'E63265' if i%2==0 else '1BACC7',g=.22)
    elif role=='swordsman':
        wheel((0,1.2,9.62),18.99,2.33,color,sy=.93)
        egg((0,-19.08,9.54),(4,1.31,2.88),trim)
        egg((0,4,16.03),(7,7,6.7),deep)
        wheel((0,4,18.5),6.88,1.42,trim)
        egg((0,9.34,21.37),(7.72,10.69,5.72),hair,(7,0,0))
        for s in [-1,1]:
            oval((s*4,4,20),(s*4,12,24),1.22,shine)
        bar((-9,5,18),(10,5,18),.76,GOLD)
    elif role=='candy':
        for s in [-1,1]:
            for i in range(3):
                egg((s*(17.41+3*i),5.2-1.6*i,11.3-4.45*i),(6.55-i*.67,6.31-i*.78,6.6),hair,(11,s*24,0))
            wheel((s*23,0,-4),4.29,2.09,hair,(84,0,0))
            bow((s*16,-5,11.49),'54CBDF',(8,-s*24,s*25),.91)
    elif role=='explorer':
        wheel((0,1.29,9.11),19.77,2.25,'FFD472',sy=.96)
        for s in [-1,1]:
            for k in range(3):
                egg((s*(16.5+k*1.53),4.69-k*1.37,-7.3-4.12*k),5.26-.46*k,hair)
            egg((s*20,0,-18.76),2.96,'31B6AB')
        flower((-14.98,-14.4,11.56),'FFF0D4',(62,0,-35),1.5)
        egg((0,-19.89,9.1),(3.33,1.24,3.17),'18A499')
    elif role=='ribbon':
        for s in [-1,1]:
            egg((s*16,6,2.88),(6.84,7.41,8.4),hair)
            egg((s*17.31,5.46,-3.99),(6.41,6.26,6.67),hair)
            bow((s*16.42,-8.75,10.6),color,(0,-s*27,s*17),1.23)
        for s in [-1,1]:
            egg((s*15.87,-8.34,8.5),(1.34,2.29,1.32),GOLD)
    elif role=='racer':
        with group((0,0,-.44),(-3,5,166)):
            cap(IVORY,deep)
        wheel((0,1,8.57),19.4,1.35,deep,sy=.96)
        cushion((0,-19.48,12.1),(6.26,1.12,3.18),IVORY,(8,0,0))
        for j in [-1,0,1]:
            egg((j*3,-20.62,11.84),.68,deep)

def head(idx,blink=False):
    person(idx)
    if idx==11:
        infant_head(blink)
        return
    isGirl=idx in (3,5,7,8,9)
    # Round cheeks, ear folds and a smooth helmet of hair under the hat.
    egg((0,2,.7),(19.45,17.5,18.43),color if idx==2 else hair,n=40)
    egg((0,-1.76,-1.65),(17.82,16.25,16.73),skin,g=.47,n=48)
    for s in (-1,1):
        egg((s*17.22,-1.75,-3.25),(3.25,2.55,3.71),skin)
        egg((s*18.6,-3.55,-3.23),(1.41,.72,1.8),blush,(0,0,s*34))
        if idx in (3,5):
            egg((s*18.56,-3.25,-6.6),1.6,GOLD if idx==3 else IVORY,g=.21,m=.28)
        # Large inlaid pupils and a pair of catch lights stay legible at 40px.
        with group((s*7.15,-16.65,-2.5),(0,0,s*22)):
            if idx==4 and not blink:
                cord([(-2.3,.12,0),(0,-.46,.84),(2.31,.12,0)],.84,DARK)
                cord([(-3.36,.15,4.16),(-.3,-.39,4.85),(2.71,.15,5.13)],1.39,IVORY)
            elif blink:
                cord([(-2.12,0,.12),(0,-.09,-.51),(2.12,0,.12)],.63,DARK)
            else:
                egg((0,0,0),(2.36,1.04,3.52),INK,g=.30,n=28)
                egg((0,-.69,-1.33),(1.7,.39,1.78),'7B3B2A' if idx not in (5,7) else '167B91',g=.32)
                egg((0,-.88,.25),(1.82,.48,2.15),INK,g=.3)
                egg((-.69,-1.31,1.18),(.79,.3,.94),WHITE)
                egg((.82,-1,-1.65),.43,IVORY)
                if isGirl:
                    cord([(s*1.46,-.12,1.86),(s*2.3,-.3,2.03),(s*2.97,-.08,2.8)],.37,DARK)
            if idx in (2,6):
                cord([(-2.59*s,-.18,4.15),(0,-.09,5.64),(2*s,.21,6.2)],.86,hair)
            elif idx!=4:
                cord([(-2.34*s,-.1,5.79),(-.33*s,-.02,6.33),(2.56*s,.34,5.32)],.52 if isGirl else .72,hair)
        with group((s*11.18,-13.67,-6.51),(-13,0,40*s)):
            egg((0,0,0),(2.88,.64,1.31),blush,g=.49)
            for shift in (-.58,.58):
                egg((shift,-.61,.12),(.16,.10,.57),'FFC19B',(0,18,0))
        # Side locks and softly overlapping bangs are sculpted, not decals.
        if idx not in (2,6,8):
            egg((s*15.67,-7.3,3.17),(3.19,3.22,7.39),hair,(4,s*11,s*21),n=28)
            egg((s*12.58,-10.65,7.69),(3.46,3.86,5.71),hair,(14,-s*31,s*23),n=28)
    for x,y,zz,spin0 in [] if idx in (1,2,4,6,8) else [(-8.21,-12.36,9,24),(-2.72,-14.34,9.32,39),(3.75,-14.61,10,47),(9.83,-12,10,-28)]:
        egg((x,y+.19,zz-1.33),(4.37,2.86,4.68),hair,(-8,spin0,0),n=28)
    egg((0,-17.78,-5.04),(1.24,1.1,1.05),'FFAC76' if idx!=4 else 'A25134')
    if idx in (0,1,4,6):
        for s in (-1,1):
            egg((s*4.02,-16.83,-7.13),(5.2,1.68,2.57 if idx==0 else 2.15),hair,(0,s*14,s*10))
        if idx==1:
            egg((0,-6.22,-13.35),(13.96,10.81,6.55),hair)
            cord([(-3,-16.94,-10.44),(0,-17.21,-11.79),(3,-16.94,-10.44)],.54,IVORY)
        elif idx in (4,6):
            egg((0,-14.41,-13.8),(4,2.2,3.8),hair)
    elif idx in (0,2,3,5,8,10):
        cord([(-2.76,-16.72,-8.16),(.11,-16.54,-9.03),(2.18,-16.57,-8.57),(3.24,-16.8,-7.7)],.49,'6B2222')
    else:
        egg((0,-16.23,-8.81),(2.78,.66,1.82),'862838',(-18,0,0))
        egg((0,-16.68,-9.5),(1.8,.29,.9),'FF7671',(-18,0,0))
    if idx==4:
        for s in [-1,1]:
            wheel((s*7.39,-17.89,-2.48),4.95,.68,'A96427' if idx==4 else GOLD,(90,0,s*17),m=.48)
        bar((-3,-18.89,-1.93),(3,-18.89,-1.93),.55,GOLD)
    if idx==10:
        for s in [-1,1]:
            for i in [-1,0,1]:
                egg((s*(11.7+i*1.12),-14.59+i*.87,-6.36-.56*(i%2)),.38,'A45B42')
    hairpiece(idx)

def faces():
    if 'gallery' in args.what:
        sheet(4,3,62,324)
        for i in range(12):
            with tile(i,(-1 if i%2 else 1)*17,12,-2):
                head(i)
        render('gallery',True)
    if 'heads' in args.what:
        for idx in args.ids:
            sheet(8,6,64,208)
            for index in range(48):
                a=index if index<32 else index-40
                with tile(index,a*11.25,20,-3 if idx==8 else 0):
                    head(idx,index>=32)
            render('head-%02d'%idx)
    if 'portraits' in args.what:
        for idx in args.ids:
            sheet(1,1,61 if idx in (4,7) else 56,256)
            with tile(0,(-1 if idx%2 else 1)*15,10,-2):
                head(idx)
            render('portrait-%02d'%idx)



# Bodies are projected at the board's 45-degree pitch. The small extra height
# exposes more jacket below the very large head without changing ground contact.
Z_HEIGHT=1.12

def anchor(pt):
    q=mat @ Vector(pt)
    return (q.x,-q.y)

def boot(p,r,side):
    if role=='infant':
        with group(p,(r,0,side*5)):
            egg((0,0,0),(4.3,5.75,4),IVORY)
            egg((0,-3.35,-.2),(4.31,3.84,3.64),'FFBD83')
            wheel((0,.25,2.01),3.85,.89,trim,sy=1.12)
        return
    formal=role in ('heiress','princess','merchant','swordsman','rancher','elder')
    sole='583337' if formal else deep
    with group(p,(r,0,side*5.5)):
        egg((0,-1.44,-2.11),(4.67,7.54,1.77),sole)
        egg((0,-1.74,-1.38),(4.73,7.76,1.74),trim if formal else IVORY)
        egg((0,-1.2,.05),(4.35,7.19,3.47),deep if formal else color,g=.32)
        if formal:
            egg((0,-4.82,1.62),(2.9,2.06,1.43),GOLD if role in ('heiress','merchant') else trim)
        elif role=='ninja':
            bar((-3,-1,2.96),(3,-3,2.96),.72,trim)
        else:
            egg((0,-5.46,-.22),(4.24,4.07,2.69),MILK,g=.35)
            for y in [-1.7,-3.35]:
                oval((-2.46,y,2.86),(2.46,y,2.86),.59,IVORY)

def coat(profile,c):
    mesh(('gown',tuple(profile)),lambda:spin(profile,36),material(c,.5),mat@scale((1,.87,1)))

def jacket(rider=False):
    if role=='infant':
        egg((0,0,23.4),(10.2,8.1,11.26),'FFE4A5',g=.51)
        egg((0,.2,17.7),(10.76,8.91,6.25),IVORY)
        wheel((0,0,20.37),9.44,1.18,color,sy=.84)
        egg((0,-6.81,27),(7.73,2.5,7.31),color)
        egg((0,-7.38,27.66),(6.79,2.38,6.68),IVORY)
        egg((0,-9.61,25.69),2.23,'FFAF22')
        return
    egg((0,0,24.45),(10,7.86,10.89),color,g=.49)
    egg((0,-.68,17.81),(10.05,7.7,3.92),deep)
    if role in ('princess','heiress','candy','ribbon','merchant') and not rider:
        width={'princess':16.2,'heiress':12.4,'candy':13.95,'ribbon':12.87,'merchant':14.25}[role]
        base={'princess':8,'heiress':10,'merchant':9}.get(role,13)
        coat([(0,base),(width-1,base),(width,base+.9),(width-.1,base+2),(9.1,22),(0,22)],color)
        wheel((0,0,base+1),width-.35,.92,IVORY if role in ('princess','ribbon') else trim,sy=.87)
        if role=='princess':
            for i in range(10):
                a=i*tau/10
                egg((12.01*cos(a),10.42*sin(a),14.44),(2.61,2.31,4.7),'FFD3DC',(0,21,i*36))
    if role=='merchant':
        for s in [-1,1]:
            egg((s*6.19,-5.17,25),(4.11,3.04,9.52),deep,(0,s*8,0))
            bar((s*2,-7.74,20),(s*4,-7.6,31),.72,trim)
    elif role in ('swordsman','ninja'):
        for s in [-1,1]:
            oval((s*6.8,-6,31),(-s*3.77,-7.7,21.15),1.74,IVORY if s==1 else deep)
        if not rider:
            bar((-6,7.4,16),(10.8,7.8,34.4),1.71,deep)
            bar((6.6,7.8,29.8),(8,7.8,31.36),2.75,GOLD)
    elif role in ('rancher','elder'):
        for s in [-1,1]:
            oval((s*6,-6,30.88),(s*4,-7.37,21.13),2.48,deep)
        if not rider:
            egg((0,6.41,23.62),(8.48,4.2,8.7),deep)
            egg((0,10.24,25.42),(7.8,3.02,5.26),'B36836')
            egg((0,13,24.3),1.82,GOLD)
    elif role=='explorer':
        bar((-6.8,-6.32,31),(6.16,-6.92,19.6),1.69,deep)
        egg((7.55,-6.86,19),(4.41,2.82,4.43),trim)
    elif role=='racer':
        for s in (-1,1):bar((s*3,-7.14,31),(s*3,-7.31,21),1.21,IVORY)
    else:
        for s in [-1,1]:
            egg((s*3.3,-6.17,29),(4.39,2.57,3.6),IVORY)
        egg((0,-8.21,27),2.11,GOLD if role=='heiress' else deep)
        for z in [22,24.54]:egg((0,-7.99,z),.95,GOLD)
    wheel((0,0,20.38),9.44,1.31,trim,sy=.806)
    if role in ('rancher','ninja','ribbon','swordsman'):
        scarf={'rancher':'B92E22','ninja':'E34248','swordsman':'FFF8EC','ribbon':'FFD160'}[role]
        egg((0,0,30.87),(10.05,8.76,3.82),scarf)
        egg((0,-7.75,28.62),(3.6,2.48,3.74),scarf)
        if not rider:
            for s in [-1,1]:oval((0,6,30),(s*5.16,12.93,25+s*2.12),2.32,scarf)
    else:
        egg((0,-.71,31.78),(8.96,8.35,4.58),trim)

def glove(point,s):
    col=skin if role in ('infant','elder','swordsman','explorer','merchant') else IVORY
    egg(point,(4.68,4.17,4.89),col,g=.45)
    egg(Vector(point)+Vector((-2.58*s,-2.1,1.17)),(2.44,2.19,2.47),col)

def sleeve(top,elbow,fist,s):
    top,elbow,fist=map(Vector,(top,elbow,fist))
    infant=role=='infant'
    upper='FFE4A5' if infant else color
    oval(top,elbow,4.03,upper)
    egg(top,3.49,upper);egg(elbow,3.5,skin if infant else color)
    oval(elbow,fist,3.53,skin if infant else deep)
    if not infant:bar(elbow.lerp(fist,.44),elbow.lerp(fist,.79),3.62,trim)
    glove(fist,s)

# The first nine poses coil and pitch the die. The last four let the elbow relax.
# (hip drop, twist, lateral shift, hand x, hand y, hand z)
TOSS=[
 (0,0,0,13,-3,16),(-.4,-5,-.85,13.85,-3.2,16),(-1.1,-10,-1.23,15,1,16),
 (-2.1,-19,-1.77,16.6,5,17.64),(-3.36,-24,-2.11,17.37,8,18.6),(-3.62,-26,-2.27,17.9,9,20.3),
 (-2.37,-17,-1,19,3.5,18),(-1.1,-1,.58,20.25,-5.25,17.95),
 (1.13,10,1.89,21.4,-12.69,24.85),(1.62,13,2.05,19.75,-13.55,31.68),
 (.8,8,1.22,18,-11,26),(-.55,3,.42,15.1,-7.1,19),(-.19,1,.11,13.68,-4.81,16.37),
]

# Sideways reach, distance toward the camera and lift relative to the shoulder.
# Keep the pitching hand visible even with the figure facing away from the camera.
FLICK=[
    (.08,12,2,-10),(.25,13.2,4,-10),(.6,14.8,6.4,-8.6),
    (.92,16.6,7,-5),(1,17.3,6.6,1.6),(1,15.3,4.8,7.2),
    (.76,14.5,4.8,5.6),(.42,12,4.8,-2),(.1,9,4.8,-6)
]

def leg(hip,knee,ankle,pitch,s):
    hip,ankle=map(Vector,(hip,ankle))
    # Inside a flared hem the hidden knee must not break the fabric surface.
    # Keep the visible shin attached to the same planted foot.
    if role in ('merchant','heiress','princess','candy','ribbon'):
        shin=Vector((hip.x,ankle.y*.21,16.82))
        oval(shin,ankle,3.24,IVORY if role in ('princess','candy','ribbon') else deep)
        boot(ankle,pitch,s)
        return
    if knee is None:
        limb=ankle-hip
        bend=sqrt(max(1.0,10.69**2-.25*limb.length_squared))
        knee=(hip+ankle)*.5 + Vector((0,limb.z,-limb.y)).normalized()*bend
    pants = skin if role=='infant' else deep if role in ('rancher','swordsman','ninja','merchant') else NAVY
    oval(hip,knee,4.06,pants)
    egg(knee,3.94,pants)
    oval(knee,ankle,3.74,pants)
    egg(hip,4.14,pants)
    boot(ankle,pitch,s)

def step_body(idx,tick):
    person(idx)
    n = len(steps.BEATS[idx])
    pose = steps.at(idx,tick) if tick < n else steps.sleep_at(idx,tick-n)
    # Rotate the jacket about the chest, not about the ground anchor.
    with group(pose.chest,pose.rotation),group((0,0,-24.45)):
        jacket()
    for s,(top,elbow,fist,hip,knee,foot,pitch) in zip((-1,1),pose.limbs):
        leg(hip,knee,foot,pitch,s)
        sleeve(top,elbow,fist,s)

# Short underhand throw. The far palm and both knees stay planted and
# the throwing palm returns to the exact first crawl pose on the last beat.
# lift fraction, lateral reach, camera depth, height above the floor, chest rise
BABY_TOSS=[
 (0,0,0,4.9,0),(.16,8,8,6.2,-.28),(.36,8,8,8.6,-.54),
 (.57,9,7,10,-.7),(.77,10,6,11.5,-.9),(.89,11,5,12.5,-.8),
 (.94,13,6,11.3,-.25),(1,15,7,13.2,.54),(1,17.7,7,19.5,1.56),
 (1,16.9,6,23.1,1.68),(.85,15,6,19,1.13),(.41,13,7,12,.47),(0,0,0,4.9,0)
]

def tossing_arm(a):
    # For front views reach with the leading arm. In profile or rear
    # views keep the near elbow visible, but still send the die forward.
    facing=1 if sin(a)>0 else -1
    return facing if cos(a)>.7 else -facing

def reach_at(a,r,d):
    c=cos(a)
    if 0<c<.7: r*=1.24
    if c>.7: d+=5.1
    return (r if sin(a)>0 else -r),d

def floor_throw(yaw,tick):
    a=radians(yaw)
    side=tossing_arm(a)
    f,reach,depth,height,rise=BABY_TOSS[tick]
    pose=steps.crawl(1,0,0)
    shift=-side*f*.91
    with group((shift,2.6,15.43+rise*.55),(61-rise*3,0,4.1+side*f*6)),group((0,0,-24.45)):
        jacket()
    contacts=[]
    for s,(top,elbow,fist,hip,knee,foot,pitch) in zip((-1,1),pose.limbs):
        leg(hip,knee,foot,pitch,s)
        shoulder=Vector(top)+Vector((shift,0,rise*.83))
        hand=Vector(fist)
        bend=Vector(elbow)
        if s==side:
            u,depth=reach_at(a,reach,depth)
            if 0<cos(a)<.7: depth+=2
            target=shoulder+Vector((u*cos(a)-depth*sin(a),-u*sin(a)-depth*cos(a),0))
            target.z=height
            hand=hand.lerp(target,f)
            bend=bend.lerp(shoulder.lerp(hand,.52)+Vector((s*1.73,1.53,-2.73)),f)
            throwing=anchor(hand)
        sleeve(shoulder,bend,hand,s)
        contacts.extend([(knee[0],knee[1],.82),(hand.x,hand.y,max(0,1-(hand.z-4.9)/4))])
    h=anchor((shift,-9.4+.87*rise,38.7+rise))
    return [*h,*throwing],contacts

def body(idx,yaw,toss=None):
    person(idx)
    side=tossing_arm(radians(yaw))
    if toss is not None:
        drop,twist,shift,fx,fy,fz=TOSS[toss]
        twist*=-side; shift*=side
    else:
        drop=twist=shift=0
    with group((shift,0,drop),(0,0,twist)):
        jacket()
    for s in (-1,1):
        leg((s*4.82+shift,0,19.25+drop),None,(s*5.57,-1.5*s,4.13),0,s)
        shoulder=Vector((s*8.43+shift,1.47*s*sin(radians(twist))*4,28.65+drop))
        hand=Vector((s*13.61+shift,-3.94,16.79+drop))
        if toss is not None:
            if s==side:
                hand=Vector((s*fx,fy,fz))
                if toss>=4:
                    t,r,d,h=FLICK[toss-4]
                    a=radians(yaw)
                    u,d=reach_at(a,r,d)
                    aim=shoulder+Vector((u*cos(a)-d*sin(a),-u*sin(a)-d*cos(a),h))
                    hand=hand.lerp(aim,t)
            else:
                hand+=Vector((-.11*s*twist,-.36*s*twist,abs(twist)*.19))
        elbow=(shoulder+hand)*.5+Vector((s*1.59,1.68,-1.13))
        sleeve(shoulder,elbow,hand,s)
        if s==side: throwHand=anchor(hand)
    headPoint=anchor((shift*1.31,-.25,53+drop))
    return [*headPoint,*throwHand]

def feet(q,idx,infant=False):
    # 32 stills, 13 eight-way throws, then the two eight-way gait cycles.
    # Each atlas row contains two groups of eight.
    yaw=q*11.25 if q<32 else 22.5+(q%8)*45
    x=(q%columns-(columns-1)*.5)*cellsize
    y=(.5*(rows_n-1)-q//columns)*cellsize-14
    with tile(q,yaw,45,-14),group(s=(1,1,Z_HEIGHT)):
        if q>=136:
            step_body(idx,(q-136)//8)
            return
        if infant:
            person(11)
            points,contacts=floor_throw(yaw,(q-32)//8 if q>=32 else 0)
        else:
            points=body(idx,yaw,None if q<32 else (q-32)//8)
        coords=[round(t-x if j%2==0 else t+y,3) for j,t in enumerate(points)]
        if infant:
            return dict(anchor=coords,contacts=[[round(n,3) for n in c] for c in contacts])
        return coords

def boots():
    if 'footcheck' in args.what:
        sheet(10,12,104,156)
        for idx,beats in enumerate(steps.BEATS):
            for tick in range(len(beats)):
                q=idx*10+tick
                with tile(q,67.5,45,-23),group(s=(1,1,Z_HEIGHT)):
                    step_body(idx,tick)
                hx,hy,hz=steps.at(idx,tick).head
                a=radians(67.5)
                u=hx*cos(a)-hy*sin(a)
                v=(hx*sin(a)+hy*cos(a)+hz*Z_HEIGHT)/sqrt(2)
                with group((u,v-23,85)),tile(q,67.5,20,-3 if idx==8 else 0):
                    head(idx)
        render('footcheck',True)
    if 'feet' in args.what:
        # Rebuilding one actor must not replace the other actor's joint table.
        path=OUT/'joints.json'
        data=json.loads(path.read_text(encoding='utf8')) if path.exists() else {}
        for idx in args.ids:
            rows=17+len(steps.BEATS[idx])+steps.SLEEP_TICKS[idx]
            # Two eight-direction poses per row, below 4096 px on both axes.
            sheet(16,(rows+1)//2,80,144)
            points=[feet(q,idx,idx==11) for q in range(rows*8)]
            data['infant' if idx==11 else 'still']=points[:136]
            render('feet-%02d'%idx)
        walk=[[steps.at(i,f).metadata() for f in range(len(beats))]
              for i,beats in enumerate(steps.BEATS)]
        sleep=[[steps.sleep_at(i,f).metadata() for f in range(n)]
               for i,n in enumerate(steps.SLEEP_TICKS)]
        data.update(walk=walk,sleep=sleep)
        path.write_text(json.dumps(data,separators=(',',':'))+'\n',encoding='utf8')



def cushion(pos,extent,c,r=(0,0,0),curve=3.25,g=.35,m=0):
    def form():
        n=40
        def f(x): return math.copysign(abs(x)**(2/curve),x)
        v=[];faces=[]
        for j in range(17):
            lat=(j-8)*pi/16
            for i in range(n):
                a=tau*i/n
                v.append((f(cos(lat))*f(cos(a)),f(cos(lat))*f(sin(a)),f(sin(lat))))
                if j==0:continue
                h=j*n+i;k=j*n+(i+1)%n
                faces.append((h-n,k-n,k,h))
        return v,faces
    mesh(('cushion',curve),form,material(c,g,m),pose(pos,r)@scale(extent))

CHROME='D3ECF3'
TYRE='242036'
SEAT='682B25'
LIGHT='FFDA51'
def tyre(x,y,z,bike=False):
    with group((x,y,z),(0,90,0)):
        disk((0,0,0),7.23,5.12,TYRE,g=.54)
        wheel((0,0,0),5.47,2.88,TYRE,g=.52)
        for s in [-1,1]:
            disk((0,0,s*2.43),5.44,1.07,IVORY,g=.4)
            disk((0,0,s*2.98),4.33,1.08,STEEL,g=.26,m=.46)
            disk((0,0,s*3.45),3.41,.87,deep if bike else color,g=.27,m=.32)
            egg((0,0,s*3.72),(1.56,1.56,.93),CHROME,g=.19,m=.76)

# Near arm comes free of the wheel, draws back and pitches outward.
# fraction of the stroke, lateral reach, rise above the shoulder
DRIVE_TOSS = [
    (0,0,0),(.16,7,-4),(.38,10,-3),(.65,12,-1),
    (.86,13,2),(.98,13,4),(1,15,2),(1,17,3.1),
    (1,17,8.6),(1,15,12.9),(.82,15,7.7),(.51,13,3),(.17,8,0)
]

def rider_arm(top,elbow,hand,s,yaw,toss):
    if toss is None:
        sleeve(top,elbow,hand,s)
        return
    a=radians(yaw)
    side=tossing_arm(a)
    if s!=side:
        sleeve(top,elbow,hand,s)
        return
    t,r,h=DRIVE_TOSS[toss]
    u,d=reach_at(a,r,4.4)
    raised=Vector(top)+Vector((u*cos(a)-sin(a)*d,-u*sin(a)-cos(a)*d,h))
    hand=Vector(hand).lerp(raised,t)
    bent=Vector(top).lerp(hand,.54)+Vector((-sin(a)*3.45,-cos(a)*3.45,-2.65))
    elbow=Vector(elbow).lerp(bent,t)
    sleeve(top,elbow,hand,s)

def roadster(idx,yaw=0,toss=None):
    person(idx)
    # A two-tone convertible with a long bonnet and chunky white-wall tyres.
    cushion((0,0,10),(16.8,27.91,5.05),deep,curve=4.78)
    cushion((0,0,14.15),(18.75,29.25,5.55),color,curve=4.3,g=.26)
    cushion((0,0,17.43),(18.04,28,3.97),color,curve=3.77,g=.3)
    cushion((0,3.4,20.8),(14.81,15.1,3.02),IVORY)
    cushion((0,3.36,21.37),(14.52,14.54,3.24),SEAT,g=.46)
    # Front bonnet, contrasting centre stripe and two chrome bumpers.
    cushion((0,-19.59,17.79),(14.28,10.84,4.31),color,g=.28)
    cushion((0,-19.73,17.87),(3.32,11,4.52),IVORY,curve=3.48)
    cushion((0,-19.82,17.9),(.47,11,4.57),color,curve=3.51)
    cushion((0,22.53,18.9),(13.62,6.21,3.67),color)
    cushion((0,22.6,18.99),(3.28,6.18,3.79),IVORY)
    cushion((0,23,19.03),(.49,6.12,3.83),color)
    for s in [-1,1]:
        for y in [-17.7,17.7]:
            tyre(16.34*s,y,8.25)
            # A fender shaped round the upper tyre.
            f=[(s*17.79,y-9.4,11.21),(s*18.69,y-6.24,16.11),(s*18.78,y,18.48),
               (s*18.69,y+6.24,16.11),(s*17.79,y+9.4,11.21)]
            cord(f,1.86,color,.24)
        cushion((s*18.26,0,12.4),(1.36,9.11,2.09),deep)
        cushion((s*18.62,0,14.22),(.91,8.62,.87),IVORY)
        cushion((s*18.55,0,17.75),(1.12,4.57,.86),CHROME,m=.72,g=.19)
        cushion((s*14.46,-18.26,17.75),(5.14,10.1,4.76),color,curve=3.11,g=.27)
        # Round headlamps and indicator bulbs.
        with group((s*13.03,-27.61,17.23),(80,0,9.2*s)):
            disk((0,0,0),4.11,2.84,CHROME,g=.18,m=.51)
            egg((0,0,1.17),(3.36,3.36,1.92),LIGHT,g=.2)
            egg((0,.47,2.22),(2.51,2.29,1.24),IVORY,g=.22)
        egg((s*17.06,-25.05,13.16),1.85,'FF7F21',g=.21)
        # Oval brake lights standing proud of the boot.
        disk((s*12.35,27.94,16.71),3.36,2.19,CHROME,(-90,0,-10*s),g=.21,m=.6)
        egg((s*12.67,29,17.21),(2.52,1.86,2.47),'E80F31',g=.17)
        # Side mirrors
        bar((s*14.2,-6.6,19.2),(s*19.76,-6.22,24.72),.84,CHROME,g=.24,m=.54)
        egg((s*19.72,-6.33,24.73),(2.76,2.01,2.46),color,g=.23)
        egg((s*19.76,-5.06,25.03),(2.18,1.07,1.99),'ADF4FF',g=.2,m=.38)
    cushion((0,-29.35,14.44),(9.24,2.11,4.12),CHROME,g=.19,m=.69)
    cushion((0,-30.59,14.57),(8.55,1.29,3.51),TYRE)
    for y in [-.93,.74]:
        cushion((0,-31.97,14.57+y),(7.7,.57,.34),STEEL,g=.3,m=.4)
    for s in [-1,1]:
        cord([(-14,26.78*s,10.25),(-9,29.72*s,10.1),(0,30.62*s,10.21),
              (9,29.72*s,10.1),(14,26.78*s,10.25)],1.65,CHROME,.21,.73)
    cushion((0,29.45,14.65),(6.58,1.39,2.6),NAVY)
    for x in [-3.25,0,3.25]:
        egg((x,30.77,14.65),.85,IVORY)
    disk((0,-27.32,21.21),2.19,1.07,GOLD,(22,0,0),.26,.51)
    # Cabin
    cushion((0,11.5,24),(12.87,4.3,8.82),SEAT,(-6,0,0))
    cushion((0,10,27.45),(11.44,3.56,6.82),'C15B32',(-6,0,0))
    with group((0,2.26,1.33),s=(.92,.86,1.12)): jacket(True)
    with group((0,-8.6,27.28),(50,0,0)):
        wheel((0,0,0),7.33,1.02,TYRE)
        for a in [0,120,240]:
            bar((0,0,0),(cos(radians(a))*7.36,sin(radians(a))*7.36,0),.69,STEEL)
        egg((0,0,0),1.44,GOLD)
    for s in [-1,1]: rider_arm((s*7.28,1.66,31.33),(s*10,0,25.1),(s*7.56,-7.77,27.84),s,yaw,toss)
    cushion((0,-11.46,24.4),(12.89,1.06,4.89),'6ABFDA',(-25,0,0),4,.25,.32)
    cord([(-14.2,-13.18,21.19),(-12.03,-9.96,28.51),(0,-9.51,28.81),
          (12.03,-9.96,28.51),(14.2,-13.18,21.19)],.92,CHROME,.23,.68)
    for x in [-7.1,-4.66]:
        bar((x-1.61,-13.61,22.16),(x+1.49,-11.57,27.31),.53,'D9FFFF',g=.19)

def scooter(idx,yaw=0,toss=None):
    person(idx)
    for sign in [-1,1]:
        y=sign*17.93
        tyre(0,y,8.25,True)
        egg((0,y,16.51),(4.98,9.64,2.6),color,g=.26)
        for s in (-1,1):
            bar((3.73*s,y,8.03),(3.44*s,sign*12.05,20.6),1.31,STEEL,g=.26,m=.54)
    cushion((0,0,10.07),(7.23,16.82,2.37),deep)
    cushion((0,0,11.43),(7.2,15.84,1.64),IVORY)
    egg((0,12.87,16.42),(9.69,12.57,6.95),color,g=.27)
    for s in [-1,1]:
        egg((s*6.19,13.58,14.65),(3.69,10.21,5.14),color,g=.25)
        for z in [13.2,15.14]:
            bar((s*9.73,12.19,z),(s*9.55,17.32,z+.25),.52,IVORY)
    egg((0,23.78,17.41),(3.62,1.88,2.31),'FA1D21',g=.24)
    cushion((0,9.51,22.75),(7.28,10.67,3.15),SEAT)
    cushion((0,8.56,20.93),(7.16,10.52,1.06),IVORY)
    cushion((0,-12.87,20.76),(8.31,3.71,10.4),color,(-13,0,0),3.31,.26)
    cushion((0,-15.86,21.43),(2.27,1.83,8.76),IVORY,(-13,0,0),3.18)
    for s in [-1,1]:
        bar((s*5.11,3.63,25.54),(s*7.55,-7.9,23.16),3.5,NAVY)
        oval((s*7.55,-7.9,23.16),(s*7.82,-5.25,13.38),3.36,NAVY)
        boot((s*8.78,-4.86,13.89),-1,s)
    bar((0,-12.46,19.46),(0,-10.57,33.7),2.22,CHROME,g=.23,m=.54)
    cord([(-13,-6.14,31.43),(-6.26,-10.58,32.21),(0,-11,32.62),(6.26,-10.58,32.21),(13,-6.14,31.43)],1.51,STEEL,.22,.62)
    egg((0,-12.73,32.53),(6.38,6.58,5.18),color,g=.24)
    disk((0,-17.61,32.63),4.65,2.4,CHROME,(85,0,0),.21,.46)
    egg((0,-18.82,32.81),(3.88,2.84,3.81),LIGHT,g=.22)
    egg((0,-20.59,33.56),(2.91,1.52,2.66),IVORY,g=.24)
    with group((0,3.38,6.51),s=(.9,.93,1)): jacket(True)
    for s in [-1,1]:
        oval((s*8.04,-10,32),(s*15.84,-6.62,31.79),1.72,TYRE)
        rider_arm((s*7.23,3.83,34.84),(s*11.36,1.06,28.56),(s*11.98,-7.22,31.8),s,yaw,toss)
        bar((s*8.02,-10.61,31.61),(s*13.6,-13.53,38.77),.62,CHROME,g=.25,m=.55)
        egg((s*14.92,-13.89,39.15),(2.75,1.87,2.79),color,g=.27)
        egg((s*15.08,-12.84,39.52),(2.44,1.09,2.29),'C3F4FF',g=.22,m=.52)

def motor():
    if 'motorcheck' in args.what:
        sheet(4,4,94,264)
        for q in range(16):
            with tile(q,22.5+45*(q%8),45,-11),group(s=(1,1,Z_HEIGHT)):
                (roadster if q<8 else scooter)(9 if q<8 else 10)
        render('motorcheck',True)
    for kind in ('bike','car','skiff'):
        if kind not in args.what:continue
        fn = {'car':roadster,'bike':scooter,'skiff':skiff}[kind]
        for idx in ([0] if kind=='skiff' else args.ids):
            sheet(8,21,92,176)
            for q in range(168):
                yaw=q*360/64 if q<64 else 22.5+(q%8)*45
                toss=None if q<64 else (q-64)//8
                with tile(q,yaw,45,-10),group(s=(1,1,Z_HEIGHT)):
                    fn(idx,yaw,toss)
            render('%s-%02d'%(kind,idx))

def skiff(idx=0,yaw=0,toss=None):
    """A little clinker-hulled lake launch. The head is the same rig as on land."""
    global color,deep,trim
    # The launch is shared, so use the neutral gloves for every passenger.
    person(10)
    color='FFBC27'; deep='CA522E'; trim=IVORY
    def hull(w,h,y,length,c,z):
        def form():
            v=[];f=[]; n=44
            for j,(a,b) in enumerate([(0,-1),(.73,-.99),(.89,-.68),(1,.26),(.998,.81),(.942,.995),(0,1)]):
                for k in range(n):
                    t=k*tau/n
                    v.append((sin(t)*a*(1+.38*cos(t)),a*cos(t),b))
                    if j:
                        u=j*n+k;m=j*n+(k+1)%n
                        f.append((m-n,u-n,u,m))
            return v,f
        mesh(('launch',),form,material(c,.26),pose((0,y,z),(0,0,0))@scale((w,length,h)))
    hull(13.81,6.27,0,33,'164771',6)
    hull(14.86,4.06,-.7,34,'1189C5',10.67)
    hull(15.04,1.97,-.93,34.57,'FF6324',14.31)
    hull(15.06,1.66,-1.26,34.73,IVORY,16.95)
    hull(13.27,1.27,-1.84,32.58,'FDB358',17.88)
    cushion((0,7.52,18.93),(11.82,16.42,2.22),'692E2B',curve=3.78)
    cushion((0,16.87,21.75),(10.5,4.31,6.86),'AA4025')
    cushion((0,16.83,25.48),(10.15,3.95,4.1),IVORY)
    for s in [-1,1]:
        bar((s*8.52,-16.54,19.44),(s*3.04,-29.38,20.04),.83,IVORY)
        bar((s*3.04,-29.38,20.04),(0,-32.1,19.19),.81,IVORY)
        with group((s*15.2,9.16,14.43),(0,90,0)):
            wheel((0,0,0),5.16,1.96,'F8462E')
            for t in [0,90,180,270]:
                egg((5.17*cos(radians(t)),5.17*sin(radians(t)),0),(2.16,1.52,2.14),IVORY,(0,0,t))
    cushion((0,30.56,11.52),(6,5.64,9.37),'1F365C')
    cushion((0,31.56,18.84),(6.26,5.49,2.99),IVORY)
    cushion((0,-10.42,23.19),(10.79,1.56,5.65),'63CCFD',(-31,0,0),3,.23,.25)
    bar((-10.24,-7.93,28.44),(10.24,-7.93,28.44),.86,CHROME,.19,.56)
    for x in [-6,-2]: bar((x-2.51,-13.46,20.52),(x+.38,-9.61,27.44),.61,'CBFFFF')
    wheel((0,-5.42,26),7.12,1.04,NAVY,(55,0,0))
    with group((0,5.25,1.43),s=(.94,.86,1.12)): jacket(True)
    for s in [-1,1]:
        rider_arm((s*7.19,4.7,30.68),(s*9.81,3.32,24.52),(s*7.11,-5.06,26.82),s,yaw,toss)

if __name__=='__main__':
    faces()
    boots()
    motor()
