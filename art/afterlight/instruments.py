"""The two long walls and tide gauge. Controls face the negative local Y axis."""
from workshop import *
from fittings import *
from stores import shelf, reagent, stopper as bakelite
from forms import loft, rrect
from watch import scroll, band, towel

def tuning_knob(r=.076):
    """A weighted tuning wheel, axis along Y: calibrated skirt, milled rim,
    dished face and a turned finger spinner."""
    lathe(0,0,0,[(0,-.004),(r*1.10,-.004),(r*1.12,0),(r*1.04,.010),(r*1.01,.012)],silver,96,front)
    cyl(0,-.027,0,r,.032,black,front,.004,96)
    for i in range(72):
        a=i*tau/72
        box(r*sin(a),-.027,r*cos(a),.0030,.027,.0034,black,.0008,(0,a,0))
    for i in range(50):
        a=i*tau/50
        box(r*1.075*sin(a),-.0093,r*1.075*cos(a),.0011,.0010,.0075 if i%5==0 else .0042,ink,0,(0,a,0))
    ring(0,-.0435,0,r*.86,.0022,silver,front,96)
    cyl(0,-.0437,0,r*.80,.002,steel,front,.0008,72)
    cyl(0,-.047,0,.012,.008,brass,front,.002,36)
    box(0,-.0448,r*.70,.0032,.0012,r*.18,ivory,0)
    with group((r*.52,-.043,-r*.16)):
        cyl(0,-.0035,0,.0125,.005,brass,front,.0012,36)
        lathe(0,0,0,[(.0072,0),(.0072,.006),(.0095,.012),(.0105,.024),(.0085,.029),(0,.030)],black,36,front)

def receiver():
    with item('radio'),up_close():
        box(0,0,.282,1.013,.442,.543,ebony,.024)
        box(0,-.227,.28,.974,.028,.511,iron,.011)
        box(0,-.245,.28,.948,.014,.489,teal,.007)
        for s in (-1,1):
            for z in (.065,.49):screw(s*.447,-.255,z,.009)
            tube([(s*.453,-.256,.13),(s*.453,-.322,.13),(s*.453,-.322,.42),(s*.453,-.256,.42)],.011,silver)
        for i in range(14):
            box(-.294,-.256,.254+i*.015,.219,.015,.009,black,.004)
        box(.115,-.261,.368,.586,.029,.168,iron,.009)
        box(.115,-.278,.368,.55,.008,.136,dial)
        for i in range(61):
            x=-.145+i*.0086
            box(x,-.284,.394,.0015,.002,.036 if i%5==0 else .019,black,0)
            if i%5==0:typeface(str(70+i),x,-.285,.353,.015,ink)
        typeface('C A R R A     •     C O A S T A L     R E C E I V E R',.112,-.254,.487,.019)
        gauge(.118,-.273,.18,.079,'S',driven=True)
        for x,label in [(-.336,'GAIN'),(-.172,'BAND'),(-.032,'AFC')]:
            knob(x,-.269,.158,.047)
            typeface(label,x,-.258,.062,.015)
        typeface('TUNE',.323,-.258,.0525,.015)
        # The main tuning control, geared down, with a spinner for the finger.
        # The game turns it with the dial, so it is a piece of its own.
        cyl(.323,-.264,.158,.092,.012,iron,front,.003,72)
        with item('mov-tune'),group((.323,-.269,.158)):tuning_knob()
        cyl(-.244,-.265,.188,.01,.019,led,front)
        light((.1,-.36,.37),.65,'ff9c4c',.165)
        light((-.18,-.89,.77),12,"ffe0af",.36)
        # Table microphone with spring cord.
        with group((-.656,-.207,0),(0,0,.38)):
            desk_microphone()
            tube([(0,.078,.019),(-.118,.14,.025),(-.14,.015,.008),(-.12,-.107,.01),(.08,-.127,.012),(.17,.011,.008),(.17,.108,.008)],.005,rubber,bezier=True)

