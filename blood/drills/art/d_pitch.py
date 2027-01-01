"""Pitching drills. He throws toward +z; a right-hander's belt faces -x on the rubber."""
from fam import *
SHOW=dict(hR=(-.12,1.0,.42),oR=((.25,.12,1),(.2,-1,.15)),eR=(-1,-.5,-.1),look=(-.15,-.8,1))
PT0=dict(no=12,skin=2)
LIFT=.98      # knee at its highest in the recorded pitch
def pw(ts):return warp(pitchact(),ts)
def ramp(*segs):
    """times of the recorded pitch: (from, to, seconds) ..."""
    return np.concatenate([np.linspace(a,b,max(1,int(s*FPS)),endpoint=False) for a,b,s in segs])
def pa(*segs,ball=True):
    ts=ramp(*segs);a=pw(ts);k=np.where(ts>=PREL)[0];r=k[0]/FPS if len(k) else None;from clear import belly;a=belly(a);a.rel=r;return a
def floorline(z0=-.3,z1=1.6,x=0,w=1):return at('tapeline',x,0,(z0+z1)/2,90)
def mitt_man(c,end,z,h=.62,x=0,seed=5,look=None):
    from d_catch import CR
    ks=[K(0,CR),K(max(.2,c-.5),CR,hL=(x*-1,h,.48)),K(c,CR,hL=(x*-1,h,.48)),K(c+.1,CR,hL=(x*-1,h-.01,.42)),K(max(end,c+.8),CR,hL=(x*-1,h-.01,.42))];return face(keys(*ks,off=MO_,seed=seed,look=look),z)
def deliver(a,say,z=12.2,fl=.52,target=(0,.62),shots=None,skin=0,tags=(SLOW,SLOW,FULL),things=(),dry=False,az=(-76,-86),split=None,secs=(5.5,5.5),set='field',floor=None,man={},rubber=True,catch=True,**kw):
    r=a.rel;c=r+fl;from clear import belly;a=belly(a);a.rel=r
    if not dry and catch and a.T<c+.5:a=join(a,hold(a,c+.5-a.T+.05),mix=.04);a.rel=r   # stay until it's caught
    T=min(a.T,r+1.0);th=list(things);men=[MAN(a,skin=skin,**man)]
    if rubber:th.append(at('rubber',-.02,-.012,.16) if 0 else at('rubber',0,-.014,-.02))
    if not dry:
        B=Thing('ball',a.n);B.held(0,r-.012,a)
        if catch:p=mitt_man(c,a.T,z,target[1],target[0]);men.append(dict(a=p,hand='mitt',hat='none',gear=GEAR,**PT0));B.held(c,a.T,p,'L',off=MPOCKET);B.fly(r-.012,c,rps=16,spin=(-1,0,0))
        else:B.fly(r-.012,c+.6*fl/z,(target[0],target[1],z+.6),rps=16,spin=(-1,0,0))
        th.insert(0,B)
    sp=split or r-.75;q=[S(0,sp,secs[0],az[0],say[0],tags[0],who=[0]),S(sp,min(a.T,r+.55),secs[1],az[1],say[1],tags[1],who=[0],**({} if dry else dict(trail=arc_(a,r-.24,r+.2))))]
    if dry:q+=[S(0,T,None,-10,say[2],tags[2],el=8,who=[0]),S(0,T,None,-90,say[2],tags[2],el=8,who=[0])]
    else:q+=[S(0,min(a.T,c+.3),None,-168,say[2],tags[2],el=10,balls=True),S(max(0,r-1.5),min(a.T,r+.6),None,-98,say[2],tags[2],el=6,who=[0])]
    return {**dict(men=men,things=th,set=set,floor=floor,dirt=[] if set!='field' else [[0,.35,1.6,-99],[0,z,1.7,-99]] if not dry else [[0,.35,1.6,-99]],shots=shots or q),**kw}
GEAR=['mask','chest','shins']
def stand_up(a,w,deg):
    """the chest comes forward over the hips, by w"""
    T=R.from_euler('z',(deg*w)[:,None],degrees=True);Q=a.Q.copy();lg={BI(b+s) for b in('thigh','shin','foot','toe') for s in 'LR'}
    for i in range(1,24):
        if i not in lg and i!=BI('head'):Q[:,i]=((T if i>2 else R.from_euler('z',(deg*w*(.4 if i==1 else .75))[:,None],degrees=True))*R.from_quat(Q[:,i])).as_quat()
    o=Act(Q,a.root,a.shape,a.bat,a.off);o.miss=a.miss;return o
