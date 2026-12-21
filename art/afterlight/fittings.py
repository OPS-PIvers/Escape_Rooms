"""Pieces added for the winter crossing rework: the pilot lens, the
polariscope, the key press and the things three people leave lying about
in a room they work in. Metres; each builds at the origin, front to -Y."""
from workshop import *
from math import sqrt
import studio

crown = material('Crown glass','cfe6df',.06,.1,coat=.9)
mirror = material('Silvered dish','d9d6cc',.12,.6)
soot = material('Lamp black','0c0d0d',.8)
oilskin = material('Oilskin ochre','c98a16',.4,coat=.35)
duffel = material('Navy duffel felt','1c2a3b',.93,speckle=60)
wellington = material('Wellington rubber','20271f',.42,coat=.2)
hemp = material('Hemp hawser','9b8054',.86,speckle=60)
kettle = material('Kettle glaze blue','1c3f66',.16,.05,coat=.6)
enamelware = material('White hollowware','e4e1d4',.22,coat=.4)
beech = oak
blade = material('Polariser film','33393a',.12,.3,coat=.5)


def pilot_lens():
    """A 72 cm Fresnel pilot lens in its lamp house, optical axis along +Z
    of the current frame. The glass is its own piece: the game shades each
    stepped prism as a real one, looking back at the filament behind it."""
    # Lamp house: an open drum with a silvered dish and a lamp holder.
    lathe(0,0,0,[(0,-.187),(.352,-.187),(.379,-.162),(.385,-.13),(.385,.196),(.379,.212),(.356,.212)],black,96)
    lathe(0,0,0,[(.356,.212),(.352,-.05)],soot,72)
    lathe(0,0,0,[(.352,-.05),(.30,-.105),(.22,-.146),(.12,-.17),(0,-.178)],mirror,72)
    for z in (-.145,-.04,.075):ring(0,0,z,.386,.009,brass,n=96)
    # Ventilated crown on the top of the drum, and two lifting eyes.
    for i in range(9):
        a=pi/2+(i-4)*.115
        box(.386*cos(a),.386*sin(a),0,.014,.02,.13,iron,.004,(0,0,a))
    # Bezel, retaining ring and its bronze dogs.
    lathe(0,0,0,[(.352,.206),(.352,.228),(.36,.242),(.394,.242),(.404,.23),(.404,.196),(.385,.186)],brass,96)
    ring(0,0,.243,.356,.005,bronze,n=96)
    for i in range(12):
        a=(i+.5)*tau/12
        with group((.38*cos(a),.38*sin(a),.243),(0,0,a)):
            box(-.013,0,.006,.05,.02,.01,bronze,.003)
            cyl(.004,0,.013,.008,.007,steel,n=6)
    with item('fresnel'),up_close():
        # Bullseye, then stepped rings. Every ring is two faces: the prism's
        # curved working face and the short riser down to the next one.
        n=15
        lathe(0,0,.205,[(.082*sin(i*pi/2/n),.032*cos(i*pi/2/n)) for i in range(n,-1,-1)],crown,96)
        r=.084
        for i in range(11):
            w=.0285-.0006*i
            rise=.0085+.0021*i
            pts=[(r+w*(1-t),.205+rise*(1-(1-t)**2*.96)) for t in (0,.2,.4,.6,.8,1)]
            lathe(0,0,0,pts,crown,96)
            lathe(0,0,0,[(r,.205+rise),(r-.0012,.205)],crown,96)
            r+=w
        lathe(0,0,0,[(.356,.206),(r-.002,.206)],crown,96)


