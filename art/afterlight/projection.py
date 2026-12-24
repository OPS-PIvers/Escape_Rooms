"""Blackout vestibule, apparatus, and the outer gallery."""
from workshop import *
from instruments import wallboard
from fittings import *
from doors import hatch
from forms import loft, rrect
from stores import shelf, reagent
from watch import pelorus, hood
from benchwork import slab
from math import atan2

def lockers():
    with item('lockers'):
        # They stand on one black plinth, set back from the doors.
        box(0,.006,.0145,1.512,.500,.029,black,.002)
        for j in range(3):
            x=(j-1)*.515
            if j!=1:
                box(x,0,1.024,.512,.565,1.993,teal,.019)
            else:
                box(0,.254,1.024,.51,.05,1.993,teal,.009)
                for side_sign in (-1,1):
                    box(.245*side_sign,0,1.024,.023,.563,1.993,teal,.005)
                    # The lip the door shuts against.
                    box(.228*side_sign,-.262,1.026,.011,.037,1.93,teal,.001)
                for z in (.048,.589,1.114,1.649):
                    box(0,0,z,.478,.537,.036,teal,.005)
                box(0,0,2.0015,.512,.565,.038,teal,.0185)
                with group((0,0,.61)):
                    for i,m in enumerate((hide,blue,wood)):
                        box(.068,.014,.031+i*.074,.262,.276,.071,m,.004,(0,0,-.041+i*.119))
                    jar(-.147,-.107,0,.328,bottle,'R')
                for i in range(3):jar(-.137+.138*i,.03,1.669,.286,cream,'LS')
                light((0,-.236,1.535),2.4,'ffdb9d',.03)
                # Its bulb sits in a cup under the shelf above the reel.
                with up_close():
                    lathe(0,-.236,1.631,[(0,0),(.0230,0),(.0240,-.0012),(.0240,-.0100),(.0225,-.0125),(0,-.0125)],brass,48)
                    lathe(0,-.236,1.631,[(.0110,-.0125),(.0118,-.0180),(.0165,-.0260),(.0190,-.0350),(.0180,-.0440),(.0135,-.0510),(.0070,-.0545),(0,-.0555)],locker_bulb,48)
                with item('mov-reel'),up_close():
                    cyl(0,-.12,1.29,.152,.042,bronze,front)
                    for y in (-.145,-.095):
                        ring(0,y,1.29,.156,.012,silver,front)
                        for n in range(5):
                            a=n*tau/5
                            box(.082*sin(a),y,1.29+.082*cos(a),.036,.013,.152,silver,.005,(0,a,0))
                    cyl(0,-.151,1.29,.052,.026,iron,front)
                    cyl(0,-.172,1.29,.021,.021,brass,front)
                    plaque('ORIGINAL',0,-.237,1.157,.244,.05,red)
            with item('mov-locker' if j==1 else 'lockers'),up_close():
                # Kit's door opens, so it is a thin leaf that closes on its frame.
                if j==1:box(x,-.29675,1.026,.479,.0315,1.93,mint,.0115)
                else:box(x,-.292,1.026,.479,.041,1.93,mint,.012)
            # Kit's fittings are a piece of their own, so that they shade the door
            # they ride on. The door itself throws no shadow: it opens.
            with item('mov-lockerfit' if j==1 else 'lockers'),up_close():
                plaque(['N. ROSS','K. ROSS','I. HALL'][j],x,-.318,1.477,.269,.064)
                for z in (.218,1.657):
                    for i in range(5):
                        box(x,-.318,z+i*.042,.313,.014,.019,iron,.005)
                        box(x,-.325,z+i*.042+.008,.322,.021,.012,mint,.005,(-.281,0,0))
                # A lever latch on its plate, with the key's lock under it.
                box(x+.156,-.3155,1.0275,.058,.008,.230,steel,.003)
                for z in (.926,1.129):screw(x+.156,-.3200,z)
                cyl(x+.156,-.327,1.096,.0170,.018,steel,front,.002,40)
                cyl(x+.156,-.343,1.096,.0125,.016,steel,front,.002,40)
                rail=[(x+.156,-.3490,1.1118,.0022),(x+.156,-.3490,1.1105,.0056),(x+.156,-.3490,1.1085,.0086),(x+.156,-.3490,1.1020,.0098),(x+.156,-.3490,1.0900,.0097),(x+.156,-.3490,1.0500,.0088),(x+.156,-.3490,1.0165,.0080),(x+.156,-.3490,1.0110,.0070),(x+.156,-.3490,1.0090,.0045)]
                loft([[(px+w*cos(k*tau/24),py+min(.0052,w*.8)*sin(k*tau/24),pz) for k in range(24)] for px,py,pz,w in rail],brass)
                cyl(x+.156,-.3225,.965,.0125,.010,brass,front,.0015,36)
                box(x+.156,-.3280,.965,.0024,.0012,.0100,black,0)
                for z in (.30,1.80):
                    cyl(x-.2295,-.3155,z,.0080,.086,steel,n=24)
                    for q in (-.029,0,.029):cyl(x-.2295,-.3155,z+q,.0088,.0022,iron,n=24)
                if j==1:
                    for k in range(3):
                        cyl(-.141+k*.088,-.329,1.058,.034,.034,iron,front)
                        ring(-.141+k*.088,-.351,1.058,.031,.004,brass,front)
        # The back of Kit's door: the folded edge, two stiffeners, the slots
        # behind the louvres, and the works of the lock and its three wheels.
        with item('mov-lockerback'),up_close():
            y=-.281
            for s in (-1,1):box(.2105*s,y,1.026,.023,.016,1.884,mint,.006)
            for z in (.0965,1.9555):box(0,y,z,.398,.016,.024,mint,.003)
            for z in (.505,1.565):box(0,y-.001,z,.398,.016,.052,mint,.005)
            for z in (.218,1.657):
                for i in range(5):
                    box(0,y,z+i*.042-.002,.306,.0016,.0125,black,.0004)
                    box(0,y+.0014,z+i*.042+.0075,.316,.0042,.0075,mint,.0018)
            box(.139,y+.005,1.015,.082,.018,.150,steel,.003)
            for dx in (-.031,.031):
                for z in (.9525,1.0775):
                    cyl(.139+dx,y+.0148,z,.0048,.0022,brass,front,.0006,20)
                    box(.139+dx,y+.0160,z,.0070,.0004,.0011,black,0,(0,.5,0))
            box(-.053,y+.0035,1.058,.262,.010,.020,steel,.002)
            for k in range(3):
                cyl(-.141+k*.088,y+.0050,1.058,.0300,.0120,iron,front,.0016,44)
                cyl(-.141+k*.088,y+.0122,1.058,.0090,.0030,brass,front,.0008,28)
        for x in (-.43,.37):
            with up_close(),group((x,.01,2.0205),(0,0,.05 if x>0 else -.035)):
                suitcase(.62 if x<0 else .54,.40 if x<0 else .36,.215 if x<0 else .18,label='I. HALL' if x>0 else None)
    with item('mov-photo'),up_close():
        # The snapshot itself is drawn by the game (apparatus.js). A domed enamel
        # magnet in a steel cup holds it to the door.
        with group((.047,-.3125,1.266),(0,.127,0)):
            lathe(0,-.0020,.079,[(0,0),(.0104,0),(.0108,.0005),(.0108,.0020),(.0103,.0025),(0,.0025)],steel,40,front)
            lathe(0,-.0043,.079,[(0,0),(.0098,0),(.0098,.0010),(.0088,.0026),(.0068,.0038),(.0040,.0046),(.0014,.0049),(0,.0049)],magnet,40,front)

