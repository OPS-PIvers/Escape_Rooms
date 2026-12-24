"""Pieces added for the winter crossing rework: the pilot lens, the
polariscope, the key press and the things three people leave lying about
in a room they work in. Metres; each builds at the origin, front to -Y."""
from workshop import *
from forms import loft, rrect
from math import exp
from math import sqrt
import math
from math import atan2
from mathutils import Vector
import studio

crown = material('Crown glass','cfe6df',.06,.1,coat=.9)
mirror = material('Silvered dish','d9d6cc',.12,.6)
soot = material('Lamp black','0c0d0d',.8)
lining = material('Coat lining','3a2f22',.9)
oilskin = material('Oilskin ochre','c98a16',.5,coat=.3)
wellington = material('Wellington rubber','20271f',.42,coat=.2)
zinc = material('Soft lead','8b9195',.46,.62)
canvas_ = material('Suitcase fibre','5d3420',.5,speckle=22,micro=300,coat=.08)
hemp = material('Hemp hawser','9b8054',.86,speckle=60)
kettle = material('Kettle glaze blue','1c3f66',.36,.05,coat=.40)
lining = material('Boot lining','b3a88c',.85)
leg_lining = material('Boot leg lining','7d745e',.92)
enamelware = material('White hollowware','e4e1d4',.22,coat=.4)
beech = oak
blade = material('Polariser film','22282a',.10,.22,coat=.7)
tortoise = material('Tortoiseshell lacquer','3b1d0d',.20,.05,coat=.6)


def pilot_lens():
    """A 72 cm Fresnel pilot lens in its lamp house, optical axis along +Z
    of the current frame. The glass is its own piece: the game shades each
    stepped prism as a real one, looking back at the filament behind it."""
    # Lamp house: an open drum with a silvered dish and a lamp holder.
    lathe(0,0,0,[(0,-.187),(.352,-.187),(.379,-.162),(.385,-.13),(.385,.196),(.379,.212),(.356,.212)],black,96)
    lathe(0,0,0,[(.356,.212),(.352,-.05)],soot,72)
    lathe(0,0,0,[(.352,-.05),(.30,-.105),(.22,-.146),(.12,-.17),(0,-.178)],mirror,72)
    for z in (-.145,-.04,.075):ring(0,0,z,.386,.009,brass,n=96)
    # Ventilated crown on the top of the drum, and two lifting eyes.
    for i in range(9):
        a=pi/2+(i-4)*.115
        box(.386*cos(a),.386*sin(a),0,.014,.02,.13,iron,.004,(0,0,a))
    # Bezel, retaining ring and its bronze dogs.
    lathe(0,0,0,[(.352,.206),(.352,.228),(.36,.242),(.394,.242),(.404,.23),(.404,.196),(.385,.186)],brass,96)
    ring(0,0,.243,.356,.005,bronze,n=96)
    for i in range(12):
        a=(i+.5)*tau/12
        with group((.38*cos(a),.38*sin(a),.243),(0,0,a)):
            box(-.013,0,.006,.05,.02,.01,bronze,.003)
            cyl(.004,0,.013,.008,.007,steel,n=6)
    with item('fresnel'),up_close():
        # Bullseye, then stepped rings. Every ring is two faces: the prism's
        # curved working face and the short riser down to the next one.
        n=15
        lathe(0,0,.205,[(.082*sin(i*pi/2/n),.032*cos(i*pi/2/n)) for i in range(n,-1,-1)],crown,96)
        r=.084
        for i in range(11):
            w=.0285-.0006*i
            rise=.0085+.0021*i
            pts=[(r+w*(1-t),.205+rise*(1-(1-t)**2*.96)) for t in (0,.2,.4,.6,.8,1)]
            lathe(0,0,0,pts,crown,96)
            lathe(0,0,0,[(r,.205+rise),(r-.0012,.205)],crown,96)
            r+=w
        lathe(0,0,0,[(.356,.206),(r-.002,.206)],crown,96)


def desk_microphone():
    """Paging microphone: weighted base, press bar, slim stem, slotted head."""
    lathe(0,0,0,[(0,0),(.077,0),(.082,.006),(.081,.018),(.07,.031),(.034,.043),(.017,.05),(.013,.062),(.0125,.19),(0,.19)],black,56)
    ring(0,0,.0095,.0815,.0022,silver)
    box(0,-.05,.036,.056,.03,.012,red,.005)
    cyl(0,0,.125,.0165,.012,silver)
    cyl(0,0,.196,.018,.02,silver)
    with group((0,0,.262),(-.16,0,0)):
        # The yoke, then a barrel head lying toward the speaker.
        for s in (-1,1):
            tube([(0,.0,-.06),(s*.044,0,-.052),(s*.052,0,-.02),(s*.052,0,0)],.0042,silver,bezier=True)
            cyl(s*.052,0,0,.011,.009,black,side)
        lathe(0,0,0,[(0,-.052),(.03,-.052),(.039,-.045),(.042,-.03),(.042,.034),(.036,.047),(.022,.054),(0,.055)],steel,56,front)
        for i in range(6):ring(0,-.018-.0055*i+.03,0,.0425,.0016,black,front)
        # Grille: concentric bars over a dark cloth at the mouth.
        cyl(0,.0525,0,.034,.004,black,front)
        cyl(0,-.0525,0,.033,.004,black,front)
        for r in (.009,.0165,.024,.0305):ring(0,-.0555,0,r,.0014,silver,front)
        box(0,-.0555,0,.062,.0025,.0025,silver,.0006)
        box(0,-.0555,0,.0025,.0025,.062,silver,.0006)


def turned_seat(profile,m,n=56):
    """A round seat cut from flat boards: turned like a lathe piece, but the
    grain runs straight across it. Profile from the underside to the middle."""
    pts=[];uv=[];faces=[]
    for r,z in profile:
        for i in range(n):
            a=i*tau/n;x,y=r*cos(a),r*sin(a);pts.append((x,y,z));uv.append((.75+x*.62,.13+y*.62+z*.8))
    for j in range(len(profile)-1):
        for i in range(n):
            k=j*n;faces.append((k+i,k+(i+1)%n,k+n+(i+1)%n,k+n+i))
    mesh('Seat',pts,faces,m,True,uv)

