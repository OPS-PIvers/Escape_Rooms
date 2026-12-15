"""The two long walls and tide gauge. Controls face the negative local Y axis."""
from workshop import *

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
        for x,label in [(-.336,'GAIN'),(-.172,'BAND'),(-.032,'AFC'),(.323,'TUNE')]:
            with item("mov-tune" if x>.3 else "radio"):
                knob(x,-.269,.158,.079 if x>.3 else .047)
                if x>.3:
                    for j in range(40):
                        a=tau*j/40
                        cyl(x+.078*sin(a),-.287,.158+.078*cos(a),.002,.026,iron,front,n=8)
                    box(x,-.307,.217,.005,.003,.03,ivory)
            typeface(label,x,-.258,.062,.015)
        cyl(-.244,-.265,.188,.01,.019,led,front)
        light((.1,-.36,.37),.65,'ff9c4c',.165)
        light((-.18,-.89,.77),12,"ffe0af",.36)
        # Table microphone with spring cord.
        with group((-.656,-.207,0),(0,0,.38)):
            box(0,0,.025,.16,.207,.049,black,.022)
            cyl(0,0,.135,.019,.2,steel)
            box(0,-.067,.051,.082,.048,.014,red,.004)
            box(0,0,.303,.124,.083,.18,steel,.032)
            for i in range(9):
                box(0,-.042,.248+i*.014,.103,.006,.007,black)
            tube([(0,.078,.019),(-.118,.14,.025),(-.14,.015,.008),(-.12,-.107,.01),(.08,-.127,.012),(.17,.011,.008),(.17,.108,.008)],.005,rubber,bezier=True)

def recorder():
    with item('tide'), up_close():
        box(0,0,.197,.562,.385,.39,mint,.023)
        box(0,-.199,.215,.526,.022,.304,work,.008)
        for z in (.131,.312):
            cyl(0,-.236,z,.047,.42,linen,side)
            for s in (-1,1):cyl(.219*s,-.236,z,.038,.027,black,side)
        box(0,-.283,.22,.419,.002,.187,linen)
        # The in-game chart, stylus and tide gauge all read the same trace.
        cyl(-.203,-.289,.291,.014,.017,steel,front)
        plaque('T I D E    /    04',0,-.202,.039,.285,.057)
        knob(.24,-.203,.038,.023)
        for s in (-1,1):
            tube([(s*.221,.135,.369),(s*.221,.123,.481),(s*.221,-.126,.481),(s*.221,-.126,.369)],.011,iron)
        tube([(.261,.135,.103),(.376,.184,.136),(.367,.199,.332),(.366,.216,.561)],.012,black,bezier=True)
        cyl(.367,.216,.85,.016,.584,copper)
        gauge(.367,.191,1.042,.103,'ft',driven=True)
        light((0,-.61,.513),6,"ffca8a",.24)

def wallboard(x,z,w,h,title):
    box(x,.265,z,w,.083,h,wood,.009)
    box(x,.215,z,w-.058,.022,h-.059,hide)
    plaque(title,x,.197,z+h/2-.104,w*.77,.093,brass,black)
    for s in (-1,1):
        for j in (-1,1):screw(x+s*(w/2-.015),.222,z+j*(h/2-.015),.008)

def reference():
    with item('cabinet'):
        light((0,-.874,1.33),16,"ffe1ad",.37)
        box(0,.015,.486,1.422,.551,.972,ebony,.018)
        for z in (.024,.953):box(0,.015,z,1.474,.581,.047,oak,.008)
        plaque('R E F E R E N C E    •    O P T I C A L   G L A S S',0,-.273,.832,1.228,.126,brass,ink)
    for i,c in enumerate('ABCDEF'):
        x=(i%3-1)*.443
        z=.566-i//3*.33
        with item('mov-'+c):
            box(x,-.283,z,.43,.052,.309,wood,.006)
            box(x,-.144,z-.134,.399,.313,.023,mat)
            for s in (-1,1):box(x+s*.194,-.141,z-.068,.012,.312,.131,oak)
            plaque(c,x,-.313,z+.059,.127,.088,brass,black)
            pull(x,-.312,z-.059,.162,brass)
        with item('mov-glass'+c):
            cyl(x,-.155,z-.083,.102,.062,brass)
            ring(x,-.155,z-.048,.092,.007,black)
            ball(x,-.155,z-.052,.087,.087,.022,lens)
    with item('index'):
        with group((0,-.392,0),(0,0,-.082)):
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
        cyl(-.58,-.209,.485,.101,.064,black,front)
        ring(-.58,-.249,.485,.09,.009,brass,front)
        light((0,-.692,.92),8,"97dfff",.27)
        typeface('REFERENCE',-.58,-.192,.346,.026)
        for i in range(7):box(.575,-.19,.15+i*.019,.142,.002,.008,black)
        for s in (-1,1):knob(-.579,-.191,.485+.276*s,.053)
        box(0,-.367,.064,1.429,.363,.127,teal,.018)
        for i in range(5):
            x=i*.236-.472
            cyl(x,-.443,.147,.064,.051,black)
            with item("mov-dial"+str(i)):
                cyl(x,-.443,.177,.051,.012,brass)
                ring(x,-.443,.184,.043,.002,aged,n=32)
                box(x,-.443,.185,.068,.007,.004,ink,0)
                for j in range(20):
                    a=tau*j/20
                    cyl(x+.05*sin(a),-.443+.05*cos(a),.177,.0018,.009,bronze,n=8)
            typeface('M'+str(i+1),x,-.557,.064,.028)
        box(1.17,.314,.284,.152,.061,.192,cream,.006)
        cyl(1.17,.267,.284,.048,.064,black,front,b=.01)
        tube([(.668,-.078,.583),(.804,-.086,.654),(.834,.143,.152),(.916,.171,.034),
              (1.086,.161,.048),(1.17,.178,.262),(1.17,.246,.284)],.01,red,bezier=True)
    with item('insert'):
        cyl(-.58,-.255,.485,.078,.024,lens,front)
        ring(-.58,-.275,.485,.08,.009,gold,front)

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
            bar((x*1.86,-.194,.432),(x*1.26,-.194,.184),.003,black)
            gauge(x,-.176,.262,.041,'VU')
        box(0,-.206,.201,.161,.059,.096,cream,.014)
        plaque('CARRA',0,-.237,.2,.131,.039)
        for i in range(6):box(-.119+i*.048,-.194,.076,.041,.073,.062,red if i==0 else black)
        for s in (-1,1):knob(s*.198,-.17,.075)