def recorder():
    with item('tide'), up_close():
        with group((0,-.0125,.197),front):
            loft([rrect(.562-2*q,.39-2*q,.030-q*.6,9,z) for z,q in ((-.1800,.0110),(-.1782,.0062),(-.1745,.0028),(-.1695,.0007),(-.1640,0),(.1640,0),(.1695,.0007),(.1745,.0028),(.1782,.0062),(.1800,.0110))],mint)
        box(0,-.199,.215,.526,.022,.304,work,.008)
        for z in (.131,.312):
            cyl(0,-.236,z,.047,.42,linen,side)
            for s in (-1,1):cyl(.219*s,-.236,z,.038,.027,black,side)
        box(0,-.283,.22,.419,.002,.187,linen)
        # The in-game chart, stylus and tide gauge all read the same trace.
        cyl(-.203,-.289,.291,.014,.017,steel,front)
        # It stands in a drip tray, so nothing on its face reaches the bench.
        box(0,-.0385,.0075,.624,.411,.015,iron,.004)
        for s in (-1,1):box(0,-.0385+s*.202,.0185,.624,.007,.022,iron,.002);box(s*.3085,-.0385,.0185,.007,.411,.022,iron,.002)
        plaque('T I D E    /    04',0,-.202,.058,.262,.044)
        # Its winder is on the side, clear of the paper.
        with group((.281,-.085,.210),(0,0,pi/2)):knob(0,0,0,.024)
        for s in (-1,1):
            tube([(s*.221,.135,.369),(s*.221,.123,.481),(s*.221,-.126,.481),(s*.221,-.126,.369)],.011,iron)
        # The gauge stands on its own copper riser, flanged to the bench.
        cyl(.367,.133,.571,.016,1.142,copper)
        cyl(.367,.133,.007,.050,.014,brass,b=.003)
        cyl(.367,.133,.028,.026,.030,brass,b=.004)
        for i in range(4):
            a=pi/4+i*pi/2;cyl(.367+.036*cos(a),.133+.036*sin(a),.017,.006,.007,steel,n=6)
        for z in (.36,.80):cyl(.367,.133,z,.022,.030,brass,b=.003)
        cyl(.367,.133,.150,.024,.044,brass,b=.004)
        tube(smooth([(.292,.030,.103),(.316,.040,.102),(.344,.082,.128),(.362,.118,.150)],6),.010,black)
        # The hose leaves the case through a brass gland.
        cyl(.2845,.030,.103,.0185,.008,brass,side,.0012,n=6);cyl(.2935,.030,.103,.0135,.012,brass,side,.0012)
        gauge(.367,.108,1.042,.103,'ft',driven=True)
        light((0,-.61,.513),6,"ffca8a",.24)

def dress_extinguisher():
    """The valve, gauge, safety pin, instruction label and inspection tag on
    the shared extinguisher body, which stands at (0,-.1,.55) here."""
    with group((0,-.1,.55)):
        # Valve body between the neck and the squeeze lever, and the lower grip.
        cyl(0,0,.583,.019,.030,black,b=.002,n=24)
        box(.012,0,.594,.052,.022,.020,black,.003)
        bar((.012,0,.584),(.086,0,.566),.0065,black)
        cyl(-.004,-.012,.583,.0035,.030,steel,front,n=12)
        ring(-.004,-.036,.583,.011,.0016,steel,front)
        cyl(-.020,0,.562,.010,.026,steel,side,n=16)
        # Pressure gauge on the front of the neck.
        cyl(0,-.026,.552,.0155,.012,steel,front,n=28)
        cyl(0,-.0325,.552,.0125,.0012,ivory,front,n=28)
        box(.003,-.0336,.555,.0014,.0008,.011,red,0,(0,.5,0))
        # Printed label, wrapped round the body word by word.
        def wrap(lo,hi,m,r=.0762,span=1.5):
            lathe(0,0,0,[(r-.0008,lo),(r,lo),(r,hi),(r-.0008,hi)],m,72,(0,0,-pi/2-span/2),span)
        def words(line,z,size,m):
            wide=[len(t)*size*.66 for t in line];gap=size*.36
            u=-(sum(wide)+gap*(len(wide)-1))/2
            for t,k in zip(line,wide):
                with group(rot=(0,0,(u+k/2)/.077)):typeface(t,0,-.0768,z,size,m)
                u+=k+gap
        wrap(.205,.355,ivory)
        wrap(.322,.350,red,.0766,1.44)
        words('WATER',.336,.0155,ivory)
        for i,t in enumerate(('1 PULL PIN','2 AIM LOW','3 SQUEEZE')):words(t.split(),.304-i*.0185,.0092,ink)
        wrap(.2470,.2482,ink,.0766,1.2)
        words(('NOT','FOR'),.233,.0085,red)
        words(('ELECTRICAL','FIRES'),.219,.0076,red)
        # The sign over it: ruled enamel, and which kind this is.
        with group((0,.1,.90)):
            box(0,-.0140,0,.2060,.0060,.2060,red,.002)
            for s in (-1,1):
                box(s*.0935,-.0172,0,.0022,.0006,.1892,ivory,0);box(0,-.0172,s*.0935,.1892,.0006,.0022,ivory,0)
                for q in (-1,1):screw(s*.0845,-.0175,q*.0845,.0036)
            typeface('FIRE',0,-.0174,.040,.052,ivory)
            typeface('EXTINGUISHER',0,-.0174,.0035,.0186,ivory)
            box(0,-.0172,-.0480,.150,.0008,.036,ivory,0)
            typeface('WATER',0,-.0180,-.0480,.0240,red)
        # Inspection tag wired to the pin.
        tube([(-.004,-.046,.574),(-.024,-.060,.545),(-.036,-.074,.512)],.0011,steel,bezier=True)
        with group((-.036,-.0805,.478),(0,.09,0)):
            box(0,0,0,.038,.0012,.062,linen,.0004)
            typeface('MARCH',0,-.0012,.010,.0085,ink)
            typeface('I. M.',0,-.0012,-.010,.0085,blue)