def lab_stool(seat=.62):
    """Dished beech seat on four splayed tubes and a worn foot ring."""
    studio.mark('seat',seat=seat)
    with group((0,0,seat-.034)):
        turned_seat([(.0004,0),(.08,0),(.150,0),(.160,.003),(.168,.008),(.1715,.014),(.172,.020),(.170,.027),(.166,.032),(.159,.0342),(.15,.0340),(.13,.0312),(.105,.0282),(.075,.0262),(.04,.0252),(.0004,.0250)],beech)
    ring(0,0,seat-.041,.128,.008,iron)
    for i in range(4):
        a=pi/4+i*pi/2
        bar((.118*cos(a),.118*sin(a),seat-.04),(.196*cos(a),.196*sin(a),.012),.0105,mint)
        cyl(.197*cos(a),.197*sin(a),.012,.015,.024,rubber,n=20)
    ring(0,0,.2,.177,.0085,silver)


def skin(rows,m,closed=False):
    """A smooth sheet through rows of points."""
    n=len(rows[0]);faces=[]
    for k in range(len(rows)-1):
        for i in range(n if closed else n-1):
            j=(i+1)%n;a,b=k*n,(k+1)*n
            faces.append((a+i,a+j,b+j,b+i))
    mesh('Cloth',[p for row in rows for p in row],faces,m,True)


def curve(pts,t):
    """Monotone reading of a small table, eased between its entries."""
    for (a,p),(b,q) in zip(pts,pts[1:]):
        if t<=b:
            k=(t-a)/(b-a);return p+(q-p)*k*k*(3-2*k) if q!=p else p
    return pts[-1][1]


def hung_coat(m,trim,fasten=brass,share=.13):
    """An oilskin coat hung by its loop from a hook at the origin, its back
    against a wall at y=0. coat_sim.py works out how the cloth falls; here it
    is refined and tailored in the pattern's own coordinates: a fly front, a
    storm cape, pocket flaps, turned hems, buttons and a lined collar."""
    from pathlib import Path
    import bpy
    import numpy as np
    from mathutils.bvhtree import BVHTree
    from coat_sim import LENGTH,OPEN
    kept=np.load(Path(__file__).parent/'data/coat.npz')
    rest,hung,faces=kept['rest'].astype('f8'),kept['hung'].astype('f8'),kept['faces']
    def refined(points,soften):
        me=bpy.data.meshes.new('coat')
        me.from_pydata(points.tolist(),[],[tuple(dict.fromkeys(f)) for f in faces.tolist()])
        ob=bpy.data.objects.new('coat',me);bpy.context.scene.collection.objects.link(ob)
        mod=ob.modifiers.new('Fine','SUBSURF');mod.levels=mod.render_levels=2
        out=bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        bpy.data.objects.remove(ob);return out
    pattern,cloth=refined(rest,False),refined(hung,True)
    n=len(cloth.vertices)
    def read(me,normals=False):
        got=np.empty(n*3,'f4');(me.vertex_normals if normals else me.vertices).foreach_get('vector' if normals else 'co',got)
        return got.reshape(-1,3).astype('f8')
    q,p,normal=read(pattern),read(cloth),read(cloth,True)
    loops=np.empty(len(cloth.loops),'i4');cloth.loops.foreach_get('vertex_index',loops);quads=loops.reshape(-1,4)
    # The solver may hand back either winding: point the cloth outward.
    out_=read(pattern,True);sign=np.sign((out_*np.c_[q[:,0],q[:,1],0*q[:,2]]).sum(axis=1).mean()) or 1
    normal*=sign
    step=lambda x,lo,hi:np.clip((x-lo)/(hi-lo),0,1)**2*(3-2*np.clip((x-lo)/(hi-lo),0,1))
    ahead=q[:,1]<.004;X=np.abs(q[:,0]);Z=-q[:,2];body=X<np.interp(Z,(.05,.2,LENGTH),(.155,.205,.30))
    lift=np.zeros(n)
    # Fly front, storm cape over the shoulders, two flapped pockets, hems.
    lift+=np.where(ahead&body&(Z>OPEN*.9),.0032*(step(q[:,0],-.036,-.031)-step(q[:,0],.031,.036)),0)
    lift+=np.where(body&(Z>.02),.0042*(1-step(Z,.262,.270)),0)
    for lo,hi,d in ((.555,.618,.0058),(.606,.790,.0026)):
        lift=np.maximum(lift,np.where(ahead&body,d*step(X,.078,.084)*(1-step(X,.196,.202))*step(Z,lo-.004,lo)*(1-step(Z,hi,hi+.006)),0))
    lift-=.0016*np.exp(-((Z-(LENGTH-.028))/.0035)**2)*body
    p=p+normal*lift[:,None]
    p[:,1]=np.minimum(p[:,1],-.0015)
    drop=np.array((0,0,.062));p-=drop
    middle,flat=p[quads].mean(axis=1),normal[quads].mean(axis=1)
    # Nobody sees the back panel where it lies on the wall.
    keep=~((middle[:,1]>-.012)&(np.abs(flat[:,1])>.8))
    def cut(part,points,mat,ratio):
        used,index=np.unique(part,return_inverse=True);index=index.reshape(-1,4)
        if sign<0:index=index[:,::-1]
        me=bpy.data.meshes.new('Coat');me.from_pydata(points[used].tolist(),[],index.tolist())
        ob=bpy.data.objects.new('Coat',me);bpy.context.scene.collection.objects.link(ob)
        thin=ob.modifiers.new('Thin','DECIMATE');thin.ratio=ratio
        done=bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        bpy.data.objects.remove(ob);done.materials.append(mat)
        done.polygons.foreach_set('use_smooth',[True]*len(done.polygons))
        obj('Oilskin',done,(0,0,0))
    cut(quads[keep],p,m,share)
    # The lining shows inside the collar, the open throat, the cuffs and hem.
    inner=p-normal*(lift[:,None]+.0022)
    sleeve=~body
    lined=(Z[quads].mean(axis=1)<OPEN+.05)|(Z[quads].mean(axis=1)>LENGTH-.10)|(sleeve[quads].all(axis=1)&(Z[quads].mean(axis=1)>.52))
    cut(quads[lined][:,::-1],inner,trim,share*.7)
    tree=BVHTree.FromPolygons(q.tolist(),quads.tolist())
    def on(x,z,out=0):
        """Where a point on the front of the pattern ended up, and its normal."""
        hit,_,face,_=tree.ray_cast((x,-1,z),(0,1,0));ids=quads[face]
        w=1/(np.linalg.norm(q[ids]-np.array(hit),axis=1)+1e-5)**2;w/=w.sum()
        d=(normal[ids]*w[:,None]).sum(axis=0);d/=np.linalg.norm(d)
        return Vector((p[ids]*w[:,None]).sum(axis=0)+d*out),Vector(d)
    def button(x,z,r=.0105):
        c,d=on(x,z,.001)
        with group(tuple(c),tuple(d.to_track_quat('Z','Y').to_euler())):
            lathe(0,0,0,[(0,0),(r*.9,0),(r,.0014),(r,.0030),(r*.86,.0040),(r*.70,.0034),(0,.0030)],fasten,32)
            for k in range(4):cyl(.0026*cos(k*pi/2+.8),.0026*sin(k*pi/2+.8),.0034,.0009,.0008,trim,n=8)
    # Sewn on flat: as a separate piece they throw no shadow into the cloth,
    # whose few vertices would stretch each one into a slit.
    with item('buttons'):
        for z in (.205,.355,.505,.655,.805):button(.012,-z)
    # The loop, over the hook.
    back=p[(q[:,2]>.030)&(X<.026)&(q[:,1]>.02)]
    x,y,z=back.mean(axis=0) if len(back) else (0,-.03,-.02)
    tube([(x-.020,y,z-.006),(-.010,-.044,-.006),(0,-.045,.0035),(.010,-.044,-.006),(x+.020,y,z-.006)],.0026,trim,bezier=True)