@clip('p1','Leg Lift Balance Holds')
def p1():
    L_=.84;a=pa((.42,L_,1.1),(L_,L_+.0001,3.0),(L_,.42,1.2));P_,M=a.fk();n=a.n;t=np.arange(n)/FPS
    # foot hangs under the knee, like a real balance point
    w=ss(np.clip(np.minimum(t/1.1,(a.T-t)/1.2),0,1));k=P_[:,BI('footL')].copy();kn=P_[:,BI('shinL')];tgt=kn+np.array([.02,-.36,.02]);a=stand_up(a,w,11);s=np.sin(t*5)*.004;a=refit(a,feet={'L':k*(1-w[:,None])+tgt*w[:,None]+np.c_[s,s*0,s]})
    return dict(men=[MAN(a,skin=1)],things=[],set='room',shots=[S(0,1.1,3.5,-84,'From the stretch, lift your front knee to your belt.',SLOW),S(1.1,4.1,4.6,-84,'Hold for 3 seconds. Stand tall, hands in the middle.','Hold'),S(1.4,4.1,3.4,-10,'Don’t lean. Eyes on the target.','Hold'),S(0,a.T-.05,None,-60,'10 times. Then 5 with your eyes closed.',FULL)])
@clip('p4','Stride Straight on a Line')
def p4():
    a=pa((.45,2.3,1.85));d=deliver(a,('Line starts at the middle of your back foot and points at the target.','No ball. Do your delivery and stride right down the line.','Did your front foot land on the line?'),dry=True,rubber=False,things=[floorline(-.1,1.7),floorline(.5,1.7)],skin=0)
    L=1.62-.45;d['shots']=[S(0,.8,3.6,-76,'Line starts at the middle of your back foot and points at the target.',SLOW),S(.5,L+.02,5,-14,'No ball. Stride right down the line and land soft.',SLOW,el=14,hold=1.4),S(L-.35,L+.02,3,-60,'Did your front foot land on the line? Toes at the target?','Check it',el=20,hold=1.8,fit=[(-.3,0,-.2),(.3,.55,1.2)]),S(0,a.T-.05,None,-84,'10 in a row on the line.',FULL),S(0,a.T-.05,None,-12,'10 in a row on the line.',FULL,el=10)];d['dirt']=[];return d
def onto(ks,t_in,mix=.3,shape=True,off=GO):
    """key poses that flow into the recorded pitch at t_in; feet and hips are lined up"""
    p=pitchact(t_in,2.33);k=keys(*ks,off=off);d=p.root[0]-k.root[-1];k.root=k.root+[d[0],0,d[2]] if False else k.root;k._P=None;a=join(k,p,mix=mix);a.shape=np.vstack([np.repeat([[X('g_mid'),X('g_mid'),0,X('ball'),X('ball'),0]],a.n-p.n,0),p.shape]);a.rel=a.T-(p.T-p.rel);return a
def lowbal(**k):
    """knee coming down, hands breaking, weight on the back leg"""
    return sideways(**{**dict(yaw=-96,hip=(.0,.70,-.02),fR=(0,0,0),tR=-92,fL=(-.10,.20,.26),pL=10,tL=-60,kL=(.35,.25,1),hL=(.10,1.0,.27),hR=(-.10,.98,.24),bend=6),**k})
@clip('p5','Walk-In Windup Throws')
def p5():
    b=lambda **k:sideways(hL=(.02,1.06,.27),hR=(-.04,1.04,.25),oL=((-.30,.93,.20),(-.75,-.10,-.65)),oR=((.45,.62,.64),(.80,-.10,.59)),eL=(.8,-.75,-.1),eR=(-.8,-.75,-.1),**k);ks=[K(0,b(yaw=-20,fL=(.10,0,-.52),fR=(-.10,0,-.60),tL=-10,tR=-20,hip=(0,.77,-.56))),K(.35,b(yaw=-20,fL=(.10,0,-.52),fR=(-.10,0,-.60),tL=-10,tR=-20,hip=(0,.77,-.56))),K(.85,b(yaw=-44,fL=(.05,0,-.16),fR=(-.10,0,-.60),tL=-50,tR=-34,pR=22,hip=(0,.75,-.30))),K(1.35,b(yaw=-86,fL=(.05,0,-.16),fR=(.0,0,.0),tL=-60,tR=-90,pL=24,hip=(.0,.745,-.04))),K(1.72,b(yaw=-100,fL=(-.20,.42,.02),fR=(.0,0,.0),tL=-90,tR=-90,kL=(.05,.6,1),hip=(-.02,.76,-.03)))]
    a=onto(ks,.92,.22);return deliver(a,('Walk into it: front foot steps, back foot steps behind.','Go right into your leg lift without stopping, then throw.','Keep moving. Don’t rush your arm.'),skin=2,man={},rubber=False,split=1.75,secs=(4.6,5),z=11)