def wallboard(x,z,w,h,title):
    # The stiles run the other way from the back, so their grain does too.
    box(x,.265,z,w-.040,.083,h,wood,.006)
    for s in (-1,1):box(x+s*(w/2-.0205),.265,z,.041,.0834,h+.0004,wood,.007)
    box(x,.215,z,w-.058,.022,h-.059,hide)
    plaque(title,x,.197,z+h/2-.104,w*.77,.093,brass,black)
    for s in (-1,1):
        for j in (-1,1):screw(x+s*(w/2-.015),.222,z+j*(h/2-.015),.008)

def reference():
    with item('cabinet'):
        light((0,-.874,1.33),16,"ffe1ad",.37)
        box(0,-.0205,.486,1.422,.48,.972,ebony,.018)
        for z in (.024,.953):box(0,-.025,z,1.474,.5,.047,oak,.008)
        plaque('R E F E R E N C E    •    O P T I C A L   G L A S S',0,-.273,.832,1.228,.126,brass,ink)
    for i,c in enumerate('ABCDEF'):
        x=(i%3-1)*.443
        z=.566-i//3*.33
        with item('mov-'+c):
            box(x,-.274,z,.43,.028,.309,wood,.006)
            box(x,-.138,z-.134,.399,.290,.023,mat)
            for s in (-1,1):box(x+s*.194,-.1385,z-.068,.012,.289,.131,oak)
            plaque(c,x,-.292,z+.059,.127,.088,brass,black)
            pull(x,-.291,z-.059,.162,brass)
        with item('mov-glass'+c):
            cyl(x,-.155,z-.083,.102,.062,brass)
            ring(x,-.155,z-.048,.092,.007,black)
            ball(x,-.155,z-.052,.087,.087,.022,lens)
    with item('index'):
        with group((0,-.390,0),(0,0,-.02),(.76,.76,1)):
            box(0,0,.021,.494,.261,.035,blue,.008)
            box(0,0,.041,.462,.234,.014,linen)
            box(0,0,.05,.008,.249,.009,aged)
            for j in range(6):
                x=-.19+j//3*.233
                y=.066-j%3*.067
                typeface(chr(65+j),x,y,.049,.029,ink,flat)
                for i in range(3):cyl(x+.044+i*.047,y,.05,.013,.002,teal)
            for j in range(12):ring(0,.105-j*.019,.043,.016,.002,brass,front,n=12)

