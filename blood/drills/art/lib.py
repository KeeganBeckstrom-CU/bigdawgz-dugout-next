"""Moves many drills share: the pitch, throws from any stance, swings, fielding, catching, tossing. A right-hander throws and hits toward +z."""
from clip import *
from scipy.ndimage import gaussian_filter1d as gf
GO={'L':POCKET,'R':PALM['R']};MO_={'L':MPOCKET,'R':PALM['R']};X=NAMES.index
def shapes(n,L,R_):
    """L, R_: [(seconds, shape)] ; each change takes a tenth of a second"""
    out=[]
    for ks in(L,R_):
        a=np.zeros(n);b=np.zeros(n);m=np.zeros(n);a[:]=b[:]=X(ks[0][1])
        for i in range(1,len(ks)):
            f=int(round(ks[i][0]*FPS));w=ks[i][2] if len(ks[i])>2 else .1;f0=max(0,f-int(w*FPS)-0)
            if f0>=n:break
            a[f0:]=X(ks[i-1][1]);b[f0:]=X(ks[i][1]);m[f0:]=np.clip((np.arange(f0,n)-f0)/max(1,f-f0),0,1)
        out+=[a,b,m]
    return np.stack(out,1)
def legdown(b):
    """the recorded pitcher kicks his lift leg out straight. Here the foot hangs under the knee, then goes down and out, low to the ground"""
    P,M=b.fk();n=b.n;t=np.arange(n)/FPS;L=BI('footL');t0,t1=.56,1.60;i0,i1=int(t0*FPS),int(t1*FPS)
    A=pch([t0,.70,.82,.93,1.05,1.17,1.28,1.40,1.50,t1],np.array([P[i0,L],(.04,.32,.14),(-.24,.45,.21),(-.34,.54,.27),(-.35,.53,.33),(-.33,.42,.45),(-.28,.28,.62),(-.19,.17,.81),(-.10,.115,.94),P[i1,L]]),t)
    w=ss(np.clip((t-t0)/.10,0,1))*ss(np.clip((t1-t)/.05,0,1));A=P[:,L]*(1-w[:,None])+gf(A,3,axis=0)*w[:,None];Q=b.Q.copy();F0,F1=M[int(.34*FPS)],M[int(1.62*FPS)]
    for i in range(i0,i1):
        m=[x.copy() for x in M[i]];p=P[i,BI('thighL')];u=ss((t[i]-1.02)/.5);pole=np.array([-.55,.75,.35])*(1-u)+np.array([-.45,.35,.6])*u;po=P[i,BI('shinL')]-(p+P[i,L])/2;pole=nrm(pole)*w[i]+nrm(po)*(1-w[i]);limb(m,p,'thighL','shinL','footL',A[i],pole,m[0])
        v=ss((t[i]-.95)/.6);hang=R.from_euler('x',22*np.sin(np.pi*np.clip((t[i]-.6)/1.0,0,1)),degrees=True).as_matrix()
        for b_ in('footL','toeL'):k=BI(b_);g=slerp(F0[k],F1[k],v)@hang;m[k]=slerp(M[i,k],g,w[i])
        for b_ in('thighL','shinL','footL','toeL'):Q[i,BI(b_)]=R.from_matrix(m[BI(b_)]).as_quat()
    return depop(Act(Q,b.root,b.shape,b.bat,b.off))
def _pitch(late=False):
    b=moc('124_01',236,520).move(deg=18);P,_=b.fk();p=P[FPS:int(1.42*FPS),BI('footR')].mean(0);b.root=b.root-[p[0],0,p[2]];b._P=None;b.off=GO;b=legdown(b);return gloved(latebreak(b),.93,1.25) if late else gloved(b)