def bucket_and_mop():
    """A galvanised bucket with a string mop standing in it."""
    lathe(0,0,0,[(0,.012),(.098,.012),(.100,0),(.104,0),(.106,.016),(.118,.110),(.1195,.112),(.1195,.118),(.1210,.120),(.138,.250),(.1395,.2505),(.1405,.2535),(.1395,.2565),(.1365,.2570),(.1345,.250),(.115,.112),(.102,.020),(0,.020)],zinc_,64)
    ring(0,0,.2540,.1385,.0036,zinc_,n=64)
    for s in (-1,1):
        box(s*.1385,0,.232,.005,.034,.040,zinc_,.0015);cyl(s*.1425,0,.236,.0055,.006,steel,side,n=14)
    tube([(-.146,0,.236),(-.150,-.050,.205),(-.110,-.130,.160),(0,-.158,.140),(.110,-.130,.160),(.150,-.050,.205),(.146,0,.236)],.0030,steel,bezier=True,res=3)
    # Handle leaning into the corner, and the wet head slumped over the rim.
    a,b=Vector((-.012,.010,.150)),Vector((-.130,.205,1.300))
    q=(b-a).to_track_quat('Z','Y').to_euler();l=(b-a).length
    with group(tuple(a),tuple(q)):
        lathe(0,0,0,[(0,0),(.0125,0),(.0125,l-.02),(.0105,l-.006),(0,l)],ash,28)
        lathe(0,0,0,[(.013,.030),(.026,.028),(.034,.012),(.034,-.008),(0,-.010)],steel,40)
    import random
    r_=random.Random(8)
    for k in range(46):
        t=k/46*tau+r_.uniform(-.05,.05);o=r_.uniform(.012,.030);reach_=r_.uniform(.060,.088);low=r_.uniform(.035,.070)
        tube([(-.012+o*cos(t),.008+o*sin(t),.150),(-.012+(o+.022)*cos(t),.008+(o+.022)*sin(t),.128),(reach_*cos(t+.1)*.9,reach_*sin(t+.1)*.9,.075),(reach_*cos(t+.35),reach_*sin(t+.35),low-.012)],.0042,mophead,bezier=True)

mophead=material('Mop hawser cotton','a39a83',.93,speckle=50)
ash=material('Mop handle ash','a98d62',.62)
zinc_=material('Galvanised pail','8f999a',.42,.62)


def peg_rail(xs,z=1.72,w=.4):
    """Oak rail with cast double hooks. Returns where a loop would hang."""
    box(0,.02,z,w,.03,.09,oak,.006)
    for x in xs:
        box(x,.002,z,.024,.008,.07,brass,.004)
        for k in (-.024,.024):screw(x,-.003,z+k,.0042)
        tube([(x,-.002,z+.008),(x,-.045,z+.004),(x,-.082,z+.012),(x,-.094,z+.04)],.0062,brass,bezier=True,res=4)
        ball(x,-.094,z+.044,.0105,.0105,.0105,brass)
        tube([(x,-.002,z-.018),(x,-.028,z-.034),(x,-.044,z-.022)],.0055,brass,bezier=True,res=4)
        ball(x,-.044,z-.02,.008,.008,.008,brass)


def boots():
    for s in (-1,1):
        with group((s*.075,0,0),(0,0,s*.13-.05)):
            wellington_boot(s)


def wellington_boot(hand):
    """A dipped rubber boot, toe to -Y, heel near y=.09. Its sections turn from
    level at the top to upright at the toe, as the rubber does over the last."""
    # Front of the leg running into the top of the foot; back of the leg
    # running round the heel into the sole; and half the width between.
    line=[(-.0125,.345,.1140,.345,.0580),(-.0118,.330,.1130,.330,.0572),(-.0102,.300,.1110,.299,.0560),(-.0066,.245,.1070,.240,.0536),(-.0040,.205,.1025,.192,.0508),
          (-.0052,.176,.0975,.150,.0480),(-.0100,.154,.0950,.113,.0460),(-.0190,.1365,.0960,.079,.0444),(-.0320,.1225,.0990,.049,.0428),(-.0480,.1105,.0980,.028,.0420),
          (-.0660,.1002,.0620,.021,.0420),(-.0850,.0915,.0160,.020,.0430),(-.1040,.0840,-.0300,.020,.0450),(-.1225,.0775,-.0740,.020,.0468),(-.1395,.0710,-.1110,.020,.0474),
          (-.1545,.0630,-.1400,.020,.0452),(-.1660,.0535,-.1580,.021,.0385),(-.1735,.0435,-.1690,.024,.0255),(-.1765,.0360,-.1755,.030,.0090)]
    front=smooth([(p,q,w) for p,q,_,_,w in line],5);rear=smooth([(p,q,0) for _,_,p,q,_ in line],5)
    rows=[]
    for (fy,fz,w),(by,bz,_) in zip(front,rear):
        row=[]
        for k in range(48):
            q=k*tau/48;c,s_=cos(q),sin(q)
            # The rubber slumps in soft folds above the ankle.
            fold=1+.022*sin(fz*190+c*1.4+hand)*exp(-((fz-.200)/.045)**2)
            row.append((w*c*fold,(fy+by)/2+(by-fy)/2*s_*fold,(fz+bz)/2+(bz-fz)/2*s_))
        rows.append(row)
    loft(rows,wellington,cap=(False,True))
    # Inside of the leg, dark, with its cotton lining turned over the top.
    loft([[(a*cos(k*tau/64),y+b*sin(k*tau/64),z) for k in range(64)] for a,b,y,z in ((.0540,.0594,.0507,.3385),(.0530,.0580,.0506,.322),(.0520,.0566,.0504,.300),(.0500,.0540,.0500,.260),(.0440,.0470,.0490,.190))],leg_lining,cap=(False,True))
    roll=[(.0600,.337),(.0612,.343),(.0600,.3490),(.0575,.3500),(.0556,.3470),(.0546,.341),(.0543,.330)]
    loft([[(r*cos(k*tau/64),.0507+(r+.0054)*sin(k*tau/64),z) for k in range(64)] for r,z in roll],lining,cap=(False,False))
    # Sole and heel: one outline, waisted under the arch.
    def last(g,lo=-.186,hi=.112):
        out_=[]
        for k in range(56):
            q=k*tau/56;y=(lo+hi)/2-(hi-lo)/2*cos(q)
            w=(.0365+.0135*exp(-((y+.10)/.062)**2)-.0075*exp(-((y-.005)/.035)**2)+.003*exp(-((y-.07)/.04)**2))
            e=abs(sin(q))**.62;out_.append((g*w*e*(1 if sin(q)>0 else -1),y*(1+(g-1)*.35),0))
        return out_
    def slab(z0,z1,g,m,lo=-.186,hi=.112):
        loft([[(x*j,y,z) for x,y,_ in last(g,lo,hi)] for z,j in ((z0,.965),(z0+.002,1),(z1-.002,1),(z1,.975))],m)
    slab(.010,.026,1.06,black);slab(0,.012,1.03,black,.030,.112);slab(.002,.012,1.03,black,-.186,-.052)
    slab(.024,.0345,1.075,wellington)

