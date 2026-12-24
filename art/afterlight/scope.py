"""The bench microscope: a cast limb on a rounded foot, a four-lens turret
whose working objective stands on the axis, and an inclined binocular head.
Metres. Optical axis x=0, y=-.053; the observer sits toward -Y."""
from workshop import *
from benchwork import slide
from forms import loft, rrect

crackle = material('Crackle lacquer','1d2324',.46,.08,coat=.2)
field = material('Field lens','fff1d2',emit=('ffdfae',1.6))
AXIS = -.053

def limb(spine, m, power=3.0, n=40, steps=7):
    """A casting swept in the YZ plane. Each entry of the spine is
    (y, z, half width, half depth); the section is a soft-cornered oval."""
    p=[Vector(q) for q in spine]
    p=[p[0]*2-p[1]]+p+[p[-1]*2-p[-2]];run=[]
    for a,b,c,d in zip(p,p[1:],p[2:],p[3:]):
        for k in range(steps):
            t=k/steps
            run.append(.5*(b*2+(c-a)*t+(a*2-b*5+c*4-d)*t*t+(b*3-a-c*3+d)*t**3))
    run.append(p[-2])
    out=[]
    for i,q in enumerate(run):
        a,b=run[max(0,i-1)],run[min(len(run)-1,i+1)]
        dy,dz=b[0]-a[0],b[1]-a[1];l=(dy*dy+dz*dz)**.5
        ny,nz=-dz/l,dy/l
        ring_=[]
        for k in range(n):
            t=k*tau/n;c,s=cos(t),sin(t)
            u=abs(c)**(2/power)*(1 if c>=0 else -1)*q[2]
            v=abs(s)**(2/power)*(1 if s>=0 else -1)*q[3]
            ring_.append((u,q[0]+ny*v,q[1]+nz*v))
        out.append(ring_)
    loft(out,m)

def objective(length,band,tip):
    """Hangs down from z=0: thread collar, barrel, colour band, nose."""
    e=length
    lathe(0,0,0,[(0,-e),(tip*.55,-e),(tip,-e+.0015),(.0088,-e+.012),(.0120,-e+.018),(.0122,-e+.026)],steel,40)
    lathe(0,0,0,[(.0122,-e+.026),(.0126,-e+.0265),(.0126,-e+.0305),(.0122,-e+.031)],band,40)
    lathe(0,0,0,[(.0122,-e+.031),(.0122,-.014),(.0140,-.012),(.0140,-.002),(.0118,0),(0,0)],silver,40)
    for i in range(30):
        a=i*tau/30;box(.0140*sin(a),.0140*cos(a),-.007,.0010,.0012,.0080,steel,.0002,(0,0,-a))
    cyl(0,0,-e-.0004,tip*.5,.0010,lens,n=20)