def desk_microphone():
    """Paging microphone: weighted base, press bar, slim stem, slotted head."""
    lathe(0,0,0,[(0,0),(.077,0),(.082,.006),(.081,.018),(.07,.031),(.034,.043),(.017,.05),(.013,.062),(.0125,.19),(0,.19)],black,56)
    ring(0,0,.0095,.0815,.0022,silver)
    box(0,-.05,.036,.056,.03,.012,red,.005)
    cyl(0,0,.125,.0165,.012,silver)
    cyl(0,0,.196,.018,.02,silver)
    with group((0,0,.262),(-.16,0,0)):
        # The yoke, then a barrel head lying toward the speaker.
        for s in (-1,1):
            tube([(0,.0,-.06),(s*.044,0,-.052),(s*.052,0,-.02),(s*.052,0,0)],.0042,silver,bezier=True)
            cyl(s*.052,0,0,.011,.009,black,side)
        lathe(0,0,0,[(0,-.052),(.03,-.052),(.039,-.045),(.042,-.03),(.042,.034),(.036,.047),(.022,.054),(0,.055)],steel,56,front)
        for i in range(6):ring(0,-.018-.0055*i+.03,0,.0425,.0016,black,front)
        # Grille: concentric bars over a dark cloth at the mouth.
        cyl(0,.0525,0,.034,.004,black,front)
        cyl(0,-.0525,0,.033,.004,black,front)
        for r in (.009,.0165,.024,.0305):ring(0,-.0555,0,r,.0014,silver,front)
        box(0,-.0555,0,.062,.0025,.0025,silver,.0006)
        box(0,-.0555,0,.0025,.0025,.062,silver,.0006)


def lab_stool(seat=.62):
    """Dished beech seat on four splayed tubes and a worn foot ring."""
    studio.mark('seat',seat=seat)
    lathe(0,0,seat-.034,[(0,0),(.15,0),(.168,.008),(.172,.02),(.166,.032),(.15,.034),(.08,.027),(0,.025)],beech,56)
    ring(0,0,seat-.041,.128,.008,iron)
    for i in range(4):
        a=pi/4+i*pi/2
        bar((.118*cos(a),.118*sin(a),seat-.04),(.196*cos(a),.196*sin(a),.012),.0105,mint)
        cyl(.197*cos(a),.197*sin(a),.012,.015,.024,rubber,n=20)
    ring(0,0,.2,.177,.0085,silver)


def coat(m,trim,seed=0):
    """A long coat on a peg against a +Y wall face at y=0, peg at z=1.7.
    Folds run from the peg and open toward the hem."""
    n,rows=56,26
    verts,faces=[],[]
    for k in range(rows+1):
        t=k/rows
        z=1.69-1.12*t
        half=.035+.175*min(1,(t/.16))**.55+.035*t
        depth=.05+.085*min(1,t/.2)+.03*sin(pi*t)
        for i in range(n):
            u=i/(n-1)
            a=pi*u
            fold=(.0085*sin(a*8+seed+2.2*t)+.004*sin(a*15+seed*2-3*t))*min(1,t*2.4)*sin(a)
            verts.append((half*cos(a)*(1+fold*1.6),-.012-(depth+fold*1.9)*sin(a)**.7,z+.012*sin(a*5+seed)*t))
    for k in range(rows):
        for i in range(n-1):
            a,b=k*n+i,(k+1)*n+i
            faces.append((a,a+1,b+1,b))
    mesh('Coat',verts,faces,m,True)
    box(0,-.006,1.16,.33,.01,1.0,m,.004)
    for s in (-1,1):
        with group((s*.165,-.08,1.52)):
            tube([(0,0,0),(s*.052,-.018,-.15),(s*.062,-.034,-.34),(s*.048,-.055,-.55)],.043,m,bezier=True,res=5)
            ring(s*.048,-.055,-.55,.038,.007,trim,(.09,0,0),n=28)
    for s in (-1,1):
        # Collar halves fall open either side of the placket.
        with group((s*.043,-.121,1.568),(.22,s*.13,s*.35)):box(0,0,0,.062,.01,.11,m,.004)
    tube([(-.07,-.03,1.64),(-.045,-.095,1.655),(0,-.108,1.64),(.045,-.095,1.655),(.07,-.03,1.64)],.012,m,bezier=True,res=4)
    for k in range(4):
        cyl(.018,-.158-.004*k,1.42-.17*k,.011,.007,brass,front,n=18)
    for s in (-1,1):box(s*.11,-.139,1.02,.13,.014,.055,m,.006,(.05,0,-s*.05))


