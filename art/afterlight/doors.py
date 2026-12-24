"""The two storm doors: rolled steel plate on a pressed frame, a quick-acting
handwheel that throws a dog into each jamb, wedge cleats round the edge and a
deadlight you can see through. Each leaf slides into the wall beside it."""
from workshop import *
from forms import loft, rrect

plate=material('Storm door enamel','2a5b5c',.38,.18,coat=.24)
flange=material('Storm door flange enamel','41706c',.36,.18,coat=.2)
scuff=material('Kick plate steel','8d938e',.46,.62)
bronze_=material('Porthole bronze','8a5a2c',.34,.78)
gasket=material('Door gasket rubber','101314',.72)
portglass=material('Deadlight glass','b9d2cf',.08,.2,coat=.6)
warn=material('Warning enamel','d9701a',.42,.12,coat=.15)
# The leaf: half width, height, porthole centre and clear radius, wheel height.
HALF,TALL,EYE,CLEAR,WHEEL=.683,2.305,1.690,.205,1.045

def pierced(y,sign,depth=.012):
    """One skin of the leaf, with a real round hole in it."""
    n=96;rim_,edge,clear=[],[],[]
    for i in range(n):
        a=i*tau/n;c,s=cos(a),sin(a)
        rim_.append((CLEAR*c,y,EYE+CLEAR*s))
        # The next ring lies just clear of the clamp, so its light is its own.
        clear.append(((CLEAR+.066)*c,y,EYE+(CLEAR+.066)*s))
        # Out to a square round the hole, so the seam to the flat plate is straight.
        k=.300/max(abs(c),abs(s));edge.append((k*c,y,EYE+k*s))
    mid=[tuple(p+(q-p)*.5 for p,q in zip(a,b)) for a,b in zip(clear,edge)]
    verts=rim_+clear+mid+edge;faces=[]
    for r in (0,n,2*n):
        for i in range(n):
            j=(i+1)%n;f=(r+i,r+j,r+n+j,r+n+i)
            faces.append(f if sign>0 else f[::-1])
    mesh('Leaf',verts,faces,plate)
    x0,x1,z0,z1=-HALF+.03,HALF-.03,.03,TALL-.03
    # No rib crosses a seam between these, so the shade along it never breaks.
    lo,hi,top=EYE-.30,EYE+.30,2.103
    for a,b,c,d in ((x0,x1,z0,lo),(x0,x1,top,z1),(x0,-.30,lo,top),(.30,x1,lo,top),(-.30,.30,hi,top)):
        nx,nz=max(1,round((b-a)/.16)),max(1,round((d-c)/.16))
        v=[(a+(b-a)*i/nx,y,c+(d-c)*j/nz) for j in range(nz+1) for i in range(nx+1)]
        f=[]
        for j in range(nz):
            for i in range(nx):
                q=j*(nx+1)+i;q=(q,q+1,q+nx+2,q+nx+1)
                f.append(q if sign<0 else q[::-1])
        mesh('Leaf',v,f,plate)
    # A tape behind each seam, so no light finds a way through a pinhole. Flat
    # tapes, no solid core: its sides, seen edge on, drew hairlines down the door.
    y-=sign*.0025
    for a,b,c,d in ((x0,x1,lo-.012,lo+.012),(x0,x1,top-.012,top+.012),(-.312,-.288,lo,top),(.288,.312,lo,top),(-.30,.30,hi-.012,hi+.012)):
        q=[(a,y,c),(b,y,c),(b,y,d),(a,y,d)]
        mesh('Leaf',q,[(0,1,2,3) if sign<0 else (3,2,1,0)],plate)

def frame_():
    """The pressed channel round the leaf, one ring lofted across its depth."""
    w,h=2*HALF,TALL
    def loop(dx,y,r):
        return [(x,y,z+h/2+.0025) for x,z,_ in rrect(w-2*dx,h-2*dx,max(.004,r),7)]
    loft([loop(.074,-.026,.016),loop(.070,-.041,.018),loop(.064,-.047,.021),loop(.010,-.047,.030),loop(.003,-.044,.034),loop(0,-.037,.036),
          loop(0,.037,.036),loop(.003,.044,.034),loop(.010,.047,.030),loop(.064,.047,.021),loop(.070,.041,.018),loop(.074,.026,.016)],flange,cap=(False,False))