def gloved(a,t0=.80,t1=1.10):
    """the recorded pitcher had no glove on. Until his hands break, the glove stands up in front of his chest with the throwing hand inside it"""
    P,M=a.fk();n=a.n;C=M[:,3];t=np.arange(n)/FPS;w=1-ss((t-t0)/(t1-t0));at_=lambda v:P[:,3]+np.einsum('nij,j->ni',C,np.array(v,float));tn=lambda s,f,p:np.einsum('nij,jk->nik',C,hori(s,f,p));pl=lambda s,v:np.einsum('nij,j->ni',C,np.array(v))*w[:,None]+((P[:,BI('farm'+s)]-(P[:,BI('uarm'+s)]+P[:,BI('hand'+s)])/2)*8+np.array([0,-.12,0]))*(1-w[:,None])
    o=refit(a,off={'L':GO['L'],'R':FBALL['R']},hL=(at_((.0,.11,.27)),tn('L',(-.30,.93,.20),(-.75,-.10,-.65)),w),hR=(at_((-.01,.10,.255)),tn('R',(.45,.62,.64),(.80,-.10,.59)),w),poleL=pl('L',[.8,-.75,-.1]),poleR=pl('R',[-.8,-.75,-.1]));o.off=a.off;return o
PREL=1.735
def layback(a,rel=PREL,more=40,at_=.060,rise=.15,fall=.055):
    """motion capture smooths away the moment the forearm lays back as the chest turns to the target. This turns the throwing forearm back around the upper arm just before release, and is gone again by release"""
    P,M=a.fk();n=a.n;t=np.arange(n)/FPS-(rel-at_);w=np.where(t<0,ss(1+t/rise),ss(1-t/fall));Q=a.Q.copy();r=[BI(b) for b in('uarmR','farmR','twistR','handR')]
    for i in np.where(w>1e-4)[0]:
        u=nrm(P[i,BI('farmR')]-P[i,BI('uarmR')]);d=R.from_rotvec(u*np.radians(more*w[i]))
        for b in r:Q[i,b]=(R.from_rotvec(u*np.radians(more*w[i]*(.8 if b==r[0] else 1)))*R.from_quat(Q[i,b])).as_quat()
    return depop(Act(Q,a.root,a.shape,a.bat,a.off))
PITCH=layback(_pitch())           # back foot at 0,0; stride foot lands near 0,0,1.0
def pitchact(t0=0.,t1=2.33):
    a=cut(PITCH2,t0,t1);r=PREL-t0;a.shape=shapes(a.n,[(0,'g_mid')],[(0,'ball'),(r+.05,'open',.05),(r+.3,'relax',.2)]);a.rel=r;return a
def put(base,w,chest,arms,head=None,spine=True):
    """base with someone else's chest and arms. chest (n,3,3) world, arms {bone: (n,3,3) relative to the chest}"""
    P,M=base.fk();n=base.n;Q=base.Q.copy();c=np.array([slerp(M[i,3],chest[i],w[i]) for i in range(n)]);AR={b:slerpt(np.einsum('nji,njk->nik',M[:,3],M[:,b]),m,w) for b,m in arms.items()}
    for i in range(n):
        if w[i]<=0:continue
        h=M[i,0];e=ss(np.array([w[i]*3]))[0];bl=lambda b,m:R.from_matrix(slerp(M[i,b],m,e)).as_quat();Q[i,3]=R.from_matrix(c[i]).as_quat();Q[i,1]=bl(1,slerp(h,c[i],.32));Q[i,2]=bl(2,slerp(h,c[i],.66))
        for b in arms:Q[i,b]=R.from_matrix(c[i]@AR[b][i]).as_quat()
        hd=M[i,5] if head is None else head[i];q=R.from_matrix(slerp(M[i,5],hd,w[i])).as_quat();Q[i,5]=q;Q[i,4]=bl(4,slerp(c[i],R.from_quat(q).as_matrix(),.5))
    o=Act(Q,base.root,base.shape,base.bat,base.off);o.miss=base.miss;from clear import belly;return belly(depop(o))