@clip('p7','Changeup Grip Catch')
def p7():
    a=throw(keys(*[K(0,STAND,sR='change',look=('w',0,1.1,8)),K(.25,STAND,sR='change',look=('w',0,1.1,8)),*[(t,{**d,'sR':'change' if d['sR']=='ball' else d['sR']}) for t,d in stepthrow(.83,1.55)]],off=GO),1.55,grip='change')
    g=P(STAND,sL='relax',hL=(.20,.84,.10),sR='change',**SHOW);g2=dict(g,oR=((.75,.25,.55),(.45,-.75,-.3)));k=keys(K(0,g),K(1.1,g),K(2.2,g2),K(3.2,g2),off=GO);A=join(k,a,mix=.4);r=A.T-(a.T-1.55);d=catchplay(None,r,('','Throw it with the same arm speed as your fastball.','Can your partner guess which one is coming?'),act=A,z=8,fl=.52,skin=1,pt=dict(skin=0),grip='change');s=A.hand('R',FBALL['R'])[int(.5*FPS)]
    d['shots']=[S(0,1.1,3.8,-30,'Two middle fingers on top between the seams, squeezed together. Thumb underneath.','The grip',el=34,at=tuple(s),dist=.95,fov=17,drift=8),S(1.1,3.1,3.6,-30,'Ball sits a little deeper in your hand than a fastball.','The grip',el=34,at=tuple(s),dist=.95,fov=17,drift=8)]+[S(r-.6,r+.62,5,-80,d['shots'][1].say,SLOW,who=[0],trail=arc_(A,r-.26,r+.22)),S(r-1.2,min(A.T,r+1.1),None,-24,d['shots'][2].say,FULL,el=9,balls=True),S(r-1.2,min(A.T,r+1.1),None,-158,d['shots'][2].say,FULL,el=9,balls=True)];d['men'][0]['hand']='glove';return d
@clip('p8','Short Bullpen: 20 Pitches')
def p8():
    a=pa((.0,2.33,2.33));a.root=a.root+[0,.155,0];a._P=None;n=a.n;t=np.arange(n)/FPS;f=P1=a.fk()[0];l=ss((t-1.35)/.25)*.12;a.root[:,1]-=l;a._P=None
    d=deliver(a,('Full warm-up first. Then 10 fastballs: 5 to each side of the plate.','5 changeups with the same arm speed.','Last 5: catcher calls the spot. Stay at 20.'),z=14.0,fl=.58,rubber=False,things=[at('mound',0,0,.0),at('plate',0,0,13.2)],skin=1,secs=(5,5));d['dirt']=[[0,.3,2.2,-99],[0,13.6,1.9,-99]];return d
