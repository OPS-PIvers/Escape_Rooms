"""Carra Sound pilot station, converted from a tide gauge house in 1963."""
from workshop import *
from benchwork import optics_tools, task_details, slide, foundry

def shell():
    with item('architecture'):
        # Slate slabs and grout, salt plaster over a glazed dado.
        box(0,0,-.066,7.8,7,.08,iron)
        for i in range(10):
            for j in range(10):
                box(i*.76-3.42,j*.68-3.06,-.017,.757,.677,.034,rng.choice(deck),.002)
        box(0,0,3.35,7.8,7,.1,chalk)
        for i in range(5):
            y=i*1.5-3
            box(0,y,3.21,7.7,.12,.21,teal,.007)
            box(0,y,3.1,7.7,.22,.022,iron,.004)
            for x in (-3.48,3.48):bar((x, y,3.17),(x/.92,y,2.72),.04,iron)
        for i in range(4):
            x=2.52+i*.137
            cyl(x,0,3,.052,6.8,copper if i==1 else silver,front)
            for y in (-2.8,-1.1,1.1,2.8):cyl(x,y,3,.063,.04,iron,front)
        light((-.6,-.86,2.71),12,"b7ddff",1.16,(0,.5,.9),.32)
        for x in (-1.93,1.93):
            for y in (-.62,.62):bar((x,y,3.3),(x,y,2.905),.009,steel)
            with group((x,0,2.9),(0,0,pi/2)):strip(0,0,0,1.68,power=24)
        for (x,y,a,w) in [(0,3.4,0,7.6),(3.8,0,-pi/2,6.8),(-3.8,0,pi/2,6.8),(0,-3.4,pi,7.6)]:
            with group((x,y,0),(0,0,a)):
                if a==0:
                    box(0,.07,.47,w,.14,.94,chalk)
                    box(0,.07,3,w,.14,.6,chalk)
                    for s in (-1,1):box(s*3.18,.07,1.8,1.24,.14,1.81,chalk)
                elif a==pi:
                    for s in (-1,1):box(s*2.24,.07,1.65,3.14,.14,3.3,chalk)
                    box(0,.07,2.8,1.36,.14,1,chalk)
                else:box(0,.07,1.65,w,.14,3.3,chalk)
                for i in range(round(w/.4)):
                    u=i*.4-w/2+.2
                    if a==pi and abs(u)<.8:continue
                    for j in range(4 if a==0 else 6):
                        box(u,-.009,.19+j*.2,.395,.02,.196,tile,.004)
                for z,d,h,m in [(.065,.065,.13,iron),(1.302,.06,.049,wood),(2.89,.052,.045,steel),(2.98,.049,.028,copper)]:
                    if a==0 and z==1.302:continue
                    if a==pi and z<2.3:
                        for s in (-1,1):box(s*2.24,-.033,z,3.14,d,h,m)
                    else:box(0,-.033,z,w,d,h,m)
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
            box(0,3.24,z,5.27,.027,h*.48,steel)
        for i in range(7):
            x=(i-3)*.855
            box(x,3.32,1.84,.061,.148,1.76,teal,.006)
            box(x,3.24,1.84,.027,.023,1.76,iron)
            for z in (1.12,2.16,2.59):screw(x,3.225,z,.009)
        for x in (-1.68,0,1.68):light((x,3.194,1.84),56,'7cb9ff',1.6,(x,0,.58),1.5)
        for s in (-1,1):
            bulkhead(s*2.943,3.352,2.31)
            with group((s*2.96,3.08,0)):bench(.76,1.04,.58)
            with group((s*2.96,3.204,1.39)):shelf(.8,2)

