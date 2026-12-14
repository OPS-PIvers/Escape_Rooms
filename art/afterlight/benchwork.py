"""Small-scale fittings for the island. Dimensions in metres, bench height .919."""
from workshop import *

nickel = material("Brushed nickel", "a6a9a2", .32, .67)
basin = material("Glaze wash basin", "556966", .22, .46, coat=.4)
glint = material("Glaze prism edge", "9bb8b7", .13, .46, coat=.58)
shard = material("Glaze flint", "4f9197", .08, .41, coat=.64)
lead = material("Pencil lead", "3d3a31", .45, .11)


def worktop(white):
    # Split the two slabs at the wash station so even the floor of the
    # basin receives its own light chart. The metal lip overlaps the cuts.
    for z,w,d,h,m,r in [(.856,3.004,1.18,.078,work,.012),(.899,3.022,1.192,.04,white,.008)]:
        box((1.11-w/2)/2,0,z,w/2+1.11,d,h,m,r)
        box((1.45+w/2)/2,0,z,w/2-1.45,d,h,m,r)
        for a,b in [(-d/2,.118),(.406,d/2)]:
            box(1.28,(a+b)/2,z,.34,b-a,h,m,r)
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
        # Beaded plug chain looped over the back lip.
        points=[(-.082,.064,-.014),(-.12,.081,-.044),(-.143,.127,-.04),
                (-.141,.143,.015),(-.118,.173,.083),(-.073,.18,.10)]
        tube(points,.0016,brass,bezier=True)
        for a,b in zip(points,points[1:]):
            for j in range(6):
                x,y,z=Vector(a).lerp(Vector(b),j/6)
                ball(x,y,z,.003,.003,.003,brass)
        # Diamond scoring wheel laid in the front corner of the sink.
        with group((.028,-.074,-.037),(0,0,-.24)):
            cyl(.026,0,0,.011,.143,wood,side)
            cyl(-.039,0,0,.0115,.038,brass,side)
            box(-.069,0,0,.037,.013,.015,steel,.002)
            cyl(-.084,0,-.002,.011,.005,iron,front)
            cyl(-.084,0,-.002,.004,.009,silver,front)
        # Spout, union nuts and hot/cold ceramic buttons.
        cyl(0,.238,.12,.047,.061,steel)
        tube([(0,.238,.135),(0,.238,.399),(0,.216,.456),(0,.085,.456),(0,.060,.416)],.017,silver,bezier=True)
        cyl(0,.06,.397,.021,.049,brass)
        cyl(0,.06,.38,.022,.019,nickel,b=.003,n=8)
        cyl(0,.06,.37,.015,.003,black)
        for s in (-1,1):
            cyl(s*.049,.237,.203,.017,.089,steel,side)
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
    tube([(0,.025,.031),(.037,.083,.009),(.171,.124,.007),(.226,.171,.067),(.157,.177,.068)],.005,rubber,bezier=True)
    cyl(.157,.191,.057,.023,.031,black,front)
    with item("mov-switch"):
        box(.084,-.053,.07,.024,.028,.015,red,.003)
        box(.084,-.045,.077,.014,.004,.002,ivory)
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

# A used linen cloth, looped over the right-hand pull. The two free edges
# are different lengths, and the indigo woven bands follow the warp.
cloth = material("Tarpaulin linen", "d9cda8", .86)
indigo = material("Tarpaulin indigo", "324d59", .83)
gasket = material("Pressed seam", "173135", .56, .26)


def drying_cloth():
    with item("cloth"), group((1.148,-.613,.713)),up_close():
        cols, rows = 30, 30
        def point(i,j):
            u=i/cols-.5
            t=j/rows
            fold=.009*sin(u*26+t*3.7)+.003*cos(u*47-t*9)
            x=.172*u+t*(.016+.024*u)+.002*sin(t*12+u*6)
            if j<0:
                a=-j*pi/10
                return (x,-.016*cos(a),.017*sin(a))
            z=-t*(.278+.016*u+.003*sin(u*9))
            return (x,-.016+t*(fold*2.22-.023)+.0034*t*t*sin(u*25),z)
        points=[point(i,j) for j in range(-5,rows+1) for i in range(cols+1)]
        # Use separate face sets for the two colours. No floating decals.
        fabrics=[[],[]]
        for j in range(-5,rows):
            for i in range(cols):
                k=(j+5)*(cols+1)+i
                face=(k,k+cols+1,k+cols+2,k+1)
                dark=i in (2,4,5,24,25,27) or j in (25,27)
                fabrics[dark].extend((face,face[::-1]))
        for m,quads in zip((cloth,indigo),fabrics):
            mesh("Linen",points,quads,m,False)
        for i in (0,cols):
            tube([point(i,j) for j in range(-5,rows+1)],.0015,cloth,res=1)
        tube([point(i,rows) for i in range(cols+1)],.002,cloth,res=1)
        # The quieter, shorter fold behind the front.
        back=[point(i,-5) for i in range(cols+1)]
        back+=[(x+.023,.009,-.201+.026*x) for x,_,_ in back]
        mesh("Back fold",back,[(i,i+cols+1,i+cols+2,i+1) for i in range(cols)],cloth)


def foundry():
    # Pressed lips, a metal keeper around each lock and kick plates.
    with item("desk"),up_close():
        for s in (-1,1):
            with group(rot=(0,0,pi if s==1 else 0)):
                box(0,-.514,.083,2.773,.016,.074,steel,.005)
                for i in range(11):
                    cyl(-1.32+i*.264,-.524,.082,.006,.004,aged,front,n=12)
                for j in range(5):
                    x=(j-2)*.574
                    for z,h,m in ((.378,.422,cream),(.713,.19,mint)):
                        if j==2 and z>.5 and s==-1: continue
                        for side_ in (-1,1):
                            box(x,-.576,z+side_*(h*.5-.013),.515,.006,.008,m,.003)
                            box(x+side_*.259,-.576,z,.009,.006,h-.02,m,.003)
                    cyl(x+.207,-.58,.538,.024,.014,nickel,front,.002,24)
                    cyl(x+.207,-.588,.538,.017,.008,aged,front,.002,20)
                    box(x+.207,-.593,.538,.004,.002,.019,black,.001,(0,.083*j,0))
                    for z in (.239,.487):
                        for dz in (-.027,.027):
                            ring(x-.24,-.58,z+dz,.011,.002,aged,n=12)
                    if j in (0,4):
                        for k in range(4):
                            box(x,-.58,.229+k*.034,.255,.008,.008,mint,.002,(.36,0,0))
                        if s==-1 and j==0:
                            box(x,-.579,.428,.241,.008,.078,iron,.005)
                            box(x,-.585,.427,.229,.005,.066,nickel,.003)
                            for direction in (-1,1):
                                cyl(x+direction*.103,-.589,.425,.004,.004,aged,front)
                            typeface("CARRA  •  1963",x,-.589,.436,.022,ink)
                            typeface("OPTICAL  WORKS   /   04",x,-.589,.414,.011,ink)
                for direction in (-1,1):
                    x=direction*1.484
                    box(x,-.598,.89,.047,.011,.064,nickel,.006)
                    box(x+direction*.024,-.546,.89,.009,.11,.064,nickel,.004)
                    for dz in (-.017,.017):
                        cyl(x,-.604,.89+dz,.005,.003,iron,front,n=12)
    drying_cloth()
