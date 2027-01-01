"""Families of drills: helpers so each drill only says what is special about it."""
from lib import *
PROPS=json.load(open(W+'/props.json'))['things']
def T_top(k):return PROPS[k]['top']+.010
def P(b,x=0,z=0,yaw=0,**k):
    """a pose moved to x,z and turned"""
    d={**b,**k};r=ry(yaw)
    for f in('fL','fR','hip'):v=np.array(d[f],float);w=r@[v[0],0,v[2]];d[f]=(w[0]+x,v[1],w[2]+z)
    for a in('yaw','tL','tR'):d[a]=d[a]+yaw
    return d
def S(t0,t1,sec=None,az=-60,say=None,tag=None,**k):return Shot(t0,t1,say=say,tag=tag,az=az,sec=sec,**k)
SLOW='Slow motion';FULL='Full speed';SETUP='Set up'
def at(kind,x,y,z,deg=0):return Thing(kind,2).at((x,y,z),q=yq(deg))
# ---------- helpers (the other person) ----------
def feeder(kind,rel,end,hand='R',seed=3,sh='ball'):
    """someone who rolls, tosses or lobs a ball at `rel`, then stands. Faces +z"""
    if kind=='roll':ks=[K(0,STAND,hR=(-.18,.80,.20),sR=sh,sL='relax'),K(max(.05,rel-.36),STAND,hip=(0,.62,.10),pitch=22,bend=26,fL=(.10,0,.34),fR=(-.14,0,-.22),hR=(-.27,.62,-.16),oR=((-.1,-1,-.3),(0,-.2,1)),sR=sh,sL='relax'),K(rel,STAND,hL=(.25,.66,.30),hip=(0,.45,.10),pitch=46,bend=36,fL=(.10,0,.34),fR=(-.14,0,-.22),pR=34,hR=(-.14,.19,.42),oR=((0,-.3,1),(0,1,.3)),sR=sh,sL='relax'),K(rel+.14,STAND,hL=(.27,.50,.34),hip=(0,.52,.16),pitch=30,bend=30,fL=(.10,0,.34),fR=(-.14,0,-.22),pR=34,hR=(-.12,.42,.56),oR=((0,.2,1),(0,1,-.2)),sR='open',sL='relax'),K(rel+.9,STAND,hL=(.24,.92,.24),fL=(.10,0,.30),fR=(-.14,0,.14),hip=(0,.78,.2),hR=(-.18,.85,.22),sR='relax',sL='relax')]
    else:
        hi=kind=='high';lo=kind=='bounce';up=dict(roll=0).get(kind,0)
        ks=[K(0,STAND,hR=(-.18,.82,.22),sR=sh,sL='relax'),K(max(.05,rel-.34),STAND,hip=(0,.72 if hi else .74,.0),bend=12,fL=(.10,0,.24),fR=(-.14,0,-.14),hR=(-.27,.62 if hi else .70,-.16),oR=((-.1,-1,-.3),(0,-.2,1)),sR=sh,sL='relax'),
         K(rel,STAND,hip=(0,.78,.08),bend=2 if hi else 8,fL=(.10,0,.24),fR=(-.14,0,-.14),pR=16,hR=(-.13,1.22 if hi else .80 if lo else .90,.38),oR=((0,.4 if hi else -.1,1),(0,1,-.2 if hi else .2)),sR=sh,sL='relax'),
         K(rel+.13,STAND,hip=(0,.79,.08),bend=0 if hi else 6,fL=(.10,0,.24),fR=(-.14,0,-.14),pR=16,hR=(-.12,1.50 if hi else 1.10,.34),oR=((0,1,.3),(0,.3,1)),sR='open',sL='relax'),K(rel+.8,STAND,fL=(.10,0,.22),fR=(-.14,0,.0),hip=(0,.79,.1),hR=(-.18,.85,.22),sR='relax',sL='relax')]
    if ks[-1][0]<end:ks.append(K(end,ks[-1][1]))
    return keys(*ks,seed=seed)
def catcher_of(c,end,h=1.10,x=.06,seed=3,look=None,base=None,mid=None):
    """someone who catches at chest height at c. Faces +z"""
    b=base or CATCH;ks=[K(0,b,look=(0,.02,1),hL=(.10,1.0,.30)),K(max(.1,c-.45),b),K(c,b,hL=(x,h,.44)),K(c+.12,b,hL=(x-.01,h-.03,.34),hR=(x-.08,h-.03,.36),sL='g_mid'),K(max(c+.7,end),b,hL=(.05,1.02,.28),hR=(-.02,1.02,.30),sL='g_mid')];return keys(*ks,off=GO,seed=seed,look=look)
