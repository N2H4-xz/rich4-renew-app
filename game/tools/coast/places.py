"""Bake eight orthographic views of board miniatures. See render.py.
    python tools/coast/places.py --what taiwan mainland overseas companies facilities charms
"""
import render as studio
from render import args, group, sheet, tile, render
studio.OUT = studio.OUT.parent / 'places'
studio.OUT.mkdir(parents=True,exist_ok=True)

def bake(name,fn,extent=144,offset=-24,px=252):
    sheet(8,1,extent,px)
    for view in range(8):
        with tile(view,view*45+22.5,45,offset), group(s=(1,1,studio.Z_HEIGHT)):
            fn()
    render(name)

if 'facilities' in args.what:
    from facilities import facility
    for kind in [0,1,2,3,4]:
        for level in (range(1,6) if kind in (1,2,4) else [1]):
            bake(f'facility-{kind}{level}',lambda:facility(kind,level),156,-29,288)

if 'parts' in args.what:
    from facilities import facility
    for kind in [0,1,2,3,4]:
        for level in (range(1,6) if kind in (1,2,4) else [1]):
            sheet(8,3,156,240)
            for layer in range(3):
                studio.render_part=layer
                for view in range(8):
                    with tile(layer*8+view,view*45+22.5,45,-29), group(s=(1,1,studio.Z_HEIGHT)):
                        facility(kind,level)
            studio.render_part=None
            render(f'parts-{kind}{level}')

if 'taiwan' in args.what or 'companies' in args.what:
    from harbour import landmark, company
    if 'taiwan' in args.what:
        for resource in [144,224,242,*range(243,260)]:
            bake(f'view-{resource}',lambda:landmark(resource))
    if 'companies' in args.what:
        for resource in range(134,144):
            bake(f'firm-{resource}',lambda:company(resource),156,-29,288)

if 'mainland' in args.what:
    from mainland import landmark
    for resource in range(203,224):
        bake(f'view-{resource}',lambda:landmark(resource))

if 'overseas' in args.what:
    from overseas import landmark
    for resource in [*range(149,160),*range(233,242)]:
        bake(f'view-{resource}',lambda:landmark(resource))

if 'charms' in args.what or 'gods' in args.what:
    from charms import charm
    for kind in range(1,19):
        god = kind <= 10 or kind in (12, 15)
        if god or 'charms' in args.what:
            bake(f'charm-{kind}',lambda:charm(kind),64,-12,248 if god else 152)