locker_bulb=material('Locker bulb','fff2dd',emit=('ffda98',3.4))
magnet=material('Magnet enamel','a3271c',.3,coat=.4)
becket=material('Canvas becket','b9a985',.9,speckle=60)

def notice():
    with item('notice'):
        wallboard(0,1.683,1.539,1.061,'C A R R A    •    W A T C H    O R D E R S')
        for i in range(3):
            for j in range(2):
                x=(i-1)*.397
                z=1.412+.364*j
                lean=(-.05,.03,-.02,.06,-.04,.02)[i+j*3]
                clipboard(x,.172,z,'',lean,front)
                # Each hangs by a ring from a brass cup hook.
                with group((x,.172,z),front),group(rot=(0,0,lean)):
                    ring(0,.1755,.0085,.0088,.0014,steel,n=30)
                    lathe(0,.1815,-.034,[(0,0),(.0021,0),(.0021,.044),(.0046,.0445),(.0052,.0465),(.0040,.0490),(0,.0500)],brass,24)
        box(0,.138,1.122,1.56,.217,.048,oak)
        for s in (-1,1):
            # Each strut stands in a foot screwed through the tiles.
            bar((s*.656,.060,1.098),(s*.656,.318,.852),.014,iron,n=28)
            box(s*.656,.3275,.846,.052,.011,.120,iron,.003);cyl(s*.656,.314,.852,.021,.022,iron,front,b=.003,n=32)
            box(s*.656,.074,1.0945,.050,.080,.007,iron,.002)
            for z in (.802,.890):cyl(s*.656,.3205,z,.0065,.004,steel,front,n=6)
    with item('lifering'):
        hub=(0,.236,.600)
        with up_close(),group(hub,front):
            for i in range(8):
                with group(rot=(0,0,i*pi/4)):
                    lathe(0,0,0,[(.334+.092*cos(k*tau/40),.092*sin(k*tau/40)) for k in range(41)],orange if i%2==0 else cream,n=24,span=pi/4)
            # Four canvas beckets hold the grab line, which sags between them.
            for i in range(4):
                a=pi/4+i*pi/2
                with group(rot=(0,0,a-.075)):
                    lathe(0,0,0,[(.334+(.0942 if 1<k<39 else .0915)*cos(k*tau/40),(.0942 if 1<k<39 else .0915)*sin(k*tau/40)) for k in range(41)],becket,n=10,span=.150)
        with up_close(),group(hub):
            line=[]
            for k in range(241):
                a=k*tau/240;s=sin(2*(a-pi/4))**2
                q=.4365+.030*s;line.append((q*cos(a),-.012*s,q*sin(a)-.010*s))
            rope(line,.0088)
            # It stands in two padded hooks bolted to the wall.
            for a in (-pi/2-.62,-pi/2+.62):
                u=Vector((cos(a),0,sin(a)))
                box(.402*u.x,.110,.402*u.z,.052,.010,.118,iron,.003,(0,-a-pi/2,0))
                for q in (-.042,.042):
                    p=u*(.402+q);cyl(p.x,.103,p.z,.0075,.006,steel,front,n=6)
                hook=[tuple(u*(.334+.1035*sin(t))+Vector((0,.1035*cos(t),0))) for t in (R0*pi/180 for R0 in range(28,157,8))]
                foot=u*.352;tube([(foot.x,.108,foot.z)]+hook,.0072,iron)
                ball(*hook[-1],.0100,.0100,.0100,rubber)

