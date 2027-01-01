"""Infield plays with a throw or a flip to somebody: relays, double plays, slow rollers."""
from fam import *
from d_run import runpath,cyc
from d_field import appr,fun,both
CHS=P(CATCH,hL=(.20,1.13,.42),hR=(.02,1.08,.38),fL=(.19,0,.12),fR=(-.17,0,-.10),hip=(.02,.74,.03))
def turn_throw(c,rel,x=0,z=0,yaw=-128,stride=.62,hop=0,start=0,base=CHS,fin=.65):
    """catch over the glove-side shoulder facing back, turn to the glove side, throw to +z"""
    b=P(base,x,z,yaw,look='ball');r=P(READYG,x,z,yaw-12,hip=(0,.70,-.03),pitch=12,bend=10,hL=(.15,1.05,.36),hR=(-.10,1.05,.34),look='ball');g=P(base,x,z,yaw+14,sL='g_mid',hL=(.10,1.05,.27),hR=(.0,1.05,.27),look=('w',0,1.2,12))
    k=[K(start,r),K(max(start+.2,c-.55),r),K(c-.04,b),K(c,b),K(c+.16,g)]
    return k+stepthrow(rel-.42,rel,stride,(x-.02,z-.24+hop),settle=fin)[(0 if rel-c>.62 else 1):]
def ballpath(B,men_events):
    """men_events: list of ('hold',a,side,t0,t1) and ('fly',t0,t1,opts)"""
    for e in men_events:
        if e[0]=='hold':B.held(e[3],e[4],e[1],e[2],off=POCKET if e[2]=='L' else None)
    for e in men_events:
        if e[0]=='fly':B.fly(e[1],e[2],**e[3])
        elif e[0]=='swap':B.swap(e[1],e[2],e[3],e[4],e[5],e[6])
    return B
def thrower(rel,T,start=0,**k):
    ks=stepthrow(max(.05,rel-.62),rel);ks=[K(0,ks[0][1])]+ks+([K(T,ks[-1][1])] if T>ks[-1][0]+.05 else []);return throw(keys(*ks,off=GO,seed=5),rel)
def pad(a,n):return a if a.n>=n else join(a,hold(a,(n-a.n)/FPS+.05),mix=.03)
def relay(zs,zt,say,c=1.75,quick=.82,skin=1,secs=(4.6,5.2),set='field',floor=None,extra=None,yaw=-128,az=(-120,-72),fl=(.62,.5),**kw):
    """thrower far behind at zs, target at zt, our man in the middle"""
    rel=c+quick;c2=rel+fl[1];T=c2+1.0;r0=c-fl[0];s=thrower(r0,T,).move(z=zs,x=.1);p=face(catcher_of(c2,T,1.12,seed=6),zt);ks=turn_throw(c,rel,yaw=yaw);ks.append(K(max(T,ks[-1][0]+.05),ks[-1][1]));T=ks[-1][0]
    g=glove_at(ks,c);n=int(round(T*FPS))+1;B=Thing('ball',n);s=pad(s,n);p=pad(p,n);B.held(0,r0,s,'R');B.fly(r0,c,g,rps=14,spin=(-1,0,0));a0=keys(*ks,off=GO,look=B.p.copy());a=throw(a0,rel,min(.5,quick-.18),.6,ramp=(.18,.3));k=int((c+.16)*FPS);a.shape[:k,3:]=a0.shape[:k,3:]
    ballpath(B,[('hold',s,'R',0,r0),('hold',a,'L',c,c+.16),('hold',a,'R',c+.16,rel-.012),('hold',p,'L',c2,T),('swap',c+.12,c+.30,a,'L',a,'R'),('fly',r0,c,dict(rps=14,spin=(-1,0,0))),('fly',rel-.012,c2,dict(rps=14,spin=(-1,0,0)))])
    return {**dict(men=[MAN(a,skin=skin),MAN(s,no=12,skin=2),MAN(p,no=4,skin=0)],things=[B],set=set,floor=floor,shots=[S(max(0,c-.75),c+.14,secs[0],az[0],say[0],SLOW,el=9,who=[0],hold=.5,balls=False),S(c+.10,rel+.55,secs[1],az[1],say[1],SLOW,el=8,who=[0],trail=arc_(a,rel-.24,rel+.2)),S(max(0,c-.9),rel+.6,None,-84,say[2],FULL,el=10,who=[0]),S(0,T-.25,None,-160,say[2],FULL,el=15,balls=True)]),**kw}
