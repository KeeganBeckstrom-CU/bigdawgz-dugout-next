"""Infield drills on the move: pop-ups, rundowns, going around the ball."""
from fam import *
from d_run import runpath
from d_team import thrower,pad,flip_keys,play,appr
def seq(*parts,mix=.2):
    """runs and poses one after another, all in the same place. Returns the act and when each part starts"""
    o=None;st=[]
    for p in parts:
        k=p if isinstance(p,Act) else keys(*p,off=GO)
        if o is None:o=k;st.append(0.)
        else:
            m=min(mix,(k.n-2)/FPS);st.append((o.n-max(1,min(int(m*FPS),o.n-1,k.n-1)))/FPS);o=join(o,k,mix=m)
    o.st=st;return o
def watch(a,B,t0=0,t1=None,ramp=.3,other=None):
    """eyes on the ball"""
    t=np.arange(a.n)/FPS;t1=a.T if t1 is None else t1;w=ss((t-t0)/ramp+(1 if t0<=0 else 0))*ss((t1-t)/ramp+(1 if t1>=a.T-.01 else 0));q=B if not isinstance(B,Thing) else B.p;q=np.vstack([q,np.repeat(q[-1:],max(0,a.n-len(q)),0)])[:a.n];o=refit(a,look=(q,w));o.shape=a.shape;o.miss=max(a.miss,o.miss if o.miss>.03 else 0);return o
PCH=BOX(hip=(0,.755,0),pitch=-5,bend=-4,fL=(.17,0,.16),fR=(-.17,0,-.10),pR=8,hL=(.07,1.62,.25),oL=((-.12,1,.05),(.0,.25,1)),hR=(-.09,1.58,.22),oR=((.2,1,.05),(.25,.2,1)),eL=(1,-.5,.35),eR=(-1,-.5,.35),sL='g_open',sR='open',look=(0,.8,1))
PDN=dict(PCH,pitch=4,bend=5,hL=(.09,1.12,.27),oL=((-.4,.8,.3),(-.5,-.3,-.8)),hR=(.0,1.12,.29),oR=((.5,.5,.4),(.5,-.2,-.8)),sL='g_mid',look=(0,-.1,1))
SHUF=dict(appr=.4)
def popkeys(c,x=0,z=0,yaw=0,T=None,pose=PCH,lead=.42):
    return [K(0,P(READYG,x,z,yaw,hip=(0,.71,0),pitch=8,bend=6,hL=(.22,.95,.30),hR=(-.2,.9,.26),look=(0,.8,1))),K(max(.12,c-lead),P(pose,x,z,yaw,hL=tuple(np.array(pose['hL'])+[.05,-.22,.04]),hR=tuple(np.array(pose['hR'])+[-.06,-.24,.04]))),K(c-.06,P(pose,x,z,yaw)),K(c,P(pose,x,z,yaw)),K(c+.12,P(pose,x,z,yaw,hL=tuple(np.array(pose['hL'])+[0,-.07,-.0]),hR=tuple(np.array(pose['hR'])+[.05,-.06,.02]),sL='g_mid')),K(c+.55,P(PDN,x,z,yaw)),K(T or c+1.2,P(PDN,x,z,yaw))]
@clip('f10','Who Catches the Pop-Up? (Calling It)')
def f10():
    ca=1.0;R1=runpath([(-3.0,-.5),(-1.9,-.35),(-.25,-.02)],[0,.8,1.9],still=P(READYG,0,0),end=P(READYG),v1=.7,shape=('g_mid','relax'));A=seq(R1,popkeys(ca,0,.0,40,2.2),mix=.25);c=A.st[1]+ca
    R2=runpath([(3.4,-.9),(2.3,-.6),(1.35,-1.1),(.9,-2.1),(1.0,-2.7)],[0,.8,1.6,2.45,3.1],still=P(READYG,0,0),end=P(STAND,0,0,sL='g_mid',look=(0,.5,1)),shape=('g_mid','relax'));T=max(A.T,3.9);A=pad(A,int(T*FPS)+1);n=A.n;Bm=pad(R2,n)
    B=Thing('ball',n);g=A.hand('L',POCKET)[int(c*FPS)];t0=.25;B.at((1.5,1.2,11),t1=t0);B.fly(t0,c,g,p0=(1.5,1.2,11),rps=5);B.held(c,T,A,'L',off=POCKET);A2=watch(A,B,.3,c+.35);B2=watch(Bm,B,.2,c+.2);D=Thing('ball',2)
    return dict(men=[MAN(A2,skin=1),MAN(B2,no=12,skin=0)],things=[B],floor='dirt',shots=[S(.65,1.6,4.6,26,'Ball’s in the air between you. Eyes up, go get it.',SLOW,el=8,who=[0,1]),S(1.3,c+.1,5.2,28,'Yell “Mine! Mine! Mine!” Catch it above your eyes with two hands.',SLOW,el=5,who=[0],hold=.5,at=(None,.98,None)),S(1.0,c+.7,3.2,-34,'The other player hears it and peels off behind.',SLOW,el=12,who=[0,1]),S(.75,c+.8,None,-62,'Outfielders have priority over infielders.',FULL,el=9,who=[0,1],pad=.9)])
