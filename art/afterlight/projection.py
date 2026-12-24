"""Blackout vestibule, apparatus, and the outer gallery."""
from workshop import *
from instruments import wallboard
from fittings import *

porthole=material('Porthole glass','142a33',.16,.12,coat=.6)

def hatch(name,title):
    with item(name),up_close():
        for x in (-.704,.704):
            box(x,0,1.17,.105,.417,2.34,teal,.016)
            for j in range(8):screw(x,-.214,.118+j*.29,.014)
            box(x,-.218,1.19,.018,.014,.686,orange)
        box(0,0,2.342,1.532,.419,.119,iron,.014)
        plaque(title,0,-.174,2.543,1.536,.209,teal)
        box(0,-.127,2.737,1.048,.147,.103,iron,.009)
        cyl(0,-.194,2.737,.034,.93,dial,side,n=40)
        for i in range(-3,4):ring(i*.145,-.194,2.737,.037,.0045,iron,side,n=32)
        for s in (-1,1):cyl(s*.48,-.194,2.737,.042,.05,iron,side,n=32)
        light((0,-.29,2.727),9,'ff9942',.43)
        for y in (-.11,.11):box(0,y,.006,1.39,.048,.012,brass)
    with item('mov-'+name),up_close():
        box(0,0,1.15,1.37,.094,2.31,teal,.024)
        for s in (-1,1):
            with group(rot=(0,0,pi if s==1 else 0)):
                for x in (-.536,.536):
                    box(x,-.054,1.17,.066,.042,2.118,mint,.019)
                    for z in (.237,2.081):screw(x,-.079,z,.014)
                for i in range(7):box(-.39+i*.13,-.052,.487,.054,.026,.637,iron,.012)
                for z in (.13,.93,2.168):box(0,-.057,z,1.01,.043,.05,mint,.012)
                cyl(0,-.054,1.704,.321,.074,iron,front,.013,64)
                ring(0,-.096,1.704,.271,.032,brass,front,64)
                cyl(0,-.098,1.704,.251,.021,porthole,front,n=64)
                for i in range(12):
                    a=i*tau/12
                    screw(.28*cos(a),-.127,1.704+.28*sin(a),.011)
                for i in range(-2,3):
                    v=i*.091
                    cyl(0,-.128,1.704+v,.0085,2*(.262**2-v*v)**.5,steel,side,n=20)
                # A cast dog lever on a keep plate, the kind you lean on.
                box(.41,-.053,1.10,.092,.014,.250,steel,.005)
                for z in (1.0,1.2):screw(.41,-.061,z,.009)
                cyl(.41,-.084,1.10,.034,.052,iron,front,.006,36)
                cyl(.41,-.112,1.10,.022,.010,steel,front,.003,30)
                tube([(.41,-.104,1.10),(.36,-.112,1.098),(.28,-.116,1.085),(.205,-.116,1.066)],.0125,steel,bezier=True,res=6)
                ball(.198,-.116,1.064,.018,.018,.018,steel,n=24)
                plaque('STORM   LOCK',-.138,-.073,1.159,.52,.107,orange,ink)