@clip('p9','Pitcher Runs to Cover First Base')
def p9():
    from d_run import runpath
    # mound at 0,0; first base up and to his right... laid out so first is toward +z and the line runs along x
    T=3.4;c=2.35;bag=(0,0,8.2);R_=runpath([(-1.6,0),(-.62,5.0),(-.14,8.2),(-1.2,10.2)],[0,1.75,2.55,3.4]);n=R_.n
    fb=keys(K(0,P(GDN,sL='g_mid',sR='ball')),K(.7,P(UPB,sR='ball')),K(1.3,P(STAND,hR=(-.18,.9,.24),sR='ball',yaw=30)),K(1.75,P(STAND,hR=(-.24,.66,-.1),sR='ball',yaw=20,fL=(.12,0,.26))),K(2.0,P(STAND,hR=(-.05,.92,.44),oR=((0,-.1,1),(0,1,.2)),sR='ball',yaw=14,fL=(.12,0,.26))),K(2.15,P(STAND,hR=(-.04,1.2,.44),sR='open',yaw=14,fL=(.12,0,.26))),K(3.4,P(STAND,yaw=14,fL=(.12,0,.26))),off=GO).move(x=2.4,z=5.2,deg=-32)
    P_,M=R_.fk();t=np.arange(n)/FPS;w=ss((t-1.6)/.35)*ss((3.1-t)/.3);g=P_[:,3]+np.array([.38,.12,.10]);gc=R_.hand('L',POCKET);a=refit(R_,hL=(g,None,w),off=GO);a.shape=shapes(n,[(0,'g_mid'),(1.8,'g_open'),(c+.06,'g_mid')],[(0,'relax')]);B=Thing('ball',n);B.held(0,2.0,fb,'R');B.held(c,a.T,a,'L',pocket=True);B.fly(2.0,c,rps=1)
    return dict(men=[MAN(a,skin=2),MAN(fb,no=3,skin=0)],things=[B,at('base',0,0,8.2)],floor='dirt',chalk=[[.24,-3,.24,8.0]],shots=[S(0,1.5,5,-66,'Ball to the right side? Sprint on a direct angle toward first.',SLOW,el=10,who=[0],follow=(0,0,.4),room=1.1),S(1.4,2.55,6,-60,'Show your glove. Take the throw early and touch the inside of the bag.',SLOW,el=10,who=[0],follow=(.3,.05,.3),room=1.35),S(2.4,3.3,2.6,-60,'Get out of the runner’s way, ready to throw.',SLOW,el=10,who=[0],follow=True,room=1.15),S(0,3.3,None,-155,'Direct angle, full sprint.',FULL,el=14,who=[0],follow=(.5,.1,1.4),room=1.7)])
# two drills in one video, so two clips
@clip('p11a','Find Your Pitch Grips','p11')
def p11a():return grips(0)
@clip('p11b','Backspin Flips on Your Back','p11')
def p11b():return grips(1)
def grips(which):
    g=lambda s:P(STAND,sL='relax',hL=(.20,.84,.10),sR=s,**SHOW);k=keys(K(0,g('ball')),K(1.4,g('ball')),K(1.7,g('two')),K(3.0,g('two')),K(3.3,g('change')),K(4.6,g('change')));n1=k.T
    LY=BOX(hip=(0,.125,0),pitch=-88,bend=2,fL=(.12,0,.48),fR=(-.12,0,.48),tL=4,tR=-4,kL=(.1,1,.2),kR=(-.1,1,.2),hL=('w',.30,.05,-.10),hR=('w',-.13,.52,-.36),oR=(('w',0,1,.1),('w',0,-.1,1)),eR=('w',-.6,0,.8),sL='relax',sR='ball',look='ball')
    r=.7;ks=[K(0,LY)]
    for i in range(2):t=i*1.5;ks+=[K(t+.45,LY,hR=('w',-.13,.46,-.36)),K(t+r,LY,hR=('w',-.13,.62,-.35)),K(t+r+.10,LY,hR=('w',-.13,.64,-.34),oR=(('w',0,.75,.65),('w',0,-.65,.75)),sR='open'),K(t+1.33,LY,hR=('w',-.13,.52,-.36),sR='open',oR=(('w',0,.8,-.5),('w',0,.5,.8))),K(t+1.5,LY,hR=('w',-.13,.47,-.36),sR='ball')]
    f=lambda lk:keys(*ks,look=lk);B0=np.repeat([[-.13,1.0,-.36]],10,0);l=f(B0);A=join(k,l,mix=.02);B=Thing('ball',A.n);d=A.T-l.T;B.held(0,d+r,A);T2=Thing('ball',A.n).held(1.55,3.05,A,q=R.from_rotvec(HF['R'][3]*np.pi/2).as_quat());m_=slice(int(1.55*FPS),int(3.05*FPS));B.q[m_]=T2.q[m_]
    for i in range(2):t=d+i*1.5;B.held(t+1.36,min(A.T,t+1.5+r),A);B.fly(t+r,t+1.36,rps=9,spin=(1,0,0))
    s=A.hand('R',FBALL['R'])[60];kw=dict(el=34,at=tuple(s),dist=.95,fov=17,drift=8)
    if which==0:G=[S(0,1.4,4,8,'Four-seam: two fingers across the horseshoe seam.','Four-seam',**kw),S(1.6,3.0,4,8,'Two-seam: fingers along the narrow seams.','Two-seam',**kw),S(3.2,4.5,4,8,'Changeup: middle fingers on top, deeper in the hand.','Changeup',**kw),S(0,4.5,None,12,'Now find all three without looking.',FULL,el=8,at=(0,1.0,.1),dist=2.6,fov=26)]
    else:G=[S(d+.1,d+1.45,5,-70,'Lie on your back. Hold a four-seam grip above your chest.',SLOW,el=10,balls=True),S(d+.1,d+1.45,5,-20,'Flick it straight up off your fingertips. Watch the seams for clean backspin.',SLOW,el=16,balls=True),S(d+.05,d+2.9,None,-52,'It should come straight back to your hand. 20 flips.',FULL,el=14,balls=True)]
    return dict(men=[dict(a=A,hat='none',skin=0 if which==0 else 1)],things=[B],set='room',shots=G)
