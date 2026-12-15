"""Blackout vestibule, apparatus, and the outer gallery."""
from workshop import *
from instruments import wallboard

def hatch(name,title):
    with item(name),up_close():
        for x in (-.704,.704):
            box(x,0,1.17,.105,.417,2.34,teal,.016)
            for j in range(8):screw(x,-.214,.118+j*.29,.014)
            box(x,-.218,1.19,.018,.014,.686,orange)
        box(0,0,2.342,1.532,.419,.119,iron,.014)
        plaque(title,0,-.174,2.543,1.536,.209,teal)
        box(0,-.127,2.737,1.048,.147,.103,iron,.009)
        box(0,-.206,2.736,.924,.015,.067,dial)
        light((0,-.29,2.727),9,'ff9942',.43)
        for y in (-.11,.11):box(0,y,.006,1.39,.048,.012,brass)
    with item('mov-'+name):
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
                cyl(0,-.098,1.704,.251,.021,lens,front,n=64)
                for i in range(12):
                    a=i*tau/12
                    screw(.28*cos(a),-.127,1.704+.28*sin(a),.011)
                for i in range(-2,3):
                    v=i*.091
                    box(0,-.137,1.704+v,2*(.255**2-v*v)**.5,.018,.018,steel)
                pull(.376,-.066,1.107,.204)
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
            with item('mov-locker' if j==1 else 'lockers'):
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
                        for j in range(7):
                            a=j*tau/7
                            x=-.141+k*.088
                            box(x+.026*sin(a),-.35,1.058+.026*cos(a),.002,.002,.004,ivory,.0001,(0,a,0))
        for x in (-.43,.37):
            box(x,0,2.148,.634,.428,.25,hide,.023)
            pull(x,-.216,2.132,.198,aged)
            for s in (-1,1):box(x+s*.208,0,2.148,.043,.436,.254,ebony)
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
                clipboard(x,.172,z,'ORDER   0'+str(i+j*3+1),R(-.08,.08),front)
                cyl(x,.132,z+.137,.012,.016,red,front)
        box(0,.138,1.122,1.56,.217,.048,oak)
        for s in (-1,1):bar((s*.656,.052,1.112),(s*.656,.289,.852),.018,iron)
    with item('lifering'):
        for i in range(8):
            with group((0,.188,.592),front),group(rot=(0,0,i*pi/4)):
                lathe(0,0,0,[(.334+.092*cos(k*tau/12),.092*sin(k*tau/12)) for k in range(13)],orange if i%2==0 else cream,n=12,span=pi/4)
        ring(0,.188,.592,.46,.013,aged,front)

def keybox():
    # Six positions in the electromechanical register. Live text, pilots and
    # moving hands are fitted to this instrument by relay.js.
    box(0,-.344,.127,.648,.022,.215,brass,.009)
    box(0,-.357,.127,.617,.012,.196,iron,.006)
    box(0,-.365,.177,.58,.006,.071,black,.003)
    for i,(label,finish,letter) in enumerate([
        ('DOT',cream,ink),('DASH',cream,ink),('BACK',black,ivory),('TEST',teal,ivory)
    ]):
        x=(i-1.5)*.148
        box(x,-.365,.079,.139,.012,.082,rubber,.005)
        with item('mov-pulse'+str(i)):
            box(x,-.383,.079,.126,.04,.068,finish,.009)
            typeface(label,x,-.404,.079,.029,letter)
    for s in (-1,1):
        x=.466*s
        for i in range(-4,5):
            a=i*.44
            box(x+.085*sin(a),-.34,.142+.085*cos(a),.003,.003,.016,ivory,.0005,(0,a,0))
        with item('mov-sector'+str(int(s>0))):
            knob(x,-.345,.142,.063)
            for i in range(20):
                a=i*tau/20
                cyl(x+.061*sin(a),-.365,.142+.061*cos(a),.004,.027,black,front,n=8)
        typeface('K  -' if s<0 else 'K  +',x,-.342,.043,.033)
        for z in (.046,.219):screw(.578*s,-.342,z,.008)
    box(0,-.22,.345,.355,.038,.182,iron,.009)
    plaque('03   /   PILOT   LIGHT',0,-.241,.345,.327,.093,brass,black)