def projector():
    with item('signal'),up_close():
        box(0,-.044,.127,1.289,.536,.254,iron,.026)
        box(0,-.321,.136,1.238,.036,.191,teal,.009)
        plaque('03   /   SIGNAL   LAMP',0,-.351,.143,.529,.094,brass,black)
        for s in (-1,1):
            knob(.436*s,-.361,.139,.063)
            box(.455*s,.09,.582,.124,.242,.67,teal,.021)
            cyl(.429*s,.09,.864,.132,.246,iron,side,.008)
            cyl(.558*s,.09,.864,.086,.04,black,side,.008)
        with group((0,.084,.84),front):pilot_lens()
        # Two ammeters, each in a drum on its own cast foot.
        for x in (-.296,.296):
            lathe(x,-.150,.254,[(0,0),(.056,0),(.058,.003),(.058,.011),(.054,.015),(.034,.021),(.0265,.034),(.0250,.052),(.0300,.068),(.0420,.082),(0,.086)],teal,56)
            for i in range(4):
                a=pi/4+i*pi/2;cyl(x+.045*cos(a),-.150+.045*sin(a),.2705,.0050,.006,steel,n=6)
            lathe(x,-.111,.414,[(0,-.006),(.050,-.006),(.074,-.002),(.0855,.008),(.0885,.022),(.0885,.076),(0,.076)],teal,72,front)
            gauge(x,-.193,.414,.087,'A')
            # Its leads drop from a gland behind and go down through the top.
            cyl(x,-.098,.392,.0105,.014,brass,front,.002,24)
            tube([(x,-.092,.392),(x,-.066,.386),(x,-.062,.330),(x,-.064,.250)],.0052,rubber,bezier=True,res=4)
        # The arc's supply: a heavy rubber flex, clamped at both ends.
        with up_close():
            tube(smooth([(.515,.040,.864),(.610,.078,.858),(.690,.090,.760),(.706,.020,.560),(.722,-.086,.360),(.748,-.180,.170),(.722,-.196,.090),(.640,-.180,.075)],9),.0215,rubber,res=5)
            for q,r in (((.528,.045,.864),(0,pi/2,.35)),((.652,-.182,.076),(0,pi/2,0))):cyl(*q,.0285,.034,iron,r,.003,30)
        light((0,-.48,.84),5,'ffb066',.2)

