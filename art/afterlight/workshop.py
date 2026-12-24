"""The station stores. Furniture, fasteners, lamps and instrument parts."""
import bpy
import studio
from studio import *
from math import radians, tan

teal = material('Dock enamel','235659',.34,.23,coat=.34)
mint = material('Celadon enamel','72918b',.38,.21,coat=.18)
cream = material('Cream enamel','e2dcc4',.36,.12,coat=.2)
tile = material('Sea tile','376568',.23,.18,coat=.36)
chalk = material('Plaster salt','b5b9ae',.82)
deck = [material('Slate %d'%i,c,.41,.08) for i,c in enumerate(['454c4b','484d4e','44494a','4e5251','444b4c'])]
mortar = material('Lime mortar','6d6a60',.93)
work = material('Slate work surface','253337',.31,.09,coat=.25)
silver = material('Aluminium','bdc2bc',.32,.74)
rubber = material('Rubber','171b1c',.61)
red = material('Signal enamel','ba3419',.32,.3,coat=.3)
orange = material('Rescue enamel','ef821d',.32,.24,coat=.24)
blue = material('Cobalt enamel','1c405f',.31,.27)
amber = material('Glaze amber','983a0b',.12,.4,coat=.6)
bottle = material('Glaze marine','134d49',.1,.4,coat=.75)
lens = material('Glaze optical','084067',.08,.48,coat=.75)
copper = material('Copper','bc6637',.32,.83)
day = material('Strip','ddf9ff',emit=('c5edff',3))
dial = material('Tungsten','ffbc65',emit=('ffac46',2))
flame = material('Lamp flame','ffcf7a',emit=('ffb24a',5))
led = material('Pilot','8affd5',emit=('4fffbb',2))
dim_ruby = material('Safety lamp end','5a0d06',.4)
ruby = material('Safety','ff2706',emit=('ff2405',2))
mat = material('Green felt','23433f',.68)
side = (0,pi/2,0)
flat = (0,0,0)

def typeface(label,x,y,z,size,m=ivory,rot=front):
    text(label,x,y,z,size,m,'Sans-Bold',rot,1.13)

def wrapped(label,r,z,size,m=ivory,turn=0):
    """Type that follows a round wall of radius r, centred on -Y (turned by
    `turn`), so long words stay on the glass or the tin."""
    before=set(bpy.data.objects)
    text(label,0,0,0,size,m,'Sans-Bold',front,1.13)
    deps=bpy.context.evaluated_depsgraph_get()
    for o in set(bpy.data.objects)-before:
        flat_=bpy.data.meshes.new_from_object(o.evaluated_get(deps))
        base=o.matrix_world.copy();bpy.data.objects.remove(o)
        # Reading axis and height in the caller's frame, whatever it is.
        local=studio.transform.inverted()@base;points=[local@v.co for v in flat_.vertices]
        for v,p in zip(flat_.vertices,points):
            a=p.x/r+turn;v.co=((r-p.y)*sin(a),-(r-p.y)*cos(a),z+p.z)
        if not flat_.materials:flat_.materials.append(m)
        obj('Wrapped type',flat_,(0,0,0))

def screw(x,y,z,r=.005):
    cyl(x,y,z,r,.003,steel,front,n=10)
    box(x,y-.0016,z,r*1.55,.0005,r*.24,black,0,(0,R(-1,1),0))

def plaque(label,x,y,z,w,h,bg=black,fg=ivory):
    box(x,y,z,w,.009,h,bg,.004)
    typeface(label,x,y-.005,z,min(h*.62,w/(len(label)*.72)),fg)
    for s in (-1,1): screw(x+s*(w/2-.012),y-.005,z,.004)

# The three filter colours, wherever a filter can be chosen.
gel_amber = material('Filter lacquer amber','c9822b',.24,.05,coat=.6)
gel_cyan = material('Filter lacquer cyan','2f8f9c',.24,.05,coat=.6)
gel_violet = material('Filter lacquer violet','6a4a94',.24,.05,coat=.6)