@clip('v19','Downhill Stride: Land in a Line')
def v19():
    a=pa((.45,2.25,3.6),(2.25,2.251,.4));a.root=a.root.copy();P_,M=a.fk();t=np.arange(a.n)/FPS;r=ramp((.45,2.25,3.6),(2.25,2.251,.4));up=.17*(1-ss((r-1.25)/.33));f=P_[:,BI('footR')]+np.c_[0*t,.17*(1-ss((r-1.68)/.4)),0*t];l=P_[:,BI('footL')]+np.c_[0*t,.17*(1-ss((r-1.2)/.36)),0*t];a=refit(a,feet={'L':l,'R':f},hips=a.root+np.c_[0*t,up,0*t])
    return dict(men=[MAN(a,skin=1)],things=[at('step',-.0,-.15,-.05),floorline(.5,2.0)],set='field',floor='grass',shots=[S(0,2.0,5,-80,'Stand on a slope or a low step, facing your target. No ball.',SLOW),S(1.6,2.45,5,-20,'Stride downhill, nice and slow.',SLOW,el=12,hold=1.2),S(2.0,2.45,3.4,-55,'Did your front foot land on the line?','Check it',el=20,hold=1.6,fit=[(-.3,0,.2),(.3,.5,1.2)]),S(0,4.0,None,-84,'10 slow reps.',FULL)])