reader=material('Reader glass','f6e8cd',.3,emit=('ffdca6',.62),coat=.2)
panel=material('Deep enamel','2c5f58',.42,.2,coat=.2)
rib=material('Rib enamel','2b4547',.4,.2,coat=.2)
galvanised=material('Galvanised rail','7b888b',.34,.7)
plank=material('Slate 9','3a3631',.36,.04)

film_base=material('Film base','160d08',.82)

def viewer():
    with item('viewer'),up_close():
        with group((0,0,.425),front):rounded(.987,.851,.326,.036,cream)
        box(0,-.168,.487,.902,.034,.586,black,.015)
        box(0,-.191,.487,.839,.022,.521,reader,.007)
        for i in range(12):
            x=-.382+i*.069
            box(x,-.214,.746,.048,.038,.05,iron,.004)
            screw(x,-.237,.746)
        for s in (-1,1):knob(s*.352,-.188,.101,.048)
        plaque('NEGATIVE    READER',0,-.184,.109,.421,.083,teal)
        light((0,-.247,.476),5,'ffcf97',.64,(0,-1,.476),.42)
        for i,m in enumerate([gel_amber,gel_cyan,gel_violet]):
            # Three filter keys, in the order of the panel.
            box(-.21+i*.21,-.323,.029,.196,.125,.058,black,.006)
            box(-.21+i*.21,-.323,.062,.180,.108,.026,m,.010)
            box(-.21+i*.21,-.352,.0752,.050,.008,.0012,ivory,0)
    with item('negative'):
        # Only the backing: the film itself is live, in negatives.js.
        box(0,-.2165,.462,.698,.002,.319,film_base,0)
        # It hangs from two of the reader's clips, on wire hangers.
        for x in (-.2415,.2415):
            box(x,-.2215,.617,.040,.013,.026,steel,.003)
            tube([(x-.011,-.2215,.629),(x-.011,-.2215,.700),(x-.004,-.2215,.724),(x+.004,-.2215,.724),(x+.011,-.2215,.700),(x+.011,-.2215,.629)],.0018,steel)