UPH=np.array([-.27,1.47,.02])
def ballup(a,t0,t1,off=UPH,ramp=.25):
    """runs with the ball held up by the ear"""
    t=np.arange(a.n)/FPS;P_,M=a.fk();f=M[:,3,:,2]*[1,0,1];hd=np.arctan2(f[:,0],f[:,2]);hd=gf(np.unwrap(hd),10);Y=R.from_euler('y',hd[:,None]);p=Y.apply(np.repeat([[off[0],0,off[2]]],a.n,0))+gf(P_[:,3],4,axis=0)*[1,0,1]+np.c_[0*t,off[1]+(P_[:,3,1]-P_[:,3,1].mean())*.6,0*t];O=np.array([y@hori('R',(.05,1,-.1),(.35,.1,1)) for y in Y.as_matrix()]);w=ss((t-t0)/ramp+(1 if t0<=0 else 0))*ss((t1-t)/ramp+(1 if t1>=a.T else 0));o=refit(a,hR=(p,O,w),poleR=Y.apply(np.repeat([[-1,-.35,-.3]],a.n,0)));o.shape=a.shape.copy();k=slice(int(max(0,t0)*FPS),int(t1*FPS));o.shape[k,3:]=[X('ball'),X('ball'),0];return o
def dartkeys(t,x,z,yaw=0,T=None,go=.9):
    """a short snap throw on the run: let go at t"""
    b=lambda **k:P(BOX(pitch=12,bend=8,hip=(0,.72,.0),fL=(.10,0,.30),fR=(-.10,.02,-.30),pR=44,hL=(.26,.98,.26),sL='g_mid',eR=(-1,-.2,-.2)),x,z,yaw,**k);return [K(0,b(hR=(-.27,1.42,.02),oR=((.05,1,-.1),(.35,.1,1)),sR='ball',fL=(.10,.04,.05),fR=(-.10,0,-.10),pR=20)),K(t,b(hR=(-.16,1.40,.46),oR=((.05,.75,.7),(.1,-.5,1)),sR='ball')),K(t+.10,b(hR=(-.13,1.24,.58),oR=((.05,.05,1),(.1,-1,.1)),sR='open'))]