def microscope():
    with item('scope'), up_close():
        box(0,0,.029,.255,.36,.058,cream,.024)
        box(0,-.032,.058,.224,.245,.015,teal,.007)
        for x in (-.096,.096):
            for y in (-.135,.073):
                cyl(x,y,.066,.006,.002,steel,n=16)
                box(x,y,.067,.008,.001,.0007,ink,0)
        box(0,.139,.068,.084,.019,.003,iron,.001)
        typeface('No.  67423',0,.139,.0697,.008,ivory,flat)
        for x in (-.094,.094):
            for y in (-.143,.143):cyl(x,y,.006,.018,.012,rubber)
        cyl(0,-.055,.085,.058,.037,black)
        cyl(0,-.055,.105,.046,.006,day)
        for s in (-1,1):
            tube([(s*.038,.097,.04),(s*.038,.121,.22),(s*.038,.118,.402),(s*.038,.063,.463),(s*.038,-.039,.464)],.038,cream,bezier=True,res=4)
        cyl(0,.113,.213,.046,.206,iron,side)
        for s in (-1,1):
            cyl(s*.099,.113,.213,.062,.038,black,side,.004)
            cyl(s*.127,.113,.213,.033,.021,brass,side)
            cyl(s*.14,.113,.213,.024,.007,black,side)
            for i in range(24):
                a=i*tau/24
                cyl(s*.099,.113+.061*sin(a),.213+.061*cos(a),.0025,.03,iron,side,n=8)
        box(0,-.024,.205,.24,.217,.026,iron,.006)
        box(0,-.032,.22,.214,.181,.004,black)
        box(0,-.05,.225,.134,.057,.005,lens)
        for x in (-.064,.064):box(x,-.042,.231,.014,.115,.007,steel)
        slide()
        cyl(0,-.056,.16,.048,.061,steel)
        ring(0,-.056,.135,.047,.006,black)
        cyl(0,-.053,.445,.063,.134,cream,b=.006)
        # One objective is actually on the optical axis. Its spring nose
        # has just enough travel for the full range of the focus screw.
        cyl(0,-.024,.379,.074,.028,iron,b=.004,n=56)
        for z in [.369,.376,.383]:ring(0,-.024,z,.074,.001,steel)
        for i,(index,power) in enumerate([(blue,'40'),(red,'4'),(orange,'10'),(teal,'16')]):
            with group((0,-.013,.366),(0,0,i*pi/2)), group((0,-.037,0),(-.38 if i else 0,0,0)):
                cyl(0,0,-.005,.022,.029,black,b=.003)
                ring(0,0,-.016,.020,.002,brass)
                with item("mov-objective" if i==0 else "scope"):
                    tip=.112 if i==0 else [.0,.07,.082,.088][i]
                    cyl(0,0,-.5*(tip-.001),.0185,tip-.014,silver,n=40)
                    for j in range(3):ring(0,0,-.023-.003*j,.0186,.00075,steel,n=32)
                    cyl(0,0,.018-tip,.019,.007,index)
                    typeface(power+'x',0,-.01865,-.042,.006,ink)
                    if i==0:typeface('0.65',0,-.0186,-.054,.0048,ink)
                    cyl(0,0,.008-tip,.019,.011,black,b=.0014)
                    cyl(0,0,.001-tip,.014,.009,steel)
                    ring(0,0,-.003-tip,.010,.0015,brass,n=24)
                    cyl(0,0,-.004-tip,.009,.003,lens)
        # Condenser lever, iris, clamp and stage graduations.
        for z in [.135,.141,.146]:ring(0,-.056,z,.047,.0013,iron)
        bar((-.039,-.068,.145),(-.089,-.103,.155),.003,steel)
        cyl(-.09,-.103,.155,.007,.013,black,side)
        box(0,-.115,.224,.184,.009,.004,silver,.001)
        for i in range(41):
            box((i-20)*.004,-.116,.2261,.00065,.006 if i%5==0 else .003,.00032,ink,0)
        with group((0,-.053,.5),(.68,0,0)):
            cyl(0,0,.039,.057,.107,cream)
            ring(0,0,.069,.057,.002,silver)
            box(0,0,.101,.164,.076,.053,teal,.019)
            for x in (-.046,.046):
                cyl(x,0,.173,.026,.116,black)
                for z in (.137,.198):cyl(x,0,z,.028,.011,silver)
                cyl(x,0,.162,.0264,.028,iron)
                for j in range(24):
                    a=j*tau/24
                    cyl(x+.0264*sin(a),.0264*cos(a),.162,.00091,.026,black,n=6)
                for j in range(-5,6):
                    a=j*.151
                    with group((x,0,0),(0,0,a)):
                        box(0,-.0262,.183,.00092,.0006,.008 if j%5==0 else .004,ivory,0)
                # Recessed coated glass and a turned, folded rubber eyecup.
                lathe(x,0,.221,[(.023,-.018),(.031,-.012),(.033,-.005),(.034,.009),(.036,.017),(.036,.024),(.034,.028),(.029,.028),(.027,.023),(.023,.014),(.023,-.018)],rubber,n=64)
                ring(x,0,.217,.033,.0013,iron)
                ring(x,0,.226,.034,.0012,black)
                cyl(x,0,.23,.024,.005,iron)
                ring(x,0,.233,.021,.001,black)
                ring(x,0,.234,.017,.001,silver)
                ball(x,0,.233,.017,.017,.004,lens)
            cyl(0,-.038,.103,.015,.009,black,front)
            ring(0,-.044,.103,.013,.001,brass,front)
            typeface("L",0,-.044,.103,.014,ivory)
        plaque('LEITH   40x',0,-.183,.03,.133,.032)
        light((0,-.05,.259),.34,'8acfff',.045)