def peg_rail(w=.4):
    box(0,.02,1.72,w,.088,.09,oak,.006)
    for s in (-1,1):
        tube([(s*w*.26,-.02,1.72),(s*w*.26,-.075,1.71),(s*w*.26,-.095,1.745)],.0065,brass,bezier=True)
        ball(s*w*.26,-.095,1.749,.0105,.0105,.0105,brass)


def boots():
    for s in (-1,1):
        with group((s*.075,0,0),(0,0,s*.13-.05)):
            box(0,-.045,.016,.094,.285,.03,black,.012)
            lathe(0,.052,.03,[(.05,0),(.054,.05),(.052,.13),(.056,.3),(.06,.318),(.055,.32),(.05,.3)],wellington,40)
            ball(0,-.066,.045,.048,.112,.05,wellington,n=32)
            ball(0,.02,.075,.05,.08,.075,wellington,n=32)
            ring(0,.052,.338,.058,.004,cream,n=36)


def coil(r=.13,turns=6,cord=.011,seed=1):
    """A coil of hemp on a hook, hanging in the X-Z plane."""
    pts=[]
    for i in range(turns*20+1):
        a=i*tau/20
        k=i/(turns*20)
        rr=r*(1+.055*sin(a*.37+seed)+.03*sin(k*9))
        pts.append((rr*sin(a)*.86,-.02-.034*abs(sin(k*turns*1.7+seed))-.01*cos(a*2.3),rr*cos(a)-r-.05*(1-cos(a))*.35))
    tube(pts,cord,hemp,bezier=False,res=3)
    for i in range(5):ring(0,-.034,-.004-.012*i+.02,.031,.0075,hemp,side,n=24)
    tube([(0,.01,.045),(0,-.07,.03),(0,-.085,.065)],.007,iron,bezier=True)


def brew():
    """A gas ring, a blue enamel kettle and a chipped mug."""
    with group((0,0,0)):
        cyl(0,0,.006,.088,.012,iron)
        ring(0,0,.034,.062,.008,iron)
        for i in range(3):
            a=i*tau/3+.4
            bar((.092*cos(a),.092*sin(a),.004),(.05*cos(a),.05*sin(a),.058),.006,iron)
        tube([(.05,.05,.03),(.16,.12,.012),(.2,.24,.01)],.007,rubber,bezier=True)
        with group((0,0,.058),(0,0,.5)):
            lathe(0,0,0,[(0,0),(.098,0),(.107,.01),(.106,.03),(.092,.082),(.066,.116),(.052,.124),(.052,.128),(0,.128)],kettle,64)
            lathe(0,0,.128,[(.05,0),(.045,.009),(.02,.016),(.006,.018),(.006,.024),(.013,.031),(.012,.041),(0,.045)],kettle,40)
            ring(0,0,.004,.1035,.004,black,n=64)
            tube([(.085,0,.04),(.125,0,.066),(.139,0,.106),(.162,0,.121)],.0135,kettle,bezier=True,res=5)
            tube([(-.058,0,.112),(-.062,0,.182),(0,0,.224),(.062,0,.182),(.058,0,.112)],.0052,steel,bezier=True)
            tube([(-.033,0,.215),(0,0,.224),(.033,0,.215)],.0105,oak,bezier=True)
    with group((-.215,-.05,0),(0,0,2.4)):
        lathe(0,0,0,[(0,0),(.037,0),(.041,.004),(.0415,.083),(.043,.086),(.0405,.087),(.039,.082),(.0385,.012),(0,.01)],enamelware,48)
        ring(0,0,.086,.0418,.0018,blue)
        cyl(0,0,.066,.0385,.001,hide)
        tube([(.041,0,.07),(.069,0,.068),(.071,0,.028),(.041,0,.02)],.0045,enamelware,bezier=True,res=4)


