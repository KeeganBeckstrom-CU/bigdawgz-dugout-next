"""Poses every player who isn't pitching: where the feet, hands, hips and eyes go, solved into bone turns.
Facing +z, left is +x, meters. `python3 poses.py sheet out.png` draws them all."""
import sys,numpy as np
from body import *
from scipy.interpolate import PchipInterpolator as PC
nrm=lambda v:np.asarray(v,float)/max(np.linalg.norm(v),1e-9)
eul=lambda y,p,r:R.from_euler('YXZ',[y,p,r],degrees=True).as_matrix()
def frame(x,z):
    x=nrm(x);z=nrm(np.asarray(z)-x*(np.asarray(z)@x));return np.stack([x,np.cross(z,x),z],1)
def limb(M,P,a,b,c,tgt,pole,base,extra=None):
    """Two bones from joint a through b to c so that c lands on tgt, bending toward pole."""
    A,B,C=BHm[BI(a)],BHm[BI(b)],BHm[BI(c)];s=P;l1=np.linalg.norm(B-A);l2=np.linalg.norm(C-B)
    d=np.asarray(tgt,float)-s;D=np.clip(np.linalg.norm(d),abs(l1-l2)+.02,(l1+l2)*.995);d=nrm(d);k=(l1*l1-l2*l2+D*D)/(2*D);h=np.sqrt(max(l1*l1-k*k,1e-6))
    v=np.asarray(pole,float);v=nrm(v-d*(v@d));e=s+d*k+v*h;w=s+d*D
    bp=B-(A+C)/2;bd=nrm(C-A);bp=nrm(bp-bd*(bp@bd))
    M[BI(a)]=frame(e-s,v)@frame(B-A,bp).T;M[BI(b)]=frame(w-e,v)@frame(C-B,bp).T
D0=dict(hip=(0,.93,0),yaw=0,pitch=0,roll=0,bend=0,twist=0,side=0,fL=(.13,.076,0),fR=(-.13,.076,0),tL=8,tR=-8,pL=0,pR=0,hL=(.34,.92,.10),hR=(-.34,.92,.10),eL=(.6,-.3,-.7),eR=(-.6,-.3,-.7),kL=(.15,0,1),kR=(-.15,0,1),look=(0,-.05,1),wL=(0,0,0),wR=(0,0,0))
def spec(**k):d={a:np.asarray(b,float) for a,b in D0.items()};d.update({a:np.asarray(b,float) for a,b in k.items()});return d
def solve(s):
    """hands and feet are given in the player's own space, before nothing else moves"""
    M=[np.eye(3)]*24;H=eul(s['yaw'],s['pitch'],s['roll']);M[0]=H
    for i,k in((1,.3),(2,.65),(3,1.)):M[i]=H@eul(s['twist']*k,s['bend']*k,s['side']*k)
    M[BI('clavL')]=M[BI('clavR')]=M[3];f=nrm(s['look']);r=nrm(np.cross([0,1,0],f));hd=np.stack([r,np.cross(f,r),f],1);M[5]=hd
    q=R.from_matrix([M[3],hd]);d=(q[0].inv()*q[1]).as_rotvec();M[4]=(q[0]*R.from_rotvec(d*.5)).as_matrix()
    root=s['hip'];P=fk(np.array(M),root)
    for L in 'LR':
        sg=1 if L=='L' else -1
        limb(M,P[BI('thigh'+L)],'thigh'+L,'shin'+L,'foot'+L,s['f'+L],s['k'+L],H)
        F=eul(s['t'+L],s['p'+L],0);b=eul(sg*5,0,0);M[BI('foot'+L)]=F@b.T;M[BI('toe'+L)]=F@b.T
        sh=P[BI('uarm'+L)];t=s['h'+L];g=sh+nrm(t-sh)*.10
        to=nrm(np.asarray(t)-sh);reach=np.linalg.norm(t-sh)
        limb(M,sh,'uarm'+L,'farm'+L,'hand'+L,t,s['e'+L],M[3])
        w=eul(*s['w'+L]);fa=M[BI('farm'+L)];M[BI('twist'+L)]=fa;M[BI('hand'+L)]=fa@w
    return R.from_matrix(np.array(M)).as_quat(),np.array(root)