def transmitter():
    with item('report'), up_close():
        box(0,.075,.391,.882,.386,.784,teal,.034)
        box(0,-.134,.397,.839,.036,.704,iron,.011)
        for i in range(3):
            gauge(-.265+i*.265,-.176,.571,.092,'mA')
            for j in range(3):
                x=-.319+i*.265+j*.054
                # A domed cap in a turned bezel.
                lathe(x,-.152,.368,[(0,0),(.0185,0),(.0185,.0040),(.0172,.0062),(.0150,.0070),(.0136,.0058),(0,.0050)],steel,48,front)
                lathe(x,-.152,.368,[(.0132,.0045),(.0132,.0090),(.0122,.0128),(.0100,.0160),(.0066,.0182),(.0030,.0191),(0,.0193)],[dial,ruby,led][(i+j)%3],40,front)
            knob(-.265+i*.265,-.167,.241,.041)
        plaque('P U B L I C    /    W I R E',0,-.159,.109,.492,.073)
        with group((0,-.267,0)):slab(.76,.277,.083,.166,.024,mint)
        for i in range(11):
            for j in range(3):
                # Rows step to the right toward the typist, as on any typewriter.
                x=-.266+i*.056-.014*j
                y=-.339+j*.056
                cyl(x,y,.179,.022,.029,black)
                cyl(x,y,.195,.017,.003,ivory)
                typeface(('ZXCVBNM,.-?','ASDFGHJKL:=','QWERTYUIOP/')[j][i],x,y,.1968,.0165,ink,flat)
        for j in range(3):box(0,.040,.7853+j*.0052,.34,.23,.005,linen,.001,(0,0,R(-.09,.09)))