ARM={s:[BI(b+s) for b in('clav','uarm','farm','twist','hand')] for s in 'LR'}
def latebreak(a,t0=.87,wait=.15,t1=1.56):
    """a pitcher's hands stay together until the lifted knee starts down, the way it is taught. The recorded arms wait, then catch up before the front foot lands. Release on is untouched"""
    from scipy.ndimage import gaussian_filter1d as gf
    P,M=a.fk();n=a.n;t=np.arange(n)/FPS;src=np.where(t<t0,t,np.where(t<t1,np.interp(t,[t0,t0+wait,t1-.12,t1],[t0,t0+.02,t1-.15,t1]),t));src=t+gf(src-t,6,mode='nearest')
    m=warp(a,src).fk()[1];o=put(a,np.ones(n),M[:,3],{b:np.einsum('nji,njk->nik',m[:,3],m[:,b]) for h in 'LR' for b in ARM[h]});u=ss((t-t1)/.05);o.Q=qst(o.Q,a.Q,u);o._P=None;return o
PITCH2=layback(_pitch(True))      # the whole delivery, for pitchers
def restep(a,t0,t1):
    """feet that a crossfade would drag along the ground between t0 and t1 take a small step instead, one and then the other"""
    P=a.fk()[0];i,j=int(t0*FPS),min(a.n-1,int(t1*FPS));ft={};mv=[s for s in 'LR' if np.linalg.norm((P[j,BI('foot'+s)]-P[i,BI('foot'+s)])[[0,2]])>.03]
    if not mv:return a
    mv.sort(key=lambda s:-np.linalg.norm(P[j,BI('foot'+s)]-P[i,BI('foot'+s)]))
    for q,s in enumerate(mv):
        p=P[:,BI('foot'+s)].copy();m=(i+j)//2;u0,u1=(i,j) if len(mv)==1 else ((i,m+3) if q==0 else (m-3,j));k=np.arange(i,j+1);v=np.clip((k-u0)/(u1-u0),0,1);e=ss(v);d=np.linalg.norm((P[j,BI('foot'+s)]-P[i,BI('foot'+s)])[[0,2]])
        p[k]=P[i,BI('foot'+s)]*(1-e[:,None])+P[j,BI('foot'+s)]*e[:,None];p[k,1]+=min(.03+.15*d,.08)*np.sin(np.pi*v)**1.8;ft[s]=p
    return refit(a,feet=ft)
def graft(base,src,t_base,t_src,a,b,ramp=(.18,.25),hands='LR',turn=0,chest=1.,speed=1.,lean=0):
    """src's chest and arms on base's legs. src time t_src lands on base time t_base; used from a to b seconds (base time)"""
    n=base.n;t=np.arange(n)/FPS;f=np.clip((t_src+(t-t_base)*speed)*FPS,0,src.n-1);s=warp(src,f/FPS)
    if turn:s=s.move(deg=turn)
    if lean:s.Q=(R.from_euler('x',lean,degrees=True)*R.from_quat(s.Q.reshape(-1,4))).as_quat().reshape(s.Q.shape);s._P=None
    M=s.fk()[1];w=ss((t-a)/ramp[0])*ss((b-t)/ramp[1])
    return put(base,w,M[:,3],{k:np.einsum('nji,njk->nik',M[:,3],M[:,k]) for h in hands for k in ARM[h]})
def throw(base,rel,lead=.55,end=.55,turn=0,hands='LR',speed=1.,lean=0,ramp=(.22,.3),glove=True,grip='ball'):
    """an overhand throw by whatever legs base has, released at `rel` seconds toward +z"""
    o=graft(base,PITCH,rel,PREL,rel-lead,rel+end,ramp,hands,turn,1.,speed,lean);n=o.n
    if hands!='L':h=shapes(n,[(0,'relax')],[(0,grip),(rel+.05,'open',.05),(rel+.35,'relax',.2)]);o.shape=np.hstack([o.shape[:,:3],h[:,3:]])
    o.rel=rel;return o
