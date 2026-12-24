"""Carra Sound pilot station, converted from a tide gauge house in 1963."""
from workshop import *
from benchwork import optics_tools, task_details
from scope import microscope
from stores import shelf
from forms import loft

overhead=material('Plaster salt overhead','b5b9ae',.82)

def shell():
    with item('architecture'):
        # Slate slabs bedded in lime mortar, salt plaster over a glazed dado.
        box(0,0,-.066,7.8,7,.08,iron)
        box(0,0,-.0185,7.59,6.79,.031,mortar)
        for i in range(10):
            for j in range(10):
                box(i*.76-3.42,j*.68-3.06,-.017,.7535,.6735,.034,rng.choice(deck),.0025)
        box(0,0,3.35,7.8,7,.1,overhead)
        for i in range(5):
            y=i*1.5-3
            box(0,y,3.21,7.7,.12,.21,teal,.007)
            box(0,y,3.1,7.7,.22,.022,teal,.004)
            for x in (-3.48,3.48):
                bar((x, y,3.17),(x/.92,y,2.72),.04,teal)
                # Each brace lands on a bolted foot plate.
                q=1 if x>0 else -1
                box(q*3.717,y,2.75,.03,.15,.20,teal,.005)
                for u in (-.052,.052):
                    for v in (-.075,.075):cyl(q*3.700,y+u,2.75+v,.010,.010,steel,side,n=6)
        for i in range(4):
            x=2.52+i*.137
            cyl(x,0,3,.052,6.8,copper if i==1 else silver,front,n=56)
            for y in (-2.8,-1.1,1.1,2.8):cyl(x,y,3,.063,.04,iron,front,b=.003,n=56)
            # Each one leaves through a packed gland.
            for s in (-1,1):
                cyl(x,s*3.296,3,.068,.050,iron,front,b=.004,n=48)
                cyl(x,s*3.262,3,.0600,.026,brass,front,b=.003,n=48)
        for s in (-1,1):
            box(2.7255,s*3.350,2.985,.640,.076,.200,teal,.008)
            for u in (-.288,0,.288):
                for z in (2.905,3.066):cyl(2.7255+u,s*3.310,z,.0085,.010,steel,front,n=6)
        light((-.6,-.86,2.71),12,"b7ddff",1.16,(0,.5,.9),.32)
        for x in (-1.93,1.93):
            for y in (-.62,.62):bar((x,y,3.3),(x,y,2.905),.009,steel)
            with group((x,0,2.9),(0,0,pi/2)):strip(0,0,0,1.68,power=24)
        for (x,y,a,w) in [(0,3.4,0,7.6),(3.8,0,-pi/2,6.8),(-3.8,0,pi/2,6.8),(0,-3.4,pi,7.6)]:
            with group((x,y,0),(0,0,a)):
                if a==0:
                    box(0,.07,.47,w,.14,.94,chalk)
                    box(0,.07,3,5.12,.14,.6,chalk)
                    for s in (-1,1):box(s*3.18,.07,2.12,1.24,.14,2.36,chalk)
                elif a==pi:
                    for s in (-1,1):box(s*2.24,.07,1.65,3.14,.14,3.3,chalk)
                    box(0,.07,2.8,1.34,.14,1,chalk)
                else:box(0,.07,1.65,w,.14,3.3,chalk)
                for i in range(round(w/.4)):
                    u=i*.4-w/2+.2
                    if a==pi and abs(u)<.79:continue
                    # The tiles either side of the door stop at its frame.
                    cut=a==pi and abs(u)<.81
                    for j in range(4 if a==0 else 6):
                        box((.873 if u>0 else -.873) if cut else u,-.009,.19+j*.2,.249 if cut else .395,.02,.196,tile,.004)
                for z,d,h,m in [(.065,.065,.13,iron),(1.302,.06,.049,wood)]:
                    if a==0 and z==1.302:continue
                    if a==pi and z<2.3:
                        for s in (-1,1):box(s*2.28,-.033,z,3.06,d,h,m)
                    else:box(0,-.033,z,w,d,h,m)
                # A steel conduit and a copper water pipe run round under the
                # ceiling side by side, held to the wall by saddle clips.
                cyl(0,-.0215,2.928,.0185,w-.24,steel,side,n=40);cyl(0,-.0185,2.990,.0145,w-.24,copper,side,n=36)
                n=round(w/.86)
                for i in range(n):
                    u=(i+.5)*(w-.5)/n-w/2+.25
                    box(u,-.0045,2.958,.030,.009,.130,iron,.002)
                    for z,r,y in ((2.928,.0205,-.0215),(2.990,.0165,-.0185)):cyl(u,y,z,r,.022,iron,side,b=.002,n=36)
                    for z in (2.900,2.959,3.016):cyl(u,-.010,z,.0052,.005,steel,front,n=6)
                if a==pi:
                    # Steel uprights carry the door track to the ceiling.
                    # The pipes pass through them in collars.
                    for s in (-1,1):
                        box(s*.68,-.032,2.968,.07,.064,.656,teal,.006)
                        for q in (-1,1):
                            cyl(s*.68+q*.0385,-.0215,2.928,.0265,.009,iron,side,b=.002,n=40)
                            cyl(s*.68+q*.0385,-.0185,2.990,.0225,.009,iron,side,b=.002,n=36)
                for s in (-1,1):
                    box(s*(w/2-.106),-.056,1.63,.176,.135,3.26,teal,.006)
                    for z in (.2,1.31,2.83):
                        box(s*(w/2-.106),-.063,z,.187,.15,.094,iron,.006)
                    for t in (.28,.355):
                        cyl(s*(w/2-t),-.075,1.63,.026,3.26,copper if t<.3 else steel)
                        for z in (.26,1.26,2.76):cyl(s*(w/2-t),-.075,z,.034,.052,iron)
    with item('window'):
        box(0,3.27,.943,5.42,.38,.087,wood,.012)
        for z,h in [(.998,.074),(2.24,.047),(2.7,.098)]:
            box(0,3.32,z,5.27,.142,h,teal,.007)
            box(0,3.24,z,5.165,.027,h*.48,steel)
        for i in range(7):
            x=(i-3)*.855
            box(x,3.32,1.84,.061,.148,1.76,teal,.006)
            box(x,3.24,1.84,.027,.023,1.76,iron,0)
            for z in (1.12,2.16,2.59):screw(x,3.225,z,.009)
        for x in (-1.68,0,1.68):light((x,3.194,1.84),56,'7cb9ff',1.6,(x,0,.58),1.5)
        for s in (-1,1):
            bulkhead(s*2.943,3.352,2.31)
            with group((s*2.96,3.08,0)):bench(.76,1.04,.58)
            with group((s*3.045,3.204,1.39)):shelf(.64,['cbbg_b','Fj'] if s==-1 else ['tkc','J_b'],7+s)