def clip(keys,fps=30):
    """keys: [(seconds, spec)], eased through"""
    T=[k[0] for k in keys];n=int(round(T[-1]*fps))+1;t=np.arange(n)/fps;o={a:PC(T,np.array([np.atleast_1d(k[1][a]) for k in keys]),axis=0)(np.minimum(t,T[-1])) for a in D0}
    return [solve({a:(o[a][i] if len(o[a][i])>1 else o[a][i][0]) for a in o}) for i in range(n)]
# ---------- the third-base coach ----------
C0=dict(hip=(0,.92,0),bend=8,fL=(.20,.076,.02),fR=(-.20,.076,.02),tL=14,tR=-14,kL=(.3,0,1),kR=(-.3,0,1))
rest=dict(hL=(.27,1.0,.20),hR=(-.27,1.0,.20))
S={}
def st(n,**k):S[n]=[solve(spec(**k))]
co=lambda n,**k:st(n,**{**C0,**rest,**k})
co('c_idle');co('c_idle2',hip=(.05,.925,0),hL=(.30,1.0,.18),hR=(-.24,1.0,.20),look=(.06,-.05,1));co('c_cap',hR=(-.10,1.69,.27),eR=(-1,-.35,.1));co('c_nose',hR=(-.07,1.51,.30),eR=(-1,-.5,.1));co('c_ear',hR=(-.21,1.60,.13),eR=(-1,-.2,.0));co('c_chest',hR=(-.02,1.24,.27),eR=(-1,-.4,0))
co('c_belt',hR=(-.07,1.03,.24),eR=(-1,.1,-.4),hL=(.33,.98,.12));co('c_arm1',hL=(.20,1.20,.46),eL=(.7,-.7,-.1),hR=(.10,1.24,.47),eR=(-1,-.4,.2));co('c_arm2',hL=(.20,1.20,.46),eL=(.7,-.7,-.1),hR=(.13,1.30,.20),eR=(-1,-.5,.4))
co('c_leg',hR=(-.18,.72,.20),bend=20,eR=(-1,.2,-.4));co('c_clap1',hL=(.17,1.26,.34),hR=(-.17,1.26,.34),eL=(1,-.5,0),eR=(-1,-.5,0));co('c_clap2',hL=(.05,1.28,.36),hR=(-.05,1.28,.36),eL=(1,-.5,0),eR=(-1,-.5,0))
# ---------- pitcher from the stretch: side-on, glove shoulder to the plate ----------
ST=dict(hip=(0,.90,.12),yaw=-90,fL=(.03,.076,.36),fR=(.0,.076,-.10),tL=-70,tR=-90,kL=(-1,0,.2),kR=(-1,0,-.1),bend=4,hL=(-.27,1.12,.20),hR=(-.25,1.15,.04),eL=(-.2,-1,.6),eR=(-.2,-1,-.6))
st('p_set',look=(-.25,-.03,1),**ST);st('p_sign',look=(0,-.10,1),**{**ST,'bend':22,'hR':(-.06,.95,-.22),'eR':(.2,-.2,-1),'hL':(-.38,.95,.30)})
st('p_off',**{**ST,'fR':(.42,.076,-.12),'hip':(.18,.90,.10),'hL':(-.22,1.05,.36),'hR':(-.02,1.02,-.28),'eR':(.3,-.2,-1),'look':(.9,-.03,.4)})
# ---------- infielders ----------
st('f_ready',hip=(0,.72,-.10),pitch=22,bend=22,fL=(.38,.076,0),fR=(-.38,.076,0),tL=18,tR=-18,kL=(.35,0,1),kR=(-.35,0,1),hL=(.22,.62,.42),hR=(-.20,.62,.40),look=(0,-.05,1))
st('f_hold',hip=(0,.80,0),pitch=10,bend=14,fL=(.32,.076,.12),fR=(-.32,.076,-.10),tL=10,tR=-30,kL=(.2,0,1),kR=(-.3,0,1),hL=(.14,1.16,.56),hR=(-.18,1.02,.34),eL=(.7,-.8,0),look=(0,0,1))
st('f_catch',hip=(0,.80,.06),pitch=6,bend=8,fL=(.30,.076,.30),fR=(-.28,.076,-.18),tL=10,tR=-40,kL=(.1,0,1),kR=(-.3,0,1),hL=(.10,1.28,.60),hR=(-.02,1.20,.52),eL=(.7,-.8,0),look=(0,0,1))
def tagk(**k):return spec(**{**dict(hip=(0,.62,0),pitch=26,bend=24,fL=(.42,.076,.10),fR=(-.42,.076,-.05),tL=20,tR=-25,kL=(.4,0,1),kR=(-.4,0,1),hR=(-.28,.70,.30),look=(.1,-.6,.8)),**k})
ct=spec(hip=(0,.80,.06),pitch=6,bend=8,fL=(.36,.076,.16),fR=(-.36,.076,-.10),tL=10,tR=-40,kL=(.1,0,1),kR=(-.3,0,1),hL=(.10,1.28,.60),hR=(-.02,1.20,.52),eL=(.7,-.8,0),look=(0,0,1))
S['f_tag']=clip([(0,ct),(.13,tagk(hL=(.16,.62,.56),hip=(0,.70,.02))),(.26,tagk(hL=(.10,.24,.52),eL=(1,.1,-.2))),(.6,tagk(hL=(.10,.22,.50),eL=(1,.1,-.2))),(.9,tagk(hL=(.16,.75,.55),hip=(0,.78,.02),pitch=12,bend=10))])
st('f_ready2',hip=(.05,.74,-.08),pitch=18,bend=20,fL=(.38,.076,0),fR=(-.38,.076,0),tL=18,tR=-18,kL=(.35,0,1),kR=(-.35,0,1),hL=(.25,.70,.42),hR=(-.17,.72,.42),look=(0,-.02,1))
st('f_stand',hip=(0,.92,0),bend=4,fL=(.17,.076,0),fR=(-.17,.076,0),tL=12,tR=-14,hL=(.20,1.02,.30),hR=(-.26,.98,.18))
# ---------- catcher ----------
CR=dict(hip=(0,.36,-.16),pitch=8,bend=16,fL=(.27,.10,.10),fR=(-.27,.10,.06),tL=32,tR=-32,pL=12,pR=12,kL=(.75,.2,1),kR=(-.75,.2,1),hL=(.06,.62,.52),eL=(1,-.3,0),hR=(-.20,.40,-.02),eR=(-1,0,-.6),look=(0,.02,1))
st('k_crouch',**CR);st('k_ready',**{**CR,'hip':(0,.52,-.16),'pitch':24,'bend':20,'hR':(-.02,.60,.42),'eR':(-1,-.2,0)})
st('k_block',hip=(0,.40,-.12),pitch=22,bend=34,fL=(.34,.08,-.42),fR=(-.34,.08,-.42),tL=10,tR=-10,pL=70,pR=70,kL=(.4,-.4,1),kR=(-.4,-.4,1),hL=(.05,.20,.34),hR=(-.08,.22,.28),eL=(1,.2,-.2),eR=(-1,.2,-.2),look=(0,-.6,.8))
st('k_scoop',hip=(0,.60,-.10),pitch=48,bend=28,fL=(.26,.076,.24),fR=(-.26,.076,-.12),tL=5,tR=-25,hL=(.10,.24,.52),hR=(-.02,.20,.50),eL=(1,.2,-.2),eR=(-1,.2,-.2),look=(0,-.7,.7))
st('k_tag',hip=(0,.56,0),pitch=22,bend=26,fL=(.44,.076,.05),fR=(-.44,.076,.0),tL=25,tR=-25,kL=(.5,0,1),kR=(-.5,0,1),hL=(.08,.26,.52),hR=(-.02,.28,.48),eL=(1,.2,-.2),eR=(-1,.2,-.2),look=(0,-.5,.85))
# ---------- the runner: feet first into the bag, and hands first back to it ----------
S['r_slide']=clip([(0,spec(hip=(0,.80,0),pitch=4,bend=8,fL=(.12,.35,-.45),fR=(-.12,.20,.40),pL=50,pR=-15,hL=(.25,1.05,.35),hR=(-.30,1.0,-.15))),
 (.14,spec(hip=(0,.42,0),pitch=-26,bend=2,fL=(.02,.22,.35),fR=(-.12,.34,.75),pL=30,pR=-40,kL=(.9,.3,.4),kR=(0,1,.2),hL=(.45,.75,.10),hR=(-.45,.75,-.10),eL=(.5,-.6,-.6),eR=(-.5,-.6,-.6),look=(0,-.2,1))),
 (.30,spec(hip=(0,.17,0),pitch=-52,bend=16,fL=(-.12,.10,.34),fR=(-.10,.22,.86),pL=60,pR=-52,kL=(1,.15,.5),kR=(0,1,.2),hL=(.52,.62,.02),hR=(-.50,.66,-.02),eL=(.4,-.7,-.6),eR=(-.4,-.7,-.6),look=(0,-.12,1))),
 (.60,spec(hip=(0,.16,0),pitch=-50,bend=20,fL=(-.12,.10,.34),fR=(-.08,.12,.88),pL=60,pR=-60,kL=(1,.15,.5),kR=(0,1,.2),hL=(.50,.58,.05),hR=(-.50,.60,.02),eL=(.4,-.7,-.6),eR=(-.4,-.7,-.6),look=(0,-.10,1)))])