bulb=material('Lamp bulb','fff2dd',emit=('ffda98',3.4))
def lamp():
    with item('tasklight'),up_close():
        lathe(0,0,0,[(0,0),(.15,0),(.154,.012),(.148,.033),(.06,.051),(.043,.058),(.032,.104),(0,.104)],red)
        cyl(.084,-.053,.051,.016,.032,black)
        for a,b in [((0,0,.096),(.196,.055,.458)),((.196,.055,.458),(-.147,-.009,.711))]:
            for s in (-1,1):
                bar((a[0]+s*.017,a[1],a[2]),(b[0]+s*.017,b[1],b[2]),.009,red)
            cyl(*a,.032,.053,iron,front)
            cyl(*a,.017,.068,brass,front)
        tube([(0,.054,.04),(.143,.11,.31),(.246,.08,.49),(-.157,.042,.782),(-.174,0,.712)],.006,black,bezier=True)
        with group((-.17,0,.71),(-.46,.59,0)):
            lathe(0,0,0,[(.183,-.224),(.18,-.211),(.111,-.153),(.092,-.113),(.071,-.087),(.063,-.005),(.052,.009),(0,.009)],red,64)
            lathe(0,0,0,[(.06,-.095),(.102,-.15),(.178,-.222)],bulb)
            ring(0,0,-.224,.18,.006,brass)
            ball(0,0,-.188,.056,.056,.069,bulb)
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
            box(0,-.586,.701,.558,.04,.185,teal,.006)
            box(0,-.588,.788,.544,.041,.009,silver,.003)
            pull(0,-.614,.713,.192,steel)
            plaque('EXPOSURES',0,-.611,.762,.21,.04,orange,ink)
            box(0,-.35,.64,.52,.45,.02,ebony)
            for x in (-.253,.253):box(x,-.35,.69,.014,.45,.104,oak)
            box(0,-.355,.651,.49,.41,.003,mat)
            box(0,-.134,.694,.516,.025,.103,oak)
        with item('mov-film'),group((0,-.384,.671),(0,0,.13)),up_close():
            box(0,0,0,.323,.201,.036,black,.004)
            for y in (-.089,.089):
                box(0,y,.018,.317,.004,.002,iron,.001)
            # Folded light-tight paper, gummed seal and a lab stamp.
            mesh("Flap",[(-.158,.09,.0195),(-.119,.017,.0195),(.119,.017,.0195),(.158,.09,.0195)],[(0,1,2,3)],iron)
            box(-.022,.006,.02,.195,.118,.002,paper,.001)
            box(-.023,.035,.0215,.174,.026,.001,orange)
            typeface("PILOT    /    17   NOV",-.023,.035,.0225,.015,ink,flat)
            typeface("UNPROCESSED",-.023,.003,.022,.018,ink,flat)
            typeface("3   FRAMES    •    K.  ROSS",-.024,-.027,.022,.011,ink,flat)
            cyl(.115,.017,.022,.025,.003,red)
            ring(.115,.017,.024,.022,.0012,aged)
            typeface("N",.115,.017,.0245,.022,ivory,flat)
        with group((-.714,-.018,.925),(0,0,.54)):microscope()
        with group((.931,.206,.919)):lamp()
        with item("lamp"):light((.415,.037,1.38),6.6,"ffaf53",.146)
        with item('brief'):clipboard(.093,-.227,.919,'K I T    R O S S',-.126)
        optics_tools()
        foundry()
        with item('pencil'):
            for i in range(2):
                with group((.328+i*.038,-.228,.932),(0,0,-.16-i*.084)):
                    cyl(0,0,0,.006,.172,orange if i else red,front,n=6)
                    cyl(0,.082,0,.0064,.015,steel,front)
                    lathe(0,-.086,0,[(.006,0),(.001,.021)],oak,8,front)
        from comparator import comparator,slide_case
        slide_case()
        comparator()
def build():
    from projection import projection
    projection()
    from instruments import walls
    walls()
    shell()
    island()
    from launch import launch
    with group((64,0,0)):
        launch()
