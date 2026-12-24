"""Small-scale fittings for the island. Dimensions in metres, bench height .919."""
from workshop import *
from forms import loft, rrect

nickel = material("Brushed nickel", "a6a9a2", .32, .67)
chrome = material("Worn chrome", "8d9290", .40, .80)
satin = material("Satin nickel cell", "8b8f8a", .56, .55)
basin = material("Glaze wash basin", "556966", .22, .46, coat=.4)
glint = material("Glaze prism edge", "9bb8b7", .13, .46, coat=.58)
shard = material("Glaze flint", "4f9197", .08, .41, coat=.64)
lead = material("Pencil lead", "3d3a31", .45, .11)


def slab(w,d,z,h,r,m,hole=None):
    """A block with rounded edges and flat faces, such as a worktop, cut
    through for a sink if asked. Its faces are cut on the lines of the hole, so that the floor of
    the sink and each part of the top get a light chart of their own."""
    turn=[(1-sin(i*pi/2/6),1-cos(i*pi/2/6)) for i in range(7)]
    rim=lambda q,at:rrect(w-2*q*r,d-2*q*r,max(r*(1-q),.0002),6,at)
    # The edge runs on a little way under each face. The faces have fewer points
    # along it, and between two of them a pixel of the dark inside would show.
    under=1+.003/r
    loft([rim(under,z-h/2+.0005)]+[rim(q,z-h/2+r*u) for q,u in turn]+[rim(q,z+h/2-r*u) for q,u in reversed(turn)]+[rim(under,z+h/2-.0005)],m,cap=(False,False))
    if not hole:
        x,y=w/2-r,d/2-r
        for s in (-1,1):mesh('Slab',[(-x,-y,z+s*h/2),(x,-y,z+s*h/2),(x,y,z+s*h/2),(-x,y,z+s*h/2)],[(0,1,2,3) if s>0 else (3,2,1,0)],m,False)
        return
    x0,x1,y0,y1=hole;xs=(-w/2+r,x0,x1,w/2-r);ys=(-d/2+r,y0,y1,d/2-r)
    verts=[(x,y,z+s*h/2) for s in (-1,1) for y in ys for x in xs];faces=[]
    for s in (0,16):
        for j in range(3):
            for i in range(3):
                if i==j==1:continue
                a=s+j*4+i;faces.append((a,a+1,a+5,a+4) if s else (a,a+4,a+5,a+1))
    for a,b in ((5,6),(6,10),(10,9),(9,5)):faces.append((b,a,a+16,b+16))
    mesh('Worktop',verts,faces,m,False)


def worktop(white):
    # The metal lip of the wash station overlaps the cut.
    for z,w,d,h,m,r in [(.856,3.004,1.18,.078,work,.012),(.899,3.022,1.192,.04,white,.008)]:
        slab(w,d,z,h,r,m,(1.11,1.45,.118,.406))
    with item('wash'),group((1.28,.262,.919)),up_close():
        box(0,0,-.056,.347,.291,.015,basin,.006)
        for s in (-1,1):
            box(s*.167,0,-.042,.014,.292,.104,basin,.005)
            box(0,s*.138,-.042,.334,.014,.104,basin,.005)
            box(0,s*.144,.004,.372,.026,.013,nickel,.005)
            box(s*.174,0,.004,.024,.303,.013,nickel,.005)
        cyl(.014,.037,-.046,.034,.006,rubber)
        ring(.014,.037,-.043,.031,.003,nickel)
        cyl(.014,.037,-.042,.026,.002,silver)
        for i in range(10):
            a=i*tau/10
            cyl(.014+.017*sin(a),.037+.017*cos(a),-.040,.003,.002,black,n=10)
        cyl(.014,.037,-.039,.004,.002,steel, n=6)
        cyl(-.082,.064,-.035,.036,.025,rubber,b=.004)
        ring(-.082,.064,-.02,.011,.002,brass,front)
        # Beaded plug chain, slack on the basin floor and up to its eyelet.
        chain=smooth([(-.082,.064,-.012),(-.094,.082,-.034),(-.112,.103,-.045),
                      (-.108,.121,-.041),(-.094,.1285,-.012),(-.088,.131,.008),(-.086,.141,.0135)],14)
        tube(chain[::3]+chain[-1:],.0011,brass)
        gone=0
        for a,b in zip(chain,chain[1:]):
            gone+=(Vector(b)-Vector(a)).length
            if gone>=.0058:
                gone=0;ball(*b,.0025,.0025,.0025,brass)
        ring(-.086,.143,.0125,.0045,.0012,brass)
        # Diamond scoring wheel laid in the front corner of the sink.
        with group((.028,-.074,-.037),(0,0,-.24)):
            cyl(.026,0,0,.011,.143,wood,side)
            cyl(-.039,0,0,.0115,.038,brass,side)
            box(-.069,0,0,.037,.013,.015,steel,.002)
            cyl(-.084,0,-.002,.011,.005,iron,front)
            cyl(-.084,0,-.002,.004,.009,silver,front)
        # Spout, union nuts and hot/cold ceramic buttons.
        cyl(0,.238,.12,.047,.061,chrome)
        arc=[(0,.149+.089*cos(k*pi/20),.385+.089*sin(k*pi/20)) for k in range(21)]
        tube([(0,.238,.135),*arc],.016,chrome,res=5)
        cyl(0,.06,.397,.021,.049,brass)
        cyl(0,.06,.38,.022,.019,nickel,b=.003,n=8)
        cyl(0,.06,.37,.015,.003,black)
        for s in (-1,1):
            cyl(s*.049,.237,.203,.017,.089,chrome,side)
            cyl(s*.096,.237,.203,.038,.026,blue if s==-1 else red,side)
            cyl(s*.096,.237,.203,.011,.099,steel)
            cyl(s*.112,.237,.203,.019,.008,cream,side)
            for dz in (-.052,.052):ball(s*.096,.237,.203+dz,.014,.014,.014,steel)
        for z in (.148,.165,.259):
            cyl(0,.238,z,.024,.009,brass,n=8)