def optical():
    with item('optics'),up_close():
        box(0,.035,.541,1.467,.377,1.089,teal,.027)
        box(0,-.156,.541,1.422,.046,1.05,silver,.012)
        box(0,-.18,.538,1.391,.016,1.021,work,.009)
        plaque('DUPLEX    /    OPTICAL   INTERLOCK',0,-.194,.982,.818,.069)
        for j in range(6):
            for s in (-1,1):
                box(0,-.19,.104+j*.16,.8,.001,.002,mint,0)
                box(-.4+j*.16,-.19,.504,.002,.001,.8,mint,0)
        for i in range(25):
            x=i%5*.16-.32
            z=.824-i//5*.16
            cyl(x,-.198,z,.03,.014,iron,front)
            cyl(x,-.208,z,.008,.012,black,front,n=6)
        for s in (-1,1):
            for j in range(5):
                cyl(s*.457,-.213,.184+j*.16,.026,.034,brass,front)
                cyl(s*.457,-.234,.184+j*.16,.018,.011,lens,front)
            for z in (.071,1.007):screw(s*.66,-.19,z,.009)
        gauge(.582,-.225,.743,.093,'lx',driven=True)
        gauge(.582,-.225,.485,.093,'lx',driven=True)
        cyl(-.58,-.209,.485,.0905,.064,black,front)
        ring(-.58,-.249,.485,.0815,.009,brass,front)
        light((0,-.692,.92),8,"97dfff",.27)
        typeface('REFERENCE',-.58,-.192,.346,.026)
        for i in range(7):box(.575,-.19,.15+i*.019,.142,.002,.008,black)
        for s in (-1,1):knob(-.579,-.191,.485+.276*s,.053)
        # The desk stops just short of the counter's front edge.
        box(0,-.3058,.0425,1.429,.2405,.085,teal,.018)
        for i in range(5):
            x=i*.236-.472
            grip=lambda r,z,cut:[((r-cut*(.5-.5*cos(28*q*tau/168))**2)*cos(q*tau/168),(r-cut*(.5-.5*cos(28*q*tau/168))**2)*sin(q*tau/168),z) for q in range(168)]
            with group((x,-.335,0)):
                cyl(0,0,.0865,.069,.006,iron,b=.0015,n=72)
                loft([grip(.0630,.089,0),grip(.0645,.0915,.0010),grip(.0650,.0950,.0030),grip(.0645,.1180,.0030),grip(.0635,.1235,.0016),grip(.0610,.1275,0),grip(.0560,.1300,0)],bakelite)
            # The bar on top is live: it turns with its mirror (interlock.js).
            cyl(x,-.335,.135,.051,.012,brass,n=72)
            # Its number lies behind it, where you look down at the panel.
            typeface('M'+str(i+1),x,-.2285,.0853,.034,ivory,flat)
        # Its flex drops off the back of the cabinet, lies along the bench and
        # climbs to the outlet on the splashback.
        with group((.870,.3445,.284)):socket(1,0)
        tube([(.706,.150,.118),(.728,.176,.040),(.752,.205,.0062),(.800,.246,.0060),(.846,.262,.0062),
              (.868,.292,.030),(.8705,.3205,.120),(.870,.3305,.2065),(.870,.3305,.2360)],.0052,rubber,bezier=True)
        cyl(.703,.150,.118,.0105,.012,black,(0,pi/2,0),.002)
    with item('insert'):
        cyl(-.58,-.255,.485,.078,.024,lens,front)
        ring(-.58,-.275,.485,.08,.009,gold,front)

tape_=material('Recording tape','2b1b13',.34)

def ribbon(a,b):
    """A straight run of quarter-inch tape on the deck, edge toward you."""
    dx,dz=b[0]-a[0],b[1]-a[1]
    box((a[0]+b[0])/2,-.187,(a[1]+b[1])/2,.0012,.0115,sqrt(dx*dx+dz*dz),tape_,0,(0,atan2(dx,dz),0))

