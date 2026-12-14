"""Carra Sound pilot station, converted from a tide gauge house in 1963."""
from workshop import *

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
        light((-.6,-.86,2.71),18,"c9edff",1.16,(0,.5,.9),.32)
        for x in (-1.93,1.93):
            for y in (-.62,.62):bar((x,y,3.3),(x,y,2.905),.009,steel)
            with group((x,0,2.9),(0,0,pi/2)):strip(0,0,0,1.68,power=32)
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
        for x in (-1.68,0,1.68):light((x,3.194,1.84),38,'8ecaff',1.6,(x,0,.58),1.5)
        for s in (-1,1):
            bulkhead(s*2.943,3.352,2.31)
            with group((s*2.96,3.08,0)):bench(.76,1.04,.58)
            with group((s*2.96,3.204,1.39)):shelf(.8,2)

def microscope():
    with item('scope'), up_close():
        box(0,0,.029,.255,.36,.058,cream,.024)
        box(0,-.032,.058,.224,.245,.015,teal,.007)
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
            cyl(s*.142,.113,.213,.024,.01,black,side)
            for i in range(24):
                a=i*tau/24
                cyl(s*.099,.113+.061*sin(a),.213+.061*cos(a),.0025,.03,iron,side,n=8)
        box(0,-.024,.205,.24,.217,.026,iron,.006)
        box(0,-.032,.22,.214,.181,.004,black)
        box(0,-.05,.225,.134,.057,.005,lens)
        for x in (-.064,.064):box(x,-.042,.231,.014,.115,.007,steel)
        cyl(0,-.056,.16,.048,.061,steel)
        ring(0,-.056,.135,.047,.006,black)
        cyl(0,-.053,.445,.063,.134,cream,b=.006)
        cyl(0,-.053,.376,.081,.023,black)
        for i in range(4):
            a=i*pi/2
            with group((0,-.053,.365),(0,0,a)), group((.04,0,0),(0,-.26,0)):
                cyl(0,0,-.036,.022,.073,steel)
                cyl(0,0,-.082,.016,.024,black)
                cyl(0,0,-.063,.023,.008,[red,orange,blue,teal][i])
        with group((0,-.053,.5),(.68,0,0)):
            cyl(0,0,.039,.057,.107,cream)
            box(0,0,.101,.164,.076,.053,teal,.019)
            for x in (-.046,.046):
                cyl(x,0,.173,.026,.116,black)
                for z in (.137,.198):cyl(x,0,z,.028,.011,silver)
                cyl(x,0,.229,.034,.037,rubber,b=.006)
                cyl(x,0,.248,.023,.003,lens)
        plaque('LEITH   40x',0,-.183,.03,.133,.032)
        light((0,-.05,.259),.34,'8acfff',.045)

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
            lathe(0,0,0,[(.06,-.095),(.102,-.15),(.178,-.222)],opalescent)
            ring(0,0,-.224,.18,.006,brass)
            ball(0,0,-.188,.056,.056,.069,opalescent)
            light((0,0,-.293),9,'ffb565',.26,(0,0,-1))
        tube([(0,.14,.024),(.19,.212,.018),(.39,.197,.011),(.452,.417,.014)],.006,rubber,bezier=True)

def island():
    with group((0,.59,0)):
        with item('desk'):
            bench(2.96,.91,1.16,wood,False)
            box(0,0,.913,2.96,1.16,.012,oak)
            for s in (-1,1):
                with group(rot=(0,0,pi if s==1 else 0)):
                    for i in range(5):
                        x=(i-2)*.575
                        for j in range(3):
                            if s==-1 and i==2 and j==2:continue
                            z=.258+j*.227
                            box(x,-.556,z,.559,.041,.214,wood,.006)
                            pull(x,-.585,z,.179,brass)
                            for dx in (-.22,.22):screw(x+dx,-.579,z,.006)
                    for x in (-1.445,1.445):box(x,-.56,.473,.05,.039,.723,ebony)
            box(0,-.565,.713,.56,.047,.22,black)
            box(-.42,0,.922,1.66,.958,.006,mat,0)
            for s in (-1,1):
                box(-.42,s*.468,.926,1.64,.003,.001,aged)
                box(-.42+s*.818,0,.926,.003,.938,.001,aged)
        with item('mov-tray'):
            box(0,-.586,.713,.558,.04,.21,wood,.006)
            pull(0,-.614,.713,.192,brass)
            plaque('EXPOSURES',0,-.611,.772,.21,.045,brass,ink)
            box(0,-.35,.64,.52,.45,.02,ebony)
            for x in (-.253,.253):box(x,-.35,.69,.014,.45,.104,oak)
        with item('mov-film'):
            box(0,-.438,.668,.279,.154,.033,black,.008,rot=(0,0,.13))
            typeface('UNPROCESSED',0,-.44,.686,.022,orange,flat)
        with group((-.714,-.018,.925),(0,0,.54)):microscope()
        with group((.905,.241,.919)):lamp()
        light((.415,.037,1.38),5,"ffb861",.146)
        with item('brief'):clipboard(.093,-.227,.927,'K I T    R O S S',-.126)
        with item('pencil'):
            for i in range(2):
                with group((.328+i*.038,-.228,.932),(0,0,-.16-i*.084)):
                    cyl(0,0,0,.006,.172,orange if i else red,front,n=6)
                    cyl(0,.082,0,.0064,.015,steel,front)
                    lathe(0,-.086,0,[(.006,0),(.001,.021)],oak,8,front)
        with item('slides'):
            box(-1.097,-.164,.967,.193,.345,.08,ebony,.008)
            for i in range(13):
                box(-1.097,-.309+i*.024,1.01,.16,.012,.091,rng.choice([lens,steel,bottle]),.003,(-.16,0,0))
            plaque('SLIDES',-1.097,-.34,.971,.156,.037,brass,ink)
        with item('glassware'):
            for i in range(4):
                jar(-1.327,-.27+i*.191,.919,[.21,.32,.26,.33][i],[amber,cream,bottle,amber][i],['B','LUX','C','FIX'][i])
            for i in range(3):jar(1.313,-.012+i*.18,.919,[.19,.287,.32][i],[amber,bottle,amber][i],'0'+str(i+1))
            for z in (.941,1.081):box(-.096,.309,z,.567,.14,.022,wood,.006)
            for x in (-.36,.17):box(x,.309,1.01,.023,.14,.15,brass)
            for i in range(7):
                x=-.305+i*.07
                cyl(x,.309,1.066,.022,.238,[bottle,amber,lens,cream][i%4])
                cyl(x,.309,1.193,.025,.03,oak)
                cyl(x,.309,1.138,.023,.035,paper)
        with item('mug'),up_close(),group((.997,-.245,.921)):
            lathe(0,0,0,[(0,0),(.057,0),(.067,.009),(.07,.141),(.065,.143),(.062,.012),(0,.012)],cream)
            ring(0,0,.141,.068,.004,blue)
            cyl(0,0,.106,.063,.003,bronze)
            tube([(.065,0,.117),(.115,0,.122),(.123,0,.062),(.066,0,.026)],.011,cream,bezier=True)
            typeface('MOTH',0,-.071,.083,.025,blue)

def build():
    from projection import projection
    projection()
    from instruments import walls
    walls()
    shell()
    island()
