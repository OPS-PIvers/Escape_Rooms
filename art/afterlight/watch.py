"""Signs of the people who keep the station: the bearing sight out on the
gallery, rolled charts, a tea towel and trailing leads. The wet boot prints
are drawn by the game (assets/js/afterlight/marks.js).
Metres; each builds at the origin with its front to -Y."""
import random
from mathutils import Vector
from workshop import *
from forms import loft, sheet

cast=material('Sight pedestal enamel','355552',.42,.25,coat=.2)
card=material('Compass card','e9e2cb',.5)
canvas_hood=material('Hood tarpaulin','6d6a55',.88,speckle=70)
towelling=material('Tea towel linen','d9d4c2',.92)
stripe_=material('Tea towel stripe','2f5673',.92)
sash=material('Chart roll','e2d7b8',.78)
crown_=material('Borosilicate cover','cfe6df',.08,.3,coat=.6)

def pelorus(aim=0):
    """A bearing sight on a cast pedestal, with the watch ring on its column."""
    lathe(0,0,0,[(0,0),(.158,0),(.162,.004),(.162,.014),(.155,.020),(.118,.026),(.088,.048),(.070,.085),(.0625,.130),(.0590,.150),(.0650,.156),(.0650,.172),(.0580,.178),
        (.0535,.300),(.0485,.700),(.0480,.742),(.0560,.750),(.0560,.768),(.0490,.776),(.0560,.812),(.0750,.846),(.0880,.864),(.0900,.880),(.0700,.886),(0,.886)],cast,72)
    for i in range(6):
        a=(i+.5)*tau/6
        cyl(.128*cos(a),.128*sin(a),.026,.0125,.010,steel,b=.002,n=6)
    # Bowl, slung in a fork, and its rolled rim.
    lathe(0,0,.888,[(0,0),(.050,.001),(.085,.014),(.112,.040),(.126,.072),(.131,.100),(.1375,.104),(.1395,.110),(.1375,.117),(.131,.119),(.127,.117)],brass,80)
    for s in (-1,1):
        cyl(s*.139,0,.968,.014,.020,brass,side,.002,36)
        tube(smooth([(s*.150,0,.972),(s*.163,0,.945),(s*.158,0,.912),(s*.136,0,.886),(s*.106,0,.872),(s*.070,0,.868)],6),.0085,brass)
        # It is keyed into a boss on the head of the column.
        cyl(s*.0920,0,.869,.0150,.022,cast,side,.004,36);cyl(s*.1050,0,.8705,.0115,.008,brass,side,.002,32)
    # Bearing ring: every fifth degree cut, every thirtieth numbered.
    lathe(0,0,1.0045,[(.127,-.004),(.127,0),(.082,0),(.082,-.004)],black,96)
    for i in range(72):
        a=i*tau/72;l=.016 if i%6==0 else .011 if i%2==0 else .007
        box((.125-l/2)*sin(a),(.125-l/2)*cos(a),1.0050,.0010,l,.0006,ivory,0,(0,0,-a))
    for i in range(12):
        a=i*tau/12
        with group((.0985*sin(a),.0985*cos(a),1.0054),(0,0,-a)):typeface('%03d'%(i*30),0,-.0035,0,.0165,ivory,flat)
    cyl(0,0,.9985,.0815,.003,card,n=72)
    for i in range(16):
        a=i*tau/16;l=.050 if i%4==0 else .036 if i%2==0 else .022
        mesh('Point',[(.010*cos(a),-.010*sin(a),1.0006),(l*sin(a),l*cos(a),1.0006),(-.010*cos(a),.010*sin(a),1.0006)],[(2,1,0)],red if i==0 else ink)
    ring(0,0,1.0004,.070,.0006,ink,n=72);ring(0,0,1.0004,.0775,.0004,ink,n=72)
    with item('borosilicate'):lathe(0,0,1.0062,[(.088,0),(.060,.0035),(.030,.0052),(0,.0056)],crown_,64)
    # The alidade: a pierced bar carrying a slit vane and a wire vane.
    with group((0,0,0),(0,0,aim)):
        for s in (-1,1):box(s*.0085,0,1.0165,.0045,.262,.0045,brass,.001)
        for y in (-.127,.127,0):box(0,y,1.0165,.026,.018,.0065,brass,.002)
        cyl(0,0,1.0235,.0095,.009,brass,b=.002,n=36);cyl(0,0,1.030,.0055,.005,steel,n=24)
        # Near vane: a plate with a slot to look through.
        for s in (-1,1):box(s*.0092,-.130,1.060,.0125,.0035,.082,brass,.001)
        box(0,-.130,1.1025,.031,.0035,.008,brass,.0015);box(0,-.130,1.0235,.031,.0045,.010,brass,.001)
        cyl(0,-.1325,1.1065,.0055,.004,brass,front,n=24)
        # Far vane: an open frame with a hair down the middle.
        for s in (-1,1):box(s*.0165,.130,1.066,.0040,.0040,.094,brass,.001)
        for z in (1.0225,1.1115):box(0,.130,z,.037,.0045,.0065,brass,.001)
        cyl(0,.130,1.067,.00055,.086,black,n=8)
    # The watch ring hangs from a sprung lever on the column.
    box(0,-.0545,.660,.052,.016,.110,brass,.005)
    for z in (.622,.698):cyl(0,-.064,z,.0052,.004,steel,front,n=6)
    cyl(0,-.070,.664,.011,.020,brass,front,.002,32)
    box(0,-.080,.650,.015,.007,.048,brass,.003)
    chain=[(0,-.081,.628-k*.0105) for k in range(7)]
    for k,p in enumerate(chain):
        ring(*p,.0052,.0013,brass,front if k%2 else side,20)
    ring(0,-.081,.524,.034,.0062,brass,front,64)
    ball(0,-.081,.560,.0075,.0075,.0075,brass)
    with group((0,-.0555,.806),(-.30,0,0)):plaque('WATCH   RING',0,.0,.0,.128,.030)