@clip('v20','Towel Drill')
def v20():
    a=pa((.45,2.33,1.88));r=a.rel;h=a.hand('R',FIST['R']);t=np.arange(a.n)/FPS;i=int((r+.055)*FPS);tip=h[i]+np.array([0,-.06,.40])
    # the towel trails the hand and whips through
    N=6;L=.40/N;SUB=16;X_=h[0]+np.c_[np.zeros(N+1),-L*np.arange(N+1),np.zeros(N+1)];V_=X_.copy();dt=1/FPS/SUB;W_=[];pj=a.fk()[0];CAP=[(pj[:,BI(u)],pj[:,BI(v)],q) for u,v,q in(('hips','neck',.185),('thighL','shinL',.10),('thighR','shinR',.10),('shinL','footL',.07))]
    for j in range(a.n):
        for k in range(SUB):
            hp_=h[j-1]+(h[j]-h[j-1])*(k+1)/SUB if j else h[0];nx=X_+(X_-V_)*(1-3.2*dt)+np.array([0,-9.8,0])*dt*dt;V_=X_;X_=nx;X_[:,1]=np.maximum(X_[:,1],.02)
            for _ in range(14):
                X_[0]=hp_
                for e in range(N):
                    d=X_[e+1]-X_[e];l=np.linalg.norm(d)+1e-9;c=d*(1-L/l)*(1. if e==0 else .5);X_[e+1]-=c
                    if e:X_[e]+=c
                for A_,B_,q_ in CAP:   # it lies on him, never in him
                    u=B_[j]-A_[j];w=np.clip((X_[1:]-A_[j])@u/(u@u),0,1);d=X_[1:]-A_[j]-w[:,None]*u;l=np.linalg.norm(d,axis=1)+1e-9;c=(d/l[:,None])*np.maximum(0,q_-l)[:,None];X_[1:]+=c;V_[1:]+=c
                # cloth holds a soft curve: it never folds sharply back on itself
                for e in range(N-1):
                    d=X_[e+2]-X_[e];l=np.linalg.norm(d)+1e-9
                    if l<1.5*L:X_[e+2]+=d/l*(1.5*L-l)*.3;V_[e+2]+=d/l*(1.5*L-l)*.3
        W_.append(X_.copy())
    W_=gf(np.array(W_),.8,axis=0);W_[:,0]=h;tw=[]
    for e in range(N+1):
        q=Thing('node',a.n);q.p=W_[:,e];q.on[:]=1;tw.append(q)
    hit=W_[int((r+.09)*FPS),N]
    hy=float(np.clip(hit[1]-.03,.55,1.0));print('hit',hit,hy)
    b=P(STAND,sL='grip',hip=(0,.70,0),bend=16,pitch=6,fL=(.2,0,.06),fR=(-.2,0,-.10),hR=(-.10,hy,.42),hL=(-.085,hy+.01,.34),sR='grip',look=('w',0,.9,1));m=face(keys(K(0,b),K(r+.085,b),K(r+.17,b,hR=(-.10,hy-.07,.41),hL=(-.085,hy-.02,.34)),K(r+.5,b),K(a.T,b),seed=2),hit[2]+.47+.42,hit[0]-.10)
    bt=Thing('shortbat',m.n);hh=m.hand('R',FIST['R']);hl=m.hand('L',FIST['L']);dr=nrm(gf(hh-hl,2,axis=0));bt.p=(hh+hl)/2-dr*.12;bt.q=np.array([R.align_vectors([e,[1,0,0]],[[0,1,0],[1,0,0]],weights=[1e3,1])[0].as_quat() for e in dr]);bt.on[:]=1
    a.shape[:,3:]=[X('fist'),X('fist'),0]
    return dict(men=[MAN(a,skin=2),dict(a=m,**PT0)],things=[*tw,bt],lines=[dict(p=[on_thing(e,0,0,0) for e in range(7)],w=.085,h=.004,col='#f2f2f4',up=[1,0,0],cloth=1)],set='field',shots=[S(0,r-.7,3.6,-80,'Hold a hand towel like a ball. A helper holds a bat out in front.',SLOW,who=[0]),S(r-.7,r+.45,6,-86,'Do your delivery and snap the towel down onto the target.',SLOW,hold=.8),S(0,r+.55,None,-86,'Finish with your chest over your front knee.',FULL,hold=.8),S(0,r+.55,None,70,'Hit it? Move the target back a little.',FULL,el=9,hold=.8)])
def split_hold(id,name,say,mk,skin=0,**kw):
    @clip(id,name)
    def f():
        ks,r,lead=mk();a=throw(keys(*ks,off=GO),r,lead,kw.get('end',.9),ramp=kw.get('ramp',(.3,.4)));T=min(a.T,r+1.0);d=deliver(a,say,z=kw.get('z',9),fl=kw.get('fl',.42),skin=skin,rubber=False,split=r-kw.get('cut',.55),secs=kw.get('secs',(5,5.6)),az=kw.get('az',(-80,-86)),catch=False,shots=None,things=[at('net',0,0,kw.get('z',9)+.1,180)],target=(0,.95),dirt=[]);d['shots'][-1]=S(0,T,None,-22,say[2],FULL,el=8,who=[0]);return d
T_ARMS=dict(hL=(.50,1.10,.12),hR=(-.36,1.22,-.10),oR=((.2,1,.2),(0,.1,-1)),eR=(-1,.05,-.1),oL=None)
SP=lambda **k:sideways(**{**dict(fR=(0,0,-.40),fL=(.02,0,.42),tL=-6,tR=-80,hip=(0,.665,.02),yaw=-76),**k})
def _v22():
    r=2.2;b=SP(yaw=-34,**T_ARMS,pR=20);return [K(0,b),K(1.4,b),K(r-.15,b,hip=(0,.67,.10),yaw=-26,pR=28),K(r,b,yaw=-2,pitch=6,hip=(0,.675,.17),pR=44,tR=-42),K(r+.25,b,yaw=14,pitch=16,hip=(0,.68,.24),pR=54,tR=-26),K(r+1.8,b,yaw=14,pitch=16,hip=(0,.68,.25),pR=54,tR=-26,hR=(.02,.56,.40),hL=(.24,.86,.12),sR='relax')],r,.5