BOX=lambda **k:{**D0,**k}
STAND=BOX(hip=(0,.795,0),fL=(.14,0,.02),fR=(-.14,0,-.02),hL=(.20,.98,.26),hR=(-.17,.98,.24),eL=(.8,-.6,-.3),eR=(-.8,-.6,-.3),sL='g_mid',bend=5)
READYG=BOX(hip=(0,.62,-.10),pitch=26,bend=20,fL=(.29,0,.03),fR=(-.29,0,-.03),tL=14,tR=-14,hL=(.17,.52,.36),hR=(-.16,.52,.34),oL=((.05,-.35,1),(-.15,.75,.5)),oR=((-.05,-.3,1),(.25,.75,.4)),eL=(1,-.2,-.5),eR=(-1,-.2,-.5),sL='g_open',sR='open',look=(0,-.10,1))
GBALL=dict(hip=(0,.50,-.13),pitch=42,bend=30,fL=(.31,0,.10),fR=(-.29,0,-.05),tL=16,tR=-18,hL=(.06,.075,.42),oL=((.0,-.30,1),(0,.85,.5)),hR=(-.07,.19,.42),oR=((.15,.1,1),(.35,-.9,-.1)),eL=(1,.1,-.4),eR=(-1,.2,-.4),sL='g_open',sR='open',look='ball')
GDN=BOX(**GBALL)
CATCH=BOX(hip=(0,.76,.02),pitch=5,bend=7,fL=(.17,0,.08),fR=(-.17,0,-.06),hL=(.08,1.12,.40),oL=((-.05,1,.12),(0,-.05,1)),hR=(-.08,1.08,.36),oR=((.15,1,.1),(.3,-.1,1)),eL=(1,-.7,0),eR=(-1,-.7,0),sL='g_open',sR='open',look='ball')
def sideways(**k):
    """turned to throw: front shoulder at +z, ball and glove at the chest"""
    return BOX(**{**dict(yaw=-82,hip=(0,.74,.02),fL=(.02,0,.26),fR=(0,0,-.24),tL=-62,tR=-88,hL=(.10,1.03,.24),hR=(-.05,1.02,.25),eL=(.8,-.7,0),eR=(-.8,-.7,0),sL='g_mid',sR='ball',look=('w',0,1.2,12)),**k})
def stepthrow(t0,rel,stride=.62,back=(0,-.24),start=None,finish='square',x=0,settle=.65,**k):
    """keys for the legs of a normal throw: sideways, step, turn, back foot comes through. Returns key list from t0"""
    bx,bz=back;lz=bz+stride
    return [K(t0,sideways(fR=(bx+x,0,bz),fL=(bx+x+.02,0,bz+.42),hip=(bx+x,.745,bz+.16),**k)),
     K(rel-.40,sideways(yaw=-88,fR=(bx+x,0,bz),fL=(bx+x+.02,.10,bz+.40),pL=-6,tL=-40,hip=(bx+x,.725,bz+.10),**k)),
     K(rel-.16,sideways(yaw=-58,fR=(bx+x,0,bz),pR=14,tR=-80,fL=(bx+x+.0,0,lz),tL=-6,hip=(bx+x,.70,bz+stride*.58),**k)),
     K(rel,sideways(yaw=-4,pitch=6,fR=(bx+x,0.0,bz+.04),pR=42,tR=-48,fL=(bx+x,0,lz),tL=-2,hip=(bx+x,.71,bz+stride*.80),kR=(.3,0,1),**k)),
     K(rel+.22,sideways(yaw=16,pitch=14,fR=(bx+x-.03,.10,bz+.22),pR=52,tR=-18,fL=(bx+x,0,lz),tL=0,hip=(bx+x+.01,.74,lz-.05),kR=(.2,-.3,1),**k)),
     K(rel+settle,sideways(yaw=0,pitch=6,bend=8,fR=(bx+x-.20,0,lz+.06),pR=0,tR=-10,fL=(bx+x+.02,0,lz),tL=5,hip=(bx+x-.09,.76,lz+.04),hL=(.18,.95,.27),hR=(-.18,.92,.26),sR='relax',**k))]
# ---------- the swing ----------
def _swing():
    fr0=196;b=moc('124_07',196,470).move(deg=0);b.off={'L':FIST['L'],'R':FIST['R']};b=center(b,0,'hips');return firm(b)
