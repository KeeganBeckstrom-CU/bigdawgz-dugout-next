"""Running: a recorded run laid along any path at any speed, and the base running drills"""
from fam import *
from scipy.interpolate import CubicSpline
NPH=120
def cycle(name,yaw):
    """one full stride (left foot to left foot) of a recorded run, evenly spaced and closed"""
    import glob,sys;sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../derby3d/art'))
    from bvh import load
    N=len(load(glob.glob(CMU+'/**/%s.bvh'%name,recursive=True)[0])[2][0]);a=moc(name,0,N-2,yaw);settle(a,air=True);P,M=a.fk();v=P[-6,0]-P[5,0];d=np.degrees(np.arctan2(v[0],v[2]));a=a.move(deg=-d);P,M=a.fk()
    pk={}
    for sd in 'LR':r=gf(P[:,BI('foot'+sd),2]-P[:,0,2],2);pk[sd]=[i for i in range(4,len(r)-4) if r[i]==r[max(0,i-14):i+15].max()]
    c=[(i,min([j for j in pk[o] if j>i],default=None),s_) for s_,o in(('L','R'),('R','L')) for i in pk[s_]];c=[x for x in c if x[1] and 27<=x[1]-x[0]<=52];i,j,s_=min(c,key=lambda p:abs((p[0]+p[1])/2-a.n/2));h=NPH//2
    f=np.linspace(i,j,h+1);b=Act(sample(a.Q,f,True),sample(a.root,f),np.zeros((h+1,6)));b=mirror(b) if s_=='R' else b;m=mirror(b);D=b.root[-1,2]-b.root[0,2];u=np.linspace(0,1,h+1)
    # the end of one half has to be the mirror of its start
    q0,q1=R.from_quat(m.Q[0]),R.from_quat(b.Q[-1]);dv=(q0*q1.inv()).as_rotvec();Q=np.array([(R.from_rotvec(dv*(k-.0))*R.from_quat(q)).as_quat() for k,q in zip(u,b.Q)]);x=b.root[:,0]-(b.root[0,0]+b.root[-1,0])/2;x=x-u*(x[-1]+x[0]);y=b.root[:,1]-u*(b.root[-1,1]-b.root[0,1]);z=b.root[:,2]-b.root[0,2]-u*D
    Q2=Q[:,SW]*[1,-1,-1,1];return dict(Q=np.vstack([Q[:-1],Q2]),x=np.r_[x[:-1],-x],y=np.r_[y[:-1],y],z=np.r_[z[:-1],z]-z.mean(),D=2*D,v=D/((j-i)/FPS))
_C={}
def cyc(k):
    if k not in _C:_C[k]=cycle(*dict(run=('127_07',0),jog=('09_01',0),easy=('02_03',0))[k])
    return _C[k]
