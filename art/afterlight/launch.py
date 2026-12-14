"""The Carra packet and the harbour launch share a 23-foot clinker hull.

Local X runs from transom to stem. Z zero is the loaded waterline.
The models are baked off stage and recentered on the water by soundings.js.
"""
from workshop import *

navy = material("Launch blue", "174057", .33, .19, coat=.27)
navy_light = material("Launch blue salt", "204762", .39, .1)
dulled = material("Oxide waterline", "783f34", .42, .17)
salt = material("Marine ivory", "dbd5bd", .31, .11, coat=.26)
grey = material("Glaze glazed port", "28434c", .11, .43, coat=.61)
window_light = material("Cabin light", "edac61", emit=("ffb256",1.05))
hemp = material("Braided mooring line", "947d5b", .75)
decking = material("Wet boards", "6e5740", .44)
safety = material("Lacquer harbour orange", "dc5419", .32, .11)
starboard = material("Navigation lamp green", "279369", emit=("64ebc2",1.85))
port = material("Navigation lamp red", "b23218", emit=("ff4220",2.21))

# Half-breadths and sheer heights at each building station.
ribs = [
    (-3.45,.814,.841),(-3.28,.924,.823),(-2.93,1.022,.787),
    (-2.2,1.111,.739),(-1.44,1.154,.708),(-.45,1.176,.705),
    (.32,1.15,.723),(1.124,1.071,.764),(1.956,.909,.846),
    (2.579,.677,.947),(3.044,.428,1.061),(3.391,.174,1.169),
    (3.593,.024,1.247),
]


def section(rib, s, f):
    x,w,h=rib
    # A raked stem and a narrower rise under the quarter.
    y=w*(.12+.88*sin(f*1.49)**.61)
    length=x-(1-f)**1.65*(max(0,x-.72)*.52+min(0,x+1.326)*.28)
    return (length,y*s,h*f-.77*(1-f))


def planking():
    with item("boat-hull"):
        for s in (-1,1):
            for j in range(11):
                material_ = dulled if j<5 else salt if j==9 else navy_light if j in (6,8) else navy
                top=(j+1)/11
                vertices=[section(r,s,f) for r in ribs for f in [j/11,top]]
                faces=[(k,k+1,k+3,k+2) if s==1 else (k,k+2,k+3,k+1) for k in range(0,len(vertices)-2,2)]
                mesh("Lapstrake",vertices,faces,material_,True)
                if j>=4:
                    tube(vertices[1::2],.014,salt if j==9 else black if j==10 else navy)
            # A rubbing strake under the rail, with a pair of brass cappings.
            tube([(x,w*s,h+.017) for x,w,h in ribs],.041,wood)
            tube([(x,w*s,h-.074) for x,w,h in ribs],.022,rubber)
            tube([(x,w*s,h-.117) for x,w,h in ribs],.009,brass)
            for x,w,h in ribs[1:-1]:
                bar((x,w*s*.94,.41),(x,w*s*.98,h),.033,decking)
                for j in (6,8):
                    u,v,z=section((x,w,h),s,(j+.6)/11)
                    ball(u,v+s*.009,z,.012,.009,.012,aged)
        # Planked interior with raised bow. The footwell stays below the rail.
        for (x,w,h),(u,v,k) in zip(ribs,ribs[1:]):
            a,b=h-.28,k-.28
            for j in range(13):
                lo=-.98+j*.151
                hi=lo+.148
                mesh("Deck",[(x,w*lo,a),(u,v*lo,b),(u,v*hi,b),(x,w*hi,a)],[(0,1,2,3)],decking if j%3 else aged)
        for i in (0,-1):
            edge=[section(ribs[i],s,j/11) for j in range(12) for s in (-1,1)]
            mesh("End grain",edge,[(k,k+1,k+3,k+2) for k in range(0,22,2)],navy)
        tube([section(ribs[-1],0,t/11) for t in range(2,12)],.056,iron)
        box(-3.454,0,.826,.059,1.619,.713,navy,.018)
        box(-3.456,0,1.172,.094,1.693,.074,wood,.012)
        box(-2.996,0,.79,.446,1.738,.081,wood,.024)
        # Chocks, fenders and the rope through the bow fairlead.
        for s in (-1,1):
            for x,w,h in (ribs[1],ribs[9]):
                cyl(x,s*w*.84,h,.047,.175,iron)
                cyl(x,s*w*.84,h+.078,.061,.028,steel)
                for j in range(3):ring(x,s*w*.84,h+j*.022,.058,.014,hemp,n=12)
            for j in [2,4,7]:
                x,w,h=ribs[j]
                tube([(x-.031,s*(w-.173),h-.16),(x,s*w,h+.057),(x+.026,s*(w+.086),h-.032),
                      (x+.049,s*(w+.119),h-.155)],.015,hemp,bezier=True)
                ring(x+.049,s*(w+.119),h-.342,.171,.066,rubber,front,n=24)
                ring(x+.049,s*(w+.167),h-.342,.176,.009,iron,front,n=24)
            rail=[(x,s*w*.961,h+.456) for x,w,h in ribs]
            for i in [0,2,4,7,8,10,12]:
                x,y,z=rail[i]
                cyl(x,y,z-.219,.018,.46,silver)
                cyl(x,y,z-.426,.032,.063,iron)
            for poles in (rail[:5],rail[7:]):
                tube(poles,.018,silver)
                tube([(x,y,z-.204) for x,y,z in poles],.009,steel)