@clip('v18','Relay Catch: Turn to Your Glove Side')
def v18():return relay(-7.5,7.5,('Move your feet so the ball gets to your glove-side shoulder.','Catch it, turn to your glove side and throw to the target.','If it will bounce, go get it or back up. No in-between hops.'))
@clip('t11','Relay Race Throwing Line')
def t11():return relay(-7,7,('Hands up, yell “Hit me!” Give a big target.','Catch it turning. Quick feet, right to the next player.','Down the line and back, as fast as clean throws let you.'),c=1.55,quick=.72,skin=2,fl=(.45,.4))
@clip('v38','Second Base Pivot Throw')
def v38():
    c=1.35;rel=c+.80;c2=rel+.5;T=c2+1.05;ks=turn_throw(c,rel,x=0,z=0,yaw=-112,base=P(CHS,hL=(.10,1.10,.42),hR=(-.02,1.08,.40)));ks.append(K(max(T,ks[-1][0]+.05),ks[-1][1]));T=ks[-1][0];n=int(round(T*FPS))+1
    r0=.80;f=pad(feeder('toss',r0,T,seed=5),n).move(x=-3.6,z=-1.5,deg=68);p=face(pad(catcher_of(c2,T,1.12,seed=6),n),8.2);g=glove_at(ks,c);B=Thing('ball',n);B.held(0,r0,f,'R');B.fly(r0,c,g,rps=3);a0=keys(*ks,off=GO,look=B.p.copy());a=throw(a0,rel,.55,.6,ramp=(.18,.3));k=int((c+.16)*FPS);a.shape[:k,3:]=a0.shape[:k,3:]
    ballpath(B,[('hold',a,'L',c,c+.16),('hold',a,'R',c+.16,rel-.012),('hold',p,'L',c2,T),('swap',c+.12,c+.30,a,'L',a,'R'),('fly',r0,c,dict(rps=3)),('fly',rel-.012,c2,dict(rps=14,spin=(-1,0,0)))])
    return dict(men=[MAN(a,skin=1),dict(a=f,no=12,skin=2),MAN(p,no=4,skin=0)],things=[B,at('base',-.05,0,-.30)],floor='dirt',shots=[S(.35,c+.2,4.6,-110,'Catch the feed and roll your weight into your right hip.',SLOW,el=9,who=[0],hold=.4),S(c+.1,rel+.55,5.4,-74,'Throw uphill, to your partner’s chest. Don’t spike it down.',SLOW,el=8,who=[0],trail=arc_(a,rel-.24,rel+.2)),S(.3,rel+.6,None,-84,'8 throws.',FULL,el=10,who=[0]),S(0,T-.3,None,-140,'8 throws.',FULL,el=14,balls=True)])