def swage(x0,z0,x1,z1,w=.056,h=.019):
    """A stiffening rib pressed out of the plate, with rounded ends."""
    y=-.0255;L=Vector((x1-x0,0,z1-z0));l=L.length;u=L/l;n=Vector((-u.z,0,u.x))
    c=Vector(((x0+x1)/2,y,(z0+z1)/2))
    def oval(k,out):
        a=w/2*k;s=l/2-w/2
        pts=[]
        for q in (1,-1):
            for i in range(9):
                t=-pi/2+i*pi/8
                pts.append(tuple(c+u*(q*(s+a*cos(t)))+n*(q*a*sin(t))+Vector((0,-out,0))))
        return pts
    # The skirt goes just under the plate, so no gap shows at its edge.
    loft([oval(1.02,-.0012),oval(1.0,.0002),oval(.93,h*.30),oval(.74,h*.78),oval(.45,h),oval(.12,h*1.03)],plate,cap=(False,True))

def cleat(x,z,turn):
    """A cast wedge dog on its pivot."""
    with group((x,-.047,z),(0,turn,0)):
        cyl(0,-.004,0,.020,.010,steel,front,.002,32)
        loft([[(p[0],-.006-p[1]*0,p[1]) for p in rrect(.030,.092,.013,6,0,0,.022)],[(p[0],-.017,p[1]) for p in rrect(.030,.092,.013,6,0,0,.022)],
              [(p[0],-.021,p[1]) for p in rrect(.022,.084,.010,6,0,0,.022)]],scuff)
        cyl(0,-.024,0,.0115,.009,bronze_,front,.002,6)

def deadlight():
    """Clamp ring, eight cap nuts and the bevel down to the glass, one side."""
    lathe(0,-.0255,EYE,[(CLEAR+.060,-.002),(CLEAR+.060,.014),(CLEAR+.057,.021),(CLEAR+.049,.0255),(CLEAR+.022,.0265),(CLEAR+.012,.022),(CLEAR+.005,.012),(CLEAR,-.002)],bronze_,96,front)
    ring(0,-.0300,EYE,CLEAR+.004,.0032,gasket,front,96)
    for i in range(10):
        a=(i+.5)*tau/10
        with group((( CLEAR+.036)*cos(a),-.050,EYE+(CLEAR+.036)*sin(a))):
            cyl(0,-.002,0,.0125,.004,bronze_,front,.001,24)
            cyl(0,-.008,0,.0100,.009,bronze_,front,.0012,6)
            ball(0,-.0125,0,.0080,.0060,.0080,bronze_,n=20)

def hub():
    """The boss the spindle turns in, bolted to the plate."""
    lathe(0,-.030,WHEEL,[(.058,0),(.058,.012),(.050,.018),(.034,.022),(.030,.050),(.024,.056),(0,.056)],scuff,56,front)

def handwheel():
    """One side's wheel, axis along Y, centred on the spindle."""
    n=5;R=.148;y=-.098
    ring(0,y,0,R,.0112,scuff,front,96)
    lathe(0,y+.008,0,[(0,-.006),(.033,-.004),(.036,.004),(.034,.018),(.024,.024),(0,.025)],scuff,48,front)
    for i in range(n):
        a=i*tau/n
        p=[(.028+(R-.036)*t, y-.006*sin(pi*t)) for t in (k/8 for k in range(9))]
        rings_=[]
        for r,yy in p:
            rad=.0088+.0040*((r-.075)/.075)**2
            rings_.append([(r*sin(a)+rad*cos(q)*cos(a),yy+.72*rad*sin(q),r*cos(a)-rad*cos(q)*sin(a)) for q in (k*tau/14 for k in range(14))])
        loft(rings_,scuff,cap=(False,False))
    cyl(0,y-.020,0,.0125,.012,bronze_,front,.002,6)
    # A dab of paint on one spoke shows which way it has been turned.
    tube([(R*sin(t),y,R*cos(t)) for t in (k*.05-.15 for k in range(7))],.0119,warn,res=4)