def cabin():
    with item("boat-frame"):
        # Rounded coaming, stepped window frames and the engine trunk.
        box(.198,0,.793,2.706,1.803,.724,salt,.108)
        box(.193,0,1.164,2.758,1.839,.079,wood,.029)
        box(.206,0,1.612,2.448,1.604,.882,navy,.096)
        box(.177,0,2.037,2.684,1.716,.07,salt,.024)
        box(.203,0,2.119,2.867,1.904,.122,decking,.042)
        for y in (-.519,0,.519):
            with group((1.428,y,1.607),(0,.114,0)):
                box(0,0,0,.089,.487,.734,salt,.043)
                box(.044,0,0,.034,.425,.648,grey,.018)
                bar((.069,.164,-.287),(.069,-.117,.163),.011,rubber)
        for s in (-1,1):
            with group(rot=(0,0,pi if s==1 else 0)):
                for j in range(4):
                    x=.202-s*.006+(j-1.5)*.581
                    x*= -s
                    box(x,-.813,1.617,.565,.053,.734,oak,.024)
                    box(x,-.843,1.613,.508,.022,.683,salt,.019)
                    box(x,-.861,1.611,.46,.017,.626,window_light if j in (1,2) else grey,.016)
                    box(x,-.873,1.762,.463,.018,.018,aged)
                    box(x,-.842,1.973,.498,.11,.034,wood,.005)
                    if j==1:
                        # A figure at the wheel, seen through the work lamp.
                        ball(x,-.881,1.609,.076,.009,.098,ebony)
                        ball(x,-.884,1.672,.09,.01,.044,rubber)
                        ball(x,-.884,1.381,.172,.012,.125,ebony)
                for x in (-.803*s,.71*s):
                    cyl(x,-.903,.966,.129,.033,brass,front)
                    cyl(x,-.926,.966,.105,.014,grey,front)
                    ring(x,-.935,.966,.104,.012,silver,front,n=20)
                ring(.184*s,-.965,.947,.242,.062,safety,front,n=36)
                ring(.184*s,-.969,.947,.329,.01,hemp,front,n=32)
                for i in range(4):
                    with group((s*.184,-.965,.947),(0,i*pi/2+.53,0)):
                        cyl(0,0,.242,.069,.094,salt,side,n=12)
                box(-.683*s,-.762,2.231,.324,.257,.151,iron,.044)
                cyl(-.613*s,-.864,2.274,.081,.116,starboard if s<0 else port,n=16)
                bar((-1.07*s,-.968,1.267),(-1.07*s,-.968,1.929),.016,brass)
                for z in (1.267,1.929):bar((-1.07*s,-.968,z),(-1.07*s,-.829,z),.018,brass)
        # Soot-darkened stack, brass whistle and the boarded aft well.
        cyl(-1.378,.429,1.328,.13,1.705,iron)
        for z in (1.936,2.133,2.204):cyl(-1.378,.429,z,.142,.041,bronze)
        cyl(-1.378,.429,2.012,.135,.087,red)
        cyl(-1.378,.429,2.237,.099,.015,rubber)
        bar((-1.397,-.365,.706),(-1.397,-.365,1.693),.021,aged)
        cyl(-1.397,-.365,1.703,.051,.203,brass,n=12)
        box(-1.78,.008,.634,1.09,1.231,.416,teal,.04)
        box(-1.78,.008,.861,1.144,1.26,.048,oak,.018)
        for i in range(6):
            ring(-1.78,0,.89+.021*i,.252+i*.017,.018,hemp,n=24)
        for i in range(5):
            box(-1.78,-.623,.552+i*.051,.739,.016,.026,rubber,.003)
        for s in (-1,1):
            cyl(-2.61,.581*s,.684,.159,.4,safety,n=18)
            for z in (.516,.835):ring(-2.61,.581*s,z,.163,.014,cream,n=14)
            cyl(-2.61,.581*s,.89,.093,.012,black)