def deck_player():
    with item('tape'),up_close():
        box(0,0,.306,.536,.27,.601,wood,.019)
        box(0,-.146,.308,.509,.041,.582,silver,.008)
        box(0,-.169,.352,.474,.014,.453,iron)
        for x in (-.124,.124):
            cyl(x,-.187,.432,.109,.032,bronze,front)
            ring(x,-.206,.432,.107,.005,steel,front)
            for i in range(3):
                a=i*tau/3
                box(x+.044*sin(a),-.21,.432+.044*cos(a),.021,.008,.126,silver,.003,(0,a,0))
            cyl(x,-.211,.432,.033,.024,black,front)
            cyl(x,-.227,.432,.012,.011,steel,front)
            # The tape leaves its reel, turns on a guide and goes under the heads.
            s=1 if x>0 else -1;guide=s*.2095
            cyl(guide,-.187,.2050,.0095,.030,steel,front,.001,32)
            for y in (-.1735,-.2005):cyl(guide,y,.2050,.0130,.0022,steel,front,.0006,32)
            cyl(guide,-.2035,.2050,.0040,.004,black,front,.0005,18)
            ribbon((s*.2305,.432),(guide+s*.0099,.2050));ribbon((guide,.1951),(s*.070,.1951))
            gauge(x,-.176,.262,.041,'VU')
        box(0,-.206,.1830,.150,.059,.082,cream,.013)
        plaque('CARRA',0,-.237,.183,.122,.036)
        for i in range(6):box(-.119+i*.048,-.194,.076,.041,.073,.062,red if i==0 else black)
        for s in (-1,1):knob(s*.198,-.17,.075)

def tripod():
    """Slatted oak survey tripod with brass hinges, a spreader and shod feet."""
    lathe(0,0,1.196,[(0,0),(.066,0),(.080,.010),(.080,.030),(.062,.040),(.050,.046),(0,.046)],iron,64)
    for i in range(3):
        with group(rot=(0,0,i*tau/3)):
            top,mid,toe=(0,.070,1.188),(0,.262,.600),(0,.4305,.060)
            for x in (-.030,.030):
                plank((x,top[1],top[2]),(x*.55,mid[1],mid[2]),.017,.031,oak)
                box(x,.066,1.196,.007,.040,.052,brass,.002)
            cyl(0,.066,1.196,.0065,.082,steel,side,n=20)
            # The lower leg slides between the slats and is held by a clamp.
            plank((0,.196,.810),(0,toe[1],toe[2]),.021,.029,oak)
            for z,w in ((.600,.062),(.792,.070)):
                y=.070+(1.188-z)*(.4305-.070)/(1.188-.060)
                with group((0,y,z),(-.309,0,0)):
                    box(0,0,0,w,.042,.022,brass,.004)
                    if w<.065:
                        cyl(0,-.031,0,.0050,.026,steel,front,n=16)
                        for q in (-1,1):box(q*.010,-.042,0,.017,.006,.010,brass,.003,(0,0,q*.25))
            with group((0,.4305,.060),(-.309,0,0)):
                lathe(0,0,-.0425,[(0,-.020),(.004,-.016),(.012,.004),(.0165,.012),(.0175,.062),(0,.062)],iron,28)
                box(0,-.020,.002,.034,.016,.008,iron,.002)
            bar((0,.200,.700),(0,.022,.700),.0052,brass)
            cyl(0,.200,.700,.0085,.030,brass,side,n=18)
    cyl(0,0,.700,.026,.012,brass,b=.003,n=40)
    cyl(0,0,.709,.010,.010,steel,b=.002,n=20)