bulb=material('Lamp bulb','fff2dd',emit=('ffda98',3.4))
lining=material('Lamp lining','e8dcc2',.42,emit=('ffc27a',1.15))
def lamp():
    with item('tasklight'),up_close():
        lathe(0,0,0,[(0,0),(.1490,0),(.1520,.0015),(.1537,.0050),(.1540,.0110),(.1530,.0200),(.1505,.0270),(.1460,.0320),(.1390,.0350),(.1150,.0405),(.0860,.0462),(.0640,.0500),(.0520,.0535),(.0455,.0575),(.0425,.0625),(.0415,.0665),(.0395,.0685),(0,.0685)],red,80)
        # A forked bracket carries the pivot between its cheeks.
        for s in (-1,1):
            with group((0,s*.0315,.0640),front):loft([[(.0200*(1-t*.12)*c_,y_,z_) for c_,y_ in [(-1,0),(1,0)]+[(cos(q*pi/14),.032+.0185*sin(q*pi/14)) for q in range(15)]] for z_,t in ((-.0040,1),(-.0032,0),(.0032,0),(.0040,1))],red)
        cyl(.084,-.053,.051,.016,.032,black)
        for a,b in [((0,0,.096),(.196,.055,.458)),((.196,.055,.458),(-.147,-.009,.711))]:
            for s in (-1,1):
                bar((a[0]+s*.017,a[1],a[2]),(b[0]+s*.017,b[1],b[2]),.009,red)
            cyl(*a,.032,.053,iron,front)
            cyl(*a,.017,.068,brass,front)
        cyl(0,0,.096,.0125,.0790,brass,front,b=.002,n=36)
        tube(smooth([(0,.054,.04),(.062,.090,.175),(.143,.106,.330),(.222,.088,.452),(.232,.072,.520),(.150,.062,.590),(-.010,.050,.716),(-.120,.040,.790),(-.168,.024,.782),(-.174,0,.712)],7),.0055,black)
        with group((-.17,0,.71),(-.46,.59,0)):
            # A spun shade: a true cone off a stepped lamp housing, vented.
            lathe(0,0,0,[(.1795,-.2255),(.1815,-.2250),(.1822,-.2235),(.1812,-.2200),(.1560,-.1905),(.1280,-.1590),(.1020,-.1310),(.0850,-.1130),(.0765,-.1055),(.0725,-.1030),(.0690,-.1020),(.0672,-.1000),(.0668,-.0960),(.0660,-.0560),(.0655,-.0520),(.0615,-.0505),(.0610,-.0480),(.0600,-.0060),(.0585,-.0010),(.0540,.0040),(.0480,.0065),(.0200,.0080),(0,.0082)],red,80)
            # Stove-enamelled white inside, right up round the lampholder.
            lathe(0,0,0,[(0,-.0985),(.0600,-.0985),(.0640,-.1005),(.0830,-.1155),(.1000,-.1325),(.1260,-.1605),(.1540,-.1920),(.1785,-.2205)],lining,72)
            for i in range(10):
                a=i*tau/10;box(.0668*cos(a),.0668*sin(a),-.077,.0016,.0075,.022,black,.0006,(0,0,a))
            cyl(0,0,.0100,.0135,.0120,iron,b=.002,n=32)
            ring(0,0,-.224,.18,.006,brass)
            cyl(0,0,-.109,.0190,.022,black,b=.002,n=36)
            cyl(0,0,-.1235,.0135,.010,brass,b=.001,n=32)
            lathe(0,0,0,[(.0125,-.126),(.0135,-.132),(.0185,-.142),(.0255,-.152),(.0300,-.163),(.0318,-.175),(.0304,-.187),(.0256,-.198),(.0178,-.2055),(.0090,-.2092),(0,-.2100)],bulb,64)
            with item("lamp"):light((0,0,-.293),14,'ffb565',.26,(0,0,-1))
        task_details()