split_hold('v22','Finish Drill',('Start in your split stance, hips turned, arm up and ready.','Bring your arm through nice and slow, and finish the pitch.','Hold your finish. Head still.'),_v22,skin=0,z=5,fl=.34,end=1.6)
def _v23():
    b=SP(**T_ARMS);ks=[K(0,b),K(.5,b)];t=.5
    for i in range(2):ks+=[K(t+.42,b,hip=(0,.67,.14),fL=(.02,0,.42)),K(t+.84,b,hip=(0,.665,-.12),fL=(.02,.06,.34),pL=4),K(t+1.1,b,hip=(0,.665,-.08),fL=(.02,0,.42))];t+=1.1
    r=t+1.0;ks+=[K(t+.35,b,hip=(0,.67,.10)),K(t+.65,b,hip=(0,.66,-.12),fL=(.02,.07,.36)),K(r-.14,b,yaw=-50,hip=(0,.66,.12),pR=20),K(r,b,yaw=-4,pitch=8,hip=(0,.67,.20),pR=46,tR=-44),K(r+.24,b,yaw=16,pitch=16,hip=(0,.70,.30),pR=58,tR=-20),K(r+1.0,b,yaw=6,pitch=10,hip=(-.03,.72,.34),fR=(-.20,0,.20),pR=6,tR=-12,hR=(-.18,.92,.26),hL=(.2,.95,.26),sR='relax')];return ks,r,.42
split_hold('v23','Scarecrow (Stride and Separate)',('Stride feet, arms up in the power position. Rock up, back, tap. Do it twice.','On the third one, throw.','Up, back, tap.'),_v23,skin=2,ramp=(.25,.35),secs=(6,5))
def lb(id,name,say,pump=0,skin=0,secs=(5,5.5)):
    @clip(id,name)
    def f():
        b=lowbal();ks=[K(0,b),K(.8,b)];t=.8
        for i in range(pump):ks+=[K(t+.26,b,fL=(-.18,.40,.18),hip=(0,.735,-.03),hL=(.07,1.10,.25),hR=(-.05,1.09,.24)),K(t+.56,b,fL=(-.08,.16,.28),hip=(0,.685,-.02))];t+=.56
        ks.append(K(t+.05,b));a=onto(ks,1.20,.26);n=int(.7*FPS);a=join(a,hold(a,.6),mix=.04);a.rel=t+.05+PREL-1.2-.26+.26-.26+.0;h=a.fk()[0];v=np.linalg.norm(np.diff(a.hand('R',FBALL['R']),axis=0),axis=1);a.rel=v.argmax()/FPS-.005
        return deliver(a,say,z=11,fl=.48,skin=skin,split=a.rel-.55,secs=secs,az=(-84,-86))
lb('v24','Low Balance Drive',('Start with your knee coming down and your hands breaking. Weight on your back leg.','Stride, separate and throw.','Hold your balance at the finish.'),skin=1)
lb('v25','Load and Go',('Start at low balance. Pump up and down three times.','Then go right into your delivery.','Hold your balance at the end.'),3,skin=2,secs=(6,5))
@clip('v26','Leg Lift Drill')
def v26():
    a=pa((.3,LIFT,.9),(LIFT,2.33,1.35));P_,M=a.fk();r=ramp((.3,LIFT,.9),(LIFT,2.33,1.35))
    return deliver(a,('Lift your knee and let the lead foot go back.','Then ride it forward through a dry delivery.','10 slow, then 5 at game speed.'),dry=True,skin=0,split=.95,secs=(5,5.5),set='field')
@clip('v27','Wall Drill (Stay Closed)')
def v27():
    a=pa((.45,2.25,3.4));w=.62
    return dict(men=[MAN(a,skin=1)],things=[at('homewall',w,0,.6,-90)],set='cage',shots=[S(0,1.4,4.2,-52,'Set up close to a wall on your glove side.',SLOW,el=8),S(1.2,3.0,6,-60,'Go slowly. If you open up too soon, you’ll touch the wall.',SLOW,el=8),S(0,3.3,None,-150,'10 slow reps without touching.','Slow',el=10),S(1.2,3.3,None,-90,'10 slow reps without touching.','Slow',el=8)])
if __name__=='__main__':
    import sys;build(sys.argv[1:])