def telescope():
    """The survey telescope: a slim brass-and-enamel refractor on an oak
    tripod, with a rack focuser, two eyepieces on a turret and a finder."""
    tilt=.073
    with item('telescope'),up_close():
        tripod()
        cyl(0,0,1.262,.030,.050,brass,b=.004,n=48)
        for i in range(24):
            a=i*tau/24;cyl(.0302*cos(a),.0302*sin(a),1.262,.0016,.034,brass,n=6)
        # The fork, its trunnion and clamp.
        cyl(0,0,1.302,.024,.040,iron,n=40)
        tube([(-.058,0,1.420),(-.058,0,1.352),(-.030,0,1.322),(.030,0,1.322),(.058,0,1.352),(.058,0,1.420)],.0125,iron,bezier=True,res=5)
        for q in (-1,1):
            cyl(q*.058,0,1.436,.027,.018,iron,side,.004,44)
            cyl(q*.070,0,1.436,.015,.008,brass,side,.002,30)
        cyl(.084,0,1.436,.020,.022,black,side,.004,36)
        for i in range(12):
            a=i*tau/12;cyl(.084,.0195*cos(a),1.436+.0195*sin(a),.0024,.019,black,side,n=8)
        with group((0,0,1.536),(tilt,0,0)):
            T=lambda pts,m,n=72:lathe(0,0,0,pts,m,n,(-pi/2,0,0))
            # Cradle between the trunnions.
            cyl(0,0,-.100,.021,.092,iron,side,.003,36)
            box(0,.0,-.071,.030,.10,.040,iron,.006)
            box(0,.0,-.0465,.044,.19,.011,iron,.004)
            # Main tube, dew cap, objective and tail, from one end to the other.
            T([(0,-.262),(.0405,-.262),(.0405,.402),(0,.402)],cream)
            T([(.0415,-.268),(.0440,-.262),(.0440,-.244),(.0405,-.240)],brass)
            T([(.0405,.352),(.0442,.356),(.0442,.374),(.0515,.380),(.0515,.548),(.0535,.552),(.0535,.566),(.0480,.568),(.0468,.500),(.0468,.470)],bronze)
            ring(0,.560,0,.0522,.0022,brass,front,72)
            ring(0,.384,0,.0520,.0016,brass,front,72)
            T([(.0470,.474),(.0400,.4765),(.0250,.4795),(.0110,.4808),(0,.4812)],lens)
            ring(0,.474,0,.0452,.0030,black,front,72)
            # Stitched leather where the hands go.
            T([(.0405,.006),(.0426,.008),(.0426,.182),(.0405,.184)],hide)
            for y in (.012,.178):
                ring(0,y,0,.0430,.0011,linen,front,60)
            for i in range(30):box(0,.012+i*.0057,-.0431,.0042,.0010,.0009,linen,0)
            for y in (-.090,.090):
                for q in (-1,1):box(q*.0445,y*.86,-.030,.004,.018,.040,iron,.001)
            for y in (-.078,.078):
                ring(0,y,0,.0428,.0024,brass,front,72)
            T([(.0225,-.334),(.0245,-.330),(.0270,-.306),(.0365,-.280),(.0415,-.266)],brass)
            # Rack-and-pinion focuser.
            T([(0,-.414),(.0205,-.414),(.0205,-.300),(0,-.300)],silver)
            box(0,-.372,-.0212,.0085,.090,.0045,brass,.0006)
            for i in range(28):box(0,-.414+i*.0031,-.0240,.0085,.0013,.0020,brass,0)
            box(0,-.318,-.030,.030,.034,.020,brass,.004)
            cyl(0,-.318,-.034,.0042,.106,steel,side,n=16)
            for q in (-1,1):
                cyl(q*.049,-.318,-.034,.0205,.016,black,side,.002,48)
                for i in range(30):
                    a=i*tau/30;cyl(q*.049,-.318+.0204*cos(a),-.034+.0204*sin(a),.0010,.0145,black,side,n=6)
                cyl(q*.0575,-.318,-.034,.013,.003,brass,side,.0008,36)
            # Turret: the wide eyepiece is on the axis, the close one below it.
            cyl(0,-.420,-.026,.0520,.012,iron,front,.003,64)
            for i in range(40):
                a=i*tau/40;box(.0520*sin(a),-.420,-.026+.0520*cos(a),.0022,.0095,.0024,iron,.0005,(0,a,0))
            cyl(0,-.429,-.026,.0065,.008,brass,front,.002,20)
            for (z,r,l) in ((0,.0185,.052),(-.052,.0130,.040)):
                T([(0,-.426-l),(r*.55,-.426-l),(r*.62,-.426-l+.002),(r,-.426-l+.010),(r,-.436),(r*1.08,-.434),(r*1.08,-.426)][::1],black if z==0 else brass,48) if z==0 else lathe(0,0,z,[(0,-.426-l),(r*.55,-.426-l),(r*.62,-.426-l+.002),(r,-.426-l+.010),(r,-.436),(r*1.08,-.434),(r*1.08,-.426)],brass,48,(-pi/2,0,0))
                ring(0,-.428-l,z,r*.60,.0020,rubber,front,40)
                cyl(0,-.4262-l,z,r*.52,.0010,lens,front,n=36)
                for k in range(3):ring(0,-.440-k*.004,z,r*1.01,.0010,steel,front,40)
            # Finder on two ringed posts, its three screws to each ring.
            F=lambda pts,m,n=48:lathe(0,0,.092,pts,m,n,(-pi/2,0,0))
            F([(0,-.232),(.0085,-.232),(.0095,-.226),(.0095,-.196),(.0118,-.192),(.0118,-.176),(.0088,-.172),(.0088,.018),(.0140,.040),(.0140,.066),(.0128,.067),(.0128,.058),(0,.058)],black)
            ring(0,.066,.092,.0136,.0010,brass,front,48)
            cyl(0,-.2326,.092,.0066,.0010,lens,front,n=30)
            for y in (-.128,.004):
                ring(0,y,.092,.0195,.0026,brass,front,48)
                box(0,y,.056,.010,.012,.034,brass,.002)
                for k in range(3):
                    a=k*tau/3
                    bar((.0095*sin(a),y,.092+.0095*cos(a)),(.0290*sin(a),y,.092+.0290*cos(a)),.0016,steel)
                    with group((.0300*sin(a),y,.092+.0300*cos(a)),(0,a,0)):cyl(0,0,0,.0036,.005,brass,n=16)
            # Panning handle with a turned grip.
            bar((-.018,-.010,-.092),(-.112,-.236,-.196),.0062,steel)
            with group((-.133,-.287,-.2195)):
                q=Vector((-.094,-.226,-.104)).to_track_quat('Z','Y').to_euler()
                with group(rot=tuple(q)):lathe(0,0,0,[(0,-.060),(.0105,-.060),(.0125,-.050),(.0110,-.030),(.0130,.010),(.0150,.040),(.0120,.056),(0,.060)],black,40)
    # Iona's dark glasses, left sitting on the finder as if it were a nose.
    with item('mov-shades'),up_close(),group((0,0,1.536),(tilt,0,0)):
        with group((0,-.2060,.0955),(0,.05,0)):dark_glasses()