def projector():
    with item('signal'),up_close():
        box(0,0,.127,1.289,.624,.254,iron,.026)
        box(0,-.321,.136,1.238,.036,.191,teal,.009)
        keybox()
        for s in (-1,1):
            box(.455*s,.09,.582,.124,.242,.67,teal,.021)
            cyl(.429*s,.09,.864,.132,.246,steel,side,.008)
            cyl(.558*s,.09,.864,.086,.04,black,side,.008)
        with group((0,.084,.84),front):
            cyl(0,0,0,.382,.456,black,b=.03,n=64)
            for z in (-.224,.215,.293):ring(0,0,z,.369,.031,brass,n=64)
            cyl(0,0,.258,.366,.098,teal,n=64)
            cyl(0,0,.314,.348,.019,lens,n=64)
            for i in range(13):
                r=.047+i*.024
                lathe(0,0,.324,[(r-.024,0),(r-.023,.022),(r,.002)],bottle if i%2 else lens,n=64)
                ring(0,0,.345,r-.022,.002,silver,n=64)
            for i in range(16):
                a=i*tau/16
                cyl(.373*cos(a),.373*sin(a),.326,.012,.014,steel,n=6)
            ball(0,0,.351,.065,.065,.026,dial)
        for x in (-.296,.296):gauge(x,-.193,.414,.087,'A',driven=True)
        tube([(.52,.04,.864),(.698,.104,.755),(.707,-.084,.397),(.747,-.244,.069),(.732,-.093,-.032)],.026,black,bezier=True)
        light((0,-.362,.84),4,'ff8a36',.129)
        light((0,-.694,.552),1.25,'ffcc98',.26)

def viewer():
    with item('viewer'),up_close():
        box(0,0,.425,.987,.326,.851,cream,.034)
        box(0,-.168,.487,.902,.034,.586,black,.015)
        box(0,-.191,.487,.839,.022,.521,opalescent,.007)
        for i in range(12):
            x=-.382+i*.069
            box(x,-.214,.746,.048,.038,.05,iron,.004)
            screw(x,-.237,.746)
        for s in (-1,1):knob(s*.352,-.188,.101,.048)
        plaque('NEGATIVE    READER',0,-.184,.109,.421,.083,teal)
        light((0,-.247,.476),5,'ffcf97',.64,(0,-1,.476),.42)
        for i,m in enumerate(filters):
            with item("mov-key"+str(i)):
                box(-.21+i*.21,-.323,.037,.19,.119,.074,m,.013)
                typeface(["AMBER","CYAN","VIOLET"][i],-.21+i*.21,-.383,.035,.022,ivory)
    with item('negative'):
        box(0,-.215,.462,.738,.01,.36,bronze,.005)
        for i in range(3):box(-.235+i*.235,-.221,.462,.204,.006,.256,amber,.004)
        for j in range(2):
            for i in range(28):box(-.343+i*.025,-.223,.31+j*.298,.014,.004,.018,dial,0)

def transmitter():
    with item('report'), up_close():
        box(0,.075,.391,.882,.386,.784,teal,.034)
        box(0,-.134,.397,.839,.036,.704,iron,.011)
        for i in range(3):
            x=-.265+i*.265
            gauge(x,-.176,.571,.092,'mA',driven=True)
            plaque(['GLASS','MOUNT','TRIAL'][i],x,-.158,.437,.205,.05)
            for j in range(3):
                x=-.319+i*.265+j*.054
                cyl(x,-.164,.368,.017,.019,black,front)
                ring(x,-.175,.368,.013,.002,brass,front,n=16)
            with item('mov-wire'+str(i)):
                knob(-.265+i*.265,-.167,.267,.053)
        plaque('P U B L I C    /    W I R E',0,-.159,.714,.492,.064)
        box(0,-.267,.083,.76,.277,.166,mint,.024)
        box(0,-.41,.084,.705,.009,.117,black,.008)
        for s in (-1,1):
            screw(.333*s,-.415,.086,.007)
            for z in (.217,.686):screw(.379*s,-.156,z,.008)
        keyboard=['ZXCVBNM,./-','ASDFGHJKL:;','QWERTYUIOP+']
        for i in range(11):
            for j in range(3):
                x=-.288+i*.056+.014*j
                y=-.339+j*.056
                cyl(x,y,.179,.022,.029,black)
                cyl(x,y,.195,.017,.003,ivory)
                typeface(keyboard[j][i],x,y,.197,.019,ink,flat)
        light((0,-.641,.857),1.75,'ffe6b1',.264)
        for j in range(3):box(0,.036,.795+j*.006,.34,.23,.005,linen,.001,(0,0,R(-.09,.09)))