def projection():
    with group((0,-3.479,0),(0,0,pi)):
        hatch('door','03     /     PROJECTION')
        with group((2.109,-.422,0)):lockers()
        with group((-2.118,-.45,0)):notice()
        for s in (-1,1):bulkhead(s*2.118,-.119,2.569)
        with group((-1.065,-.112,1.62)):
            with item('keypress'),up_close():key_press()
        with group((-1.065,-.105,1.035)):
            with item('register'),up_close():register()
    with item('gallery'):
        # Low warm working light on the wire keys. The north side of
        # the doorway stays dark to protect the photographic bench.
        light((.84,-6.08,2.285),17,'ffd49c',.61,(1.432,-7.02,1.12),.27)
        light((-1.01,-6.088,2.25),13,'ffbb7a',.95,(-1.432,-6.94,1.57),.6)
        box(0,-5.535,-.048,4.6,4.07,.094,iron)
        box(0,-5.535,3.031,4.6,4.07,.086,work)
        for i in range(8):
            box(0,-3.821-i*.491,-.016,4.418,.486,.032,work,.004)
            for s in (-1,1):
                box(.722*s,-3.821-i*.491,.002,.051,.483,.003,orange)
                for x in (.133,.84,1.72):cyl(s*x,-3.997-i*.491,.003,.014,.005,steel,n=8)
        for s in (-1,1):
            x=s*2.273
            box(x,-5.535,1.489,.111,4.064,3,panel)
            box(s*1.476,-7.558,1.489,1.612,.16,3,teal)
            for j in range(5):
                y=-3.69-j*.91
                box(s*2.152,y,1.49,.13,.109,2.976,rib,.013)
                box(0,y,2.92,4.4,.109,.13,rib,.013)
                a,b=Vector((s*2.090,y,2.454)),Vector((s*1.684,y,2.855))
                bar(tuple(a),tuple(b),.053,steel,n=40)
                # Each strut seats in a socket on a plate bolted to the rib.
                d=(b-a).normalized();q=d.to_track_quat('Z','Y').to_euler()
                for p,e in ((a,1),(b,-1)):
                    cyl(*(p+d*e*.075),.0605,.050,iron,tuple(q),.004,48)
                box(s*2.0815,y,2.454,.013,.150,.215,iron,.003);box(s*1.684,y,2.8485,.215,.150,.013,iron,.003)
                for u in (-.058,.058):
                    for w in (-.088,.088):
                        cyl(s*2.073,y+u,2.454+w,.0095,.007,steel,side,n=6);cyl(s*1.684+w,y+u,2.840,.0095,.007,steel,n=6)
            for j in range(3):
                cyl(s*(1.11+.202*j),-5.55,2.749,.084,3.991,copper if j==1 else steel,front,n=48)
                # A bolted flange where it goes through each wall.
                for y,q in ((-7.470,1),(-3.570,-1)):
                    cyl(s*(1.11+.202*j),y,2.749,.0985,.016,iron,front,.003,48)
                    cyl(s*(1.11+.202*j),y+q*.016,2.749,.0905,.018,brass,front,.003,48)
            for z in (.129,1.21,2.294):
                cyl(x*.923,-5.55,z,.032,3.986,copper,front,n=32)
                for y,q in ((-7.470,1),(-3.570,-1)):
                    cyl(x*.923,y,z,.056,.014,iron,front,.003,36);cyl(x*.923,y+q*.012,z,.040,.014,brass,front,.003,32)
            with group((s*1.815,-5.437,0),(0,0,-s*pi/2)):
                bench(2.468,.881,.781,teal)
                # Hooded toward the bench edge: a safelight never washes the wall.
                strip(0,-.048,2.197,1.45,'ff4a22',34,ruby,throw=.62)
                for i in (-1,1):box(.631*i,.105,2.25,.052,.467,.058,iron)
                for i in range(2 if s==1 else 1):
                    with up_close(),group((-.999+i*.151,.081,.882)):reagent(.056,.232,'brown',5+3*i+s,.2*i)
                with group((1.01,.153,1.302)):shelf(.44,['bct','F'] if s==1 else ['tb','s_b'],19+s)
        box(0,-7.558,2.65,1.34,.16,.7,teal)
        # Riveted straps cover the butts of the outer plating over the door.
        for q in (-.67,.67):
            box(q,-7.6415,2.72,.074,.009,.55,teal,.003)
            for k in range(6):
                for u in (-.022,.022):ball(q+u,-7.646,2.50+k*.09,.0085,.005,.0085,teal,n=10)
        strip(0,-4.417,2.772,1.288,'85ceff',13,day)
        # The hood is open on the doorway side, and washes that wall.
        light((0,-4.300,2.690),16,'9fd6ff',1.15,(0,-3.62,2.02),.10)
        for s in (-1,1):box(.526*s,-4.417,2.888,.048,.049,.232,iron)
    # The back of the lab wall, lined in the same enamel so no plaster dust
    # gets near the film. A drying line runs over the notice.
    with item('gallery'),group((0,-3.545,0)):
        for s in (-1,1):
            box(s*1.49,-.008,1.49,1.42,.016,2.98,panel)
            box(s*1.49,-.02,.075,1.42,.024,.15,black)
            for x in (.83,2.13):box(s*x,-.026,1.49,.05,.022,2.96,rib,.004)
            for z in (1.21,2.294):cyl(s*1.49,-.052,z,.022,1.36,copper,side)
        box(0,-.008,2.69,1.56,.016,.62,panel)
        plaque('SHUT  BOTH  DOORS',-1.47,-.03,1.74,.62,.1,cream,red)
        plaque('FILM  DRYING',-1.47,-.03,1.62,.4,.07,cream,ink)
        with group((1.47,-.09,2.0),(0,0,0)):coil(.150,7,.0085,seed=9)
    with group((0,-7.551,0),(0,0,pi)):hatch('exit','04    /    OUTER    GALLERY')
    with group((-1.815,-5.437,.881),(0,0,pi/2)):viewer()
    with group((1.815,-5.437,.881),(0,0,-pi/2)):projector()
    # Working clutter on the photographic side: coils of heaving line on
    # the ribs, a storm lantern lit on the far end of the bench.
    with item('gallery'),up_close():
        with group((-2.07,-6.42,1.96),(0,0,pi/2)):coil(.098,8,.0068,seed=-6.42)
        with group((-1.86,-6.16,.881),(0,0,.4)):storm_lantern()
        light((-1.86,-6.16,1.0),5,'ffae58',.13)
    with group((1.432,-7.08,.0),(0,0,pi)):
        with item('wirebase'):bench(1.069,.834,.758)
        with group((0,0,.834)):transmitter()
    with group((-1.432,-7.012,.0),(0,0,pi)):
        with item('bell'),up_close():
            box(0,.306,1.51,.696,.143,.976,wood,.028)
            # A cast bracket: a foot bolted through the board, an arm that
            # thins toward its boss, and a web underneath.
            box(0,.226,1.905,.168,.022,.236,brass,.007)
            for x in (-.058,.058):
                for z in (1.818,1.992):cyl(x,.212,z,.0125,.012,bronze,front,.0015,6)
            arm=[]
            for k in range(13):
                t=k/12;e=t*t*(3-2*t);w,h=.104-.034*e,.176-.108*e**.7
                arm.append([(x,.222-.262*t,1.990+.010*sin(pi*t)-h/2+z) for x,z,_ in rrect(w,h,.018-.006*e,6)])
            loft(arm,brass,cap=(False,False))
            lathe(0,-.077,1.889,[(0,.120),(.022,.120),(.024,.117),(.024,.104),(.050,.104),(.056,.099),(.058,.090),(.058,.036),(.055,.028),(.046,.022),(.040,.000),(.040,-.052),(.046,-.066),(0,-.066)][::-1],brass,56)
            # Lip, waist and crown run through one curve, with the lip turned under.
            curve=smooth([(.272,0,.004),(.288,0,.012),(.291,0,.026),(.281,0,.045),(.243,0,.078),(.213,0,.122),(.189,0,.190),
                          (.171,0,.280),(.158,0,.356),(.145,0,.402),(.116,0,.436),(.070,0,.451),(.030,0,.454)],4)
            lathe(0,-.077,1.367,[(.258,.010),(.262,.001),*((r,z) for r,_,z in curve),(0,.454)],brass,72)
            ring(0,-.077,1.47,.226,.010,gold,n=72)
            ball(0,-.077,1.341,.054,.054,.061,bronze)
            # A cotton pull with a turned ring, spliced and whipped.
            rope(smooth([(0,-.077,1.330),(.0015,-.0775,1.20),(-.0015,-.0765,1.08),(0,-.077,.960)],20),.0125,linen,.062)
            for i in range(5):ring(0,-.077,.957-i*.0046,.0135,.0026,hemp,n=36)
            lathe(0,-.077,.925,[(0,-.012),(.010,-.012),(.0165,-.004),(.0170,.004),(.0125,.012),(0,.012)],linen,40)
            ring(0,-.077,.850,.063,.0145,ivory,front,72)
            # Clear of the pull, so it reads from anywhere in the room.
            plaque('FOG / RECALL',-.186,.226,1.150,.300,.062)
            bulkhead(0,.281,2.309)
            # It throws a pool of its own light on the painted wall round it.
            light((0,.150,2.309),24,'ffbe72',.13)
    landing()