def runpath(pts,ts,still=None,end=None,v0=0,v1=0,lean=1.,phase=0,n=None,shape=('g_mid','relax'),arms=1.,cap_=None,chop=1.):
    """chop: under 1 for short, quick steps. pts: [(x,z)] and when he is at each. Starts and stops from the pose `still`. Faces along the path"""
    p=np.array(pts,float);L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];C=CubicSpline(L,p) if len(p)>2 else (lambda s,k=0:p[0]+np.outer(np.asarray(s)/L[-1],p[1]-p[0]) if k==0 else np.tile((p[1]-p[0])/L[-1],(len(np.atleast_1d(s)),1)))
    T=ts[-1];n=int(round(T*FPS))+1;t=np.arange(n)/FPS;S=CubicSpline(ts,L,bc_type=((1,v0),(1,v1))) if len(ts)>2 else None
    if len(ts)>2:
        from scipy.interpolate import CubicHermiteSpline as H;h=np.diff(ts);dd=np.diff(L)/h;m=np.r_[v0,[2*a*b/(a+b) for a,b in zip(dd[:-1],dd[1:])],v1];s=H(ts,L,m)(t)
    else:
        u=t/T;d=L[-1];m0,m1=v0*T,v1*T;s=(u**3-2*u**2+u)*m0+(3*u**2-2*u**3)*d+(u**3-u**2)*m1
    s=np.maximum.accumulate(np.clip(s,0,L[-1]));v=gf(np.gradient(s,1/FPS),5);xz=C(s);tg=C(s,1) if len(p)>2 else C(s,1);hd=np.unwrap(np.arctan2(tg[:,0],tg[:,1]));hd=gf(hd,10,mode='nearest')
    A,B=cyc('jog'),cyc('run');w=ss((v-2.2)/2.4);st=np.interp(v,[0,1,2.,2.8,4.5,6.5],[.7,1.05,1.6,2.05,B['D'],B['D']*1.18])*chop;ph=(phase+np.cumsum(v/st)/FPS)%1;f=ph*NPH
    q=qst(sample(A['Q'],f,True),sample(B['Q'],f,True),w);y=sample(A['y'],f)*(1-w)+sample(B['y'],f)*w;x=sample(A['x'],f)*(1-w)+sample(B['x'],f)*w;z=sample(A['z'],f)*(1-w)+sample(B['z'],f)*w
    ac=gf(np.gradient(v,1/FPS),14);om=np.gradient(hd,1/FPS);bank=np.degrees(np.arctan(gf(v*om,10)/9.8))*.8;pit=np.clip(ac*1.9,-14,15)*lean
    g=ss(np.clip(v/1.5,0,1))*(1 if chop==1 else chop+.12)
    def pose(b):
        k=keys(K(0,b),K(.02,b),off=GO,tune=False);return k
    a0=pose(still or STAND);a1=pose(end or still or STAND);sw=ss((t-T*.35)/(T*.3));qs0=qs(np.repeat(a0.Q[:1],n,0),np.repeat(a1.Q[:1],n,0),sw);y0=a0.root[0,1]*(1-sw)+a1.root[0,1]*sw
    TL=R.from_euler('XZ',np.c_[pit,-bank],degrees=True);TL0=R.from_euler('XZ',np.c_[pit,0*bank],degrees=True);Q=np.zeros((n,24,4));QU=np.zeros((n,24,4))
    for i in range(24):Q[:,i]=(TL*R.from_quat(q[:,i])).as_quat() if i not in(BI('footL'),BI('footR'),BI('toeL'),BI('toeR')) else q[:,i]
    for i in range(24):QU[:,i]=(TL0*R.from_quat(q[:,i])).as_quat() if i not in(BI('footL'),BI('footR'),BI('toeL'),BI('toeR')) else q[:,i]
    QU=qst(qs0,QU,g);Q=qst(qs0,Q,g);Y=R.from_euler('y',hd[:,None]);
    for i in range(24):Q[:,i]=(Y*R.from_quat(Q[:,i])).as_quat()
    off=Y.apply(np.c_[x*g,np.zeros(n),z*g]);rt=np.c_[xz[:,0],y*g+y0*(1-g),xz[:,1]]+off;h=np.zeros((n,6));h[:,[0,1]]=X(shape[0]);h[:,[3,4]]=X(shape[1]);a=Act(Q,rt,h,None,GO);up=Act(QU,rt.copy(),h,None,GO);rise=gf(np.maximum(lowest(a)-lowest(up),0),5) if np.abs(bank).max()>4 else 0;a.root[:,1]-=rise;a._P=None;lo=lowest(a);   # leaning into a turn must not lift his feet
    lo=gf(lo,3);a.root[:,1]-=np.where(lo<0,lo,lo*np.clip(1-v/2.2,0,1));a._P=None
    # feet that are down stay put
    P,M=a.fk();ft={}
    for sd in 'LR':
        k=P[:,BI('foot'+sd)].copy();tp=a.point('toe'+sd,(0,-.026,.03));hh=np.minimum(k[:,1]-.063,tp[:,1]);vz=np.linalg.norm(np.gradient(k[:,[0,2]],1/FPS,axis=0),axis=1);c=(hh<.022)&(vz<np.maximum(.55*v,.35)+.25);o=np.zeros((n,3));wt=np.zeros(n);i=0
        while i<n:
            if not c[i]:i+=1;continue
            j=i
            while j<n and c[j]:j+=1
            if j-i>4:mid=k[(i+j)//2];d=mid-k[i:j];d[:,1]=0;lim=np.linalg.norm(d,axis=1).max();o[i:j]=d*min(1,.16/max(lim,1e-6));wt[i:j]=1
            i=j
        o=gf(o,2.5,axis=0);ft[sd]=k+o
    o=refit(a,feet=ft);o.dist=s;o.v=v;o.xz=xz;o.hd=hd;return o
def slide(z0,t0,t1,side=1,pop=None,z1=None,T=None,hand=None):
    """keys for a bent-leg slide that starts at z0 (hips) at t0 and stops at z1 at t1; pop: when he is standing. Left foot leads"""
    F=lambda z,**k:BOX(**{**dict(yaw=0,sL='relax',sR='relax',lift=0,first='both',look=('w',0,.5,z1+3)),**k});S=F(0,hip=(0,.108,0),pitch=-52,bend=16,fL=(.10,.10,.80),pL=-38,kL=(.05,1,.2),fR=(.12,.0,.38),tR=38,pR=10,nR=84,kR=(-1,.0,.50),hL=(.36,.62,-.02),hR=(-.40,.58,-.06),oL=((.2,1,.1),(0,0,1)),oR=((-.2,1,.1),(0,0,1)),eL=(1,-.4,-.4),eR=(-1,-.4,-.4),sL='open',sR='open')
    mv=lambda p,z:{**p,'fL':(p['fL'][0],p['fL'][1],p['fL'][2]+z),'fR':(p['fR'][0],p['fR'][1],p['fR'][2]+z),'hip':(p['hip'][0],p['hip'][1],p['hip'][2]+z)};zl=z0+.80;D=z1-zl;ts=np.linspace(0,1,6);ks=[K(t0-.02,F(0,hip=(0,.62,z0-.35),pitch=-12,bend=14,fL=(.10,.16,z0+.20),pL=-10,fR=(-.10,.06,z0-.55),pR=40,kR=(-.4,.3,1),hL=(.36,.92,.1),hR=(-.36,.92,.0)))]
    for u in ts:v=2*u-u*u;ks.append(K(t0+.30+(t1-t0-.30)*u,mv(S,zl+D*v)))
    if pop:
        U=mv(S,z1);ks+=[K(t1+.12,{**U,'pitch':-20,'bend':26,'hip':(-.02,.30,z1+.10),'fL':(.10,.0,z1+.66),'pL':0,'nR':40,'hR':(-.30,.55,.28)}),K(t1+.32,F(0,hip=(0,.60,z1+.42),pitch=16,bend=22,fL=(.11,.0,z1+.66),pL=0,fR=(-.08,.05,z1+.34),pR=40,kR=(-.3,.4,1),hL=(.30,.75,.25),hR=(-.30,.75,.25))),K(pop,F(0,hip=(0,.76,z1+.62),pitch=8,bend=8,fL=(.13,0,z1+.66),fR=(-.13,0,z1+.58),hL=(.26,.85,.2),hR=(-.26,.85,.2),look=(0,-.05,1)))]
        ks.append(K(max(T or 0,pop+.7),ks[-1][1],hip=(0,.79,z1+.62),pitch=2,bend=3))
    return ks
HEL=dict(hat='helmet',hand='none')
FOUL=lambda x,z0=-3,z1=22:[x,z0,x,z1]
def swingrun(run,cutat=.40,mix=.34):
    """a swing, the bat dropped, and off to first. run starts at 0,0 toward +z. Returns the act, the bat, when he hits it, when the run starts"""
    from d_hit import sw;a=sw(.25);c=a.con;e=c+cutat;w=cut(a,0,e).move(deg=45);w.bat=None;b0=held_bat(a.move(deg=45));k=int(e*FPS)
    w=w.move(z=-w.root[-1,2]-.05,x=-w.root[-1,0]);b=a.move(deg=45);d=w.root[0]-b.root[0];o=join(w,run,mix=mix);n=o.n;B=Thing('bat',n);kr=int((c+.30)*FPS);B.p[:kr]=b0.p[:kr]+d;B.q[:kr]=b0.q[:kr];B.on[:]=1
    q0=R.from_quat(B.q[kr-1]);ax=q0.apply([0,1,0]);C=B.p[kr-1]+ax*.40;h=nrm([ax[0],0,ax[2]]);h=nrm(np.array([-1,0,-.5])) if np.hypot(ax[0],ax[2])<.2 else h;ang=np.arccos(np.clip(ax@h,-1,1));rv=nrm(np.cross(ax,h))*ang if ang>1e-3 else np.zeros(3);v=np.array([-1.0,.3,-.5]);tf=(v[1]+np.sqrt(v[1]**2+2*9.8*(C[1]-.035)))/9.8
    for i in range(kr,n):
        t=(i-kr+1)/FPS;u=min(t/tf,1);s_=t-tf;p=C+v*min(t,tf);p[1]=max(.035,C[1]+v[1]*t-4.9*t*t) if t<tf else .035+(.10*abs(np.sin(min(s_/.24,1)*np.pi)) if s_<.24 else 0)
        if s_>0:p=p+np.array([v[0],0,v[2]])*.22*(1-np.exp(-s_*5))
        q=R.from_rotvec(rv*u)*q0;q=R.from_euler('y',40*(min(t,tf)+max(0,.2*(1-np.exp(-max(s_,0)*5)))),degrees=True)*q;B.q[i]=q.as_quat();B.p[i]=p-q.apply([0,1,0])*.40
    return o,B,c,w.T-mix
@clip('r1','Run Through First')
def r1():
    a=runpath([(0,0),(0,3.2),(0,9.3),(.05,13.2),(.35,15.2)],[0,1.05,2.45,3.4,4.5],still=P(STAND,yaw=0,fL=(.12,0,.22),fR=(-.12,0,-.20),pR=20,hip=(0,.68,.06),pitch=16,sL='relax',hL=(.2,.8,.2),hR=(-.2,.7,-.1)),end=P(STAND,sL='relax',hip=(0,.70,0),fL=(.18,0,.12),fR=(-.18,0,-.08),pitch=12,hL=(.25,.8,.2),hR=(-.25,.8,.2)),shape=('relax','relax'));t=np.arange(a.n)/FPS
    B=(0,0,9.62);P_=a.fk()[0];f=P_[:,[BI('toeL'),BI('toeR')]];hit=np.linalg.norm(f-np.array([0,.05,9.55]),axis=-1).min(1).argmin()/FPS;lk=np.c_[0*t,0*t+1.0,P_[:,0,2]+8];r=ss((t-3.0)/.3)*ss((4.4-t)/.3);q=P_[:,5]+np.c_[-5+0*t,0*t-.3,1.5+0*t];lk=lk*(1-r[:,None])+q*r[:,None];a2=refit(a,look=(lk,np.clip(r+.6,0,1)));a2.shape=a.shape;a2,bt,c,d=swingrun(a2);from clear import belly;a2=belly(a2,most=.34,pad=.03,front=True)
    return dict(men=[dict(a=a2,skin=1,**HEL)],things=[at('base',*B),bt],set='field',floor='dirt',chalk=[[.22,-2,.22,16]],shots=[S(c-.45,d+1.0,5.4,-58,'Swing, drop the bat and sprint. Arms pump straight ahead.',SLOW,follow=(0,0,.25),room=1.15),S(d+1.7,d+2.75,4.4,-66,'Hit the front of the base. Don’t jump and don’t slow down.',SLOW,el=7,follow=(0,0,.5),room=1.15),S(d+2.75,d+4.4,3.4,-48,'Run through, then break down and look right for the ball.',SLOW,follow=(0,0,.2)),S(c-.5,d+4.4,None,-168,'Swing, drop it, and full speed through the bag. 5 reps.',FULL,el=12,follow=(0,0,1.6),room=1.5)])
@clip('r2','Round First for a Double')
def r2():
    b=(0,8.2);a=runpath([(.0,-1.6),(-.05,1.8),(-1.05,5.0),(-.30,8.02),(3.0,9.25),(6.2,9.0)],[0,.95,1.75,2.5,3.35,4.15],still=P(STAND,sL='relax',fL=(.12,0,.2),fR=(-.12,0,-.2),hip=(0,.7,.05),pitch=12),v1=3.8,shape=('relax','relax'))
    return dict(men=[dict(a=a,skin=2,**HEL)],things=[at('base',b[0]+.19,0,b[1]+.19)],set='field',floor='dirt',chalk=[[.42,-3,.42,7.95],[.5,8.62,9,8.62]] if 0 else [[.40,-3,.40,14]],marks=[],shots=[S(0,1.9,5,-40,'Halfway down the line, bow out a little.',SLOW,el=20,follow=(0,0,.3),room=1.5),S(1.7,2.8,5.4,-74,'Lean in and touch the inside corner with either foot.',SLOW,el=10,follow=(.2,0,.3),room=1.2),S(2.4,4.1,None,-150,'Push off the bag, head for second and find the ball.',SLOW,el=12,speed=.5) if 0 else S(2.4,4.1,3.6,-150,'Push off the bag, head for second and find the ball.',SLOW,el=12,follow=True,room=1.2),S(0,4.1,None,-150,'Out, in, and gone.',FULL,el=22,follow=(.4,0,1.2),room=1.7)])
def slidein(helper=False):
    t0=1.45;t1=2.45;zb=8.75;z1=zb-.86;R_=runpath([(0,0),(0,2.0),(0,5.4)],[0,.75,t0],still=P(STAND,sL='relax',fL=(.12,0,.2),fR=(-.12,0,-.2),hip=(0,.7,.05),pitch=12),v1=4.3,shape=('relax','relax'),phase=.0);ks=slide(5.55,t0+.02,t1,pop=t1+.62,z1=z1,T=5.0);k=keys(*[(t-t0,d) for t,d in ks]);a=join(R_,k,mix=.14);return a,t0-.14,t1-.14,zb
@clip('r7','Learn to Slide (Pop-Up Slide)')
def r7():
    a,t0,t1,zb=slidein();return dict(men=[dict(a=a,skin=0,**HEL)],things=[at('base',0,0,zb+.19)],set='field',floor='grass',shots=[S(0,t0+.1,2.4,-70,'Run at the base. Don’t slow down.',SLOW,follow=(0,0,.3),room=1.3),S(t0-.1,t1,6.4,-78,'Tuck one leg under into a figure 4. Hands up, sit back, chin on your chest.',SLOW,el=8,follow=(0,-.08,.35),room=1.12),S(t1-.15,t1+1.0,4.4,-70,'Lead foot hits the bag. Push up on your bent leg and stand.',SLOW,el=8),S(0,t1+1.2,None,-55,'Slide, then pop up. 6 reps.',FULL,el=10,follow=(0,0,.6),room=1.35)])
@clip('v69','Pop-Up Slide With a Helper')
def v69():
    a,t0,t1,zb=slidein();n=a.n;t=np.arange(n)/FPS;hx=-.72;hz=zb-.40;P_=a.fk()[0]
    b=P(STAND,sL='relax',yaw=0,hip=(0,.70,0),bend=20,pitch=12,fL=(.2,0,.12),fR=(-.2,0,-.12));H=keys(K(0,STAND,sL='relax'),K(min(.55,t0-.3),b,hL=(.05,.8,.42),sL='open',oL=((0,0,1),(-1,.1,0))),K(t0,b,hL=(.05,.8,.42),sL='open',oL=((0,0,1),(-1,.1,0))),K(t1-.05,b,hL=(-.02,.66,.50),sL='open',oL=((0,-.2,1),(-1,.1,0))),K(t1+.15,b,hip=(0,.66,-.06),hL=(-.02,.72,.46),sL='grip',oL=((0,-.1,1),(-1,.1,0))),K(t1+.62,b,hip=(0,.72,-.08),bend=8,pitch=2,hL=(-.05,.98,.40),sL='grip',oL=((0,.1,1),(-1,.1,0))),K(t1+1.2,STAND,sL='relax'),K(a.T,STAND,sL='relax'),seed=4).move(x=hx,z=hz,deg=90)
    # helper on his right, facing +x
    g=H.hand('L',FIST['L']);w=ss((t-t1-.0)/.20)*ss((t1+.85-t)/.25);a2=refit(a,hR=(g+[0.0,.0,0],None,w));s=shapes(n,[(0,'relax')],[(0,'relax'),(t1-.1,'open',.2),(t1+.14,'grip'),(t1+.85,'relax',.2)]);a2.shape=s
    return dict(men=[dict(a=a2,skin=1,**HEL),dict(a=H,no=12,skin=0)],things=[at('base',0,0,zb+.19)],set='field',floor='grass',shots=[S(0,t0+.1,3.2,66,'A helper stands beside the base with a hand out.',SLOW,el=10,fit=[(-1.1,0,zb-1.3),(.3,1.6,zb+.4)]),S(t0-.1,t1,5.6,72,'Slide in with your bent-leg, figure 4 slide.',SLOW,el=8,who=[0],follow=(-.25,-.05,.4),room=1.25),S(t1-.2,t1+1.0,5,58,'Grab the hand and pop up.',SLOW,el=8,fit=[(-1.0,0,zb-1.0),(.35,1.5,zb+.3)]),S(0,t1+1.3,None,40,'Put it together. Later, try it without the helper.',FULL,el=12,follow=(-.2,0,.6),room=1.35)])
if __name__=='__main__':
    import sys;build(sys.argv[1:])
