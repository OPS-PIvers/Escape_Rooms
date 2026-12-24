"""What three people keep on the shelves of a room they work in: files that
have been handled, journals, reagent bottles you can see into, tins and boxes.
Each shelf is packed from a list so no two are alike. Metres, front to -Y."""
import random
from contextlib import nullcontext
from workshop import *
from forms import loft, rrect

brown_glass=material('Liquid brown glass','6e2c07',.05)
green_glass=material('Liquid green glass','5f9a7c',.05)
clear_glass=material('Borosilicate wall','bad8db',.14,.67,coat=.55)
# Ground glass is frosted right through: it shows its colour, not the room.
amber_grip=material('Ground amber stopper','4a200a',.38,.02,coat=.35)
green_grip=material('Ground green stopper','46654f',.38,.02,coat=.35)
label_=material('Bottle label','d9cda8',.8)
label_old=material('Bottle label foxed','bfa877',.86)
salt=material('Salts white','d8d6cc',.92,speckle=90)
sulphur=material('Salts sulphur','c9a93c',.92,speckle=90)
verdigris=material('Salts copper','3f7f86',.85,speckle=90)
manila=material('Manila card','b99a63',.84)
box_card=material('Grey board','8a8a7e',.86)
file_black=material('File cloth black','24272a',.74,speckle=140)
file_blue=material('File cloth blue','2b4258',.74,speckle=140)
file_red=material('File cloth red','6d2a20',.74,speckle=140)
file_green=material('File cloth green','31493a',.74,speckle=140)
file_grey=material('File cloth grey','6b7274',.76,speckle=140)
cloths=[file_black,file_black,file_blue,file_red,file_green,file_grey]
tin_green=material('Tin enamel green','55705a',.34,.35,coat=.25)
tin_buff=material('Tin enamel buff','b9a46f',.36,.3,coat=.2)
stopper=material('Bakelite cap','171412',.3,.02,coat=.4)

def lever_file(w,h,d,m,tag):
    """A lever-arch file: a rounded cloth spine, a pasted label, a finger ring.
    Stands from x=0 to x=w."""
    with group((w/2,0,h/2)):
        loft([[(x,y,z) for x,y,_ in rrect(w,d,.0075,5)] for z in (-h/2,h/2)],m)
        # The papers inside, a little shorter than the covers.
        box(0,.004,h/2+.0004,w-.010,d-.022,.0012,aged,0)
        y=-d/2
        box(0,y-.0006,h*.17,w*.74,.0014,h*.34,label_ if tag%3 else label_old,.0004)
        for k in range(2):box(0,y-.0015,h*.17+(.030-k*.047),w*.56,.0004,.0008,red if k else ink,0)
        typeface(str(tag),0,y-.0016,h*.17+.004,min(.021,w*.36),ink)
        ring(0,y-.0004,-h*.27,.0105,.0018,steel,front,28)
        cyl(0,y+.0002,-h*.27,.0098,.0012,black,front,n=24)
        for s in (-1,1):
            box(s*(w/2-.003),y+.006,-h/2+.002,.008,.012,.004,steel,.001)

def journal(w,h,d,m,bands):
    """A cloth-bound volume with a rounded back and gilt rules, x=0 to x=w."""
    with group((w/2,0,h/2)):
        pts=[(w/2,d/2),(-w/2,d/2)]+[(-w/2*cos(t*pi/8),-d/2-.0045*sin(t*pi/8)) for t in range(9)]
        loft([[(x,y,z) for x,y in pts] for z in (-h/2,h/2)],m)
        for z in bands:
            loft([[(x*1.004,y-.0004,q) for x,y in pts[2:]]+[(w/2*.99,-d/2+.004,q),(-w/2*.99,-d/2+.004,q)] for q in (z*h-.0011,z*h+.0011)],gold)

def tag_wrap(r,z,h,m,span=2.3,text_='',border=True,size=.02):
    """A paper label pasted round a bottle, facing -Y."""
    lathe(0,0,0,[(r,z-h/2),(r+.0004,z-h/2),(r+.0004,z+h/2),(r,z+h/2)],m,48,(0,0,-pi/2-span/2),span)
    if border:
        for q in (-1,1):lathe(0,0,0,[(r+.0004,z+q*(h/2-.004)-.0008),(r+.0008,z+q*(h/2-.004)-.0008),(r+.0008,z+q*(h/2-.004)+.0008),(r+.0004,z+q*(h/2-.004)+.0008)],red,48,(0,0,-pi/2-span*.46),span*.92)
    if text_:wrapped(text_,r+.0010,z,size,ink)