def stanchion(x,y):
    """Ball stanchion on a bolted foot."""
    cyl(x,y,.545,.021,1.06,galvanised,n=28)
    cyl(x,y,.010,.066,.016,galvanised,b=.003,n=36)
    cyl(x,y,.034,.030,.040,galvanised,b=.006,n=28)
    for i in range(4):
        a=pi/4+i*pi/2;cyl(x+.047*cos(a),y+.047*sin(a),.022,.0085,.011,steel,n=6)
    for z in (.46,1.074):ball(x,y,z,.039,.039,.039,galvanised,n=24)

def landing():
    with item('landing'),up_close():
        box(0,-8.913,-.113,4.45,2.704,.199,iron)
        for i in range(15):box(0,-7.684-i*.177,-.012,4.39,.17,.029,plank,.005)
        for s in (-1,1):
            box(s*2.512,-7.573,1.532,.622,.208,3.064,teal)
            # The last post of the side is the corner post of the front.
            for j in range(3):
                stanchion(s*2.112,-7.741-j*.7983)
            for z in (.46,1.074):
                cyl(s*2.112,-8.8925,z,.024,2.487,galvanised,front)
                cyl(s*2.112,-7.684,z,.050,.016,galvanised,front,b=.003,n=36)
                cyl(s*2.112,-7.704,z,.033,.026,galvanised,front,b=.005,n=28)
            with group((s*1.622,-7.688,1.834)):bulkhead(0,0,0)
        for i in range(5):
            stanchion(i*1.056-2.112,-10.136)
        for z in (.46,1.074):cyl(0,-10.136,z,.024,4.224,galvanised,side)
        # A lead flashing runs along the head of the wall, dressed over the edge.
        box(0,-7.600,3.028,5.64,.154,.088,teal)
        box(0,-7.585,3.083,5.72,.262,.030,galvanised,.004)
        box(0,-7.7125,3.052,5.72,.007,.052,galvanised,.002)
        for i in range(13):
            box((i-6)*.44,-7.585,3.1005,.022,.262,.006,galvanised,.002)
            cyl((i-6)*.44+.22,-7.7175,3.046,.0075,.004,steel,front,n=10)
        # The plating is lapped and riveted, with a drip rail over the lamps.
        for s in (-1,1):
            box(s*1.50,-7.6425,1.105,1.40,.009,.070,teal,.003)
            box(s*1.50,-7.655,2.215,1.46,.036,.008,teal,.002);box(s*1.50,-7.6735,2.206,1.46,.004,.026,teal,.001)
            for x in (s*1.235,s*2.045):
                box(x,-7.6425,1.50,.064,.009,2.94,teal,.003)
                for k in range(22):
                    for u in (-.019,.019):ball(x+u,-7.647,.10+k*.133,.0078,.0045,.0078,teal,n=10)
            for k in range(11):
                for u in (-.021,.021):ball(s*(.86+k*.128),-7.647,1.105+u,.0078,.0045,.0078,teal,n=10)
        # Storm screens at both ends, bolted to the wall and braced to the
        # deck, so nobody is blown along the gallery.
        for s in (-1,1):
            x=s*2.197
            ribs=(-7.715,-8.455,-9.195,-9.935)
            box(x,-8.825,1.202,.012,2.27,2.396,teal,.003)
            for y in ribs:
                box(x-s*.020,y,1.22,.030,.044,2.40,rib,.004)
                for k in range(9):cyl(x-s*.037,y,.16+k*.265,.0085,.006,steel,side,n=8)
            for z in (.0262,1.22,2.40):box(x-s*.019,-8.825,z,.028,2.264,.044,rib,.004)
            for a,b in zip(ribs,ribs[1:]):
                # A tie rod, its ends beaten flat and bolted through a gusset.
                p,q=Vector((x-s*.034,b+.052,2.330)),Vector((x-s*.034,a-.052,1.290));d=(q-p).normalized();lie=(atan2(-d.y,d.z)+pi,0,0)
                bar(tuple(p+d*.050),tuple(q-d*.050),.013,galvanised)
                for e,w in ((p,1),(q,-1)):
                    c=e+d*w*.036;box(*c,.007,.036,.085,galvanised,.002,(atan2(-d.y,d.z),0,0))
                    box(x-s*.0245,e.y+w*.010,e.z+w*.008,.012,.075,.075,rib,.003)
                    cyl(x-s*.041,e.y,e.z,.0105,.009,steel,side,n=6)
        # Toe board, and a spare line made up on the corner post.
        box(0,-10.212,.055,4.24,.012,.11,galvanised,.002)
        with group((1.056,-10.114,.955),(0,0,pi)):coil(.13,5,.0095,seed=2)
        light((0,-9.52,3.11),57,'9cc7ff',3,(0,-8,0))
    with item('basket'),up_close(),group((0,-9.895,0),(0,0,pi)):pelorus(-.42)
    with item('basket'),up_close(),group((-.62,-10.136,1.074),(0,0,pi)):hood()