def chart_tools():
    """Parallel rule, brass dividers and a roll beneath the pilot chart."""
    with group(rot=(0,0,.16)):
        for s in (-1,1):box(s*.018,s*.027,.005,.4,.046,.007,ebony,.0015)
        for x in (-.12,.12):
            with group((x,0,.0095),(0,0,.42)):box(0,0,0,.014,.078,.0025,brass,.001)
            for s in (-1,1):cyl(x-s*.012,s*.026,.0115,.005,.003,brass,n=16)
    with group((.3,-.03,.006),(0,0,-.5)):
        for s in (-1,1):
            bar((0,.07,.002),(s*.028,-.035,0),.0036,brass)
            bar((s*.028,-.035,0),(s*.037,-.085,-.002),.0018,steel)
        cyl(0,.073,.002,.0095,.013,brass)
        ring(0,.09,.002,.009,.0022,brass)
    with group((-.32,.03,.022),(0,0,.32)):
        cyl(0,0,0,.021,.47,paper,side)
        for s in (-1,1):ring(s*.233,0,0,.014,.004,linen,side)
        ring(.03,0,0,.0215,.002,red,side)


def telephone_set():
    from telephone import telephone
    telephone(exchange=('CARRA','6','SOUND'),plate=('G. P. O.','No. 332    •    1951'))


def key_press():
    """Steel key cabinet, door swung back against the wall. Row by row: door
    keys, the trial key's hook, the sealed crank. Wall face at y=0."""
    w,h=.36,.44
    box(0,-.012,0,w,.024,h,mint,.004)
    for s in (-1,1):
        box(s*(w/2-.006),-.05,0,.012,.1,h,mint,.003)
        box(0,-.05,s*(h/2-.006),w,.1,.012,mint,.003)
    box(0,-.026,0,w-.03,.004,h-.03,cream,0)
    # Door, open 168 degrees on the left-hand stile.
    plaque('KEY  PRESS',0,-.108,h/2+.034,.3,.046,teal)
    names=['TOWER','OIL','STORE','BOAT','W/T']
    for i in range(5):
        x=(i-2)*.064
        cyl(x,-.04,.15,.0035,.028,brass,front,n=14)
        ring(x,-.05,.139,.012,.0014,steel,front,n=24)
        for j in range(1+i%2):
            with group((x+.006*j,-.049-.004*j,.128),(0,(j-.5)*.3,0)):
                cyl(0,0,-.028,.0032,.056,brass if (i+j)%2 else steel,n=14)
                box(.006,0,-.05,.013,.003,.011,brass if (i+j)%2 else steel,.0005)
        box(x,-.0295,.183,.05,.002,.016,linen,0)
        typeface(names[i],x,-.031,.183,.0105,ink)
    for x,t in ((-.085,'TRIAL'),(.085,'TIMED CAM')):
        box(x,-.0295,.052,.13,.002,.02,red,0)
        typeface(t,x,-.031,.052,.0135,ivory)
        cyl(x,-.044,.025,.0045,.036,brass,front,n=16)
    # The cam crank with its brass turn counter. The trial key moves.
    with item('mov-crank'),group((.085,-.058,.02)):
        ring(0,0,-.006,.011,.0025,steel,front)
        box(0,0,-.054,.017,.008,.092,steel,.003)
        cyl(0,-.014,-.1,.0165,.034,iron,front)
        cyl(0,-.036,-.1,.0135,.01,brass,front)
        cyl(0,0,-.022,.0155,.012,brass,front)
    with item('mov-trialkey'),group((-.085,-.056,.012)):
        ring(0,0,0,.0135,.0018,steel,front)
        with group((0,-.004,-.012),(0,.12,0)):
            cyl(0,0,-.036,.0042,.066,brass,n=18)
            ring(0,0,.0,.0105,.0035,brass,front)
            for j in range(3):box(.008,0,-.05-.0075*j,.011+.003*(j%2),.0035,.0042,brass,.0004)
        with group((.012,-.006,-.012),(0,-.5,0)):
            cyl(0,0,-.024,.017,.002,red,front)
    # Hinged back: the door shows its slotted face and a card of rules.
    with group((-w/2,-.098,0),(0,0,1.02)):
        box(-w/2,0,0,w,.012,h,mint,.004)
        box(-w/2,-.0075,.05,.2,.002,.25,linen,0)
        for i in range(9):box(-w/2-.01*(i%3),-.0088,.13-.022*i,.15-.02*(i%3),.0006,.003,ink,0)
        cyl(-w+.03,.0,-.04,.011,.026,silver,front,n=24)
    light((0,-.42,.32),2.6,'ffd6a0',.12,(0,0,-.05))