# ---------- after a ground ball ----------
def play(ks,c,rel,back,say,roll=.7,z=6.8,stride=.62,fl=.46,skin=1,set='field',floor='dirt',secs=(5,5.6),az=(44,-58),run=None,things=(),ease=1.12,fol=None,arc=True,end=None,az3=(-70,158),el=(8,9,13),pz=None,sp=None,gap=.35,lead=.5,x0=0,st=None,**kw):
    """field it, footwork, throw. run: an Act that comes before the keys (already in the right place)"""
    ks=[k for k in ks if k[0]<=c+gap+.01];ks=ks+(st or stepthrow(rel-.62,rel,stride,back));off=0
    T=ks[-1][0];d0=lambda lk:keys(*[(t-ks[0][0],d) for t,d in ks],off=GO,look=lk)
    def whole(lk):
        s=int(round(ks[0][0]*FPS));k=d0(lk[s:] if len(lk)>s+1 else lk)
        if run is None:return k
        return join(run,k,mix=.2)
    q=np.repeat([[0,.05,2.]],2,0);A0=whole(q);sh=run.T+0-.2 if run is not None else 0;dt=(sh-ks[0][0]) if run is not None else 0;c,rel,T=c+dt,rel+dt,A0.T;c2=rel+fl;roll=max(.3,roll+dt)
    g=A0.hand('L',POCKET)[int(round(c*FPS))].copy();g[1]=max(g[1],.037);p=face(feeder('roll',roll,T),pz or z);n=A0.n;p=pad(p,n);B=rolled(n,p,roll,c,g,ease=ease)
    lk=B.p.copy();a0=whole(np.vstack([np.repeat(lk[:1],max(0,int(round(-dt*FPS))),0),lk[max(0,int(round(dt*FPS))):]]) if dt else lk);a=throw(a0,rel,lead,.6,ramp=(.2,.3));k=int((c+.3)*FPS);a.shape[:k,3:]=a0.shape[:k,3:]
    B.held(c,c+.35,a,'L',off=POCKET);B.held(c+.35,rel-.012,a);B.swap(c+.16,c+.40,a,'L',a,'R')
    u=roll+1.0;p=pad(restep(join(cut(p,0,u),face(catcher_of(max(.5,c2-u+.35),max(.6,T-u+.35),1.1),pz or z),mix=.35),u-.35,u),n);B.held(c2,T,p,'L',pocket=True);B.fly(rel-.012,c2,rps=14,spin=(-1,0,0));sp=c+.08 if sp is None else sp+dt
    f=dict(follow=fol,room=1.25) if fol is not None else {};s0=max(0,c-1.3)
    return {**dict(men=[MAN(a,skin=skin),MAN(p,**PT)],things=[B,*things],floor=floor,set=set,shots=[S(s0,sp,secs[0],az[0],say[0],SLOW,el=el[0],who=[0],hold=.4,**f),S(sp,min(T,rel+.45),secs[1],az[1],say[1],SLOW,el=el[1],who=[0],trail=arc_(a,rel-.24,rel+.2) if arc else None,**f),S(s0,min(T,rel+.6),None,az3[0],say[2],FULL,el=el[2],who=[0],**f),S(0,min(T,c2+.4),None,az3[1],say[2],FULL,el=el[2],balls=True)]),**kw}
OUTF=P(GDN,fL=(.10,0,.34),fR=(-.20,0,-.24),tL=6,tR=-40,pR=26,hip=(-.02,.53,.02),yaw=8,pitch=46,bend=30,hL=(.30,.09,.42),oL=((.0,-.62,1),(-.05,.85,.55)),hR=(.05,.34,.40),oR=((.4,-.1,1),(.3,-.9,-.1)))
def outup(x=0,z=0):return P(UPB,x,z,fL=(.10,0,.34),fR=(-.20,0,-.24),pR=20,tR=-40,hip=(-.02,.66,.04))
@clip('v17','Outfield Pro Step')
def v17():
    c=1.7;rel=c+1.12;ks=[K(0,P(READYG,0,-.9)),K(.45,P(READYG,0,-.9)),K(c-.14,OUTF,first='R'),K(c,OUTF),K(c+.12,OUTF,sL='g_mid',hR=(.20,.14,.44)),K(c+.34,outup())]
    st=[K(rel-.44,sideways(fR=(.26,0,.12),fL=(.10,.0,.36),hip=(.16,.71,.26)),first='R'),*stepthrow(rel-.62,rel,.66,(.24,.12))[1:]]
    return play(ks,c,rel,(.24,.12),('Field it outside your glove-side foot, nice and low.','Throwing-side foot steps behind your glove-side foot. That gets you turned.','Then throw. 8 reps.'),floor=None,z=8,skin=0,st=st,az=(46,-66))