def projection():
    with group((0,-3.479,0),(0,0,pi)):
        hatch('door','03     /     PROJECTION')
        with group((2.109,-.422,0)):lockers()
        with group((-2.118,-.39,0)):notice()
        for s in (-1,1):bulkhead(s*2.118,-.119,2.569)
    with item('gallery'):
        # Low warm working light on the wire keys. The north side of
        # the doorway stays dark to protect the photographic bench.
        light((.84,-6.08,2.285),13,'ffd49c',.61,(1.432,-7.02,1.12),.27)
        light((-1.01,-6.088,2.25),7,'ffbb7a',.49,(-1.432,-6.94,1.57),.23)
        box(0,-5.535,-.048,4.6,4.07,.094,iron)
        box(0,-5.535,3.031,4.6,4.07,.086,work)
        for i in range(8):
            box(0,-3.821-i*.491,-.016,4.418,.486,.032,work,.004)
            for s in (-1,1):
                box(.722*s,-3.821-i*.491,.002,.051,.483,.003,orange)
                for x in (.133,.963,1.72):cyl(s*x,-3.997-i*.491,.003,.014,.005,steel,n=8)
        for s in (-1,1):
            x=s*2.273
            box(x,-5.535,1.489,.111,4.064,3,work)
            box(s*1.476,-7.558,1.489,1.612,.16,3,teal)
            for j in range(5):
                y=-3.69-j*.91
                box(s*2.152,y,1.49,.13,.109,2.976,iron,.013)
                box(0,y,2.92,4.4,.109,.13,iron,.013)
                bar((s*2.124,y,2.42),(s*1.648,y,2.89),.053,steel)
            for j in range(3):
                cyl(s*(1.11+.202*j),-5.55,2.749,.084,3.991,copper if j==1 else steel,front)
            for z in (.129,1.21,2.294):
                cyl(x*.923,-5.55,z,.032,3.986,copper,front)
            with group((s*1.815,-5.437,0),(0,0,-s*pi/2)):
                bench(2.468,.881,.781,teal)
                strip(0,-.048,2.197,1.45,'ff5a2a',12,ruby)
                for i in (-1,1):box(.631*i,.105,2.25,.052,.467,.058,iron)
                for i in range(3):jar(-.999+i*.161,.081,.882,.293,amber,'D')
                with group((.934,.153,1.302)):shelf(.482,2)
        box(0,-7.558,2.65,1.34,.16,.7,teal)
        strip(0,-4.417,2.772,1.288,'85ceff',13,day)
        for s in (-1,1):box(.526*s,-4.417,2.888,.048,.049,.232,iron)
    with group((0,-7.551,0),(0,0,pi)):hatch('exit','04    /    OUTER    GALLERY')
    with group((-1.815,-5.437,.881),(0,0,pi/2)):viewer()
    with group((1.815,-5.437,.881),(0,0,-pi/2)):projector()
    with group((1.432,-7.012,.0),(0,0,pi)):
        with item('wirebase'):bench(1.069,.834,.758)
        with group((0,0,.834)):transmitter()
    with group((-1.432,-7.012,.0),(0,0,pi)):
        with item('bell'),up_close():
            box(0,.306,1.51,.696,.143,.976,wood,.028)
            box(0,.069,1.955,.128,.476,.094,brass,.01)
            cyl(0,-.077,1.889,.045,.134,bronze)
            lathe(0,-.077,1.367,[(.265,0),(.291,.023),(.284,.043),(.223,.086),(.189,.179),(.157,.361),(.128,.427),(.041,.454),(0,.454)],brass,64)
            ring(0,-.077,1.47,.22,.012,gold)
            with item('mov-clapper'):
                cyl(0,-.077,1.539,.017,.369,iron)
                ball(0,-.077,1.341,.054,.054,.061,bronze)
                cyl(0,-.077,1.127,.011,.386,ivory)
                for i in range(3):
                    coords=[(.009*cos(a),-.077+.009*sin(a),.938+j*.0045)
                        for j in range(84) for a in [i*tau/3+j*.42]]
                    tube(coords,.005,linen)
                for i in range(5):ring(0,-.077,.934+i*.008,.015,.005,ivory,n=16)
                ring(0,-.077,.871,.073,.016,ivory,front)
            plaque('FOG   /   RECALL',0,.217,1.123,.571,.096)
            bulkhead(0,.281,2.309)
    landing()