def rundown(runner=True,after=True):
    """runs hard with the ball up, one short throw, tag"""
    rel=2.13;A=runpath([(0,0),(0,2.6),(0,7.6),(.16,9.0),(1.02,10.5),(1.38,12.0),(1.38,13.7)],[0,.95,1.98,2.29,2.72,3.42,4.35],still=P(READYG,0,0),end=P(STAND,sL='g_mid'),shape=('g_mid','ball'));A=ballup(A,.1,rel+.3)
    # he never stops to throw: the legs keep running and only the upper body makes the dart throw
    A=graft(A,keys(*dartkeys(.30,0,0),off=GO),rel,.30,rel-.30,rel+.34,ramp=(.24,.24));A.shape=np.hstack([A.shape[:,:3],shapes(A.n,[(0,'relax')],[(0,'ball'),(rel+.05,'open',.05),(rel+.4,'relax',.2)])[:,3:]]);zc=11.1;c=rel+.22
    r=runpath([(-.35,14.0),(-.35,13.2),(-.35,11.75)],[0,1.0,1.75],still=P(CATCH,0,0),v1=1.4,shape=('g_mid','relax')) if 0 else None
    F=[K(0,P(CATCH,-.42,0,hip=(0,.72,0),hL=(.12,1.28,.34),hR=(-.12,1.24,.32))),K(.9,P(CATCH,-.42,0,hip=(0,.72,0),hL=(.12,1.28,.34),hR=(-.12,1.24,.32))),K(1.35,P(CATCH,-.42,.55,hL=(.10,1.30,.40),hR=(-.10,1.26,.38))),K(c-.05,P(CATCH,-.42,1.15,hL=(.06,1.22,.44),hR=(-.08,1.2,.42))),K(c,P(CATCH,-.42,1.15,hL=(.06,1.22,.42),hR=(-.08,1.2,.40)))]
    if runner:F+=[K(c+.12,P(CATCH,-.42,1.2,hL=(.02,1.10,.30),hR=(-.03,1.10,.30),sL='g_mid')),K(c+.40,P(CATCH,-.42,1.28,hip=(0,.68,.12),pitch=20,hL=(.02,.96,.53),oL=((-.45,.80,.25),(-.70,-.10,-.70)),hR=(-.13,.95,.45),oR=((.25,.75,.5),(.75,0,.55)),sL='g_mid',sR='ball')),K(c+.62,P(CATCH,-.42,1.28,hip=(0,.69,.10),pitch=17,hL=(.02,.97,.51),oL=((-.45,.80,.25),(-.70,-.10,-.70)),hR=(-.13,.96,.43),oR=((.25,.75,.5),(.75,0,.55)),sL='g_mid',sR='ball')),K(c+1.0,P(CATCH,-.42,1.15,hL=(.05,1.02,.26),hR=(-.02,1.04,.26),sL='g_mid')),K(c+1.7,P(STAND,-.42,1.1,sL='g_mid'))]
    else:
        F+=[K(c+.12,P(CATCH,-.42,1.2,hL=(.02,1.10,.30),hR=(-.03,1.10,.30),sL='g_mid')),K(c+1.6,P(STAND,-.42,1.3,sL='g_mid'))]
    F1=face(keys(*F,off=GO,seed=7),12.9);T=max(A.T,F1.T);n=int(round(max(A.n,F1.n)));A=pad(A,n);F1=pad(F1,n);B=Thing('ball',n);B.held(0,rel,A,'R');B.held(c,(n-1)/FPS,F1,'L',off=POCKET);B.fly(rel,c,rps=3);men=[MAN(A,skin=1),MAN(F1,no=4,skin=0)]
    if runner:
        R_=runpath([(-.55 if 0 else .42,3.6),(.42,5.6),(.42,9.6),(.42,10.55),(.42,10.75)],[0,.7,1.62,2.05,2.6],still=P(STAND,sL='relax',pitch=14,hip=(0,.70,0)),end=P(STAND,sL='relax',hip=(0,.72,0),pitch=4),shape=('relax','relax'));men.append(dict(a=pad(R_,n),no=22,skin=2,hat='helmet',hand='none',team='#8a1f2b',away=True))
    return A,F1,B,men,rel,c,n
@clip('f11','Rundown Defense: One Throw for the Out')
def f11():
    A,F1,B,men,rel,c,n=rundown();bs=[at('base',.0,0,-.5),at('base',0,0,14.0)];return dict(men=men,things=[B]+bs,floor='dirt',shots=[S(.15,rel-.35,4.8,-62,'Run hard right at the runner with the ball up by your ear.',SLOW,el=8,who=[0],follow=(0,.05,.5),room=1.35),S(rel-.55,c+.12,5.0,-70,'Receiver steps in and calls “Now!” Give a short, firm throw.',SLOW,el=9,fit='body',hold=.3),S(c-.05,c+.95,4.0,-94,'Two hands, tag, done. One throw is the goal.',SLOW,el=8,at=(.43,.86,11.0),who=[1,2],fit='body'),S(rel-1.0,c+1.0,None,-28,'One throw for the out.',FULL,el=11,fit=[(-.6,0,6.4),(.6,1.6,6.4),(-.6,0,12.8),(.6,1.7,12.8)],pad=.92)])
