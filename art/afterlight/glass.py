"""Borosilicate apparatus and the immersion refractometer."""
from workshop import *
from math import exp
from benchwork import worktop, bath_service, satin
from forms import loft
from watch import lead
from stores import reagent

white = material('Glaze porcelain','c2ccc6',.28,.10,coat=.28)
rim = material('Borosilicate edge','bad8db',.14,.67,coat=.55)
# Liquids are drawn by the game (glazing.js). The colour is what white light
# keeps after 10 cm of it, so a narrow tube looks paler than a full flask.
turquoise = material('Liquid copper sulphate','8fd8e6',.05)
violet = material('Liquid permanganate','c79ade',.05)
honey = material('Liquid tea','eba65a',.05)
rose = material('Liquid cochineal','ec9aa6',.05)
water = material('Liquid distilled','dcebe9',.05)
# Stock solutions are strong and a little cloudy: the second number.
stock_amber = material('Liquid stock amber','c2560a',.62)
stock_rose = material('Liquid stock rose','b31f3c',.62)
stock_cyan = material('Liquid stock cyan','1487a8',.62)
enamel = material('Fired enamel','f1ead6',.6)
cork = material('Cork','a9814f',.86)

def counter():
    # Leads to the two instruments that need a supply.
    with item('rack'),up_close():
        lead([(.0736,.4270,.939),(.075,.418,.927),(.060,.405,.9235),(-.02,.396,.9235),(-.055,.383,.9235),(-.065,.374,.975)])
    with item('scope'),up_close():
        lead([(-.6976,.4270,.939),(-.698,.412,.927),(-.66,.38,.9235),(-.60,.33,.9235),(-.655,.262,.9235),(-.76,.21,.9275),(-.805,.150,.951)])
    box(0,0,.073,2.78,1.019,.146,iron)
    box(0,0,.496,2.896,1.102,.726,teal,.012)
    worktop(white)
    for s in (-1,1):
        with group(rot=(0,0,pi if s==1 else 0)):
            for i in range(5):
                x=(i-2)*.574
                box(x,-.554,.378,.555,.041,.439,cream,.007)
                if not (s==-1 and i==2):
                    box(x,-.554,.713,.555,.041,.205,mint,.007)
                    pull(x,-.58,.713,.208,silver)
                pull(x,-.58,.53,.208,silver)
                for z in (.239,.487):cyl(x-.24,-.579,z,.011,.075,steel)
                if i in (0,4):
                    for j in range(4):box(x,-.576,.218+j*.034,.254,.005,.011,iron,.003)
                else:
                    plaque(['','OPTICS','DARK STORE','GLASS',''][i],x,-.579,.38,.224,.069,teal)
    box(0,-.547,.713,.567,.048,.22,black)
    box(-.744,-.042,.922,.557,.598,.006,work,0)
    # Utility rail, power sockets and water service.
    box(0,.502,.972,2.891,.126,.105,teal,.009)
    for x in (-1.066,-.662,.038,.412,1.053):
        with group((x,.440,.974)):socket(2,plug={-1.066:0,-.662:0,.038:1}.get(x))
    bath_service()

def rings(profile,n=64,lip=0):
    """Turned rings, with a pouring lip drawn out of the last ones."""
    out=[]
    for r,z,pull in profile:
        ring_=[]
        for i in range(n):
            a=i*tau/n
            spout=pull*lip*exp(-((a-pi)/.27)**2)
            ring_.append(((r+spout)*cos(a-pi/2),(r+spout)*sin(a-pi/2),z-spout*.35))
        out.append(ring_)
    return out