@clip('f8','Charge the Slow Roller')
def f8():
    r=runpath([(0,-6.2),(0,-4.2),(0,-.75)],[0,.75,1.55],still=P(READYG,0,0),v1=3.4,shape=('g_open','relax'),phase=.36)
    CH=P(OUTF,0,0,fL=(.09,0,.12),fR=(-.13,.07,-.52),pR=58,kR=(-.1,-.2,1),hip=(-.02,.52,-.12));c=.55;rel=c+.82
    G2=P(BOX(),0,0,yaw=-34,pitch=30,bend=20,hip=(-.04,.68,.40),fL=(.09,.05,.20),pL=40,fR=(-.12,0,.62),tR=-52,hL=(.10,.80,.28),hR=(-.02,.82,.27),oL=UPB['oL'],oR=UPB['oR'],sL='g_mid',sR='ball',look=('w',0,1.1,12))
    ks=[K(0,P(CH,0,-.25,fL=(.09,.09,-.10),pL=8,fR=(-.13,0,-.52),pR=30,hip=(-.02,.60,-.40),hL=(.28,.34,.42))),K(c-.12,CH,lift=1.2,first='L'),K(c,CH),K(c+.10,CH,sL='g_mid',hR=(.16,.14,.42)),K(c+.36,G2,first='R')]
    st=[K(rel-.12,sideways(yaw=-42,pitch=14,fR=(-.12,0,.62),pR=16,tR=-60,fL=(.02,0,1.36),tL=-4,hip=(-.03,.66,1.02),look=('w',0,1.1,12)),first='L',lift=1.3),K(rel,sideways(yaw=-2,pitch=18,fR=(-.12,.02,.70),pR=48,tR=-40,fL=(.02,0,1.36),tL=0,hip=(-.02,.67,1.24),look=('w',0,1.1,12))),K(rel+.32,sideways(yaw=22,pitch=22,bend=14,fR=(-.16,0,1.95),pR=0,tR=-6,fL=(.02,.04,1.40),pL=46,hip=(-.05,.67,1.72),hL=(.24,.9,.2),hR=(-.02,.72,.42),sR='open'),first='R',lift=1.4),K(rel+.72,P(STAND,0,2.4,hip=(0,.74,0),pitch=10,sR='relax'),first='L'),K(rel+1.2,P(STAND,0,2.45,sR='relax'))]
    return play(ks,c,rel,None,('Go get it. Charge hard, then small steps as you get there.','Field it outside your glove-side foot. Next step, throw on the run.','Don’t stop your feet. 5 reps.'),run=r,st=st,roll=-.75,z=9.5,fl=.5,skin=2,fol=(0,-.12,.15),lead=.34,secs=(4.8,5.6),az=(50,-62),gap=.36)