@clip('v44','Rundown Footwork (No Runner)')
def v44():
    A,F1,B,men,rel,c,n=rundown(False);bs=[at('base',.0,0,-.5),at('base',0,0,14.0)];return dict(men=men,things=[B]+bs,floor='dirt',shots=[S(.15,rel-.3,5.0,-62,'Sprint at the other base with the ball up where everyone can see it.',SLOW,el=8,who=[0],follow=(0,.05,.5),room=1.35),S(rel-.5,rel+.25,4.6,-76,'When your partner calls “Ball!”, give a short wrist flick.',SLOW,el=8,who=[0],hold=.5,trail=dict(p=path(A),t=(rel-.14,rel+.1))),S(rel,c+1.3,3.8,14,'Keep running, outside the lane, to the end of the line.',SLOW,el=11,at=(None,None,None),balls=True),S(rel-1.1,c+1.2,None,-158,'Next player goes the other way.',FULL,el=10,fit=[(-.6,0,6.0),(.8,1.6,6.0),(-.6,0,12.8),(1.0,1.7,12.8)],pad=.92)])
def still_ball(x,z,kind='ball'):return at(kind,x,.037,z)
def around(pts,ts,field,c,say,cones=(),ball='roll',roll=None,out=None,z=5.5,skin=1,yaw=0,secs=(5,5.2),az=(46,-50),el=(14,10,18),v1=1.6,after=None,balls=(),fol=None,start=P(READYG),chop=1.,**kw):
    """run a path, get around the ball, field it. field: (x,z,yaw) of the fielding pose"""
    x,zf,yw=field;r=runpath(pts,ts,still=start,end=P(READYG),v1=v1,shape=('g_open','relax'),chop=chop);e=pts[-1];q=P(GDN,x,zf,yw);ks=[K(0,P(READYG,e[0],e[1],yw,fL=(.20,0,.0),fR=(-.20,0,-.1))),K(max(.2,c-.14),q,first='R'),K(c,q),K(c+.12,P(GDN,x,zf,yw,sL='g_mid',hR=(.02,.13,.43))),K(c+.45,P(UPB,x,zf,yw,fL=GDN['fL'],fR=GDN['fR']))]
    ks+=after or [K(c+.95,P(UPB,x,zf,yw,fL=GDN['fL'],fR=GDN['fR']))];a=seq(r,ks,mix=.22);cc=a.st[1]+c;n=a.n;g=a.hand('L',POCKET)[int(round(cc*FPS))].copy();g[1]=max(.037,g[1]);men=[MAN(a,skin=skin)];B=Thing('ball',n)
    if ball=='roll':
        rl=roll if roll is not None else max(.4,cc-1.1);p=pad(face(feeder('roll',rl,a.T),z,kw.pop('px',0)),n);B=rolled(n,p,rl,cc,g,first=.6);men.append(dict(a=p,no=12,skin=(skin+1)%3))
    else:B.at((g[0],.037,g[2]),t1=cc)
    B.held(cc,a.T,a,'L',off=POCKET);sw_=min(a.T-.05,cc+.45);B.held(sw_,a.T,a,'R');B.swap(cc+.16,sw_,a,'L',a,'R');a.shape[int(sw_*FPS):,3:]=[X('ball'),X('ball'),0];men[0]['a']=watch(a,B,min(cc-.9,.6),cc+.3);T=a.T;th=[B]+[at('cone',u,0,v) for u,v in cones]+[still_ball(u,v) for u,v in balls]
    return a,cc,men,th,T
@clip('v33','Cone Circle, Then Field')
def v33():
    R0=.80;C=np.array([0,-1.5]);th=np.radians(np.array([180,120,60,0,-60,-120,-165]));pts=[(C[0]+R0*np.cos(q),C[1]+R0*np.sin(q)) for q in th];pts[-1]=(-.62,-1.55);pts.append((-.42,-.95));ts=list(np.linspace(0,2.5,7))+[2.85]
    a,c,men,th_,T=around(pts,ts,(.12,.0,8),.55,None,cones=[(0,-1.5)],skin=2,z=5.6,roll=1.75,chop=.62);return dict(men=men,things=th_,floor='dirt',shots=[S(.1,1.9,4.8,40,'Quick, choppy steps, counterclockwise around the cone.',SLOW,el=16,who=[0]),S(1.9,c+.3,5.4,46,'At the back of the cone the ball gets rolled. Right foot, left foot, field it.',SLOW,el=11,who=[0],hold=.5),S(0,T-.1,None,150,'Keep your momentum going toward first base.',FULL,el=17,balls=True),S(0,T-.1,None,30,'Keep your momentum going toward first base.',FULL,el=20,who=[0])])