def island():
    with group((0,.59,0)):
        with item('desk'):
            from glass import counter, rack, bath
            counter()
        rack()
        bath()
        with item('mov-tray'):
            box(0,-.586,.713,.558,.04,.21,teal,.006)
            pull(0,-.614,.713,.192,steel)
            plaque('EXPOSURES',0,-.611,.772,.21,.045,orange,ink)
            box(0,-.35,.64,.52,.45,.02,ebony)
            for x in (-.253,.253):box(x,-.35,.69,.014,.45,.104,oak)
        with item('mov-film'):
            box(0,-.438,.668,.279,.154,.033,black,.008,rot=(0,0,.13))
            typeface('UNPROCESSED',0,-.44,.686,.022,orange,flat)
        with group((-.714,-.018,.925),(0,0,.54)):microscope()
        with group((.914,.19,.919)):lamp()
        with item("lamp"):light((.415,.037,1.38),6.6,"ffaf53",.146)
        with item('brief'):clipboard(.093,-.227,.919,'K I T    R O S S',-.126)
        optics_tools()
        with item('pencil'):
            for i in range(2):
                with group((.328+i*.038,-.228,.932),(0,0,-.16-i*.084)):
                    cyl(0,0,0,.006,.172,orange if i else red,front,n=6)
                    cyl(0,.082,0,.0064,.015,steel,front)
                    lathe(0,-.086,0,[(.006,0),(.001,.021)],oak,8,front)
        with item('slides'):
            box(-1.097,-.184,.967,.193,.345,.08,ebony,.008)
            for i in range(13):
                box(-1.097,-.329+i*.024,1.01,.16,.012,.091,rng.choice([lens,steel,bottle]),.003,(-.16,0,0))
            plaque('SLIDES',-1.097,-.36,.971,.156,.037,brass,ink)
def build():
    from projection import projection
    projection()
    from instruments import walls
    walls()
    shell()
    island()