# ---------- flips ----------
UND=lambda d,**k:dict(oR=(('w',d[0]*.95,.25,d[1]*.95),('w',0,1,.05)),**k)
def flip_keys(c,t,x,z,d,feet,style='palm',G=None,follow=.5,low=0):
    """from the fielding pose at c to a flip toward d=(dx,dz), let go at t. feet: (left, right) at the release"""
    yw=np.degrees(np.arctan2(d[0],d[1]));d=nrm([d[0],0,d[1]]);W_=lambda p:('w',*[round(float(q),4) for q in p]);fl,fr=feet;hx=(np.array(fl)+np.array(fr))/2;hip=np.array([hx[0],.62-low,hx[2]])+d*.04
    G=G or P(UPB,x,z);b=lambda **k:BOX(**{**dict(yaw=yw*.55,pitch=22+low*60,bend=16,hip=tuple(hip),fL=tuple(fl),fR=tuple(fr),tL=yw*.6+10,tR=yw*.6-14,look=W_(np.array([hip[0],1.0,hip[2]])+d*3),hL=W_(hip+[-d[2]*.0,.12,.0]+d*.12+np.array([d[2],0,-d[0]])*.26+[0,.05,0]),sL='g_mid',sR='ball'),**k});rt=-np.array([d[2],0,-d[0]])
    if style=='palm':
        h0=hip+[0,-.10,0]-d*.20+rt*.20;h1=hip+[0,.06,0]+d*.46+rt*.13;h2=hip+[0,.40,0]+d*.52+rt*.10;o0=((W_(d*.5+np.array([0,-.8,0]))),W_(d*.9+np.array([0,.3,0])));o1=(W_(d+np.array([0,.05,0])),W_(np.array([0,1,0])+d*.25));o2=(W_(d*.7+np.array([0,.8,0])),W_(np.array([0,.6,0])-d*.7));e=(-.6,-.5,-.6)
    elif style=='dart':
        fw=np.array([0,0,1.]);   # the ball goes from the glove straight at the target, in front of him, never behind his back
        h0=hip+[0,.20,0]+d*.08+fw*.27;h1=hip+[0,.25,0]+d*.52+fw*.13;h2=hip+[0,.29,0]+d*.58+fw*.10;o0=(W_(d+np.array([0,-.3,0])),W_(np.array([0,1,0])+d*.2));o1=(W_(d+np.array([0,.1,0])),W_(np.array([0,.8,0])+d*.35));o2=(W_(d+np.array([0,-.1,0])),W_(np.array([0,-.2,0])+d*.6+rt*-.5));e=(-1,-.1,-.4)
    else:   # backhand: elbow up, thumb down, push it across
        h0=hip+[0,.20,0]-d*.08+np.array([0,0,.26]);h1=hip+[0,.24,0]+d*.44+np.array([0,0,.20]);h2=hip+[0,.27,0]+d*.50+np.array([0,0,.16]);o0=(W_(d*.4+np.array([0,-.2,.9])),W_(d+np.array([0,0,-.1])));o1=(W_(d*.5+np.array([0,-.5,.6])),W_(d));o2=(W_(d*.8+np.array([0,-.5,.4])),W_(d*.6+np.array([0,-.8,0])));e=(-1,.6,.0)
    if style=='dart':b2=b;b=lambda **k:b2(**{**dict(hL=W_(hip+[0,.12,0]-d*.20+np.array([0,0,.25]))),**k})   # the glove gets out of the way of the throwing hand
    if style=='back':b0=b;b=lambda **k:b0(**{**dict(yaw=yw*.12,eR=e,look=W_(np.array([hip[0],1.0,hip[2]])+d*3)),**k})
    E_=dict(eR=e) if style!='back' else {}
    if style=='palm':E_.update(hL=W_(hip+[0,-.02+low*.3,0]+d*.22-rt*.12),oL=(W_(d*.75+np.array([0,-.65,0])),W_(rt+np.array([0,.25,0])-d*.3)),eL=(.9,.1,-.5))     # glove tucked by the front hip, out of the way
    n1=hip+d*follow;ff=dict(fL=tuple(np.array(fl)+d*follow*(1.25 if (np.array(fl)-fr)@d<0 else .35)),fR=tuple(np.array(fr)+d*follow*(1.25 if (np.array(fl)-fr)@d>=0 else .35)))
    return [K(t-.22,b(hR=W_(h0),oR=o0,**E_)),K(t,b(hR=W_(h1),oR=o1,**E_)),K(t+.12,b(hR=W_(h2),oR=o2,sR='open',**E_)),K(t+.62,b(**{**dict(hip=tuple(n1+[0,.08,0]),pitch=12,bend=10,hR=W_(n1+[0,.40,0]+d*.40+rt*.12),oR=o2,sR='relax',yaw=yw*.7,**ff),**{**E_,**(dict(hL=W_(n1+[0,.10,0]+d*.22-rt*.14)) if style=='palm' else {})}}),first='L' if (np.array(fl)-fr)@d<0 else 'R')]
def base_man(c,T,x,z,deg,seed=6,h=1.1,style=None,no=12):
    """comes to the bag and shows two hands"""
    return catcher_of(c,T,h,seed=seed).move(x=x,z=z,deg=deg)