def firm(b):
    """the front leg braces: his hips stop a little sooner, so the front knee is nearly straight when the bat meets the ball and his head stays behind it"""
    P,_=b.fk();t=np.arange(b.n)/FPS-SCON;w=ss((t+.20)/.19)*ss((.62-t)/.45);h=b.root.copy();h[:,2]-=.045*w;h[:,1]+=.010*w
    return refit(b,hips=h,feet={s:P[:,BI('foot'+s)] for s in 'LR'})
SCON=(340-196)/120;SW0=_swing()
BATK=[(196,(-.30,.90,.32)),(290,(-.30,.90,.32)),(312,(-.36,.90,.10)),(320,(-.30,.88,.34)),(326,(-.05,.52,.85)),(331,(.42,.06,.90)),(336,(.86,-.17,.47)),(340,(.975,-.21,-.02)),(344,(.80,-.17,-.58)),(349,(.10,-.02,-.99)),(354,(-.62,.16,-.76)),(360,(-.96,.27,.02)),(368,(-.62,.40,.68)),(378,(.05,.20,.98)),(392,(.36,-.12,.92)),(470,(.40,-.20,.90))]
# after the follow-through the bat lifts off his shoulder and ends upright out front. Left where it was, it slid through his stomach as he turned back
BATEND=[(408,(.28,.35,.89)),(424,(-.10,.80,.58)),(440,(-.40,.90,.05)),(456,(-.50,.82,-.25)),(470,(-.50,.80,-.30))]
def whip(ks,tau=.175,slow=.20):
    """when the bat gets to each direction. It starts slow behind his hands, keeps gaining, is fastest at the ball and then lets up. Frames of the recording"""
    f=np.array([k[0] for k in ks],float);d=np.array([nrm(np.array(k[1],float)) for k in ks]);an=np.r_[0,np.cumsum(np.degrees(np.arccos(np.clip((d[1:]*d[:-1]).sum(1),-1,1))))];c=int(np.where(f==340)[0][0]);s0=3
    A=an-an[c];T=f.copy();A0=-A[s0];om=2*A0/tau
    for i in range(s0,c):T[i]=340-120*(tau-tau*np.sqrt(max(0,1+A[i]/A0)))
    e=len(f)-3   # by this frame the bat has wrapped around; on the way there it slows evenly from its top speed
    u=np.linspace(0,(f[e]-340)/120,400);sh=np.exp(-u/slow);B_=np.cumsum(sh);B_=(B_-B_[0])/(B_[-1]-B_[0])*A[e]
    for i in range(c+1,e):T[i]=340+120*np.interp(A[i],B_,u)
    return T