def hood():
    """The sight's canvas hood, thrown over the rail to dry. Rail along X at z=0."""
    r_=random.Random(4);rows=[]
    w=.34
    for i in range(57):
        u=i/56-.5;row=[]
        for k in range(73):
            t=k/72*.64-.30                       # distance along the cloth, 0 on top
            hang=max(0,abs(t)-.045)
            s=1 if t>0 else -1
            a=max(-.045,min(.045,t))/.045*pi/2
            y=.030*sin(a)+s*hang*(.05 if s>0 else .09);z=.030*cos(a)-hang
            f=(.011*sin(u*19+t*3)+.006*sin(u*41+t*7+1))*min(1,hang/.10)
            row.append((u*w*(1-.12*min(1,hang/.2))+.004*sin(t*30+u*6),y+f*s,z+.014*sin(u*7+1)*min(1,hang/.2)*(1 if s>0 else .4)))
        rows.append(row)
    sheet(rows,.0022,canvas_hood)
    # A row of brass eyelets along the hem, clenched through the cloth.
    for u in (-.33,0,.33):
        # Punched where the cloth lies flattest, on the crest of a fold.
        def square(i):
            across=Vector(rows[i+2][5])-Vector(rows[i-2][5]);down=Vector(rows[i][3])-Vector(rows[i][7])
            return across.cross(down).normalized()
        middle=round((u+.5)*56);i=max(range(middle-5,middle+6),key=lambda i:abs(square(i).y));p=rows[i][5]
        with group(p,tuple(square(i).to_track_quat('Y','Z').to_euler())):
            cyl(0,0,0,.0068,.0052,black,front,.0004,24)
            for s in (-1,1):ring(0,s*.0022,0,.0085,.0021,brass,front,32)

def scroll(length=.253,r=.021,seed=1,turns=3.4,m=sash):
    """A sheet rolled up on itself, axis along Z, standing on z=0."""
    r_=random.Random(seed);n=int(turns*26);rows=[]
    core=r*.42;off=r_.uniform(0,tau)
    for k in range(4):
        z=length*k/3;row=[]
        for i in range(n+1):
            t=i/n;a=off+t*turns*tau;q=core+(r-core)*t+.0011*max(0,t-.9)*10
            tele=.006*(1-t)*(1 if k==3 else 0)
            row.append((q*cos(a),q*sin(a),z+tele))
        rows.append(row)
    sheet(rows,.0011,m)

def band(z,r,m=red,seed=None,turns=3.4):
    """A rubber band. Given a roll's seed it hugs that roll, loose edge and all."""
    if seed is None:return ring(0,0,z,r+.0010,.0013,m,n=48)
    off=random.Random(seed).uniform(0,tau);core=r*.42;pts=[]
    for i in range(61):
        t=1-(1-i/60)/turns;a=off+t*turns*tau;q=core+(r-core)*t+.0011*max(0,t-.9)*10+.0019
        pts.append((q*cos(a),q*sin(a),z))
    tube(pts+[pts[0]],.0012,m,res=3)

def towel(w=.15,front_=.205,back=.13,r=.0125):
    """A striped tea towel hung over a drawer pull. The pull runs along X at
    the origin; the towel falls in front and a little behind."""
    def at(u,t,out=0):
        hang=max(0,abs(t)-r*pi/2);s=-1 if t>0 else 1
        a=max(-1,min(1,t/(r*pi/2)))*pi/2
        spread=1+.22*min(1,hang/.25)
        fold=(.0085*sin(u*13+.6)+.0045*sin(u*29+hang*8))*min(1,hang/.09)
        y=-(r+out)*sin(a)+(fold-(out if hang else 0) if s<0 else .0035*min(1,hang/.05));z=(r+out)*cos(a)-hang
        return (u*w*spread+.010*hang*sin(3),y,z+.010*sin(u*5)*min(1,hang/.2))
    span=front_+back
    grid=[[at(i/26-.5,-back+span*k/54) for k in range(55)] for i in range(27)]
    sheet(grid,.0014,towelling)
    for lo,hi in ((-.062,-.054),(-.047,-.028),(-.021,-.013)):
        lo+=front_;hi+=front_
        sheet([[at(i/26-.5,lo+(hi-lo)*k/3,.0009) for k in range(4)] for i in range(27)],.0003,stripe_)

def lead(points,m=rubber,r=.0042):
    tube(smooth(points,8),r,m,res=3)