def flipplay(style,d,dist,say,feet,cx=0,skin=1,c=1.6,t=.88,low=0,pose=GDN,x=0,z=0,roll=.55,fl=.42,secs=(4.6,5.6),az=(40,20),base=True,who2=None,az3=(-20,40),z0=-.75,h=1.12,pre=None,up=.36,follow=.5,**kw):
    d=np.array(nrm([d[0],0,d[1]]));rel=c+t;c2=rel+fl;ks=(pre or appr(c,x,z,z0,pose=pose))+[K(c+.11,P(pose,x,z,sL='g_mid',hR=(.02,.13,.43) if pose is GDN else pose['hR'])),K(c+up,P(UPB,x,z,fL=pose['fL'],fR=pose['fR']))]
    ks+=flip_keys(c,rel,x,z,(d[0],d[2]),feet,style,follow=follow,low=low);T=max(c2+1.0,ks[-1][0]+.3);ks.append(K(T,ks[-1][1]));n=int(round(T*FPS))+1
    g=glove_at(ks,c);g[1]=max(g[1],.037);p=pad(face(feeder('roll',roll,T),6.6),n);bp=np.array([x,0,z])+d*dist;m=pad(base_man(c2,T,bp[0],bp[2],np.degrees(np.arctan2(-d[0],-d[2])),h=h),n);B=rolled(n,p,roll,c,g);a=keys(*ks,off=GO,look=B.p.copy())
    B.held(c,c+up-.05,a,'L',off=POCKET);B.held(c+up-.05,rel,a);B.swap(c+.13,c+up-.02,a,'L',a,'R');B.held(c2,T,m,'L',pocket=True);B.fly(rel,c2,rps=.4)
    ths=[B]+([at('base',*(bp+d*-.16+np.array([0,0,-.22])),0)] if base else []);tr=dict(p=path(a),t=(rel-.2,rel+.1))
    return {**dict(men=[MAN(a,skin=skin),MAN(m,no=4,skin=0),dict(a=p,no=12,skin=2)],things=ths,floor='dirt',shots=[S(max(0,c-1.1),c+.3,secs[0],az[0],say[0],SLOW,el=9,who=[0],hold=.3),S(c+.2,rel+.35,secs[1],az[1],say[1],SLOW,el=8,who=[0],trail=tr,hold=.5),S(.1,T-.2,None,az3[0],say[2],FULL,el=11,who=[0,1],balls=False),S(.1,T-.2,None,az3[1],say[2],FULL,el=11,who=[0,1])]),**kw}
@clip('f9a','Double Play Flip: Shortstop to Second','f9')
def f9a():return flipplay('palm',(1,.0),3.0,('Shortstop: field it out front with two hands.','Show the ball, then flip it underhand, chest high. Palm up, stiff wrist.','Follow your flip toward the bag. 10 each.'),((.44,0,.12),(-.18,0,.0)),skin=1,follow=.42,az=(40,-6),az3=(12,-14))
@clip('f9b','Double Play Flip: Second Base to Shortstop','f9')
def f9b():return flipplay('back',(-1,.0),2.6,('Second base: field it out front with two hands.','Close flip? Backhand it. Elbow up, thumb down, push it at the chest.','Follow your flip. 10 each.'),((.24,0,.08),(-.42,0,.0)),skin=2,follow=.45,az=(40,8),az3=(-12,16))
@clip('v37','Power Flip From Second')
def v37():
    x=.95;pre=[K(0,P(READYG,0,-.6)),K(.35,P(READYG,0,-.6)),K(1.30,P(FOREH,x,0,tL=40),first='R'),K(1.6,P(FOREH,x,0,tL=40))]
    return flipplay('dart',(-1,.05),4.4,('You’re moving away from the base. Reach and field it.','Stay low. Push off your left leg and dart your fingers at your partner’s chest.','Quick and firm, not a lob. 8 reps.'),((x+.30,0,.18),(x-.42,0,.05)),pose=FOREH,x=x,pre=pre,skin=0,low=.10,fl=.34,follow=.5,t=.78,az=(36,0),az3=(162,-34),up=.34)