def bath_service():
    # Distilled water feed from the wall side of the service rail.
    with item('bath'),up_close():
        cyl(-1.311,.49,1.039,.042,.049,steel)
        tube([(-1.311,.49,1.045),(-1.311,.49,1.29),(-1.302,.49,1.318),(-1.208,.49,1.318)],.012,copper,bezier=True)
        cyl(-1.237,.49,1.318,.023,.077,aged,side,.006,n=8)
        cyl(-1.236,.49,1.357,.007,.062,nickel)
        ring(-1.236,.49,1.39,.041,.006,red)
        for i in range(3):
            a=i*tau/3
            bar((-1.236,.49,1.39),(-1.236+.041*cos(a),.49+.041*sin(a),1.39),.004,red)
        tube([(-1.216,.49,1.318),(-1.048,.49,1.272),(-.943,.444,1.164),(-.938,.363,1.005)],.009,rubber,bezier=True)
        for z in (1.076,1.213):
            cyl(-1.311,.49,z,.023,.023,brass,n=6)
        gauge(-1.312,.459,1.198,.067,'PSI')


def slide():
    # Small wedge cut out of the notched end. The stage can be inspected
    # from both sides, so the wedge has a real rim, bottom and broken facets.
    with item('mov-slide'),group((0,-.05,.232)):
        edge=[(-.052,-.022),(.023,-.022),(.029,-.016),(.033,-.019),(.036,-.014),
              (.046,-.013),(.045,.002),(.051,.013),(.042,.021),(-.052,.021),(-.052,.006),(-.044,0),(-.052,-.006)]
        n=len(edge)
        pts=[(x,y,z) for z in (0,.004) for x,y in edge]
        faces=[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
        mesh('Flint',pts,[tuple(range(n-1,-1,-1)),tuple(range(n,2*n)),*faces],shard)
        tube(pts[n:],.00065,glint,closed=True)
        tube([(.034,-.017,.0043),(.024,-.007,.0043),(.027,-.003,.0043),(.014,.002,.0043)],.00043,glint)
    for s in (-1,1):
        cyl(.064*s,-.007,.237,.006,.008,brass,n=8)
        box(s*.058,-.074,.235,.024,.007,.004,silver,.001)
        cyl(s*.064,-.074,.239,.003,.004,steel)
    with item('mov-focus'):
        for s in (-1,1):
            cyl(s*.146,.113,.213,.024,.015,black,side,.002)
            for i in range(32):
                a=i*tau/32
                cyl(s*.146,.113+.024*sin(a),.213+.024*cos(a),.0012,.012,silver if i%8==0 else iron,side,n=6)
            cyl(s*.155,.113,.213,.015,.004,brass,side)
            box(s*.158,.113,.227,.002,.003,.016,ivory,.0005)


def task_details():
    # Adjustment thumb nut, sprung linkage, and the cord to the utility rail.
    for s in (-1,1):
        cyl(.196,.055+s*.041,.458,.012,.016,silver,front,.002,12)
        # The springs lie inside the parallelogram arms.
        pts=[]
        for i in range(169):
            t=i/168
            a=t*14*tau
            pts.append((.038+.089*t+.004*cos(a),s*.016+.01+.024*t+.005*sin(a),.155+.155*t-.0026*cos(a)))
        tube(pts,.0011,steel,res=1)
        bar((0,s*.016,.096),pts[0],.0025,steel)
        bar(pts[-1],(.196,.055+s*.016,.458),.0025,steel)
    tube([(0,.025,.031),(.037,.083,.009),(.11,.135,.007),(.15,.17,.045),(.139,.2,.057)],.005,rubber,bezier=True)
    cyl(.139,.212,.057,.023,.031,black,front)
    box(.084,-.053,.07,.024,.023,.015,red,.003)
    for i in range(5):
        x=.034+.008*i
        box(x,-.086,.048,.004,.014,.003,brass,.001,(0,0,-.42))


def optics_tools():
    # Bench loupe, a sliding steel rule and field tweezers within reach.
    with item("slides"),group((-.292,-.234,.919),(0,0,.227)),up_close():
        cyl(0,0,.022,.053,.042,black,b=.003)
        cyl(0,0,.043,.049,.013,brass)
        cyl(0,0,.049,.046,.008,iron)
        ball(0,0,.053,.039,.039,.009,lens)
        ring(0,0,.053,.042,.002,silver)
        for i in range(32):
            a=i*tau/32
            cyl(.053*sin(a),.053*cos(a),.022,.0012,.031,iron,n=6)
        with group((.022,-.113,0),(0,0,-.132)):
            box(0,0,.002,.28,.025,.004,nickel,.001)
            for i in range(51):
                box(-.125+i*.005,.008,.0042,.00062,.01 if i%2==0 else .005,.0004,ink,0)
            for i in range(6):
                typeface(str(i*5),-.125+i*.05,-.005,.0045,.007,ink,flat)
            cyl(.135,0,.0045,.0028,.001,iron)
        for s in (-1,1):
            tube([(.138,.081,.006),(.131,.063,.006),(.104+.007*s,-.028,.006),
                  (.1+.004*s,-.06,.006),(.098+.003*s,-.065,.009)],.0026,nickel)