def microscope():
    with item('scope'), up_close():
        # Foot: a low rounded casting on rubber pads, dished at the front.
        loft([rrect(.226,.330,.052,8,.006,0,0),rrect(.246,.350,.060,8,.009),rrect(.252,.356,.062,8,.016),rrect(.250,.354,.061,8,.030),
              rrect(.240,.344,.058,8,.040),rrect(.220,.324,.050,8,.0455),rrect(.190,.294,.040,8,.0470)],cream)
        for x in (-.090,.090):
            for y in (-.140,.140):cyl(x,y,.0045,.015,.009,rubber)
        limb([(.0950,.0430,.0600,.0440),(.0962,.0560,.0560,.0425),(.1020,.0700,.0470,.0385),(.112,.092,.0395,.0350),(.1175,.150,.0335,.0265),(.1185,.213,.0325,.0260),
              (.1155,.290,.0310,.0245),(.1010,.360,.0315,.0255),(.0660,.412,.0340,.0270),(.0100,.438,.0370,.0270),(-.0300,.4440,.0390,.0265)],cream)
        # The limb stands on a cast plinth that beds down on the flat of the foot.
        loft([rrect(.138,.104,.040,12,z,0,.0935) for z in (.0440,.0469,.0474,.0486,.0498)]+[rrect(.136,.102,.039,12,.0510,0,.0935),rrect(.131,.097,.037,12,.0516,0,.0935),rrect(.110,.078,.030,12,.0517,0,.0935)],cream)
        # Field lamp in the foot, with a knurled collar and iris.
        lathe(0,AXIS,.046,[(.052,0),(.052,.004),(.045,.007),(.0405,.010),(.0405,.026),(.0385,.028),(.0300,.028),(.0290,.0245),(0,.0245)],crackle,64)
        for i in range(48):
            a=i*tau/48;box(.0405*sin(a),AXIS+.0405*cos(a),.064,.0014,.0016,.0130,black,.0003,(0,0,-a))
        cyl(0,AXIS,.0712,.0285,.0010,field,n=48)
        ring(0,AXIS,.0738,.0292,.0011,steel,n=48)
        # Focus block: a boss through the limb, coarse wheels, fine inside them.
        cyl(0,.113,.213,.0315,.100,cream,side,.003,48)
        cyl(0,.113,.213,.0090,.270,steel,side,n=24)
        for s in (-1,1):
            cyl(s*.056,.113,.213,.0265,.012,steel,side,.002,48)
            cyl(s*.099,.113,.213,.0430,.026,crackle,side,.003,64)
            cyl(s*.1125,.113,.213,.0330,.003,steel,side,.0008,48)
            cyl(s*.127,.113,.213,.0190,.026,brass,side,.001,36)
            for i in range(60):
                a=i*tau/60
                cyl(s*.099,.113+.0428*sin(a),.213+.0428*cos(a),.0012,.0215,crackle,side,n=8)
        # Stage on its bracket, with a mechanical holder and drop controls.
        box(0,.062,.197,.070,.066,.020,cream,.005)
        loft([rrect(.206,.176,.010,6,.196,0,-.036),rrect(.212,.182,.012,6,.199,0,-.036),rrect(.212,.182,.012,6,.213,0,-.036),rrect(.208,.178,.010,6,.216,0,-.036)],crackle)
        box(0,-.036,.2172,.196,.166,.0024,black,.0010)
        cyl(0,AXIS,.2186,.0150,.0010,field,n=36)
        ring(0,AXIS,.2188,.0158,.0009,steel,n=36)
        box(0,-.050,.2205,.134,.057,.0050,lens,.0010)
        box(0,.0095,.2235,.176,.012,.009,steel,.002)
        for i in range(29):box(-.070+i*.005,.0034,.2284,.0005,.004 if i%5 else .007,.0004,black,0)
        for x,q in ((-.074,.12),(.074,-.12)):
            box(x,-.030,.2255,.0085,.078,.0065,steel,.0015,(0,0,q))
            cyl(x-.004*(1 if x>0 else -1),-.068,.2255,.0055,.0065,steel,n=20)
        for z,r in ((.181,.0125),(.162,.0095)):
            cyl(.088,-.004,z,r,.013,crackle,b=.0015,n=36)
            for i in range(24):
                a=i*tau/24;cyl(.088+r*sin(a),-.004+r*cos(a),z,.0007,.011,crackle,n=6)
        cyl(.088,-.004,.176,.0045,.050,steel,n=16)
        slide()
        # Condenser with its iris lever, racked on a small bracket.
        lathe(0,AXIS,.112,[(0,0),(.026,0),(.0285,.003),(.0285,.030),(.0330,.033),(.0330,.060),(.0290,.066),(.0190,.080),(0,.082)],steel,56)
        ring(0,AXIS,.128,.0288,.0020,crackle,n=56)
        bar((.026,AXIS-.010,.128),(.052,AXIS-.022,.126),.0016,steel);ball(.054,AXIS-.023,.126,.0036,.0036,.0036,black)
        box(0,.026,.155,.030,.110,.014,cream,.004)
        # Nosepiece: the working lens hangs plumb, the others lean to the limb.
        lathe(0,AXIS,.360,[(0,0),(.036,0),(.0385,.003),(.0385,.026),(.0355,.030),(.0355,.060)],steel,64)
        lathe(0,AXIS,.405,[(.0360,0),(.0440,.006),(.0460,.014),(.0460,.066),(.0430,.074),(0,.074)],cream,72)
        lean=.30
        with group((0,AXIS,.430),(lean,0,0)):
            lathe(0,0,0,[(0,-.115),(.020,-.112),(.042,-.101),(.0485,-.091),(.0485,-.083),(.0455,-.078),(.0300,-.062),(0,-.060)],steel,64)
            for i in range(48):
                a=i*tau/48;box(.0485*sin(a),.0485*cos(a),-.087,.0018,.0016,.0065,silver,.0003,(0,0,-a))
            cyl(0,0,-.1155,.0070,.004,brass,n=24)
            for i,(l,m,t) in enumerate([(.079,red,.0062),(.052,ivory,.0090),(.060,orange,.0078),(.072,blue,.0068)]):
                with group(rot=(0,0,i*pi/2)),group(rot=(-lean,0,0)),group((0,0,-.1035)):objective(l,m,t)
        # Inclined binocular head on its dovetail ring.
        ring(0,AXIS,.4815,.0425,.0024,steel,n=64)
        cyl(.0480,AXIS,.4700,.0050,.012,brass,side,n=20)
        with group((0,AXIS,.4890),(.58,0,0)):
            loft([rrect(.074,.074,.036,8,-.020,0,.004),rrect(.084,.080,.036,8,.002,0,.004),rrect(.116,.080,.034,8,.018),rrect(.134,.078,.032,8,.030),
                  rrect(.138,.078,.032,8,.040),rrect(.138,.078,.032,8,.058),rrect(.134,.074,.030,8,.063),rrect(.126,.066,.026,8,.0652)],cream)
            box(0,0,.0660,.030,.044,.004,steel,.0015)
            cyl(0,-.0395,.046,.0125,.008,crackle,front,.0015,36)
            for x in (-.0325,.0325):
                lathe(x,0,.0645,[(.0215,0),(.0215,.003),(.0185,.005),(.0165,.006),(.0165,.058),(.0158,.059)],crackle,48)
                lathe(x,0,.1210,[(.0158,0),(.0178,.001),(.0182,.004),(.0182,.013),(.0172,.015),(.0172,.022)],steel,48)
                lathe(x,0,.1430,[(.0172,0),(.0196,.003),(.0204,.010),(.0208,.020),(.0200,.0225),(.0172,.0225),(.0150,.0165)],rubber,48)
                cyl(x,0,.1590,.0152,.0014,lens,n=36)
                ball(x,0,.1590,.0140,.0140,.0032,lens)
        plaque('LEITH   40x',0,-.1765,.025,.112,.022)
        cyl(0,.1795,.026,.0085,.012,black,front,n=24)
        light((0,-.05,.259),.34,'8acfff',.045)