def rig():
    with item('boat-frame'):
        lathe(.297,0,2.174,[(.071,0),(.073,.05),(.048,.134),(.033,1.885),(.044,1.908)],oak,n=16)
        for z in (2.246,2.761,3.417,4.079):
            cyl(.297,0,z,.056,.053,brass,n=12)
        for s in (-1,1):
            bar((.297,0,3.434),(.297,s*.748,3.434),.028,salt)
            bar((.297,0,4.004),(.297,s*.643,3.434),.007,steel)
            bar((.297,s*.72,3.432),(.297,s*.72,2.271),.007,black)
            tube([(.297,0,3.988),(.948,.386*s,3.147),(2.932,.469*s,1.46)],.011,hemp,bezier=True)
            tube([(.297,.027*s,3.964),(-1.186,.361*s,2.83),(-3.267,.87*s,1.263)],.011,hemp,bezier=True)
            bar((-.73,.473*s,2.217),(-.942,.473*s,3.315),.01,steel)
            cyl(.299,s*.745,3.477,.037,.11,black,n=8)
        box(.211,0,2.201,.749,.808,.054,wood,.019)
        box(.211,0,2.242,.589,.644,.039,grey,.014)
        cyl(.297,0,4.157,.102,.15,opalescent,n=18)
        cyl(.297,0,4.259,.122,.044,black,n=18)
        cyl(.297,0,4.041,.135,.027,iron,n=18)
        for a in (0,pi/2,pi,1.5*pi):
            cyl(.297+.104*sin(a),.104*cos(a),4.151,.008,.199,brass,n=8)
        for s in (-1,1):
            box(2.03,.098*s,.732,.721,.65,.239,wood,.027)
            bar((2.454,s*.343,.819),(2.789,s*.249,.966),.023,silver)

    for name,title,colour in [("boat-packet","M O T H",red),("boat-rescue","C A R R A   0 6",safety)]:
        with item(name):
            box(.203,0,2.155,2.927,1.947,.072,colour,.023)
            for sign in (-1,1):
                with group(rot=(0,0,pi if sign==1 else 0)):
                    box(-sign*.14,-1.191,.384,1.039,.022,.259,navy,.009)
                    typeface(title,-sign*.14,-1.207,.384,.166 if name=="boat-packet" else .114,cream)
                    if name=="boat-rescue":
                        box(-sign*.19,-.914,.977,2.36,.017,.178,safety)
            if name=="boat-rescue":
                cyl(-.732,0,2.43,.051,.482,silver)
                box(-.732,0,2.696,.148,1.236,.109,cream,.047)
                for y in (-.482,.482):cyl(-.739,y,2.748,.078,.087,ruby)


def launch():
    planking()
    cabin()
    rig()
    with item('boat-frame'):
        # Cool storm key and a very narrow warm rim from the shore.
        light((-1,-4,6.4),139,'a1c4e6',5.1,(0,0,.707),2.2)
        light((2.95,4.36,3.107),148,'ffb475',2.3,(-.62,0,.874),1.14)
        light((.24,-1.139,1.688),1.76,'ffb65b',.772,(.24,-1.36,.692),.416)