def reagent(r,h,kind,tag,turn=0,fill=.7):
    """A round-shouldered reagent bottle. kind: brown, green or clear."""
    neck=r*.42;s=h*.70
    glass=[(0,.002),(r*.86,.002),(r*.97,.006),(r,.014),(r,s-.018),(r*.97,s-.004),(r*.86,s+.008),(r*.66,s+.018),(neck*1.08,s+.028),(neck,s+.036),(neck,h-.014),(neck*1.22,h-.012),(neck*1.26,h-.006),(neck*1.20,h),(neck*.8,h)]
    with group(rot=(0,0,turn)):
        if kind=='clear':
            with item('borosilicate'):lathe(0,0,0,glass,clear_glass,44)
            top=.014+(s-.02)*fill;m=[salt,sulphur,verdigris][tag%3]
            # Powder heaped as it was last tipped.
            loft([[(r*k*cos(a),r*k*sin(a),z+dz*sin(a+turn)) for a in (i*tau/40 for i in range(40))] for k,z,dz in ((.80,.006,0),(.93,.012,0),(.94,top-.006,.004),(.90,top,.006),(.55,top+.004,.006),(.12,top+.006,.003))],m)
        else:
            with item('stock'):lathe(0,0,0,glass,brown_glass if kind=='brown' else green_glass,44)
        if tag%2:
            # Ground stopper with a flat finger grip.
            with item('borosilicate') if kind=='clear' else nullcontext():
                lathe(0,0,h-.008,[(neck*.78,0),(neck*.82,.008),(neck*1.2,.011),(neck*1.25,.015),(neck*.75,.019),(neck*.7,.024),(neck*1.05,.034),(neck*1.12,.043),(neck*.95,.052),(neck*.5,.057),(0,.058)],{'clear':clear_glass,'brown':amber_grip,'green':green_grip}[kind],36)
        else:
            lathe(0,0,h-.016,[(neck*1.24,0),(neck*1.34,.001),(neck*1.36,.020),(neck*1.28,.0235),(0,.0240)],stopper,40)
            for i in range(28):
                a=i*tau/28;box(neck*1.355*sin(a),neck*1.355*cos(a),h-.006,.0016,.0014,.0150,stopper,.0003,(0,0,-a))
        # Whatever light spoils goes in the coloured glass. The three powders
        # match what the clear bottles show: white, yellow and blue-green.
        names=[('NaCl','KBr','CaCO₃'),('S','S','S'),('CuCO₃','CuCO₃','CuCO₃')][tag%3] if kind=='clear' else \
              ('AgNO₃','KI','H₂O₂','AgNO₃','NH₃','KMnO₄','HNO₃','I₂')
        name=names[tag//3%3] if kind=='clear' else names[tag%8]
        tag_wrap(r,s*.50,s*.52,label_ if tag%4 else label_old,2.1+.12*(tag%3),name,True,min(.017,r*.42))

def tin(r,h,m,word):
    lathe(0,0,0,[(0,0),(r*.97,0),(r,.003),(r,h-.030),(0,h-.030)],m,48)
    lathe(0,0,h-.030,[(r,0),(r+.0022,.0005),(r+.0022,.024),(r+.0004,.0275),(r*.86,.0280),(r*.84,.0262),(0,.0262)],m,48)
    ring(0,0,h-.0295,r+.0014,.0011,m,n=48)
    tag_wrap(r,h*.42,h*.40,label_,2.4,word,True,min(.022,r*.36))

def carton(w,d,h,m,word):
    """A lidded board box with a metal-edged label holder."""
    loft([[(x,y,z) for x,y,_ in rrect(w-.004,d-.004,.003,3)] for z in (0,h-.02)],m)
    loft([[(x,y,z) for x,y,_ in rrect(w,d,.003,3)] for z in (h-.045,h)],m)
    box(0,-d/2-.0008,h-.024,min(.09,w*.6),.0016,.028,label_,.0004)
    typeface(word,0,-d/2-.0018,h-.024,.0115,ink)

def pack(w,plan,seed):
    """Fill one board from left to right. A plan is a string of letters:
    f files, F files with one slumped, j journals, J with one slumped, b g c
    a brown, green or clear bottle, t tin, k carton, s a stack laid flat and
    _ a hand's gap."""
    r_=random.Random(seed);x=-w/2+.022;end=w/2-.022;tag=r_.randrange(1,30)
    def slump(h,t,lean,build):
        """Lean the next thing against the last: its left foot bears."""
        nonlocal x
        wide=h*sin(lean)+t*cos(lean)
        if x+wide<end:
            with group((x+h*sin(lean),-.012,0),(0,-lean,0)):build()
            x+=wide+.006
    with up_close():
        for c in plan:
            tag+=1
            if c=='_':x+=r_.uniform(.05,.09)
            elif c in 'fF':
                h=r_.choice((.275,.281,.287))
                for i in range(r_.choice((2,3,3))):
                    t=r_.choice((.046,.072,.072))
                    if x+t>end:return
                    with group((x,r_.uniform(-.014,.004),0)):lever_file(t,h,.225,r_.choice(cloths),tag)
                    x+=t+.0025;tag+=1
                if c=='F':slump(h,.046,.17,lambda:lever_file(.046,h,.225,r_.choice(cloths),tag))
            elif c in 'jJ':
                m=r_.choice(cloths);h=r_.uniform(.205,.262)
                for i in range(r_.choice((4,5,6))):
                    t=r_.uniform(.018,.036)
                    if x+t>end:return
                    with group((x,r_.uniform(-.030,-.014),0)):journal(t,h*r_.uniform(.985,1.0),.172,m if r_.random()<.7 else r_.choice(cloths),(-.32,.30) if i%2 else (-.36,-.32,.34))
                    x+=t+.0012
                if c=='J':slump(h,.026,.24,lambda:journal(.026,h,.172,r_.choice(cloths),(-.30,.30)))
            elif c in 'bgc':
                r=r_.choice((.034,.041,.046,.050));h=min(.225,r*r_.uniform(3.8,4.7))
                if x+2*r+.012>end:return
                with group((x+r+.004,r_.uniform(-.045,.03),0)):
                    reagent(r,h,dict(b='brown',g='green',c='clear')[c],tag,r_.uniform(-.5,.5),r_.uniform(.35,.95))
                x+=2*r+r_.uniform(.019,.034)
            elif c=='t':
                r=r_.choice((.044,.055,.062));h=r_.uniform(.11,.19)
                if x+2*r+.012>end:return
                with group((x+r+.004,r_.uniform(-.03,.03),0),(0,0,r_.uniform(-.5,.4))):
                    tin(r,h,r_.choice((tin_green,tin_buff,cream)),r_.choice(('TEA','WAX','FUSES','SODA','GREASE','CARBON')))
                x+=2*r+r_.uniform(.010,.022)
            elif c=='k':
                wide=r_.choice((.15,.19,.23));h=r_.uniform(.09,.13)
                if x+wide>end:return
                with group((x+wide/2+.003,r_.uniform(-.01,.02),0),(0,0,r_.uniform(-.04,.04))):
                    carton(wide,.21,h,r_.choice((manila,box_card,file_green)),r_.choice(('VALVES','LAMPS','PLATES','CHARTS','SPARES')))
                if r_.random()<.55:
                    with group((x+wide/2,0,h),(0,0,r_.uniform(-.25,.25))):
                        carton(wide*.72,.15,.062,r_.choice((manila,box_card)),r_.choice(('CRYSTALS','LEADS','SLIPS')))
                x+=wide+.014
            elif c=='s':
                if x+.20>end:return
                z=0
                for i in range(r_.choice((3,4))):
                    t=r_.uniform(.016,.030);m=r_.choice(cloths)
                    with group((x+.10,r_.uniform(-.006,.006),z),(0,0,r_.uniform(-.09,.09))):
                        for q in (0,t-.0025):box(0,0,q+.00125,.200,.150,.0025,m,.0006)
                        box(0,.001,t/2,.194,.144,t-.005,aged,0)
                        box(0,-.0745,t/2,.200,.0025,t,m,.001)
                    z+=t+.0004
                x+=.215

def shelf(w,plans,seed=1):
    """Oak boards on steel uprights with a brass fiddle rail, a plan to a board."""
    rows=len(plans);drop=.193 if rows>1 else .146
    for s in (-1,1):
        # Struts and uprights carry the shelf ends, clear of what stands on it.
        # A single board needs only a short pair.
        z,h=(.16*rows,.33*rows) if rows>1 else (.062,.262)
        box(s*(w/2+.013),.12,z,.024,.027,h,steel)
        for q in (z-h/2+.022,z+h/2-.022):screw(s*(w/2+.013),.1062,q,.0055)
    for i,plan in enumerate(plans):
        z=i*.345
        box(0,0,z,w,.32,.035,oak,.005)
        for s in (-1,1):
            bar((s*(w/2+.012),.117,z-drop),(s*(w/2+.012),-.118,z-.004),.011,steel)
            cyl(s*(w/2-.018),-.145,z+.0545,.0055,.074,brass)
            ball(s*(w/2-.018),-.145,z+.0925,.0085,.0085,.0085,brass)
            box(s*(w/2+.012),.135,z-drop,.034,.008,.05,steel,.002)
        cyl(0,-.145,z+.082,.0042,w-.036,brass,side)
        with group((0,0,z+.0178)):pack(w,plan,seed*31+i)