def face(a,z,x=0):return a.move(x=x,z=z,deg=180)
MAN=lambda a,**k:dict(a=a,**{'hand':'glove',**k})
PT=dict(no=12,skin=2)
def path(a,s='R',off=None):return a.hand(s,FBALL[s] if off is None else off)
def arc_(a,t0,t1,s='R',**k):return dict(p=path(a,s),t=(t0,t1),**k)
# ---------- throwing ----------
def catchplay(ks,rel,say,z=6.4,fl=.42,lead=.62,end=.6,ramp=(.28,.32),turn=0,lean=0,set='field',floor=None,skin=0,h=1.12,az=(-64,-80),grip='ball',split=None,secs=(5,6),speed=1.,act=None,start=0,after=.9,hands='LR',things=(),man={},pt={},tags=(SETUP,SLOW,FULL),who2=True,kind='ball',catch=0,**kw):
    """a throw to a partner. say: words for the set-up, the throw, and full speed"""
    a=act or throw(keys(*ks,off=GO),rel,lead,end,turn,hands,speed,lean,ramp,grip=grip);c=rel+fl;T=min(a.T,rel+after+.3);B=Thing(kind,a.n);p=face(catcher_of(c,a.T,h),z);B.held(c,a.T,p,'L',pocket=True);B.held(catch,rel-.012,a).fly(rel-.012,c,rps=14,spin=(-1,0,0));sp=split or max(.3,rel-.62)
    return {**dict(men=[MAN(a,skin=skin,**man),MAN(p,**{**PT,**pt})],things=[B,*things],set=set,floor=floor,shots=[S(start,sp,secs[0],az[0],say[0],tags[0],who=[0]),S(sp,min(a.T,rel+.62),secs[1],az[1],say[1],tags[1],who=[0],trail=arc_(a,rel-.26,rel+.22)),S(start,T,None,-24,say[2],tags[2],el=9,balls=True),S(start,T,None,-158,say[2],tags[2],el=10,balls=True)]),**kw}
def wallthrow(ks,rel,say,z=4.6,fl=.34,h=1.15,kind='ball',set='field',back=True,wall='wall',spots=(),skin=0,man={},az=(-64,-80),secs=(5,6),lead=.62,end=.6,ramp=(.28,.32),turn=0,lean=0,split=None,act=None,after=.95,grip='ball',tags=(SETUP,SLOW,FULL),x=0,hands='LR',speed=1.,start=0,hand='none',dirn_=1,things=(),el=8,**kw):
    """a throw into a wall, and the ball comes back"""
    a=act or throw(keys(*ks,off=GO if hand=='glove' else None),rel,lead,end,turn,hands,speed,lean,ramp,grip=grip);c=rel+fl;B=Thing(kind,a.n);r=.037;hit=(x,h,(z-r)*dirn_);B.held(0,rel-.012,a).fly(rel-.012,c,hit,rps=10,spin=(-1,0,0));d=min(.62,a.T-c-.05)
    if kind=='sock':   # a sock has no bounce: it drops by the wall and flops over
        d=.5;B.fly(c,c+d,(x,r,dirn_*(z-.42)),spin=(1,0,0),rps=1.5).roll(c+d,min(c+d+.35,a.T-.02),(x,r,dirn_*(z-.60)),ease=2).rest(min(c+d+.35,a.T-.02))
    else:B.fly(c,c+d,(x*.6,r,dirn_*(z-2.2)),spin=(1,0,0),rps=6)
    if kind!='sock' and a.T>c+d+.1:B.roll(c+d,a.T,(x*.4,r,dirn_*(z-3.0)),ease=1.6)
    sp=split or max(.3,rel-.62);T=min(a.T,rel+after+.2)
    return {**dict(men=[dict(a=a,skin=skin,hand=hand,**man)],things=[B,*([at(wall,0,0,z*dirn_,180 if dirn_>0 else 0)] if wall else []),*spots,*things],set=set,shots=[S(start,sp,secs[0],az[0],say[0],tags[0]),S(sp,min(a.T,rel+.62),secs[1],az[1],say[1],tags[1],trail=arc_(a,rel-.26,rel+.22)),S(start,T,None,-128 if dirn_>0 else -62,say[2],tags[2],el=el,balls=True),S(start,T,None,-150 if dirn_>0 else -36,say[2],tags[2],el=el+2,balls=True)]),**kw}
