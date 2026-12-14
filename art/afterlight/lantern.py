"""The Ross sisters' private lamp. The rear gate carries two etched slides."""
from math import sqrt
from workshop import *

marine = material("Glaze midnight enamel", "153d42", .29, .25, coat=.39)
pin = material("Glaze white key", "f2dbab", .18, .18)
umber = material("Oxide hinge", "75472e", .51, .32)
louvre = material("Lacquer louvers", "242f32", .49, .21)


def lantern():
    # The player faces south. Positive local X appears on their right.
    with item("home"),group((1.127,-9.946,0),(0,0,pi)),up_close():
        box(0,.124,.936,.369,.107,.328,marine,.018)
        for i in (-1,1):
            box(i*.147,.029,.767,.034,.064,.603,iron,.009)
            for z in (.461,1.075):
                cyl(i*.147,.115,z,.061,.041,aged,side,.006)
                bar((i*.147,.02,z),(i*.147,.184,z),.015,silver)
        box(0,0,1.103,.738,.438,.066,wood,.028)
        box(0,-.022,1.141,.694,.37,.014,iron,.005)
        plaque("PRIVATE   •   LAMP",0,-.224,1.101,.461,.064,brass,ink)
        # A yoke, pitch wheels and a ribbed, projecting weather hood.
        for side_ in (-1,1):
            x=side_*.291
            box(x,.061,1.338,.037,.091,.398,umber,.009)
            cyl(x,.062,1.521,.077,.054,marine,side,.008)
            cyl(x,.062,1.521,.052,.112,brass,side,.006)
            cyl(x+side_*.061,.062,1.521,.03,.02,steel,side,n=6)
            cyl(x,.062,1.167,.067,.041,black)
            for j in range(4):
                a=j*tau/4
                cyl(x+.042*cos(a),.062+.042*sin(a),1.193,.007,.016,aged,n=6)
        with group((0,.084,1.521),(-pi/2,0,0)):
            lathe(0,0,0,[(0,-.126),(.224,-.121),(.232,-.083),(.216,.137),(.211,.223),(.214,.286),(.195,.295),(.182,.279),(.176,.156),(0,.159)],marine,56)
            for z in (-.067,-.049,.121,.164,.238,.289):
                ring(0,0,z,.211 if z>.142 else .223,.009,brass if z in (-.067,.289) else iron,n=48)
            cyl(0,0,.171,.173,.022,day)
            for i in range(-5,6):
                y=i*.029
                with item("mov-blades"):
                    box(0,y,.209,2*sqrt(.178**2-y*y),.027,.018,louvre,.002,(.16,0,0))
        # Frosted registration face, knurled bezel and two pins.
        box(0,-.062,1.521,.481,.158,.473,marine,.043)
        box(0,-.148,1.521,.427,.029,.421,iron,.021)
        box(0,-.167,1.521,.383,.022,.383,brass,.008)
        box(0,-.181,1.521,.354,.009,.354,black,.007)
        for i in (-1,1):
            for j in (-1,1):screw(i*.194,-.168,1.521+j*.191,.009)
        # The ivory handle below the gate turns the plate. Push the
        # narrow key on the right to turn it over in its carrier.
        with item("mov-home-wheel"):
            cyl(-.081,-.122,1.238,.068,.098,black,front,.005,36)
            cyl(-.081,-.189,1.238,.057,.047,brass,front,.004,40)
            for j in range(32):
                a=tau*j/32
                cyl(-.081+.057*cos(a),-.19,1.238+.057*sin(a),.0023,.038,aged,front,n=6)
            cyl(-.081,-.213,1.238,.04,.009,marine,front)
            box(-.081,-.22,1.263,.005,.003,.021,pin,.001)
        box(.113,-.122,1.232,.15,.085,.106,iron,.011)
        box(.113,-.186,1.234,.118,.054,.065,pin,.009)
        typeface("FLIP",.113,-.214,1.234,.023,ink)
        knob(-.232,-.128,1.232,.036,red)
        # Carry handle, shutter cable, clips and rubber strain relief.
        tube([(-.139,.006,1.733),(-.128,.006,1.806),(-.086,.006,1.836),(.092,.006,1.836),(.129,.006,1.804),(.139,.006,1.733)],.012,brass,bezier=True)
        cyl(0,.006,1.84,.021,.169,hide,side,.005,24)
        tube([(-.194,.065,1.366),(-.282,.144,1.22),(-.408,.138,.999),(-.341,.093,.843),(-.262,.028,.918),(-.273,-.127,1.131)],.008,rubber,bezier=True)
        light((0,-.42,1.537),4,"ffcd7e",.23)