@clip('v42','Round the Ball (Cones)')
def v42():
    a,c,men,th_,T=around([(.45,-3.6),(-.35,-3.05),(-.95,-2.1),(-.75,-1.05)],[0,.75,1.45,2.1],(.0,.0,28),.62,None,cones=[(.30,-2.9),(-.28,-2.1),(-.12,-1.2)],skin=1,z=5.4,after=None);return dict(men=men,things=th_,floor='dirt',shots=[S(.1,1.9,5,140,'Ready step, then round the ball. Go around the cones, not at the ball.',SLOW,el=22,who=[0]),S(1.6,c+.45,5.4,52,'Right foot, left foot, field it out front.',SLOW,el=10,who=[0],hold=.5),S(0,T-.1,None,-150,'Finish with your body moving toward first base.',FULL,el=20,balls=True),S(0,T-.1,None,36,'Finish with your body moving toward first base.',FULL,el=16,who=[0])])
@clip('v35','Rolled Ball on the Line')
def v35():
    c=1.75;rel=c+1.38;ks=[K(0,P(READYG,.05,-1.5)),K(.35,P(READYG,.05,-1.5)),K(.90,P(READYG,-.62,-.95,10),first='R'),K(1.17,P(READYG,-.55,-.45,16),first='L'),K(c-.14,P(GDN,0,0,14),first='R'),K(c,P(GDN,0,0,14))]+fun_(c,14)
    return play(ks,c,rel,(-.02,.42),('Step off the line and get around the ball.','Field it, then fire your feet back through toward your target.','10 reps. Never field it flat-footed on the line.'),skin=0,chalk=[[0,-4,0,8]],az=(150,-58),el=(16,9,16),gap=.5,z=7)
def fun_(c,yaw=0,x=0,z=0):
    p=P(GDN,x,z,yaw);g=P(GDN,x,z,yaw,sL='g_mid',hR=(.02,.13,.43));return [K(c+.12,g),K(c+.45,P(UPB,x,z,yaw,fL=GDN['fL'],fR=GDN['fR']))]
def chain(spots,go,skin,dt=(.95,.16,.42),throwpos=False,first=.4):
    """from ball to ball: spots [(x,z,yaw)], go: [(x,z)] path point before each"""
    ks=[K(0,P(READYG,*go[0])),K(first,P(READYG,*go[0]))];t=first;cs=[];at_=go[0];far=lambda a,b,lo:max(lo,.40*float(np.hypot(b[0]-a[0],b[1]-a[1])))
    for i,s in enumerate(spots):
        for w in go[1:] if i==0 else via(spots[i-1],s):t+=far(at_,w,.42);at_=w;ks.append(K(t,P(READYG,w[0],w[1],w[2] if len(w)>2 else s[2],hip=(0,.60,-.02))))
        t+=far(at_,s,.40);at_=s;ks.append(K(t,P(GDN,*s),first='R'));t+=.14;ks.append(K(t,P(GDN,*s)));cs.append(t);t+=.14;ks.append(K(t,P(GDN,*s,sL='g_mid',hR=(.02,.13,.43))));t+=.34;ks.append(K(t,P(UPB,*s,fL=GDN['fL'],fR=GDN['fR'])))
        if throwpos:
            x,z,y=s;r=ry(y);w=lambda a,b:(lambda v:(v[0]+x,0,v[2]+z))(r@[a,0,b]);t+=.42;h=w(0,.60);tp=dict(sideways(),hL=(.44,1.10,.14),hR=(-.40,1.14,-.06),oL=None,yaw=-82+y,tL=-62+y,tR=-88+y,fR=w(-.02,.42),fL=w(.0,.96),hip=(h[0],.71,h[2]),look=('w',*(r@np.array([0,1.2,12]))));ks.append(K(t,tp,first='R'));t+=.30;ks.append(K(t,tp))
    ks.append(K(t+.5,ks[-1][1]));return ks,cs