def flask(x,y,z,h,m,frac=.35,beaker=False,turn=0,fill='liquid'):
    """An Erlenmeyer or a beaker, h tall, filled to frac of its height."""
    with group((x,y,z),(0,0,turn),(h,h,h)):
        if beaker:
            wall=[(.30,.008,0),(.372,.012,0),(.402,.030,0),(.413,.062,0),(.413,.90,0),(.413,.945,.25),(.420,.975,.7),(.438,.996,1),(.446,1.003,1),(.440,1.010,1),(.424,1.003,.9)]
        else:
            wall=[(.30,.008,0),(.365,.012,0),(.396,.030,0),(.407,.062,0),(.402,.098,0),(.300,.325,0),(.200,.546,0),(.160,.632,0),(.137,.694,0),(.125,.752,0),(.122,.90,0),(.124,.950,0),(.136,.978,0),(.146,.990,0),(.146,1.004,0),(.134,1.010,0),(.122,1.0,0)]
        with item('borosilicate'):
            loft(rings(wall,64,.13 if beaker else 0),rim,cap=(True,False))
        def radius(t):return .413 if beaker else .402-max(0,t-.098)*.4455
        w=radius(frac)-.017
        body=[(0,.024),(.330,.024),(.372,.034),(.388,.058)]
        if not beaker:body+=[(.386,.098)]
        # The surface climbs the glass at its edge.
        body+=[(radius(frac+.016)-.0155,frac+.016),(w-.012,frac+.007),(w-.030,frac+.002),(w-.060,frac),(0,frac)]
        with item(fill):lathe(0,0,0,body,m,64)
        # Drawn over the glass by the game (world.js), never through it.
        with item('etch'),group(rot=(0,0,-turn+R(-.5,.5))):
            for i in range(17 if beaker else 11):
                # Fired enamel follows the wall of the glass.
                v=.128+.045*i;q=radius(v)+.003;half=(.064 if i%4==0 else .033)/q
                lathe(0,0,v,[(q,-.0036),(q+.002,-.0036),(q+.002,.0036),(q,.0036)],enamel,10,(0,0,-pi/2-half),2*half)
                if i%4==0:wrapped(str(100+i*25),q+.001,v,.050,enamel,.130/q)
            wrapped('ml',radius(.081)+.004,.081,.042,enamel)

def rack():
    with item('rack'),up_close():
        # The frosted strip is switched by the three assay buttons.
        box(-.092,.345,1.088,.542,.057,.255,iron,.009)
        box(-.092,.311,1.119,.512,.009,.146,cream)
        box(-.092,.159,.971,.535,.048,.084,teal,.006)
        for i,m in enumerate((gel_amber,gel_cyan,gel_violet)):
            cyl(-.296+.065*i,.131,.972,.0265,.012,black,front)
            cyl(-.296+.065*i,.129,.972,.022,.027,m,front,.004)
        plaque('S P E C T R A',.036,.129,.972,.215,.043)
        for z in (.939,1.087):box(-.092,.218,z,.562,.119,.019,mint,.004)
        for x in (-.354,.17):box(x,.218,1.013,.017,.119,.176,silver,.004)
        for i in range(7):
            x=-.302+i*.07
            with item('borosilicate'):
                lathe(x,.218,.962,[(0,0),(.012,.003),(.0195,.010),(.022,.022),(.022,.256),(.0245,.2605),(.0245,.2635),(.0205,.2645)],rim,40)
            with item('liquid'):
                top=.152+.012*[0,2,1,3,1,0,2][i]
                lathe(x,.218,.962,[(0,.004),(.011,.006),(.0175,.013),(.0195,.024),(.0195,top+.0025),(.0165,top),(0,top)],[stock_cyan,stock_rose,stock_amber,violet][i%4],40)
            for j in range(4):box(x,.197,1.116+j*.017,.014,.001,.002,white)
            typeface(str(i+1),x,.156,1.086,.016,ink)
    with item('glassware'),up_close():
        flask(-1.303,-.332,.919,.269,turquoise)
        flask(-1.14,-.428,.919,.134,honey,.53,True,.7)
        flask(-1.321,-.102,.919,.172,violet,.62,True,-1.1)
        flask(1.302,-.297,.919,.324,honey,.404)
        flask(1.014,-.368,.919,.206,water,.47,True,-.6)
        flask(.818,-.353,.919,.203,rose,.24)
        flask(1.276,-.018,.919,.194,violet,.31,True,2.2)
        # One is corked for the night.
        lathe(1.302,-.297,.919+.300,[(0,-.016),(.036,-.016),(.043,.030),(.040,.033),(0,.033)],cork,40)
        # A long glass rod rests against the near beaker.
        with item("borosilicate"):
            bar((.962,-.402,.934),(1.108,-.352,1.206),.0052,rim)
        with group((.599,-.267,.919)):
            for j in range(3):
                a=.008 if j==1 else 0
                # The lowest stands square on the desk, with no lip to shade it.
                foot=[(.0885,0),(.0915,.0012),(.0925,.0040)] if j else [(.0925,0),(.0925,.0040)]
                lathe(a,0,-.0006+j*.024,[(0,0)]+foot+[(.0925,.0185),(.0915,.0215),(.0890,.0230),(0,.0230)],satin,96)
                cyl(a,0,.0238+j*.024,.082,.0020,lens)
                ring(a,0,.0229+j*.024,.085,.0035,brass)
        for i,(x,y,turn) in enumerate([(.31,.27,.15),(.472,.305,-.14),(.578,.201,-.31)]):
            with group((x,y,.919),(0,0,turn)):reagent(.041,.158,'brown',(3,12,10)[i],0,.7)