def knob(x,y,z,r=.029,m=black):
    cyl(x,y,z,r*1.16,.007,silver,front)
    cyl(x,y-.019,z,r,.032,m,front,.003)
    cyl(x,y-.036,z,r*.69,.003,steel,front)
    box(x,y-.038,z+r*.72,.002,.002,r*.54,ivory,0)

def plank(a,b,w,t,m=wood,bevel=.003):
    """A sawn batten from a to b, w wide across X and t deep."""
    v=Vector(b)-Vector(a)
    return box(*((Vector(a)+Vector(b))/2),w,t,v.length,m,bevel,v.to_track_quat('Z','Y').to_euler())

def pull(x,y,z,w=.16,m=steel):
    for s in (-1,1):
        cyl(x+s*w/2,y,z,.016,.009,m,front,n=16)
    tube([(x-w/2,y,z),(x-w/2,y-.033,z),(x+w/2,y-.033,z),(x+w/2,y,z)],.009,m)

face = material('Opal scale','f3e7c9',emit=('ffe4af',.53))

def gauge(x,y,z,r=.084,label='V',driven=False):
    with group((x,y,z),scale=(r,r,r)):
        cyl(0,0,0,1,.21,black,front,.045,48)
        cyl(0,-.114,0,.88,.023,face,front,n=48)
        ring(0,-.14,0,.91,.04,silver,front)
        for i in range(31):
            a=(i-15)*.135
            box(.72*sin(a),-.136,.72*cos(a),.021,.01,.18 if i%5==0 else .09,red if i>25 else ink,0,(0,a,0))
        a=R(-.76,1.24)
        if not driven:
            box(.32*sin(a),-.16,.32*cos(a),.032,.022,.95,red,0,(0,a,0))
        if label=='ft':
            for j in range(6):
                a=(j-2.5)*.81
                typeface(str(j),.51*sin(a),-.14,.51*cos(a),.185,ink)
        cyl(0,-.18,0,.094,.05,black,front)
        typeface(label,0,-.14,-.4,.33,ink)

def bench(w, height=.9, depth=.8, color=teal, faces=True):
    box(0,0,.07,w-.1,depth-.13,.14,black,.008)
    box(0,0,(height+.055)/2,w-.05,depth-.07,height-.145,color,.012)
    # The timber carcass stops under the slate so the two tops never share a plane.
    box(0,0,height-.053,w,depth,.066,wood,.012)
    box(0,0,height-.011,w+.012,depth+.012,.022,work,.005)
    if faces:
        count=max(1,round(w/.56))
        for i in range(count):
            x=w*(i+.5)/count-w/2
            for z,h in [(.37,.45),(.705,.19)]:
                y=-depth/2+.024
                box(x,y,z,w/count-.033,.032,h,color,.006)
                pull(x,y-.02,z+(.158 if h>.2 else 0))
            for z in (.21,.5): cyl(x-w/count/2+.032,y-.02,z,.008,.075,steel,n=10)

def smooth(points, n=12):
    """A dense run of points along a curve through the given ones."""
    p=[Vector(q) for q in points];p=[p[0]*2-p[1]]+p+[p[-1]*2-p[-2]];out=[]
    for a,b,c,d in zip(p,p[1:],p[2:],p[3:]):
        for k in range(n):
            t=k/n
            out.append(.5*(b*2+(c-a)*t+(a*2-b*5+c*4-d)*t*t+(b*3-a-c*3+d)*t**3))
    return [tuple(q) for q in out+[p[-2]]]

def clipboard(x,y,z,title,angle=0,rot=flat):
    # The game prints the top sheet of every board over this stack.
    with group((x,y,z),rot), group(rot=(0,0,angle)):
        box(0,0,.006,.244,.332,.012,hide,.006)
        box(0,0,.014,.215,.307,.005,linen,.001)
        box(0,.148,.023,.104,.043,.012,steel,.005)
        box(0,.128,.025,.092,.006,.012,black)