@clip('v36','Palm-Up Flip')
def v36():
    # three in a triangle; each catches, points a foot, flips and follows
    r=1.55;ang=[90,210,330];per=1.55;fl=.40;hold_=per-fl;c0=.9;n=int(5.6*FPS)+1;pos=[np.array([r*np.cos(np.radians(q)),0,r*np.sin(np.radians(q))]) for q in ang];men=[];T=5.6
    def one_(c,seed):
        # facing +z; the toss comes from +30 on one side, the flip goes to -30
        sr=np.radians(30);frm=np.array([np.sin(sr),0,np.cos(sr)]);to=np.array([-np.sin(sr),0,np.cos(sr)]);b=P(READYG,0,0,hip=(0,.70,-.04),pitch=14,bend=12,hL=(.12,.98,.36),hR=(-.10,.96,.36));g=P(CATCH,0,0,20,hip=(0,.70,0),hL=(.05,1.02,.44),hR=(-.07,1.0,.42),look=('w',*(frm*2+[0,1.0,0])))
        rel=c+hold_;ks=[K(0,b),K(max(.05,c-.4),b),K(c,g),K(c+.12,g,sL='g_mid',hL=(.05,.95,.34),hR=(-.03,.95,.34)),K(c+.42,P(UPB,0,0,hip=(0,.66,-.02),look=('w',*(to*2+[0,1.0,0]))))]+flip_keys(c,rel,0,0,(to[0],to[2]),((-.06,0,.42),(-.14,0,-.08)),'palm',follow=.30,low=-.09)
        ks+=[K(rel+1.25,b)];ks.append(K(max(T,ks[-1][0]+.1),b));return cut(keys(*ks,off=GO,seed=seed),0,T),rel
    cs=[c0+per*i for i in range(3)];acts=[]
    for i in range(3):
        a,rl=one_(cs[i],i+2);acts.append((a.move(x=pos[i][0],z=pos[i][2],deg=np.degrees(np.arctan2(-pos[i][0],-pos[i][2]))),rl))
    # the first ball comes from the third player's hand
    A=[x[0] for x in acts];B=Thing('ball',A[0].n);B.at(A[0].hand('L',POCKET)[int(c0*FPS)]+[0,0,0]);fr=pos[2]*.62+[0,1.0,0];B.p[:int((c0-fl)*FPS)+1]=fr
    seq=[(cs[i],acts[i][1],A[i]) for i in range(3)]
    for c,rl,a in seq:B.held(c,c+.3,a,'L',off=POCKET);B.held(c+.3,rl,a,'R');B.swap(c+.12,c+.34,a,'L',a,'R')
    B.fly(c0-fl,c0,p0=fr,rps=.4)
    for i in range(2):B.fly(seq[i][1],seq[i+1][0],rps=.4)
    e=min(T-.02,seq[2][1]+fl);B.fly(seq[2][1],e,A[0].hand('L',POCKET)[int(e*FPS)],rps=.4);B.held(e,T,A[0],'L',off=POCKET);B.off_(0,c0-fl)
    return dict(men=[MAN(A[0],skin=1),MAN(A[1],no=12,skin=0),MAN(A[2],no=4,skin=2)],things=[B],floor='dirt',shots=[S(c0-.35,c0+.55,4.4,62,'Three players in a triangle. Catch the toss with two hands.',SLOW,el=9,fit=[(pos[0][0],0,pos[0][2]),(pos[0][0],1.5,pos[0][2]),(pos[2][0],0,pos[2][2]),(pos[2][0],1.4,pos[2][2])]),S(c0+.5,acts[0][1]+.4,5.6,178,'Point your front foot at your target. Flip it palm up, chest high.',SLOW,el=7,who=[0],dist=2.9,fov=40,hold=.5,trail=dict(p=path(A[0]),t=(acts[0][1]-.2,acts[0][1]+.1))),S(c0-.4,seq[2][1]+.6,None,24,'Follow your flip. Then the next player goes.',FULL,el=16),S(c0-.4,c0+2.2,None,70,'Follow your flip. Then the next player goes.',FULL,el=14)])
if __name__=='__main__':
    import sys;build(sys.argv[1:])