# ---------- fielding ----------
FD=(0,-.62,1)
GDN.update(oL=((.0,-.62,1),(0,.85,.55)),hL=(.05,.085,.40),hR=(-.05,.20,.43),oR=((.2,.0,1),(.35,-.9,-.1)))
UPB=P(GDN,hip=(0,.64,-.05),pitch=20,bend=22,hL=(.06,.80,.25),hR=(-.02,.83,.26),oL=((-.45,.6,.5),(-.6,.0,-.7)),oR=((.6,.5,.4),(.4,-.2,-.8)),sL='g_mid',sR='ball',look=(0,-.35,1))
FOREH=P(GDN,hip=(.05,.50,-.05),yaw=14,fL=(.34,0,.30),fR=(-.30,0,-.16),tL=14,tR=-30,hL=(.30,.10,.40),oL=((.1,-.6,1),(-.1,.85,.55)),hR=(-.16,.42,.20),oR=None,sR='relax',eR=(-.7,-.5,-.8),pR=16)
BACKH=P(GDN,hip=(-.08,.50,-.02),yaw=-34,fL=(-.12,0,.34),fR=(-.28,0,-.20),tL=-30,tR=-62,pL=0,pR=14,hL=('w',-.42,.10,.44),oL=(('w',-.25,-.75,.75),('w',.25,.55,.85)),eL=(.9,.6,.2),hR=(-.22,.44,.05),oR=None,sR='relax',eR=(-.7,-.5,-.8),kL=(.1,0,1))
def rolled(n,p,rel,c,land,hop=.05,kind='ball',ease=1.12,first=.55):
    """a ball rolled by p, skipping along the ground to `land` at c"""
    B=Thing(kind,n);B.held(0,rel,p,'R');q=B.p[int(rel*FPS)];l=np.array(land,float);d=l-q;d[1]=0;u=d/np.linalg.norm(d);g=q+u*first;g[1]=.037;B.fly(rel,rel+.13,g,spin=np.cross([0,1,0],u),rps=2);B.roll(rel+.13,c,l,hop=hop,ease=ease);return B
def tossed(n,p,rel,c,land,kind='ball',bounce_=None,rps=2):
    B=Thing(kind,n);B.held(0,rel,p,'R')
    if bounce_ is None:B.fly(rel,c,land,rps=rps)
    else:tb,pb=bounce_;B.fly(rel,tb,pb,rps=rps);B.fly(tb,c,land,rps=rps)
    return B
def glove_at(ks,c,off=GO,pocket=None,s='L'):
    """where the glove will be at c, before the ball is known"""
    a=keys(*ks,off=off,look=np.repeat([[0,.05,2.]],2,0));return a.hand(s,POCKET if pocket is None else pocket)[min(a.n-1,int(round(c*FPS)))]
def onetoss(ks,c,rel,z,kind='roll',x=0,ball='ball',hop=.05,ease=1.12,bounce_=None,end=None,after='L',pocket=None,off=GO,seed=0,px=0,lift=(0,.0,.0),shape=None,release=None,rps=2,bat=None):
    """a helper at z rolls or tosses; the player (keys ks) gets it at c. Returns player, helper, ball"""
    T=max(k[0] for k in ks);n=int(round(T*FPS))+1;p=face(feeder(kind,rel,T,sh='pinch' if ball in('sock',) else 'ball'),z,px);pk=(POCKET if after=='L' else FBALL['R']) if pocket is None else pocket
    l=glove_at(ks,c,off,pk,after)+np.array(lift);l[1]=max(l[1],.037)
    B=rolled(n,p,rel,c,l,hop,ball,ease) if kind=='roll' else tossed(n,p,rel,c,l,ball,bounce_,rps);a=keys(*ks,off=off,look=B.p.copy(),seed=seed,bat=bat);B.held(c,T,a,after,off=pk);return a,p,B
def fieldthrow(c,ks,back,rel,stride=.60,**k):
    """after the catch: right foot, left foot, throw"""
    x,z=back;return ks+[K(c+.12,P(ks[-1][1],sL='g_mid',hR=tuple(np.array(ks[-1][1]['hL'][-3:])+[-.03,.05,.02]) if ks[-1][1]['hL'][0]!='w' else ks[-1][1]['hR']))]+stepthrow(rel-.62,rel,stride,(x,z),**k)
# ---------- exercise ----------
def reps(base,poses,times,n=3,start=.8,rest=None):
    """goes through poses (list of dicts over base) with times to reach each, n times"""
    r={**base,**(rest or poses[-1])};ks=[K(0,r),K(start,r)] if rest is None else [K(0,r),K(start,r)];t=start
    for i in range(n):
        for p,d in zip(poses,times):t+=d;ks.append(K(t,{**base,**p}))
    ks.append(K(t+.4,ks[-1][1]));return ks
def ex(a,shots,**k):return {**dict(men=[dict(a=a,hat='none',**k.pop('man',{}))],set='room',shots=shots),**k}