S['r_dive']=clip([(0,spec(hip=(0,.72,0),pitch=30,bend=20,fL=(.30,.076,0),fR=(-.30,.076,0),hL=(.25,.7,.5),hR=(-.25,.7,.5))),
 (.16,spec(hip=(0,.52,.2),pitch=62,bend=8,fL=(.16,.20,-.62),fR=(-.16,.25,-.55),pL=60,pR=60,hL=(.2,.55,.95),hR=(-.2,.55,.98),eL=(1,.3,0),eR=(-1,.3,0),look=(0,-.1,1))),
 (.34,spec(hip=(0,.18,.2),pitch=84,bend=-8,fL=(.14,.12,-.68),fR=(-.16,.16,-.66),pL=80,pR=80,hL=(.20,.12,1.10),hR=(-.18,.14,1.18),eL=(1,.2,0),eR=(-1,.2,0),kL=(.2,-1,0),kR=(-.2,-1,0),look=(0,.05,1))),
 (.6,spec(hip=(0,.17,.2),pitch=84,bend=-8,fL=(.14,.10,-.68),fR=(-.16,.10,-.68),pL=80,pR=80,hL=(.20,.10,1.10),hR=(-.18,.12,1.18),eL=(1,.2,0),eR=(-1,.2,0),kL=(.2,-1,0),kR=(-.2,-1,0),look=(0,.05,1)))])
if __name__=='__main__' and 'sheet' in sys.argv:
    from PIL import Image;I=[]
    for n,c in S.items():
        for i in sorted({0,len(c)//3,2*len(c)//3,len(c)-1} if len(c)>1 else {0}):
            q,r=c[i]
            for e in((1.6,1.3,3.4),(-3.6,1.2,.6)):I.append(shot(q,r,'batter' if n[0]=='r' else 'pitcher',eye=e,at=(0,.85,.1),w=150,h=230,tall=2.1))
    sheet(I,20,sys.argv[-1]);print([ (n,len(c)) for n,c in S.items()])