def sweep(pts,r,m,n=6):
    """A round section carried along a polyline without twisting."""
    pts=[Vector(p) for p in pts];up=Vector((.31,.9,.29));rows=[]
    for i,p in enumerate(pts):
        d=(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized()
        a=(up-d*up.dot(d)).normalized();b=d.cross(a);up=a
        rows.append([tuple(p+a*r*cos(k*tau/n)+b*r*sin(k*tau/n)) for k in range(n)])
    skin(rows,m,True)


def rope(path,r,m=hemp,pitch=.05):
    """Three strands laid right-handed round a path."""
    path=[Vector(p) for p in path];up=Vector((.31,.9,.29));run=0;strands=[[],[],[]]
    for i,p in enumerate(path):
        d=(path[min(i+1,len(path)-1)]-path[max(i-1,0)]).normalized()
        a=(up-d*up.dot(d)).normalized();b=d.cross(a);up=a
        if i:run+=(p-path[i-1]).length
        for k in range(3):
            t=run/pitch*tau+k*tau/3
            strands[k].append(tuple(p+(a*cos(t)+b*sin(t))*r*.52))
    for s in strands:sweep(s,r*.56,m)


marline=material('Tarred marline','3b2a1c',.82)

def coil(r=.13,turns=5,cord=.0085,seed=1):
    """A coil of laid hemp hung over a hook, in the X-Z plane. The turns lie
    side by side in the cup of the hook, draw together below it, and three
    lashings of tarred marline keep them so, with both ends caught under one."""
    def mix(a,b,t):return a+(b-a)*t
    def ease(lo,hi,v):t=min(1,max(0,(v-lo)/(hi-lo)));return t*t*(3-2*t)
    # Down the sides the turns pack into a round bundle, one in the middle
    # once there are enough of them.
    middle=turns>5;ring_n=turns-middle
    spread=max(1.04*cord/sin(pi/ring_n),2.05*cord if middle else 0)
    def packed(j):
        if middle and j==0:return 0,0
        q=(j-middle)*tau/ring_n+seed;return spread*cos(q),spread*sin(q)
    # Over the hook they lie flat, a layer at a time.
    per=max(2,int(.040/(1.95*cord)))
    def rested(j):
        return (j//per)*cord*1.72,(j%per-(per-1)/2)*1.95*cord+(j//per%2)*cord*.45
    bundle=spread+cord;out=-(bundle+1.95*cord+.003);rest=.0215+cord
    def middle_(a):
        over=ease(.72,.96,cos(a))
        return Vector((.97*r*sin(a)*(1-.07*cos(a)),mix(out,-.034,over),rest-(1-cos(a))*1.02*r))
    def frame(a):
        t=(middle_(a+.01)-middle_(a-.01)).normalized();side_=Vector((0,1,0))
        n=side_.cross(t).normalized();return t,(n if n.dot(Vector((sin(a),0,cos(a))))>0 else -n),side_
    first=1.22;last=first+tau*turns;pts=[];n=int(turns*tau*r/.0085)
    for i in range(n+1):
        a=first+.10+(last-first-.10)*i/n;k=int(a/tau);f=a/tau-k
        # At the foot of the loop each turn crosses to its next place.
        go=ease(.27+.02*(k%3),.49+.02*(k%3),f);p,q=packed(k%turns),packed((k+1)%turns)
        u,y=mix(p[0],q[0],go),mix(p[1],q[1],go)-1.5*cord*sin(pi*go)
        slot=rested((k if f>.5 else k-1)%turns);over=ease(.80,.965,cos(a))
        c=middle_(a);_,out_,side_=frame(a);slack=(.030*sin(k*2.3+seed)+.022*sin(k*4.1))*r*(1-cos(a))
        pts.append(tuple(c+out_*(mix(u,slot[0],over)+slack)+side_*mix(y,slot[1],over)))
    rope(pts,cord)
    twine=.0017;R=bundle+.6*twine
    for c0,turns_ in ((first+.05,9),(tau-1.24,6),(pi+.05,6)):
        speed=(middle_(c0+.01)-middle_(c0-.01)).length/.02;lash=[]
        for i in range(turns_*24+1):
            b=i/24*tau;_,out_,side_=frame(c0);c=c0+(i/24-turns_/2)*2*twine/speed
            lash.append(tuple(middle_(c)+out_*R*cos(b)+side_*R*sin(b)))
        tube(lash,twine,marline)
        # Its ends are hauled under and cut off short.
        e=Vector(lash[-1]);tube([tuple(e),tuple(e+Vector((.004,-.004,-.006))),tuple(e+Vector((.006,-.003,-.017)))],twine*.8,marline,bezier=True)
    box(0,-.003,.03,.03,.008,.075,iron,.003)
    for z in (.006,.055):screw(0,-.0072,z,.0045)
    tube([(0,-.004,.035),(0,-.03,.018),(0,-.058,.016),(0,-.070,.054)],.0055,iron,bezier=True,res=4)


def brew():
    """A gas ring, a blue enamel kettle and a chipped mug."""
    with group((0,0,0)):
        cyl(0,0,.006,.088,.012,iron)
        ring(0,0,.034,.062,.008,iron)
        for i in range(3):
            a=i*tau/3+.4
            bar((.092*cos(a),.092*sin(a),.004),(.05*cos(a),.05*sin(a),.058),.006,iron)
        # Its hose runs to a brass gas tap screwed to the bench.
        with group((.27,.17,0),(0,0,.5)):
            cyl(0,0,.005,.030,.010,brass,b=.002)
            cyl(0,0,.045,.0115,.075,brass)
            ball(0,0,.086,.0165,.0165,.0165,brass)
            cyl(0,0,.110,.006,.030,brass)
            box(0,0,.126,.046,.009,.008,brass,.003)
            tube([(-.012,0,.086),(-.045,0,.086),(-.058,0,.078)],.0065,brass)
            for i in range(3):ring(-.026-i*.008,0,.086,.0068,.0014,brass,side)
        tube(smooth([(.05,.045,.030),(.105,.085,.012),(.165,.135,.011),(.198,.150,.030),(.212,.139,.066),(.2225,.1445,.083)],5),.008,rubber)
        with group((0,0,.058),(0,0,.5)):
            lathe(0,0,0,[(0,0),(.098,0),(.1045,.003),(.1068,.010),(.1072,.020),(.1060,.032),(.1032,.046),(.0988,.062),(.0928,.080),(.0850,.097),(.0760,.110),(.0665,.1185),(.0575,.1232),(.0525,.1250),(.0520,.128),(0,.128)],kettle,64)
            lathe(0,0,.128,[(.0505,0),(.0500,.0035),(.0470,.0078),(.0400,.0115),(.0300,.0145),(.0180,.0168),(.0085,.0180),(.0062,.0200),(.0062,.0240),(.0095,.0275),(.0128,.0320),(.0134,.0365),(.0115,.0415),(.0065,.0445),(0,.0452)],kettle,40)
            ring(0,0,.004,.1035,.004,black,n=64)
            tube([(.085,0,.04),(.125,0,.066),(.139,0,.106),(.162,0,.121)],.0135,kettle,bezier=True,res=5)
            # A sprung steel bail, with a turned grip that follows its curve.
            bail=lambda t:(-.066*cos(t),0,.150+.076*sin(t))
            tube([(-.060,0,.110),(-.0645,0,.130)]+[bail(pi*i/28) for i in range(29)]+[(.0645,0,.130),(.060,0,.110)],.0050,steel)
            tube([bail(pi*(.30+.40*i/16)) for i in range(17)],.0104,ash)
            for q in (.30,.70):ball(*bail(pi*q),.0104,.0104,.0104,ash)
    with group((-.215,-.05,0),(0,0,2.4)):
        lathe(0,0,0,[(0,0),(.037,0),(.041,.004),(.0415,.083),(.043,.086),(.0405,.087),(.039,.082),(.0385,.012),(0,.01)],enamelware,48)
        ring(0,0,.086,.0418,.0018,blue)
        cyl(0,0,.066,.0385,.001,hide)
        tube([(.041,0,.07),(.069,0,.068),(.071,0,.028),(.041,0,.02)],.0045,enamelware,bezier=True,res=4)


def chart_tools():
    """Parallel rule, brass dividers and a roll beneath the pilot chart."""
    with group(rot=(0,0,.16)):
        for s in (-1,1):box(s*.018,s*.027,.005,.4,.046,.007,ebony,.0015)
        for x in (-.12,.12):
            with group((x,0,.0095),(0,0,.42)):box(0,0,0,.014,.078,.0025,brass,.001)
            for s in (-1,1):cyl(x-s*.012,s*.026,.0115,.005,.003,brass,n=16)
    with group((.3,-.03,.006),(0,0,-.5)):
        for s in (-1,1):
            bar((0,.07,.002),(s*.028,-.035,0),.0036,brass)
            bar((s*.028,-.035,0),(s*.037,-.085,-.002),.0018,steel)
        cyl(0,.073,.002,.0095,.013,brass)
        ring(0,.09,.002,.009,.0022,brass)
    with group((-.32,.03,.022),(0,0,.32)):
        from watch import scroll,band
        with group((-.235,0,0),(0,pi/2,0)):
            scroll(.47,.0205,6,3.2);band(.265,.0205)


def telephone_set():
    from telephone import telephone
    telephone(exchange=('CARRA','6','SOUND'),plate=('G. P. O.','No. 332    •    1951'))


def key(length,m,cut=0):
    """A mortice key hanging by its bow from the origin."""
    with group((0,0,-.0085),scale=(.82,1,1.12)):ring(0,0,0,.0078,.0019,m,front,n=28)
    cyl(0,0,-.0195,.0036,.003,m,n=18)
    cyl(0,0,-.018-length/2,.0024,length-.004,m,n=16)
    z=-.018-length+.010
    cyl(0,0,-.018-length+.016,.0032,.002,m,n=16)
    # The bit, with its ward cuts filed through.
    box(.0033,0,z,.0026,.0024,.0135,m,.0003)
    for k,w in enumerate(((.0075,.0045,.0066),(.0052,.0074,.0058),(.0070,.0060,.0040))[cut%3]):
        box(.0045+w/2,0,z+.0049-.0049*k,w,.0024,.0032,m,.0004)


def seal_wire(pts,r=.00052):
    """Two strands of soft wire twisted together."""
    fine=[]
    for a,b in zip(pts,pts[1:]):
        for k in range(12):fine.append(tuple(Vector(a).lerp(Vector(b),k/12)))
    fine.append(pts[-1])
    # Round the corners off.
    for _ in range(9):fine=[fine[0]]+[tuple((Vector(p)+Vector(q)*2+Vector(s))/4) for p,q,s in zip(fine,fine[1:],fine[2:])]+[fine[-1]]
    rope(fine,r*1.8,zinc,.0052)


def lead(x,y,z,whole=True):
    """Crimped lead seal with the station mark pressed in."""
    with group((x,y,z),(0,0,0)):
        cyl(0,0,0,.0088,.0036,zinc,front,.0012,32)
        ring(0,-.0019,0,.0066,.0004,zinc,front,n=32)
        typeface('CS 6',0,-.0021,.0,.0046,soot)
        for s in (-1,1):cyl(s*.0032,0,.0082,.0013,.004,zinc,n=12)


def key_press():
    """Steel key cabinet, door swung back against the wall. Row by row: door
    keys, the trial key's hook, the sealed crank. Wall face at y=0."""
    w,h=.36,.44
    box(0,-.012,0,w,.024,h,mint,.004)
    for s in (-1,1):
        box(s*(w/2-.006),-.05,0,.012,.1,h,mint,.003)
        box(0,-.05,s*(h/2-.006),w,.1,.012,mint,.003)
    box(0,-.026,0,w-.03,.004,h-.03,cream,0)
    # Door, open 168 degrees on the left-hand stile.
    plaque('KEY  PRESS',0,-.108,h/2+.034,.3,.046,teal)
    names=['TOWER','OIL','STORE','BOAT','W/T']
    for i in range(5):
        x=(i-2)*.064
        cyl(x,-.04,.15,.0035,.028,brass,front,n=14)
        ring(x,-.05,.139,.012,.0014,steel,front,n=24)
        for j in range(1+i%2):
            m=brass if (i+j)%2 else steel
            with group((x+.004*j,-.05-.006*j,.1275),(0,(j-.5)*.34,0)):key(.045-.004*(i%3),m,i+j)
        box(x,-.0295,.183,.05,.002,.016,linen,0)
        typeface(names[i],x,-.031,.183,.0105,ink)
    for x,t in ((-.085,'TRIAL'),(.085,'TIMED CAM')):
        box(x,-.0295,.052,.13,.002,.02,red,0)
        typeface(t,x,-.031,.052,.0135,ivory)
        cyl(x,-.044,.025,.0045,.036,brass,front,n=16)
    # The cam crank: a cranked arm with a square socket at the back of the
    # counter housing, and a turned handle. The trial key moves.
    with item('mov-crank'),group((.085,-.058,.02)):
        ring(0,0,-.0045,.0092,.0021,steel,front,n=36)
        with group((0,-.006,-.030)):
            cyl(0,.003,0,.0205,.014,brass,front,.0018,56)
            for i in range(40):
                a=i*tau/40
                box(.0207*sin(a),.003,.0207*cos(a),.0011,.010,.0011,brass,.0002,(0,a,0))
            ring(0,-.0045,0,.0172,.0009,brass,front,n=56)
            # Counter window: a raised frame round a dark well.
            box(0,-.0042,.0028,.0245,.0006,.0128,soot,0)
            for s in (-1,1):
                box(s*.0118,-.0058,.0028,.0026,.0036,.0154,steel,.0006)
                box(0,-.0058,.0028+s*.0069,.0262,.0036,.0026,steel,.0006)
            for s in (-1,1):screw(s*.0155,-.0044,-.0062,.0019)
            typeface('TURNS',0,-.0042,-.0092,.0036,ink)
            cyl(0,.002,.0238,.0052,.008,brass,front,.001,24)
        # Lug drilled for the seal wire.
        box(0,-.002,-.0535,.012,.006,.011,brass,.002)
        ring(0,-.0052,-.0545,.0024,.0008,steel,front,n=20)
        box(0,.001,-.080,.0125,.0058,.066,steel,.002)
        cyl(0,.001,-.112,.0095,.0085,steel,front,.0015,32)
        lathe(0,-.004,-.112,[(.0045,0),(.0055,.004),(.0105,.008),(.0118,.018),(.0108,.030),(.0085,.037),(.004,.0395),(0,.0395)],black,36,front)
        cyl(0,-.0445,-.112,.0034,.003,brass,front,n=18)
    with item('mov-sealwhole'),group((.085,-.058,.02)):
        seal_wire([(.0,-.0066,-.0545),(-.004,-.010,-.060),(-.013,-.0105,-.069),(-.0195,-.010,-.080)])
        seal_wire([(.0,-.0066,-.0545),(.001,-.010,-.063),(-.007,-.011,-.074),(-.0135,-.010,-.080)])
        lead(-.0165,-.0095,-.0885)
    with item('mov-sealbroken'),group((.085,-.058,.02)):
        seal_wire([(.0,-.0066,-.0545),(.006,-.010,-.060),(.010,-.013,-.069),(.0165,-.012,-.074)])
        seal_wire([(-.0195,-.010,-.106),(-.022,-.0115,-.098),(-.0205,-.013,-.088),(-.0255,-.012,-.081)])
        seal_wire([(.0,-.0066,-.0545),(-.003,-.010,-.062),(-.009,-.0105,-.080),(-.0150,-.010,-.106)])
        with group((-.0172,-.0095,-.1145),(0,.42,0)):lead(0,0,0)
    with item('mov-trialkey'),group((-.085,-.056,.012)):
        ring(0,0,0,.0135,.0013,steel,front,n=40)
        with group((-.002,-.004,-.012),(0,.12,0)):key(.062,brass,1)
        ring(.0035,-.0055,-.0145,.0062,.0008,steel,(pi/2,.5,.5),n=30)
        # A stamped fibre tag, eyelet and all, on the same split ring.
        with group((.006,-.007,-.012),(0,-.62,0)):
            ring(0,0,-.006,.0032,.0009,brass,front,n=20)
            cyl(0,0,-.0195,.0165,.0022,red,front,.0006,48)
            ring(0,-.0012,-.0195,.0145,.0005,ivory,front,n=48)
            typeface('TRIAL',0,-.0016,-.0205,.0068,ivory)
    # Hinged back: the door shows its slotted face and a card of rules.
    with group((-w/2,-.098,0),(0,0,1.02)):
        box(-w/2,0,0,w,.012,h,mint,.004)
        box(-w/2,-.0075,.05,.2,.002,.25,linen,0)
        cyl(-w+.03,.0,-.04,.011,.026,silver,front,n=24)
    light((0,-.42,.32),2.6,'ffd6a0',.12,(0,0,-.05))


def register():
    """Ruled day sheet on a hanging board; the game prints the entries."""
    box(0,-.008,0,.3,.014,.36,hide,.004)
    box(0,-.017,-.008,.27,.003,.32,linen,0)
    box(0,-.025,.158,.12,.016,.034,steel,.005)
    cyl(0,-.036,.168,.0105,.005,brass,front)
    tube([(.12,-.018,.16),(.137,-.03,.06),(.128,-.028,-.05)],.0011,linen,bezier=True)
    cyl(.128,-.03,-.085,.0038,.075,red,n=6)


def lens_edge(w=.0355,h=.0305,n=44):
    """Outline of one lens: a soft oblong, wider at the brow. Counter-clockwise
    seen from the front (-Y)."""
    pts=[]
    for i in range(n):
        a=i*tau/n;c,q=cos(a),sin(a)
        x=w*(abs(c)**.74)*(1 if c>=0 else -1);z=h*(abs(q)**.78)*(1 if q>=0 else -1)
        pts.append((x*(1+.09*z/h),z-.0016*x/w))
    return pts


def dark_glasses(half=.0415):
    """Big square 1970s sunglasses. Origin between the lenses, wearer's side
    toward +Y, so the arms run back along +Y and the fronts face -Y."""
    wrap=lambda x:2.1*x*x
    for q in (-1,1):
        edge=[(q*half+q*x,wrap(half+x),z) for x,z in lens_edge()]
        tube([(x,y,z) for x,y,z in edge],.0031,tortoise,closed=True,res=5)
        # The lens: rings from the rim to the middle, crowned toward the front.
        rows=[]
        for k in range(6):
            t=1-k/5
            rows.append([(q*half+(x-q*half)*t,wrap(x*t+q*half*(1-t))-.0030*(1-t*t),z*t) for x,y,z in edge])
        for back in (0,1):
            grid=[[(x,y+.0014*back,z) for x,y,z in row] for row in rows]
            if (q>0)==(back==0):grid=[row[::-1] for row in grid]
            skin(grid,blade,True)
        # Hinge block and arm.
        x=half+.0400;y=wrap(x)
        box(q*(x-.001),y+.002,.0140,.0090,.0085,.0100,tortoise,.002,(0,0,q*.2))
        cyl(q*(x+.0005),y-.0032,.0140,.0014,.0012,brass,front,n=12)
        tube(smooth([(q*x,y+.004,.0140),(q*(x+.002),y+.034,.0150),(q*(x+.0005),y+.086,.0140),(q*(x-.004),y+.112,.006),(q*(x-.007),y+.134,-.018)],8),.0026,tortoise,res=4)
        for z in (-.006,):ball(q*(half-.0300),wrap(half-.030)+.0055,z,.0022,.0032,.0062,nosepad,n=16)
    tube([(-.0095,wrap(.0095),.0088),(-.0045,-.0012,.0128),(.0045,-.0012,.0128),(.0095,wrap(.0095),.0088)],.0029,tortoise,bezier=True,res=5)


nosepad = material('Clear rubber','a59a83',.34,coat=.3)


def polariscope():
    """Strain viewer. A lamp box at the back, a fixed polariser, the glass on
    a cradle, and a divided ring at the front whose own sheet has gone. The
    game holds the dark glasses in the empty ring."""
    box(0,.0,.016,.4,.36,.03,iron,.007)
    for sx in (-1,1):
        for sy in (-1,1):cyl(sx*.17,sy*.15,.004,.014,.008,rubber)
        bar((sx*.075,-.17,.052),(sx*.075,.12,.052),.008,silver)
    box(0,.128,.19,.31,.1,.32,teal,.012)
    for i in range(5):box(-.08+i*.04,.128,.351,.018,.07,.004,black,.001)
    cyl(0,.073,.205,.127,.014,black,front,n=72)
    cyl(0,.066,.205,.114,.006,day,front,n=72)
    with item('polarlamp'):light((0,.02,.205),1.1,'bfe6ff',.1)
    # Cradle and the retained spare (its live face is drawn by the game).
    for s in (-1,1):bar((s*.062,-.03,.052),(s*.05,-.03,.112),.006,brass)
    ring(0,-.03,.205,.102,.0075,brass,front,n=72)
    cyl(0,-.027,.205,.099,.012,lens,front,n=72)
    # The ring on its carrier, with a milled edge and its degrees.
    box(0,-.138,.066,.075,.028,.05,iron,.006)
    ring(0,-.138,.205,.134,.013,iron,front,n=80)
    for i in range(90):
        a=i*tau/90;box(.147*sin(a),-.138,.205+.147*cos(a),.0024,.013,.0024,iron,.0004,(0,a,0))
    lathe(0,-.153,.205,[(.14,0),(.137,.004),(.114,.004),(.112,0)],silver,96,front)
    for i in range(72):
        a=i*tau/72
        box(.1295*sin(a),-.1575,.205+.1295*cos(a),.0011,.0008,.012 if i%6==0 else .006,ink,0,(0,a,0))
    box(0,-.156,.358,.02,.006,.018,red,.002)
    knob(.15,-.182,.05,.018)
    plaque('STRAIN   VIEWER',-.03,-.182,.017,.2,.022,ivory,ink)
    # Its flex lies along the bench and climbs to its own outlet.
    cyl(.118,.176,.05,.0085,.014,black,front,.002)
    tube([(.118,.176,.05),(.150,.222,.020),(.085,.302,.0052),(-.095,.352,.0052),(-.245,.420,.0055),(-.296,.468,.030),(-.300,.4925,.110),(-.300,.4965,.2065),(-.300,.4965,.2360)],.0050,rubber,bezier=True,steps=14)
    with group((-.300,.5105,.284)):socket(1,0)
    # Sprung fingers that used to grip the front sheet: one at each side, one
    # from the top and two from below. They and what they grip turn with the ring.
    with item('mov-ring'):
        for a,tip,lean in ((-pi/2,.0815,0),(pi/2,.0815,0),(0,.0155,0),(pi-.886,.0385,0),(pi+.886,.0385,0)):
            with group((0,-.150,.205),(0,a,0)):
                box(0,0,.103,.013,.0022,.028,steel,.0006)
                cyl(0,-.0022,.109,.0042,.0030,brass,front,.0008,20)
                # A leaf spring down to a rubber-tipped hook over the rim.
                q=.092-tip;x=q*lean
                tube([(0,-.0010,.092),(x*.4,-.0052,.092-q*.45),(x*.85,-.0060,tip+.003),(x,-.0052,tip)],.0019,steel,bezier=True,res=4)
                ball(x,-.0046,tip,.0034,.0030,.0046,rubber,n=16)
    with item('mov-held'),group((0,-.150,.205)):
        # Turned about, so the arms come back past the eye.
        with group((0,.0040,0),(0,0,pi)):dark_glasses()


def storm_lantern():
    # A pressed tank with rolled seams, its filler cap and the wick winder.
    lathe(0,0,.002,[(0,0),(.064,0),(.0705,.0015),(.0730,.0050),(.0712,.0090),(.0700,.0120),(.0700,.0380),(.0712,.0405),(.0733,.0435),(.0733,.0475),(.0705,.0505),(.0600,.0550),(.0470,.0600),(.0400,.0665),(.0375,.0740),(.0385,.0790),(.0385,.0830)],red,96)
    with group((.049,-.024,.0590),(0,.36,0)):
        lathe(0,0,-.004,[(.0125,0),(.0125,.0060),(.0118,.0068),(.0118,.0140),(.0108,.0155),(0,.0160)],steel,36)
        for k in range(18):box(.0119*cos(k*tau/18),.0119*sin(k*tau/18),.0065,.0012,.0012,.0060,steel,0,(0,0,k*tau/18))
    lathe(0,0,.0845,[(.0405,0),(.0405,.0025),(.0340,.0045),(.0200,.0095),(.0120,.0170),(.0100,.0170),(.0100,.0120)],brass,60)
    for k in range(14):cyl(.0275*cos(k*tau/14),.0275*sin(k*tau/14),.0912,.0022,.0022,black,n=10)
    bar((-.020,-.018,.0790),(-.058,-.052,.0790),.0014,steel)
    with group((-.0600,-.0538,.0790),(0,0,pi/4)):
        cyl(0,0,0,.0085,.0024,steel,side,.0004,28)
    with item('borosilicate'):
        lathe(0,0,.087,[(r,z) for r,_,z in smooth([(.0340,0,0),(.0440,0,.012),(.0520,0,.034),(.0545,0,.055),(.0510,0,.078),(.0430,0,.097),(.0340,0,.108)],6)],crown,72)
    # A wire round the widest part of the globe, tied to the side tubes.
    ring(0,0,.143,.0562,.0011,steel)
    # The chimney: a rolled skirt, a vented collar and the cap over it.
    lathe(0,0,.193,[(.036,0),(.0425,.002),(.0445,.006),(.0445,.013),(.0425,.0165),(.0330,.0215),(.0285,.0265),(.0265,.032),(.0262,.044),(.0285,.0480),(.0335,.0500),(.0350,.0530),(.0345,.0570),(.0290,.0615),(.0160,.0650),(0,.066)],red,72)
    for k in range(16):
        a=k*tau/16;box(.0264*cos(a),.0264*sin(a),.2305,.0016,.0036,.0085,black,.0004,(0,0,a))
    ring(0,0,.262,.0075,.0014,steel,front)
    # Side tubes, seated in sockets on the tank and under the chimney.
    for s in (-1,1):
        tube(smooth([(s*.0640,0,.050),(s*.0700,0,.080),(s*.0725,0,.125),(s*.0700,0,.170),(s*.0580,0,.200),(s*.0400,0,.2125)],6),.0052,red)
        cyl(s*.0640,0,.0545,.0085,.012,red,(0,s*.18,0),.0015,28)
        bar((s*.0560,0,.143),(s*.0720,0,.143),.0011,steel)
        cyl(s*.0735,0,.183,.0058,.0050,steel,side,.0006,20)
    # The bail has dropped and lies against the back of the globe.
    tube([(-.0755,0,.183),(-.086,.014,.162),(-.064,.052,.124),(0,.070,.108),(.064,.052,.124),(.086,.014,.162),(.0755,0,.183)],.0026,steel,bezier=True)
    lathe(0,0,.0985,[(0,0),(.007,.004),(.0085,.013),(.004,.032),(0,.042)],flame,20)


def rounded(w,d,h,r,m,n=7):
    """A block with one true radius on every edge and corner."""
    turn=[(1-sin(i*pi/2/n),1-cos(i*pi/2/n)) for i in range(n+1)]
    ring_=lambda q,z:rrect(w-2*q*r,d-2*q*r,max(r*(1-q),.0004),n,z)
    loft([ring_(q,-h/2+r*u) for q,u in turn]+[ring_(q,h/2-r*u) for q,u in reversed(turn)],m)


def suitcase(w=.6,d=.4,h=.2,m=canvas_,label=None):
    """A fibre suitcase lying flat, handle toward -Y. Origin on its base."""
    seam=h*.6
    box(0,0,seam/2,w,d,seam-.003,m,.016)
    box(0,0,(h+seam)/2,w,d,h-seam-.003,m,.016)
    box(0,0,seam,w-.008,d-.008,.008,ebony,.002)
    for z in (seam-.007,seam+.007):
        for s in (-1,1):
            box(0,s*(d/2+.0008),z,w-.03,.0024,.008,aged,.0008)
            box(s*(w/2+.0008),0,z,.0024,d-.03,.008,aged,.0008)
    # Riveted corner caps.
    for sx in (-1,1):
        for sy in (-1,1):
            for z in (.022,h-.022):
                with group((sx*(w/2-.021),sy*(d/2-.021),z)):
                    rounded(.047,.047,.047,.015,hide)
                    cyl(sx*.004,sy*.0238,0,.0032,.0016,brass,front,n=14)
    # Two hinged clasps, a lock, and a stitched handle in its loops.
    for s in (-1,1):
        x=s*w*.32
        box(x,-d/2-.002,seam-.016,.034,.004,.030,brass,.0014)
        box(x,-d/2-.002,seam+.016,.034,.004,.024,brass,.0014)
        box(x,-d/2-.0062,seam+.002,.020,.0052,.034,brass,.0018)
        cyl(x,-d/2-.009,seam-.010,.0052,.003,steel,front,n=20)
        box(s*.070,-d/2-.003,seam-.030,.020,.006,.018,aged,.002)
        ring(s*.070,-d/2-.010,seam-.030,.0085,.0021,aged,side,n=24)
    tube([(-.070,-d/2-.014,seam-.034),(-.062,-d/2-.036,seam-.038),(0,-d/2-.044,seam-.040),(.062,-d/2-.036,seam-.038),(.070,-d/2-.014,seam-.034)],.0088,hide,bezier=True,res=5)
    if label:
        box(w*.17,-d/2-.0012,seam*.42,.10,.0016,.052,linen,.0004)
        typeface(label,w*.17,-d/2-.0022,seam*.42,.016,ink)
        # Tied to the handle's loop through an eyelet.
        ring(w*.17-.040,-d/2-.0024,seam*.42+.016,.0036,.0010,brass,front,n=20)
        tube([(w*.17-.040,-d/2-.0030,seam*.42+.016),(w*.17-.036,-d/2-.0065,seam*.42+.030),(.074,-d/2-.0075,seam-.034),(.070,-d/2-.010,seam-.024)],.0011,linen,bezier=True,res=6)