def lockers():
    with item('lockers'):
        for j in range(3):
            x=(j-1)*.515
            if j!=1:
                box(x,0,1.024,.512,.565,1.993,teal,.019)
            else:
                box(0,.254,1.024,.51,.05,1.993,teal,.009)
                for side_sign in (-1,1):
                    box(.245*side_sign,0,1.024,.023,.563,1.993,teal,.005)
                    for h in (.18,1.88):
                        cyl(.241*side_sign,-.302,h,.013,.118,steel)
                for z in (.048,.589,1.114,1.649,1.991):
                    box(0,0,z,.478,.537,.036,teal,.005)
                with group((0,0,.61)):
                    for i,m in enumerate((hide,blue,wood)):
                        box(.068,.014,.031+i*.074,.262,.276,.071,m,.004,(0,0,-.041+i*.119))
                    jar(-.147,-.107,0,.328,bottle,'R')
                for i in range(3):jar(-.137+.138*i,.03,1.669,.286,cream,'LS')
                light((0,-.406,1.518),4,'ffdb9d',.119)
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
                box(x,-.292,1.026,.479,.041,1.93,mint,.012)
                plaque(['N. ROSS','K. ROSS','I. HALL'][j],x,-.318,1.477,.269,.064)
                for z in (.218,1.657):
                    for i in range(5):
                        box(x,-.318,z+i*.042,.313,.014,.019,iron,.005)
                        box(x,-.325,z+i*.042+.008,.322,.021,.012,teal,.005,(-.281,0,0))
                box(x+.156,-.322,1.053,.069,.041,.217,black,.006)
                cyl(x+.156,-.349,1.109,.022,.023,brass,front)
                knob(x+.156,-.351,1.011,.026)
                if j==1:
                    for k in range(3):
                        cyl(-.141+k*.088,-.329,1.058,.034,.034,iron,front)
                        ring(-.141+k*.088,-.351,1.058,.031,.004,brass,front)
        for x in (-.43,.37):
            with up_close(),group((x,.01,2.0205),(0,0,.05 if x>0 else -.035)):
                suitcase(.62 if x<0 else .54,.40 if x<0 else .36,.215 if x<0 else .18,label='I. HALL' if x>0 else None)
    with item('mov-photo'):
        with group((.047,-.329,1.266),(0,.127,0)):
            box(0,0,0,.171,.009,.215,linen)
            plane((0,-.006,.014),.151,.148,atlas,artUV['clipper'])
            cyl(0,-.011,.085,.019,.014,red,front)
            typeface('HOME   /   1964',0,-.006,-.081,.015,ink)

def notice():
    with item('notice'):
        wallboard(0,1.683,1.539,1.061,'C A R R A    •    W A T C H    O R D E R S')
        for i in range(3):
            for j in range(2):
                x=(i-1)*.397
                z=1.412+.364*j
                clipboard(x,.172,z,'',(-.05,.03,-.02,.06,-.04,.02)[i+j*3],front)
                cyl(x,.132,z+.137,.012,.016,red,front)
        box(0,.138,1.122,1.56,.217,.048,oak)
        for s in (-1,1):bar((s*.656,.052,1.112),(s*.656,.289,.852),.018,iron)
    with item('lifering'):
        for i in range(8):
            with group((0,.188,.592),front),group(rot=(0,0,i*pi/4)):
                lathe(0,0,0,[(.334+.092*cos(k*tau/12),.092*sin(k*tau/12)) for k in range(13)],orange if i%2==0 else cream,n=12,span=pi/4)
        ring(0,.188,.592,.46,.013,aged,front)

def projector():
    with item('signal'),up_close():
        box(0,-.044,.127,1.289,.536,.254,iron,.026)
        box(0,-.321,.136,1.238,.036,.191,teal,.009)
        plaque('03   /   SIGNAL   LAMP',0,-.351,.143,.529,.094,brass,black)
        for s in (-1,1):
            knob(.436*s,-.361,.139,.063)
            box(.455*s,.09,.582,.124,.242,.67,teal,.021)
            cyl(.429*s,.09,.864,.132,.246,steel,side,.008)
            cyl(.558*s,.09,.864,.086,.04,black,side,.008)
        with group((0,.084,.84),front):pilot_lens()
        for x in (-.296,.296):gauge(x,-.193,.414,.087,'A')
        tube([(.52,.04,.864),(.698,.104,.755),(.707,-.084,.397),(.75,-.21,.1),(.64,-.17,.075)],.026,black,bezier=True)
        light((0,-.48,.84),5,'ffb066',.2)

reader=material('Reader glass','f6e8cd',.3,emit=('ffdca6',.62),coat=.2)
panel=material('Deep enamel','2c5f58',.42,.2,coat=.2)
rib=material('Rib enamel','2b4547',.4,.2,coat=.2)
galvanised=material('Galvanised rail','7b888b',.34,.7)
gel_amber=material('Filter lacquer amber','c9822b',.24,.05,coat=.6)
gel_cyan=material('Filter lacquer cyan','2f8f9c',.24,.05,coat=.6)
gel_violet=material('Filter lacquer violet','6a4a94',.24,.05,coat=.6)
plank=material('Slate 9','3a3631',.36,.04)