def swing(height=.70,out=0.0,depth=0.0,hands='LR',barrel=None,sweet=.60,face=None):
    """a full swing: contact at SCON seconds with the ball `height` up, `out` farther from the hitter, `depth` farther toward the pitcher"""
    a=SW0;n=a.n;fr=196+np.arange(n)*120//FPS;P,M=a.fk();CT=int(round(SCON*FPS));turn=np.array([-1,1,-1.])
    dy=np.clip((height-.70)*1.0,-.3,.3);aim=nrm(np.array([.975,-.21+dy*.9,-.02-depth*1.1]));ks=[(f,(np.array(v) if f!=340 else aim)*turn) for f,v in BATK]
    kt=list(whip(ks))[:-1]+[f for f,_ in BATEND];ks=ks[:-1]+[(f,np.array(v)*turn) for f,v in BATEND];kt=np.array(kt,float);bd=pch(kt,np.array([k[1] for k in ks]),fr.astype(float));bd/=np.linalg.norm(bd,axis=1)[:,None];g=(P[:,BI('handL')]+P[:,BI('handR')])/2;fL=P[CT,BI('footL')]
    tip=np.array([P[CT,0,0]-.60-out,height,fL[2]+.02+depth]);want=tip-bd[CT]*sweet
    w=np.where(fr>340,np.exp(-((fr-340)/14.)**2),np.exp(-((fr-340)/11.)**2));g=g+w[:,None]*(want-g[CT])
    for i in range(n):
        c=P[i,3]+[0,.12,0];d=g[i]-c;h=np.array([d[0],0,d[2]]);m=np.linalg.norm(h)
        if m<.27:g[i]+=h/m*(.27-m)
    g2=gf(g,1.6,axis=0);g=g2+w[:,None]*(want-g2[CT])
    # his arms are only so long: bring the handle in (level with the ground) until both hands can hold it
    d_=np.zeros((n,3))
    for i in range(n):
        for _ in range(6):
            for s in hands:
                sh=P[i,BI('uarm'+s)];q=g[i]+d_[i]+bd[i]*(-.045 if s=='L' else .045)-sh;D=np.linalg.norm(q);mx=.485
                if D>mx:h=np.array([q[0],0,q[2]]);d_[i]-=nrm(h)*(D-mx)*min(2.,D/max(np.linalg.norm(h),.15))*.7
    d_=gf(d_,4,axis=0);g=g+d_;tip=tip+(g[CT]-want)
    lk=pch([196,312,328,340,352,372,392,470],np.array([(0,1.1,9),(0,1.1,9),tip+[0,0,.4],tip+[0,0,.02],tip+[0,0,.08],tip+[0,.3,2.4],(0,2,9),(0,2.2,9)]),fr.astype(float))
    al=None
    if hands=='L':al={'L':-.045}
    if hands=='R':al={'R':-.02}
    # where a hand can't get to the handle without folding up against his shoulder, the whole bat rides a little farther out
    for _ in range(12 if len(hands)==2 else 0):
        o=refit(a,bat=(g,bd,hands));e=np.zeros((n,3))
        for s in hands:
            h=o.hand(s,FIST[s])-g;e+=h-bd*(h*bd).sum(1)[:,None]
        if np.linalg.norm(e,axis=1).max()<.008:break
        e=gf(e*1.15,3.5,axis=0);g=g+e-w[:,None]*e[CT]
    o=refit(a,bat=(g,bd,hands)+((al,) if al else ()),look=lk,down=.95);o.tip=tip;o.con=SCON;o.shape=shapes(n,[(0,'grip')],[(0,'grip')]);return o
# ---------- small moves ----------
def toss_keys(t0,rel,base,side='R',reach=(-.10,.92,.46),back=(-.26,.72,-.10),after=(-.10,1.15,.50)):
    """underhand toss: arm back, forward and up"""
    h='h'+side;o='o'+side;s='s'+side
    return [K(t0,base,**{h:(-.18,.85,.22),s:'ball'}),K(rel-.28,base,**{h:back,s:'ball',o:((-.1,-1,-.2),(0,0,1))}),K(rel,base,**{h:reach,s:'ball',o:((0,-.1,1),(0,1,.2))}),K(rel+.12,base,**{h:after,s:'open',o:((0,.5,1),(0,1,-.3))}),K(rel+.6,base,**{h:(-.18,.85,.22),s:'relax'})]
def flight(d,mph):return d/(mph*.44704)
def tl(*x):
    """running clock helper: tl(.5,1,.3) -> 0,.5,1.5,1.8"""
    return np.concatenate([[0],np.cumsum(x)])
def headdown(a,y=.108,when=None):
    """lying on the back: the neck lets the head rest on the floor. y: height of the head joint. The eyes stay where they were"""
    P_,M=a.fk();n,h=4,5;v=P_[:,h]-P_[:,n];L=np.linalg.norm(v,axis=1);d=v/L[:,None];want=np.arcsin(np.clip((y-P_[:,n,1])/L,-.95,.95));have=np.arcsin(np.clip(d[:,1],-1,1));g=np.minimum(want-have,0)
    if when is not None:g=g*when
    ax=np.cross(d,np.array([0,1.,0]));ax/=np.maximum(np.linalg.norm(ax,axis=1,keepdims=True),1e-6);Q=a.Q.copy();Q[:,n]=(R.from_rotvec(ax*g[:,None])*R.from_quat(Q[:,n])).as_quat()
    from copy import copy
    o=copy(a);o.Q=Q;o._P=None;return o