def via(a,b):
    d=np.array([b[0]-a[0],b[1]-a[1]]);m=np.array(a[:2])+d*.45;return [(m[0],m[1]-.95,b[2])]
@clip('v34','Line Drill: Get Off the Line')
def v34():
    xs=[0,1.9,3.8];ks,cs=chain([(x,0,12) for x in xs],[(-.9,-1.2),(-.55,-.75)],1);a=keys(*ks,off=GO);n=a.n;T=a.T;B=[]
    for x,c in zip(xs,cs):
        g=a.hand('L',POCKET)[int(c*FPS)];b=Thing('ball',n).at((g[0],.037,g[2]),t1=c);b.held(c,min(T,c+.62),a,'L',off=POCKET)
        if c+.62<T:q=b.p[int((c+.62)*FPS)];b.fly(c+.62,min(T,c+1.0),(g[0]+.1,.037,g[2]+.05),rps=1);b.rest(min(T,c+1.0))
        B.append(b)
    lk=np.zeros((n,3));t=np.arange(n)/FPS;lk[:]=[xs[0],.04,.4]
    for x0,x1,c in zip(xs,xs[1:],cs):w=ss((t-c-.6)/.3)[:,None];lk=lk*(1-w)+np.array([x1,.04,.4])*w
    a=watch(a,lk);return dict(men=[MAN(a,skin=1)],things=B,floor='dirt',chalk=[[-2.5,.42,6.5,.42]],shots=[S(.2,cs[0]+.25,5,26,'Step off the line, come around the ball and field it out front.',SLOW,el=14,who=[0],hold=.4),S(cs[0]+.3,cs[1]+.3,4.8,16,'Come back through, drop back off the line and go get the next one.',SLOW,el=16,who=[0],hold=.3),S(0,T-.2,None,20,'Every ball gets its own path. Right foot, left foot.',FULL,el=17,who=[0],follow=(.1,-.12,.1),room=1.45),S(0,cs[1]+.3,None,118,'Every ball gets its own path. Right foot, left foot.',FULL,el=17,who=[0],follow=(.1,-.12,.1),room=1.5)])
@clip('v52','Zigzag Pick-Ups')
def v52():
    sp=[(0,0,14),(1.5,1.7,-14),(.0,3.4,14)];ks,cs=chain(sp[:2],[(-.55,-1.5),(-.75,-.75)],2,throwpos=True);a=keys(*ks,off=GO);n=a.n;T=a.T;B=[]
    for s,c in zip(sp,cs+[99]):
        if c<T:
            g=a.hand('L',POCKET)[int(c*FPS)];b=Thing('ball',n).at((g[0],.037,g[2]),t1=c);b.held(c,c+.28,a,'L',off=POCKET);e=min(T,c+1.35);b.held(c+.48,e,a,'R');b.swap(c+.18,c+.48,a,'L',a,'R')
            if e<T-.4:b.fly(e,e+.42,(s[0]-.25,.037,s[1]+.35),rps=1);b.rest(e+.42)
            for u in(slice(int((c+.45)*FPS),int(e*FPS)),):a.shape[u,3:]=[X('ball'),X('ball'),0]
        else:b=still_ball(s[0],s[1]+.42)
        B.append(b)
    cone=[(.42,-.55),(1.05,1.15),(.45,2.85),(-.5,1.0)];return dict(men=[MAN(a,skin=2)],things=B+[at('cone',u,0,v) for u,v in cone],floor='dirt',shots=[S(.2,cs[0]+.3,4.8,44,'Come around the cone. Right foot, left foot, pick it up.',SLOW,el=14,who=[0],hold=.3),S(cs[0]+.2,cs[0]+1.45,4.4,-50,'Get to your throwing position. Then drop it.',SLOW,el=10,who=[0],hold=.3),S(0,T-.2,None,150,'Go around the next cone and do it again.',FULL,el=22,balls=True),S(0,T-.2,None,24,'Go around the next cone and do it again.',FULL,el=22,who=[0])])
if __name__=='__main__':
    import sys;build(sys.argv[1:])