def viewer():
    with item('viewer'),up_close():
        box(0,0,.425,.987,.326,.851,cream,.034)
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
        box(0,-.215,.462,.738,.01,.36,bronze,.005)
        for i in range(4):box((i-1.5)*.1755,-.221,.462,.163,.006,.256,amber,.004)
        for j in range(2):
            for i in range(28):box(-.343+i*.025,-.223,.31+j*.298,.014,.004,.018,dial,0)

def transmitter():
    with item('report'), up_close():
        box(0,.075,.391,.882,.386,.784,teal,.034)
        box(0,-.134,.397,.839,.036,.704,iron,.011)
        for i in range(3):
            gauge(-.265+i*.265,-.176,.571,.092,'mA')
            for j in range(3):
                x=-.319+i*.265+j*.054
                cyl(x,-.164,.368,.017,.019,black,front)
                cyl(x,-.177,.368,.011,.013,[dial,ruby,led][(i+j)%3],front)
            knob(-.265+i*.265,-.167,.241,.041)
        plaque('P U B L I C    /    W I R E',0,-.159,.109,.492,.073)
        box(0,-.267,.083,.76,.277,.166,mint,.024)
        for i in range(11):
            for j in range(3):
                x=-.288+i*.056+.014*j
                y=-.339+j*.056
                cyl(x,y,.179,.022,.029,black)
                cyl(x,y,.195,.017,.003,ivory)
        for j in range(3):box(0,.036,.795+j*.006,.34,.23,.005,linen,.001,(0,0,R(-.09,.09)))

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
                bar((s*2.124,y,2.42),(s*1.648,y,2.89),.053,steel)
            for j in range(3):
                cyl(s*(1.11+.202*j),-5.55,2.749,.084,3.991,copper if j==1 else steel,front)
            for z in (.129,1.21,2.294):
                cyl(x*.923,-5.55,z,.032,3.986,copper,front)
            with group((s*1.815,-5.437,0),(0,0,-s*pi/2)):
                bench(2.468,.881,.781,teal)
                strip(0,-.048,2.197,1.45,'ff4a22',30,ruby)
                for i in (-1,1):box(.631*i,.105,2.25,.052,.467,.058,iron)
                for i in range(2 if s==1 else 1):jar(-.999+i*.161,.081,.882,.293,amber,'D')
                with group((1.01,.153,1.302)):shelf(.44,2)
        box(0,-7.558,2.65,1.34,.16,.7,teal)
        strip(0,-4.417,2.772,1.288,'85ceff',13,day)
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
        with group((1.47,-.09,2.0),(0,0,0)):coil(.14,6,.0105,seed=3)
    with group((0,-7.551,0),(0,0,pi)):hatch('exit','04    /    OUTER    GALLERY')
    with group((-1.815,-5.437,.881),(0,0,pi/2)):viewer()
    with group((1.815,-5.437,.881),(0,0,-pi/2)):projector()
    # Working clutter on the photographic side: coils of heaving line on
    # the ribs, a storm lantern lit on the far end of the bench.
    with item('gallery'),up_close():
        with group((-2.07,-6.42,1.96),(0,0,pi/2)):coil(.12,5,.0105,seed=-6.42)
        with group((-1.86,-6.16,.881),(0,0,.4)):storm_lantern()
        light((-1.86,-6.16,1.0),5,'ffae58',.05)
    with group((1.432,-7.08,.0),(0,0,pi)):
        with item('wirebase'):bench(1.069,.834,.758)
        with group((0,0,.834)):transmitter()
    with group((-1.432,-7.012,.0),(0,0,pi)):
        with item('bell'),up_close():
            box(0,.306,1.51,.696,.143,.976,wood,.028)
            box(0,.069,1.955,.128,.476,.094,brass,.01)
            cyl(0,-.077,1.889,.045,.134,bronze)
            # Lip, waist and crown run through one curve, with the lip turned under.
            curve=smooth([(.272,0,.004),(.288,0,.012),(.291,0,.026),(.281,0,.045),(.243,0,.078),(.213,0,.122),(.189,0,.190),
                          (.171,0,.280),(.158,0,.356),(.145,0,.402),(.116,0,.436),(.070,0,.451),(.030,0,.454)],4)
            lathe(0,-.077,1.367,[(.258,.010),(.262,.001),*((r,z) for r,_,z in curve),(0,.454)],brass,72)
            ring(0,-.077,1.47,.226,.010,gold,n=72)
            ball(0,-.077,1.341,.054,.054,.061,bronze)
            cyl(0,-.077,1.127,.014,.386,ivory)
            ring(0,-.077,.871,.073,.016,ivory,front)
            plaque('FOG   /   RECALL',0,.217,1.123,.571,.096)
            bulkhead(0,.281,2.309)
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
            box(s*2.512,-7.573,1.622,.622,.208,3.24,teal)
            for j in range(4):
                stanchion(s*2.118,-7.741-j*.809)
            for z in (.46,1.074):
                cyl(s*2.118,-8.929,z,.024,2.56,galvanised,front)
                cyl(s*2.118,-7.684,z,.050,.016,galvanised,front,b=.003,n=36)
                cyl(s*2.118,-7.704,z,.033,.026,galvanised,front,b=.005,n=28)
            with group((s*1.622,-7.688,1.834)):bulkhead(0,0,0)
        for i in range(5):
            stanchion(i*1.056-2.112,-10.136)
        for z in (.46,1.074):cyl(0,-10.136,z,.024,4.291,galvanised,side)
        # Storm screens at both ends, bolted to the wall and braced to the
        # deck, so nobody is blown along the gallery.
        for s in (-1,1):
            x=s*2.197
            ribs=(-7.715,-8.455,-9.195,-9.935)
            box(x,-8.825,1.22,.012,2.27,2.36,teal,.003)
            for y in ribs:
                box(x-s*.020,y,1.22,.030,.044,2.40,rib,.004)
                for k in range(9):cyl(x-s*.037,y,.16+k*.265,.0085,.006,steel,side,n=8)
            for z in (.06,1.22,2.40):box(x-s*.019,-8.825,z,.028,2.264,.044,rib,.004)
            for a,b in zip(ribs,ribs[1:]):bar((x-s*.03,b+.03,2.28),(x-s*.03,a-.03,1.27),.013,galvanised)
        # Toe board, and a spare line made up on the corner post.
        box(0,-10.150,.055,4.24,.012,.11,galvanised,.002)
        with group((1.056,-10.085,.98),(0,0,pi)):coil(.13,5,.0095,seed=2)
        light((0,-9.52,3.11),57,'9cc7ff',3,(0,-8,0))
    with item('basket'),group((0,-10.032,0),(0,0,pi)):
        box(0,0,1.076,.731,.28,.126,teal,.019)
        plaque('SIGNAL    WATCH',0,-.156,1.073,.61,.093)
        for s in (-1,1):
            cyl(s*.232,0,1.212,.024,.146,brass)
            cyl(s*.232,0,1.147,.036,.014,brass,b=.003)
            cyl(s*.232,0,1.278,.034,.014,brass,b=.003)
            cyl(s*.232,0,1.352,.030,.010,brass,b=.003)
            cyl(s*.232,0,1.372,.017,.034,brass,b=.004)
            bar((s*.232,0,1.35),(s*.232,0,2.69),.011,steel)
            ball(s*.232,0,2.70,.020,.020,.020,brass)
        # The two poles carry a yard with a pulley at each end for flags.
        bar((-.40,0,2.62),(.40,0,2.62),.012,wood)
        for s in (-1,1):ring(s*.36,0,2.585,.020,.005,brass,front)
        box(0,0,1.316,.572,.231,.062,wood,.01)
        ring(0,-.092,1.231,.079,.009,brass,front)