def telescope():
    with item('telescope'),up_close():
        for i in range(3):
            with group(rot=(0,0,i*tau/3)):
                for x in (-.028,.028):bar((x,.04,1.21),(x,.373,.19),.022,oak)
                bar((0,.231,.625),(0,.422,.024),.023,steel)
                bar((0,.24,.53),(0,0,.527),.012,brass)
                cyl(0,.421,.021,.037,.042,black)
        cyl(0,0,1.222,.088,.089,iron)
        cyl(0,0,1.334,.049,.158,brass)
        cyl(0,0,1.412,.069,.176,iron,side)
        box(0,-.032,1.329,.436,.089,.131,teal,.015)
        for i,x in enumerate((-.16,.16)):
            cyl(x,-.094,1.331,.066,.046,brass,front,.006)
            with item('mov-sight'+str(i)):
                knob(x,-.12,1.331,.053)
                typeface('N' if i==0 else 'W',x,-.161,1.331,.035,black)
        with item('mov-survey'),group((0,0,1.536),(.073,0,0)):
            for y,r,h,m in [(0,.086,.744,cream),(.358,.104,.19,teal),(.462,.107,.027,brass),(.48,.095,.01,lens),(-.386,.078,.082,black),(-.453,.047,.096,steel),(-.512,.042,.063,rubber),(-.546,.032,.007,lens)]:
                cyl(0,y,0,r,h,m,front,.005,48)
            for y in (-.278,-.086,.086,.288):cyl(0,y,0,.093,.023,brass,front)
            for y in (-.124,.124):cyl(.052,y,.107,.009,.08,iron)
            cyl(.052,0,.151,.021,.358,black,front)
            cyl(.052,.168,.151,.026,.059,brass,front)
            bar((-.086,-.04,-.09),(-.2,-.4,-.31),.012,silver)
            bar((-.2,-.4,-.31),(-.243,-.52,-.383),.026,black)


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
            with group((1.974,.184,.47)):shelf(1.064,4)
            with group((-1.99,.179,1.54)):shelf(.987,2)
            for i in range(4):jar(1.78+i*.193,-.131,0,.27,amber,'OIL')
            for x in (-.78,.78):
                cyl(x,.291,1.092,.021,1.038,silver)
                box(x,.122,1.62,.038,.46,.038,steel)
            plaque('01    /    RECEPTION',0,.306,1.261,.946,.172,teal)
        with group((-.421,.242,.892)):radio_clock()
        with item("radio"):
            # A copper conduit and the two telephone lines meet at a
            # protected switch block behind the coastal receiver.
            for i in range(2):
                x=.543+.081*i
                cyl(x,.347,.674,.012,1.025,copper)
                for z in (.489,.661,.999):cyl(x,.347,z,.017,.024,iron)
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
        with item('headset'):
            with group((-1.107,-.214,.049)):
                ring(0,0,0,.122,.012,rubber)
                for s in (-1,1):
                    cyl(s*.098,-.076,0,.065,.058,black,side)
                    ring(s*.071,-.076,0,.052,.019,iron,side)
                tube([(-.133,-.076,0),(-.197,.086,-.035),(-.189,.249,-.035),(.245,.267,-.038),(.6,.261,.034)],.004,rubber,bezier=True)
    with group((3.41,0,.9),(0,0,-pi/2)):
        with item('east'):
            with group((0,0,-.9)):bench(5.11,color=mint)
            for x in (-1.509,.379):
                strip(x,-.047,1.517,1.628,'c4f7ff',17)
                for s in (-1,1):box(x+s*.67,.122,1.562,.04,.492,.04,steel)
            with group((1.943,.179,.49)):shelf(1.084,4)
            for j in range(4):jar(1.752+j*.191,-.117,0,.236,bottle,'L')
            plaque('02   /   PHOTOMETRY',.379,.292,1.293,1.148,.175,teal)
        with group((-1.509,.053,0)):reference()
        with group((.379,.036,0)):optical()
        with item('service'):clipboard(1.411,-.149,.003,'SERVICE',-.134)
    with group((-1.482,2.938,0)):
        with item('tidebase'):bench(1.24,.912,.711)
        with group((0,-.027,.912)):recorder()
        for i in range(3):
            with item('rolls'):cyl(-.477+i*.054,.038,1.04,.026,.253,paper)
    with group((1.922,2.634,0),(0,0,.067)):telescope()