def jar(x,y,z,h,m,label=''):
    with group((x,y,z),scale=(h,h,h)):
        lathe(0,0,0,[(0,0),(.19,0),(.217,.02),(.22,.063),(.22,.65),(.207,.708),(.15,.77),(.095,.79),(.09,.9)],m,24)
        cyl(0,0,.926,.117,.148,black,b=.014,n=20)
        ring(0,0,.863,.119,.009,aged,n=18)
        if label:
            lathe(0,0,.37,[(.223,-.16),(.223,.16)],paper,24)
            for s in (-1,1):ring(0,0,.37+s*.132,.223,.007,red,n=24)
            typeface(label,0,-.226,.37,.094,ink)

def strip(x,y,z,w,tint='b7e7ff',power=18,glow=day,throw=0):
    """A tube fitting. `throw` turns its hood away from the wall (radians)."""
    box(x,y,z,w,.165,.083,teal,.016)
    for dy in (-.036,.036):
        cyl(x,y+dy,z-.055,.0185,w-.13,glow,side)
        for s in (-1,1):
            # Darkened tube ends, aluminium caps.
            cyl(x+s*(w/2-.069),y+dy,z-.055,.0187,.012,dim_ruby if glow is ruby else aged,side)
            cyl(x+s*(w/2-.055),y+dy,z-.055,.0192,.020,silver,side)
    box(x,y,z-.030,w-.07,.152,.006,cream if glow is not ruby else red,.002)
    for s in (-1,1):
        box(x+s*(w/2-.024),y,z-.044,.046,.15,.058,silver,.007)
    light((x,y,z-.096),power,tint,w,(x,y-tan(throw),z-1.096),.14)

def bulkhead(x,y,z,m=opalescent,tint='ffb564'):
    with group((x,y,z)):
        cyl(0,0,0,.145,.092,iron,front,.008)
        with up_close():
            ring(0,-.051,0,.128,.012,brass,front,72)
            # A pressed glass bowl, seated under the ring.
            lathe(0,-.050,0,[(.120*cos(k*pi/28),.079*sin(k*pi/28)) for k in range(15)],m,72,front)
        # The guard: bars bent to one dome, a rib across them, and each end let
        # into a boss on the brass ring.
        dome=lambda u,v:-.054-.093*max(0,1-(u*u+v*v)/.1295**2)**.5
        with up_close():
            for i in range(-2,3):
                v=i*.041;a=(.1295**2-v*v)**.5
                tube([(-a*cos(k*pi/24),dome(a*cos(k*pi/24),v),v) for k in range(25)],.0046,iron)
                for s in (-1,1):cyl(s*a*.995,-.0605,v,.0085,.016,iron,front,.002,20)
            tube([(0,dome(0,.1295*cos(k*pi/24))-.007,.1295*cos(k*pi/24)) for k in range(25)],.0042,iron)
            for s in (-1,1):cyl(0,-.0605,s*.129,.0085,.016,iron,front,.002,20)
        light((0,-.30,0),17,tint,.24)

def socket(gangs=1,plug=None,m=cream):
    """A British 13 amp socket: a plate on its box, a rocker over each outlet,
    the long earth slot above the other two. Front to -Y, back at y=0."""
    w=.086 if gangs==1 else .146
    box(0,-.006,0,w,.012,.086,m,.0035)
    for s in (-1,1):cyl(s*.0302,-.0125,0,.0032,.0012,brass,front,n=16)
    for i in range(gangs):
        x=0 if gangs==1 else (i-.5)*.0712
        box(x,-.0128,.027,.0105,.0050,.019,ivory,.0015,(.16,0,0))
        box(x,-.0128,.0330,.0060,.0052,.0022,red,.0004,(.16,0,0))
        box(x,-.0122,.0065,.0044,.0010,.0086,black,.0003)
        for s in (-1,1):box(x+s*.0111,-.0122,-.0155,.0074,.0010,.0044,black,.0003)
        if plug==i:plug_top(x,-.012,-.0065)

def plug_top(x,y,z):
    """A moulded three-pin plug pushed home, cord away downward."""
    with group((x,y,z)):
        from forms import loft,rrect
        with group(rot=(pi/2,0,0)):
            loft([rrect(.050,.050,.012,6,0),rrect(.050,.050,.012,6,.012),rrect(.044,.046,.012,6,.020),rrect(.034,.040,.011,6,.025)],black)
        cyl(0,-.014,-.030,.0058,.018,black,b=.001,n=20)