def face_():
    """Everything on one side of the leaf."""
    pierced(-.0255,-1)
    deadlight()
    hub()
    # Throw bars from the hub out to the jambs, in two guides each.
    for s in (-1,1):
        box(s*.330,-.046,WHEEL,.560,.011,.034,scuff,.0052)
        box(s*.625,-.054,WHEEL,.090,.022,.044,scuff,.005)
        for x in (.190,.480):
            box(s*x,-.055,WHEEL,.036,.014,.062,flange,.004)
            for z in (-.041,.041):
                box(s*x,-.036,WHEEL+z,.036,.022,.022,flange,.004)
                cyl(s*x,-.049,WHEEL+z,.0055,.004,steel,front,n=6)
        for z in (.52,1.46,1.98):cleat(s*.648,z,-s*pi/2)
    swage(-.50,1.335,.50,1.335,.046)
    swage(-.50,.760,.50,.760,.046)
    for s in (-1,1):swage(s*.50,1.52,s*.50,2.10,.046)
    swage(-.44,2.130,.44,2.130,.046)
    # The kick plate has met a good many boots.
    box(0,-.0290,.310,1.170,.005,.430,scuff,.002)
    for x in (-.560,-.187,.187,.560):
        for z in (.115,.505):cyl(x,-.0325,z,.0075,.003,steel,front,.001,20);
    with group((0,-.0265,1.264)):plate_sign('SHUT    AFTER    YOU',.600,.072)

def plate_sign(label,w,h):
    box(0,-.003,0,w,.006,h,ivory,.003)
    box(0,-.0062,0,w-.012,.0008,h-.012,warn,.002)
    typeface(label,0,-.0070,0,h*.56,ink)
    for s in (-1,1):cyl(s*(w/2-.014),-.0075,0,.0038,.002,brass,front,n=16)

def leaf(name):
    with item('mov-'+name),up_close():
        frame_()
        for q in (0,pi):
            with group(rot=(0,0,q)):face_()
        # The tunnel through the leaf, between its two rings.
        lathe(0,.0255,EYE,[(CLEAR,.051),(CLEAR,0)],gasket,96,front)
    with item('mov-'+name+'glass'):
        # Two faces of one thick, slightly domed pane.
        for q in (0,pi):
            with group(rot=(0,0,q)):
                lathe(0,-.004,EYE,[(CLEAR+.002,0),(CLEAR*.75,.0030),(CLEAR*.4,.0046),(0,.0052)],portglass,72,front)
    with item('mov-'+name+'wheel'),up_close():
        for q in (0,pi):
            with group((0,0,WHEEL),(0,0,q)):handwheel()

def hatch(name,title):
    with item(name),up_close():
        for s in (-1,1):
            # A rolled channel for a jamb, seal and coaming inside it.
            with group((s*.704,0,0)):
                loft([[(p[0],p[1],z) for p in rrect(.105-2*q,.417-2*q,.020,7)] for z,q in ((0,0),(2.34,0))],plate)
                for k in (-1,1):
                    box(-s*.054,k*.066,1.165,.010,.016,2.31,gasket,.003)
                    for j in range(8):
                        # Room for the keeper between the fourth and fifth.
                        with group((0,k*.2085,.118+j*.29+(.035 if j==4 else -.055 if j==3 else 0))):
                            cyl(0,k*.002,0,.0165,.004,steel,front,.001,24);cyl(0,k*.007,0,.0115,.008,steel,front,.0015,6)
                    # The keeper the dog slides into, scraped bright.
                    box(-s*.018,k*.2125,WHEEL,.060,.010,.120,scuff,.003)
                    box(-s*.030,k*.2180,WHEEL,.026,.006,.052,gasket,.002)
                    for z in (-.046,.046):cyl(-s*.012,k*.219,WHEEL+z,.0065,.005,steel,front,.001,6)
        loft([[(x,p[0],2.342+p[1]) for p in rrect(.419,.119,.022,7)] for x in (-.766,.766)],iron)
        plaque(title,0,-.174,2.543,1.536,.209,teal)
        box(0,-.127,2.737,1.048,.147,.103,iron,.009)
        cyl(0,-.194,2.737,.034,.93,dial,side,n=40)
        for i in range(-3,4):ring(i*.145,-.194,2.737,.037,.0045,iron,side,n=32)
        for s in (-1,1):cyl(s*.48,-.194,2.737,.042,.05,iron,side,n=32)
        light((0,-.29,2.727),9,'ff9942',.43)
        # Sill: a brass tread each side of the gasket.
        for y in (-.11,.11):
            box(0,y,.006,1.300,.064,.012,brass,.003)
            for i in range(9):box(-.56+i*.14,y,.0125,.090,.007,.0025,iron,.001)
    leaf(name)
