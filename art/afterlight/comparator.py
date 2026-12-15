"""Carra's portable polarising comparator, optical centre .562, -.350 in game."""
from workshop import *


def comparator():
    with item("polar"),group((.562,-.217,.919)),up_close():
        for side in (-1,1):
            for end in (-1,1):
                cyl(.107*side,.123*end,.009,.023,.018,rubber,b=.003)
                cyl(.107*side,.123*end,.021,.021,.01,brass,b=.002)
        box(0,0,.048,.278,.338,.058,teal,.012)
        box(0,-.042,.077,.267,.247,.01,mint,.004)
        box(0,.121,.106,.268,.088,.17,iron,.013)
        box(0,.075,.13,.259,.011,.124,teal,.005)
        for i,x in enumerate((-.062,.062)):
            gauge(x,.063,.136,.048,"AB"[i],driven=True)
            for y,z in ((.068,.182),(.068,.086)):
                screw(x*1.87,y,z,.004)
        plaque('C A R R A    /    T R A N S I T',0,-.171,.047,.231,.038,brass,ink)
        for x in (-.126,.126):
            screw(x,-.17,.047)
        with group((0,-.023,0)):
            cyl(0,0,.09,.11,.017,iron,b=.003,n=64)
            cyl(0,0,.1,.104,.008,brass,b=.001,n=64)
            cyl(0,0,.107,.084,.017,black,n=64)
            # Fixed reticle. Slip the auxiliary slide between the plates.
            cyl(0,0,.115,.069,.006,lens,n=64)
            for i in range(72):
                a=i*tau/72
                box(.098*sin(a),.098*cos(a),.1043,.0014,.009 if i%3==0 else .004,.0006,ink,0,(0,0,-a))
            # A polariser repeats after half a turn. One numbered stop is
            # exactly three of the five-degree divisions on the actual rim.
            for j in range(24):
                a=j*tau/24
                typeface(str((j%12)*15),.087*sin(a),.087*cos(a),.1046,.008,ink,flat)
            with item("mov-analyser"):
                ring(0,0,.118,.072,.007,aged,n=64)
                ring(0,0,.12,.066,.003,silver,n=64)
                for i in range(48):
                    a=i*tau/48
                    cyl(.074*sin(a),.074*cos(a),.117,.004,.017,brass,b=.0007,n=8)
                for a in (0,pi):
                    with group(rot=(0,0,a)):
                        mesh("Pointer",[(-.007,.069,.126),(.007,.069,.126),(0,.081,.126)],[(0,1,2)],red)
                        cyl(0,.071,.128,.003,.003,ruby,n=12)
        # Brass cheeks for the auxiliary plate, with a black gasket.
        for y in (-.09,.044):
            box(.116,y,.088,.042,.009,.017,aged,.003)
            box(.12,y,.099,.034,.007,.007,brass,.002)
        box(.122,-.023,.091,.026,.12,.01,rubber,.002)
        for s in (-1,1):
            x=s*.102
            cyl(x,-.127,.084,.023,.009,black)
            cyl(x,-.127,.092,.019,.013,cream,b=.003)
            typeface("+" if s>0 else "-",x,-.127,.099,.025,ink,flat)
        box(0,-.146,.087,.113,.039,.014,black,.005)
        box(0,-.146,.097,.097,.032,.012,red,.004)
        typeface("SET",0,-.146,.104,.016,ivory,flat)
        # Strain-relieved lead, tucked behind the rear meter box.
        tube([(.097,.154,.06),(.123,.218,.05),(.133,.307,.008),
              (.233,.379,.008),(.322,.472,.018),(.388,.45,.022)],.005,rubber,bezier=True)


def slide_case():
    with item("slides"),group((-1.097,-.136,.919)),up_close():
        box(0,0,.048,.193,.345,.08,ebony,.008)
        box(0,0,.084,.18,.334,.012,mat,.004)
        for i in range(13):
            y=-.145+i*.024
            finish=rng.choice([lens,steel,bottle])
            if i in (1,6,11):
                j=(i-1)//5
                with item("mov-sample"+str(j)):
                    box(0,y,.105,.16,.011,.108,finish,.002)
                    box(0,y,.164,.163,.022,.033,brass,.003)
                    box(0,y-.012,.162,.086,.002,.035,black,.001)
                    typeface("I"*(j+1),0,y-.014,.162,.024,ivory)
                    typeface("I"*(j+1),0,y,.181,.016,ink,flat)
            else:
                box(0,y,.091,.16,.012,.091,finish,.003,(-.16,0,0))
        plaque('SLIDES',0,-.176,.052,.156,.037,brass,ink)