def radio_clock():
    with item("clock"),up_close():
        cyl(0,0,0,.192,.084,iron,front,.012,64)
        ring(0,-.047,0,.17,.012,brass,front,64)
        cyl(0,-.044,0,.165,.006,face,front,n=64)
        for j in range(60):
            a=j*tau/60
            box(.149*sin(a),-.049,.149*cos(a),.003 if j%5==0 else .001,.001,.019 if j%5==0 else .009,ink,0,(0,a,0))
            if j%5==0:typeface(str(j//5 or 12),.122*sin(a),-.05,.122*cos(a),.033,ink)
        cyl(0,-.064,0,.012,.017,brass,front,n=24)
        typeface("CARRA",0,-.05,-.058,.012,ink)
        typeface("GMT",0,-.05,-.073,.009,ink)

def walls():
    with group((-3.41,0,.9),(0,0,pi/2)):
        with item('west'):
            with group((0,0,-.9)):bench(5.11)
            strip(0,-.1,1.592,1.87,'ffcf8a',21,opalescent)
            with group((1.974,.184,.47)):shelf(1.064,['Fs','bcbgb_t','jJ_k','ktb'],3)
            with group((-2.07,.179,1.675)):shelf(.82,['tk_J'],5)
            for i,(k,r) in enumerate((('brown',.050),('brown',.050),('clear',.041),('brown',.046))):
                with up_close(),group((1.80+i*.137,-.135+.012*(i%2),0)):reagent(r,.20,k,i+4,.1*i,.6)
            for x in (-.78,.78):
                cyl(x,.291,.805,.021,1.612,silver)
                cyl(x,.291,.006,.038,.012,silver)
                for z in (.56,1.30):cyl(x,.291,z,.029,.03,iron)
                box(x,.122,1.62,.038,.46,.038,steel)
            plaque('01    /    RECEPTION',0,.306,1.261,.946,.172,teal)
        with group((-.421,.242,.892)):radio_clock()
        with item("radio"):
            # A copper conduit and the two telephone lines meet at a
            # protected switch block behind the coastal receiver.
            for i in range(2):
                x=.543+.081*i
                # Up out of a flange on the bench, into a tee box under the main.
                cyl(x,.311,1.036,.012,2.062,copper)
                cyl(x,.311,.0065,.026,.011,brass,b=.002)
                for z in (.489,.661,.999,1.44,1.9):cyl(x,.311,z,.017,.024,iron)
            box(.5835,.303,2.068,.176,.088,.070,teal,.008)
            for s in (-1,1):screw(.5835+s*.068,.2575,2.068,.006)
            box(.478,.284,.841,.479,.089,.211,teal,.012)
            for i,t in enumerate(["MOTH","TOWER"]):
                x=.378+i*.201
                plaque(t,x,.229,.87,.177,.055,cream,ink)
                cyl(x,.228,.791,.023,.014,black,front)
                ball(x,.221,.791,.017,.009,.017,led if i==0 else dial)
                tube([(x,.285,.762),(x,.266,.608),(.469,.237,.299),(.457,.213,.267)],.005,rubber,bezier=True)
        receiver()
        with group((1.119,.003,0)):deck_player()
        with item('schedule'):clipboard(.683,-.176,.004,'BAND   PLAN',.098)
        with item('chart'):
            wallboard(-1.77,.888,1.308,1.087,'C A R R A    /    S O U N D')
            plane((-1.77,.194,.81),1.16,.817,atlas,artUV['chart'])
        with item('headset'),up_close(),group((-.95,.322,.735)):
            from props.recording import headphones
            headphones(steps=18)
        with item('telephone'),up_close(),group((-1.13,-.04,0),(0,0,.24)):
            telephone_set()
        with item('west'),up_close():
            with group((-1.72,-.1,0)):chart_tools()
            # A tea towel through the first drawer pull, below the kettle.
            with group((-2.265,-.429,-.195)):towel(front_=.146,back=.105)
            with group((-2.27,.02,0)):brew()
    with group((3.41,0,.9),(0,0,-pi/2)):
        with item('east'):
            with group((0,0,-.9)):bench(5.11,color=mint)
            for x in (-1.509,.379):
                strip(x,-.047,1.517,1.628,'c4f7ff',17)
                for s in (-1,1):
                    # Each arm is welded to a plate and bolted through the plaster.
                    box(x+s*.67,.102,1.562,.036,.434,.036,steel,.004)
                    box(x+s*.67,.3135,1.562,.088,.013,.118,steel,.003)
                    for u in (-.030,.030):
                        for v in (-.044,.044):cyl(x+s*.67+u,.304,1.562+v,.0065,.008,iron,front,.001,6)
            with group((1.943,.179,.49)):shelf(1.084,['bbcgbtb','sF','cbt_cb','k_j'],11)
            plaque('02   /   PHOTOMETRY',.379,.292,1.293,1.148,.175,teal)
        with group((-1.509,.1,0)):reference()
        with group((.379,.036,0)):optical()
        with item('polar'),up_close(),group((1.99,-.13,0)):polariscope()
        with item('service'):clipboard(1.411,-.149,.003,'SERVICE',-.134)
    with group((-1.482,2.938,0)):
        with item('tidebase'):bench(1.24,.912,.711)
        with group((0,-.027,.912)):recorder()
        # Old traces, rolled and stacked beside the recorder.
        for i,(x,y,z,r,l,a) in enumerate([(-.522,.150,0,.0235,.290,.05),(-.472,.128,0,.0225,.262,-.04),(-.4985,.118,.0392,.0205,.240,.09)]):
            with item('rolls'),up_close(),group((x,y,.9126+r+.0012+z),(pi/2,0,a)):
                scroll(l,r,i+2)
                band(l*(.42+.1*i),r,red if i==1 else hide,i+2)
    with group((1.922,2.634,0),(0,0,.067)):telescope()
    # Two stools pulled clear of the benches, and the dead corners by the
    # lockers and the notice board where the wet gear ends up.
    with studio.marking(free=True):
        for x,y,a in ((-2.72,-.42,.3),(2.73,-.98,1.1)):
            with item('stool'),up_close(),group((x,y,0),(0,0,a)):lab_stool()
    # Someone has been out on the gallery: a wet oilskin between the lockers
    # and the storm door, boots under it, and the mop out in the corner.
    with item('oilskins'),up_close(),group((-1.075,-3.362,0),(0,0,pi)):
        peg_rail((-.17,0,.17),1.70,.50)
        with group((0,-.019,1.704),(0,0,0),(.87,.95,.97)):hung_coat(oilskin,lining)
        with group((.045,-.215,0),(0,0,.16)):boots()
    with item('bucket'),up_close(),group((-3.44,-2.86,0),(0,0,pi/2+.35)):bucket_and_mop()
    from props.museum import fire_extinguisher
    with item('extinguisher'),up_close(),group((3.735,-2.86,0),(0,0,-pi/2)):
        fire_extinguisher(card=False)
        dress_extinguisher()