def bath():
    # Its lead comes out of the back through a rubber boot, to the rail.
    with item('bath'),up_close():
        lead([(-1.1016,.4270,.939),(-1.101,.417,.928),(-1.075,.404,.9235),(-1.005,.402,.9235),(-.965,.399,.930),(-.952,.391,.952),(-.952,.376,.962)])
        cyl(-.952,.380,.962,.0095,.012,black,front,b=.002,n=28)
    with item('bath'),up_close(),group((-1.115,.213,.919)):
        box(0,0,.063,.395,.327,.126,cream,.016)
        box(0,-.167,.064,.362,.009,.095,teal,.006)
        for s in (-1,1):knob(s*.123,-.18,.065,.034)
        plaque('MATCH',0,-.18,.066,.148,.052)
        cyl(0,0,.145,.141,.044,iron)
        cyl(0,0,.17,.119,.012,silver)
        flask(0,0,.176,.302,water,.403,fill='bathwater')
        cyl(-.21,.066,.429,.011,.858,silver)
        cyl(-.21,.066,.025,.046,.05,black)
        # Graduated feed tubes and clamp jaws.
        for i in range(3):
            x=(i-1)*.065
            m=[stock_amber,stock_rose,stock_cyan][i]
            with item('borosilicate'):lathe(x,0,.522,[(0,0),(.008,.002),(.017,.010),(.021,.022),(.021,.296),(.0245,.301),(.0245,.305),(.0195,.306)],rim,40)
            with item('feed'+str(i)):lathe(x,0,.5285,[(0,0),(.009,.003),(.015,.010),(.0178,.020),(.0178,.2745),(.0150,.272),(0,.272)],m,40)
            # Fired into the front of the glass, from one edge like a rule.
            with item('etch'):
                for j in range(13):lathe(x,0,.554+j*.017,[(.0212,-.0008),(.0217,-.0008),(.0217,.0008),(.0212,.0008)],enamel,10,(0,0,-pi/2-.46),.92 if j%3==0 else .52)
                with group((x,0,0)):wrapped('ABC'[i],.0218,.782,.021,enamel)
            cyl(x,0,.519,.012,.034,steel)
            cyl(x,-.002,.513,.007,.046,brass,front)
            box(x,-.030,.513,.004,.012,.022,[orange,red,blue][i],.0015)
            tube([(x,0,.51),(x,0,.492),(x*.36,0,.467),(x*.36,0,.448)],.005,rim)
        for z in (.559,.736):
            bar((-.21,.066,z),(.109,.066,z),.009,steel)
            cyl(-.21,.066,z,.021,.05,black)
            for i in (-1,0,1):
                bar((i*.065,.066,z),(i*.065,0,z),.008,steel)
                ring(i*.065,0,z,.023,.005,iron)
        light((.047,-.301,.44),2,'b9ecff',.164)
