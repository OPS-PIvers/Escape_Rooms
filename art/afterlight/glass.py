"""Borosilicate apparatus and the immersion refractometer."""
from workshop import *
from benchwork import worktop, bath_service, nickel

white = material('Glaze porcelain','c2ccc6',.28,.10,coat=.28)
rim = material('Borosilicate edge','bad8db',.14,.67,coat=.55)
turquoise = material('Cyan dye','008ca1',.12,.16,emit=('018499',.74))
violet = material('Violet dye','512380',.12,.16,emit=('7839a8',.54))
honey = material('Amber dye','c64e03',.12,.14,emit=('e56101',.57))
rose = material('Red dye','a71a33',.12,.14,emit=('d92349',.5))

def counter():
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
        box(x,.434,.974,.152,.024,.078,cream,.004)
        for s in (-1,1):
            cyl(x+s*.035,.416,.976,.026,.012,black,front)
            for j in (-1,1):cyl(x+s*.035+j*.009,.409,.976,.004,.003,steel,front,n=8)
    bath_service()

def flask(x,y,z,h,m,frac=.35,beaker=False,solution="dye"):
    with group((x,y,z),scale=(h,h,h)):
        shape=[(.413,.048),(.413,.976)] if beaker else [(.404,.048),(.402,.098),(.142,.663),(.122,.724),(.122,.976)]
        r=shape[-1][0]
        with item('borosilicate'):
            lathe(0,0,0,[(0,.01),(.369,.01),*shape,(r+.016,1)],rim,40)
        ring(0,0,.991,r+.009,.014,rim)
        ring(0,0,.026,.393,.012,rim)
        def radius(t):return .413 if beaker else .402-max(0,t-.098)*.46
        w=radius(frac)-.015
        # A thin concave meniscus catches the window at the wall.
        with item(solution):
            lathe(0,0,0,[(0,.022),(.366,.022),(.39,.053),(.388,.099),
                (w+.004,frac-.012),(w,frac+.009),(w-.007,frac+.004),
                (w-.023,frac),(w-.054,frac),(0,frac)],m,48)
        with group(rot=(0,0,R(-.64,.64))):
            for i in range(17 if beaker else 11):
                v=.128+.045*i
                box(0,-radius(v)-.005,v,.153 if i%4==0 else .079,.009,.009,ivory,0)
                if i%4==0:typeface(str(25+i*5),.127,-radius(v),v,.044,ivory)
            typeface('ml',0,-radius(.081),.081,.037,ivory)

def rack():
    with item('rack'),up_close():
        # The frosted strip is switched by the three assay buttons.
        box(-.092,.345,1.088,.542,.057,.255,iron,.009)
        box(-.092,.311,1.119,.512,.009,.146,cream)
        box(-.092,.159,.971,.535,.048,.084,teal,.006)
        for i,m in enumerate(filters):
            x=-.296+.065*i
            cyl(x,.136,.972,.029,.01,steel,front)
            with item("mov-pass"+str(i)):
                cyl(x,.12,.972,.024,.033,m,front)
                typeface("ACV"[i],x,.102,.972,.019,ivory)
        plaque('S P E C T R A',.036,.129,.972,.215,.043)
        for z in (.939,1.087):box(-.092,.218,z,.562,.119,.019,mint,.004)
        for x in (-.354,.17):box(x,.218,1.013,.017,.119,.176,silver,.004)
        for i in range(7):
            x=-.302+i*.07
            with item('borosilicate'):lathe(x,.218,.958,[(0,0),(.017,.007),(.022,.023),(.022,.266)],rim,32)
            ring(x,.218,1.223,.022,.002,rim)
            # Extend the sample above the upper rail to make it readable
            # against the frosted lightbox from the approach to the island.
            level=(.182,.208,.176,.211,.198,.201,.191)[i]
            with item("dye"):
                lathe(x,.218,.958,[(0,.003),(.014,.009),(.019,.023),
                      (.019,level+.002),(.017,level),(0,level)],[turquoise,rose,honey,violet][i%4],32)
            for j in range(4):box(x,.197,1.116+j*.017,.014,.001,.002,white)
            typeface(str(i+1),x,.156,1.086,.016,ink)
    with item('glassware'),up_close():
        flask(-1.303,-.332,.919,.269,turquoise)
        flask(-1.128,-.368,.919,.134,honey,.53,True)
        flask(-1.321,-.102,.919,.172,violet,.62,True)
        flask(1.302,-.297,.919,.324,honey,.404)
        flask(1.014,-.368,.919,.206,turquoise,.47,True)
        flask(.818,-.353,.919,.203,rose,.24)
        flask(1.276,-.018,.919,.194,violet,.31,True)
        # A long glass rod rests against the near beaker.
        with item("borosilicate"):
            bar((.946,-.389,.93),(1.097,-.371,1.212),.0046,rim)
        with group((.599,-.267,.919)):
            for j in range(3):
                a=.008 if j==1 else 0
                cyl(a,0,.014+j*.024,.092,.023,nickel)
                cyl(a,0,.026+j*.024,.082,.004,lens)
                ring(a,0,.026+j*.024,.085,.0035,brass)
        for i,(x,y,turn) in enumerate([(.31,.27,.15),(.472,.305,-.14),(.578,.201,-.31)]):
            with group((x,y,.919),(0,0,turn)):jar(0,0,0,.191,amber,["A","B","C"][i])

def bath():
    with item('bath'),up_close(),group((-1.075,.213,.919)):
        box(0,0,.063,.395,.327,.126,cream,.016)
        box(0,-.167,.064,.362,.009,.095,teal,.006)
        for s in (-1,1):knob(s*.123,-.18,.065,.034)
        plaque('MATCH',0,-.18,.066,.148,.052)
        cyl(0,0,.145,.141,.044,iron)
        cyl(0,0,.17,.119,.012,silver)
        flask(0,0,.176,.302,turquoise,.403,solution="mov-bath")
        cyl(-.21,.066,.429,.011,.858,silver)
        cyl(-.21,.066,.025,.046,.05,black)
        # Graduated feed tubes and clamp jaws.
        for i in range(3):
            x=(i-1)*.065
            m=[honey,rose,turquoise][i]
            with item('borosilicate'):cyl(x,0,.673,.021,.302,rim)
            with item('feed'+str(i)):cyl(x,0,.665,.017,.273,m)
            ring(x,0,.825,.023,.003,rim)
            for j in range(15):box(x,-.022,.554+j*.017,.022 if j%3==0 else .012,.001,.002,white)
            cyl(x,0,.519,.012,.034,steel)
            cyl(x,0,.513,.007,.056,m,front)
            tube([(x,0,.51),(x,0,.492),(x*.36,0,.467),(x*.36,0,.448)],.005,rim)
            typeface('ABC'[i],x,-.035,.785,.024,ivory)
        for z in (.559,.736):
            bar((-.21,.066,z),(.109,.066,z),.009,steel)
            cyl(-.21,.066,z,.021,.05,black)
            for i in (-1,0,1):
                bar((i*.065,.066,z),(i*.065,0,z),.008,steel)
                ring(i*.065,0,z,.023,.005,iron)
        tube([(-.157,.143,.063),(-.275,.157,.026),(-.308,.027,.012),(-.241,-.15,.011),(-.112,-.195,.011),(-.011,-.221,.009),(.286,-.159,.017),(.414,.186,.054)],.005,black,bezier=True)
        light((.047,-.301,.44),2,'b9ecff',.164)