def landing():
    from lantern import lantern
    lantern()
    with item('landing'):
        box(0,-8.913,-.113,4.45,2.704,.199,iron)
        for i in range(15):box(0,-7.684-i*.177,-.012,4.39,.17,.029,ebony,.005)
        for s in (-1,1):
            box(s*2.512,-7.573,1.622,.622,.208,3.24,teal)
            for j in range(4):
                cyl(s*2.118,-7.741-j*.809,.545,.031,1.109,steel)
            for z in (.46,1.074):cyl(s*2.118,-8.929,z,.033,2.56,iron,front)
            with group((s*1.622,-7.688,1.834),(0,0,pi)):bulkhead(0,0,0)
        for i in range(5):
            cyl(i*1.056-2.112,-10.136,.542,.034,1.093,iron)
        for z in (.46,1.074):cyl(0,-10.136,z,.031,4.291,steel,side)
        light((0,-9.52,3.11),57,'9cc7ff',3,(0,-8,0))
    with item('basket'),group((0,-10.032,0),(0,0,pi)),up_close():
        box(0,0,1.076,.731,.28,.126,teal,.019)
        plaque('SIGNAL    WATCH',0,-.156,1.073,.61,.093)
        # Run the paired bell lines back to the gallery bulkhead over
        # their own sheaves. A keeper can reset the right-hand return.
        for s in (-1,1):
            x=s*.271
            cyl(x,0,1.231,.028,.217,brass)
            for h in (1.145,1.174,1.276,1.344):
                cyl(x,0,h,.036,.014,steel)
            bar((x,0,1.339),(x,0,2.701),.006,steel)
            box(x,-1.167,2.79,.044,2.59,.057,iron,.006)
            cyl(x,.046,2.701,.057,.034,brass,side)
            for sign in (-1,1):
                cyl(x+sign*.019,.046,2.701,.062,.005,steel,side)
            cyl(x,.046,2.701,.013,.063,black,side)
            bar((x,.046,2.751),(x,-2.502,2.751),.006,steel)
            box(x,-2.402,2.742,.108,.16,.16,teal,.012)
            cyl(x,.001,1.477,.012,.093,brass)
            for h in (1.426,1.53):
                cyl(x,.001,h,.016,.014,steel,n=8)
            for y in (-.136,-.087,.09):
                cyl(x,y,1.118,.022,.089,steel,n=8)
                cyl(x,y,1.162,.013,.012,brass,n=8)
        box(0,0,1.316,.594,.231,.062,wood,.01)
        for sign in (-1,1):
            box(.255*sign,0,1.316,.037,.24,.068,brass,.003)
            screw(.255*sign,-.121,1.316,.009)
            box(sign*.035,-.134,1.314,.014,.069,.05,iron,.003)
        plaque("PULL ONCE",.142,-.121,1.316,.149,.036,brass,black)
        cyl(0,-.153,1.313,.008,.103,brass,side)
        with item("mov-watch"):
            cyl(0,-.153,1.313,.018,.051,brass,side)
            ring(0,-.153,1.232,.077,.01,brass,front,n=72)
            for i in range(-4,5):
                a=.095*i
                with group((0,-.153,1.232),(0,a,0)):
                    cyl(0,0,-.077,.012,.004,aged,side,n=16)