def register():
    """Ruled day sheet on a hanging board; the game prints the entries."""
    box(0,-.008,0,.3,.014,.36,hide,.004)
    box(0,-.017,-.008,.27,.003,.32,linen,0)
    box(0,-.025,.158,.12,.016,.034,steel,.005)
    cyl(0,-.036,.168,.0105,.005,brass,front)
    tube([(.12,-.018,.16),(.137,-.03,.06),(.128,-.028,-.05)],.0011,linen,bezier=True)
    cyl(.128,-.03,-.085,.0038,.075,red,n=6)


def polariscope():
    """Strain viewer. A lamp box at the back, a fixed polariser, the glass on
    a cradle, and a turning analyser in a divided ring at the front."""
    box(0,.0,.016,.4,.36,.03,iron,.007)
    for sx in (-1,1):
        for sy in (-1,1):cyl(sx*.17,sy*.15,.004,.014,.008,rubber)
        bar((sx*.075,-.17,.052),(sx*.075,.12,.052),.008,silver)
    box(0,.128,.19,.31,.1,.32,teal,.012)
    for i in range(5):box(-.08+i*.04,.128,.351,.018,.07,.004,black,.001)
    cyl(0,.073,.205,.127,.014,black,front,n=72)
    cyl(0,.066,.205,.114,.006,day,front,n=72)
    with item('polarlamp'):light((0,.02,.205),1.1,'bfe6ff',.1)
    # Cradle and the retained spare (its live face is drawn by the game).
    for s in (-1,1):bar((s*.062,-.03,.052),(s*.05,-.03,.112),.006,brass)
    ring(0,-.03,.205,.102,.0075,brass,front,n=72)
    cyl(0,-.027,.205,.099,.012,lens,front,n=72)
    # Analyser: carrier, divided ring, brass vernier and a milled edge.
    box(0,-.138,.066,.075,.028,.05,iron,.006)
    ring(0,-.138,.205,.134,.013,iron,front,n=80)
    lathe(0,-.153,.205,[(.14,0),(.137,.004),(.114,.004),(.112,0)],silver,96,front)
    for i in range(72):
        a=i*tau/72
        box(.1295*sin(a),-.1575,.205+.1295*cos(a),.0011,.0008,.012 if i%6==0 else .006,ink,0,(0,a,0))
    box(0,-.156,.358,.02,.006,.018,red,.002)
    knob(.15,-.182,.05,.018)
    plaque('STRAIN   VIEWER',-.03,-.182,.017,.2,.022,brass,ink)
    tube([(.12,.17,.05),(.2,.235,.02),(.05,.28,.012)],.005,rubber,bezier=True)


def storm_lantern():
    cyl(0,0,.028,.072,.05,red)
    lathe(0,0,.053,[(.072,0),(.05,.014),(.035,.026),(.035,.034)],red,40)
    with item('borosilicate'):
        lathe(0,0,.085,[(.034,0),(.05,.03),(.054,.06),(.044,.095),(.034,.11)],crown,40)
    lathe(0,0,.193,[(.036,0),(.044,.006),(.044,.016),(.026,.03),(.026,.046),(.034,.05),(.03,.062),(0,.066)],red,40)
    for s in (-1,1):tube([(s*.066,0,.05),(s*.074,0,.11),(s*.068,0,.19),(s*.036,0,.215)],.0055,red,bezier=True)
    tube([(-.062,0,.2),(-.07,.02,.28),(0,.03,.33),(.07,.02,.28),(.062,0,.2)],.0022,steel,bezier=True)
    lathe(0,0,.09,[(0,0),(.007,.004),(.0085,.013),(.004,.032),(0,.042)],dial,20)
