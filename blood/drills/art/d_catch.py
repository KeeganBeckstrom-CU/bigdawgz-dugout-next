"""Catching drills"""
from fam import *
from d_team import pad,turn_throw
MF=((-.10,.85,.35),(0,-.25,1))      # the mitt faces the pitch, fingers up
CR=BOX(hip=(0,.36,-.12),pitch=10,bend=15,fL=(.25,0,.05),fR=(-.25,0,-.02),tL=30,tR=-32,pL=12,pR=14,kL=(.8,.1,1),kR=(-.8,.1,1),hL=(.05,.46,.46),oL=MF,hR=(-.16,.30,.04),oR=((.2,-1,.2),(1,0,.2)),eL=(1,-.5,-.2),eR=(-1,0,-.6),sL='g_open',sR='fist',look='ball')
OK=P(CR,hip=(-.05,.37,-.11),pitch=8,bend=13,fL=(.34,0,.20),tL=28,pL=0,fR=(-.30,0,-.40),pR=80,tR=-24,kL=(.6,.4,1),kR=(-.5,-1,.6),hL=(.06,.50,.46))
LOWK=dict(hL=(.03,.18,.50),oL=((-.85,-.35,.45),(.1,.15,1)),eL=(1,.2,0),pitch=18,bend=20,sL='g_open')
LOWS=dict(hL=(.02,.35,.45),oL=((-.80,.15,.45),(.1,-.15,1)),eL=(1,.0,0),pitch=12,bend=16,sL='g_mid')
BLK=P(CR,hip=(0,.375,-.06),pitch=24,bend=36,fL=(.27,0,-.40),fR=(-.27,0,-.42),pL=80,pR=80,tL=14,tR=-14,kL=(.5,-1,.6),kR=(-.5,-1,.6),hL=(.02,.12,.26),oL=((-.05,-1,.25),(0,.25,1)),hR=(-.05,.14,.17),oR=((.2,-1,.2),(.2,.2,1)),eL=(.6,.15,-1),eR=(-.6,.15,-1),sR='fist',look=(0,-1,.75),lift=.3)
def bx(x,y,z0,z1):return [(i,j,k) for i in(-x,x) for j in(0,y) for k in(z0,z1)]
GEAR=dict(hand='mitt',hat='none',gear=['mask','chest','shins'])
CM=lambda a,**k:MAN(a,**{**GEAR,**k})
def glue(*parts,mix=.10):
    """reps one after another: each part is (catcher, helper, ball)"""
    A,Pp,B=parts[0];st=[0.]
    for a,p,b in parts[1:]:
        A2=join(A,a,mix=mix);Pp=join(Pp,p,mix=mix);n=A2.n;k=n-b.n;C=Thing(B.kind,n);m=min(k,B.n);C.p[:m]=B.p[:m];C.q[:m]=B.q[:m];C.on[:m]=B.on[:m];C.p[m:k]=B.p[-1];C.on[m:k]=B.on[-1];C.p[k:]=b.p;C.q[k:]=b.q;C.on[k:]=b.on;A,B=A2,C;st.append(k/FPS)
    return A,Pp,B,st
def recv(ks,c,rel=.45,z=4.6,x=0,kind='toss',ball='ball',seed=0,hold_=None,pocket=None):return onetoss(ks,c,rel,z,kind,px=x,ball=ball,off=MO_,pocket=MPOCKET if pocket is None else pocket,seed=seed)
def catchk(c,base,at_,stick,T,rest=None,pre=.34):
    """relaxed, reach, catch, hold it still, rest"""
    e=P(base,**at_);r=rest or P(base,hL=(.12,.30,.36),oL=((-.2,.2,1),(-.5,-.2,.8)))
    return [K(0,r),K(max(.06,c-pre-.14),r),K(c-.10,P(e,hL=tuple(np.array(e['hL'])-[0,.05,.05]))),K(c,e),K(c+.09,P(e,sL='g_mid')),K(c+.30,P(base,**stick)),K(c+1.25,P(base,**stick)),K(T,P(r,sL='g_mid'))]
MID=dict(hL=(.03,.52,.50),oL=MF,sL='g_open');MIDS=dict(hL=(.02,.53,.47),oL=MF,sL='g_mid')
@clip('c1','Catch and Hold Low Pitches')
def c1():
    c=1.05;A,H,B,st=glue(recv(catchk(c,CR,LOWK,LOWS,2.75),c),recv(catchk(c,CR,P(LOWK|dict(),0,0) if 0 else {**LOWK,'hL':(-.10,.22,.50)},{**LOWS,'hL':(-.06,.37,.45)},2.75),c,seed=1));s=st[1]
    return dict(men=[CM(A,skin=1),dict(a=H,no=12,skin=2)],things=[B],floor='dirt',shots=[S(.4,c+.7,5.6,52,'Low pitch: get your thumb under the ball, mitt out front.',SLOW,el=5,who=[0],hold=.5),S(s+.45,s+c+.9,5.2,8,'Work up through it, then hold it still for a second.',SLOW,el=6,who=[0],hold=.5),S(.1,A.T-.2,None,148,'20 catches from 15 feet.',FULL,el=11,balls=True)])
def blockball(p,rel,c,x,T,n,dx=0,kind='ball',land=.95,out=(.1,1.05)):
    """bounces in front of him, off his chest, and dies out front"""
    B=Thing(kind,n);B.held(0,rel,p,'R');tb=c-.13;B.fly(rel,tb,(x*.9+dx,.037,land),rps=4);B.fly(tb,c,(x+dx*.5,.33,.27),rps=4);B.fly(c,c+.30,(out[0],.037,out[1]*.62),rps=2,spin=(-1,0,0));B.fly(c+.30,c+.44,(out[0]*1.05,.037,out[1]*.78),rps=2);B.roll(c+.44,min(T,c+1.2),(out[0]*1.1,.037,out[1]),ease=2);B.rest(min(T,c+1.2));return B
def blockrep(x=0,yaw=0,c=1.15,rel=.45,T=2.9,z=4.6,seed=0,pre=True,out=(.05,1.0),px=0):
    b=P(BLK,x,0,yaw);u=P(CR,hL=(.10,.34,.42),oL=((-.1,.3,1),(-.3,-.5,.8)));m=P(BLK,x*.55,0,yaw*.6,hip=(0,.44,0),pitch=26,lift=.5);ks=[K(0,u),K(c-.50,u),K(c-.26,m,first='both'),K(c-.05,b,first='both',lift=.15),K(c,b),K(c+.05,P(BLK,x,0,yaw,bend=40,hip=(0,.365,-.10))),K(c+1.0,b),K(T,P(u,x*.2,0))];n=int(round(T*FPS))+1;h=pad(face(feeder('toss',rel,T,seed=4+seed),z,px),n);B=blockball(h,rel,c,x,T,n,out=out);a=keys(*ks,off=MO_,look=B.p.copy(),seed=seed);return a,h,B
@clip('c2','Block Balls in the Dirt')
def c2():
    c=1.15;A,H,B,st=glue(blockrep(),blockrep(.55,-24,seed=1,out=(.22,.95)));s=st[1]
    return dict(men=[CM(A,skin=0),dict(a=H,no=12,skin=1)],things=[B],floor='dirt',shots=[S(.5,c+.35,5.4,46,'Drop to both knees. Mitt between your legs, chin down.',SLOW,el=5,who=[0],hold=.7),S(s+.55,s+c+.5,5.0,8,'To the side: slide in front of it and round your shoulders so it dies out front.',SLOW,el=8,who=[0],hold=.5,fit=[(-.4,0,0),(1.0,1.0,0),(.3,0,1.1)]),S(.1,A.T-.2,None,146,'Soft balls. 10 middle, 5 each side.',FULL,el=12,balls=True)])
@clip('v61','Twist and Block')
def v61():
    c=1.15;A,H,B,st=glue(blockrep(.62,-34,out=(.16,1.0)),blockrep(-.62,34,seed=1,out=(-.16,1.0)));s=st[1]
    return dict(men=[CM(A,skin=2),dict(a=H,no=12,skin=0)],things=[B,at('plate',0,0,.95)],floor='dirt',shots=[S(.5,c+.6,5.4,10,'Get to the side and turn your shoulders in.',SLOW,el=16,who=[0],hold=.5,fit=[(-.5,0,-.2),(1.1,1.1,0),(0,0,1.3)]),S(s+.5,s+c+.6,5.0,-10,'Your chest aims the ball back toward home plate.',SLOW,el=16,who=[0],hold=.5,fit=[(.5,0,-.2),(-1.1,1.1,0),(0,0,1.3)]),S(.1,A.T-.2,None,160,'5 each side.',FULL,el=16,balls=True)])
@clip('v60','Lateral Block Slides')
def v60():
    b=lambda x:P(BLK,x);m=lambda x,l:P(BLK,x,0,roll=6*l,hip=(0,.47,.02),pitch=20,bend=28,**({'fL':(.30,0,-.10),'pL':20,'kL':(.7,.2,1)} if l<0 else {'fR':(-.30,0,-.10),'pR':20,'kR':(-.7,.2,1)}));ks=[K(0,b(-.40)),K(.6,b(-.40))];t=.6;xs=[.40,-.40,.40,-.40];p=-.40
    for x in xs:
        l=1 if x>p else -1;ks+=[K(t+.24,m(p+.10*l,l)),K(t+.52,b(x)),K(t+.86,b(x))];p=x;t+=.86
    a=keys(*ks,off=MO_);f=bx(.80,1.02,-.4,.3)
    return dict(men=[CM(a,skin=1)],floor='dirt',shots=[S(.4,1.35,5.2,0,'Start in your block. Push off the far foot and slide.',SLOW,el=8,fit=f,hold=.4),S(1.3,2.3,5.2,28,'Stay low and keep the mitt on the ground between your legs. Slide back.',SLOW,el=8,fit=f,hold=.4),S(.3,a.T,None,-16,'Back and forth 10 times.',FULL,el=10,fit=f),S(.3,a.T,None,150,'Back and forth 10 times.',FULL,el=12,fit=f)])
def crawl(step,dur,n,x0,amp=0):
    """sideways in the one-knee stance: foot, then knee"""
    ks=[K(0,P(OK,x0,look=(0,.05,1))),K(.5,P(OK,x0,look=(0,.05,1)))];t=.5;xf=xk=x0
    for i in range(n):
        s=step[i%len(step)]
        o=('f','k') if s>0 else ('k','f')
        for w in o:
            if w=='f':xf+=s
            else:xk+=s
            t+=dur;b=P(OK,(xf+xk)/2,look=(0,.05,1));b['fL']=(OK['fL'][0]+xf,0,OK['fL'][2]);b['fR']=(OK['fR'][0]+xk,0,OK['fR'][2]);ks.append(K(t,b,lift=.35))
    ks.append(K(t+.35,ks[-1][1]));return keys(*ks,off=MO_)
@clip('v62','Catcher Inchworms')
def v62():
    a=crawl([.14]*5+[-.14]*5,.21,10,-.35);f=bx(.72,1.12,-.35,.35)
    return dict(men=[CM(a,skin=0)],floor='dirt',shots=[S(.4,1.5,5.4,6,'One knee down. Inch your front foot over.',SLOW,el=6,fit=f),S(1.4,2.5,5.0,38,'Then your knee follows. Stay light on the shin guard.',SLOW,el=5,fit=f),S(.3,a.T,None,0,'Go across and back.',FULL,el=9,fit=f)])
@clip('v63','Rapid Fire Side to Side')
def v63():
    a=crawl([.30,-.30],.115,16,-.12);f=bx(.62,1.12,-.35,.35)
    return dict(men=[CM(a,skin=2)],floor='dirt',shots=[S(.4,1.3,5.4,8,'Start on one knee. Push side to side with quick, short moves.',SLOW,el=6,fit=f),S(1.3,2.1,4.4,40,'Keep your chest and mitt quiet. Only your legs work.',SLOW,el=5,fit=f),S(.3,a.T,None,0,'As fast as you can for 20 seconds.',FULL,el=8,fit=f),S(.3,a.T,None,-140,'As fast as you can for 20 seconds.',FULL,el=10,fit=f)])
@clip('v59','Stick It and Hear the Pop')
def v59():
    c=1.05;A,H,B,st=glue(recv(catchk(c,OK,MID,MIDS,2.75),c),recv(catchk(c,OK,{**MID,'hL':(.16,.50,.48)},{**MIDS,'hL':(.13,.50,.45)},2.75),c,seed=1));s=st[1]
    return dict(men=[CM(A,skin=2),dict(a=H,no=12,skin=1)],things=[B],floor='dirt',shots=[S(.3,c+.3,5.4,58,'Glove relaxed. Watch the ball all the way into the mitt.',SLOW,el=5,who=[0],hold=.6),S(s+c-.35,s+c+.9,4.4,18,'Catch it in the pocket and stick it. Listen for the pop.',SLOW,el=4,fit=[(-.35,.15,.3),(.45,1.05,.3)],hold=.4),S(.1,A.T-.2,None,150,'No pop? Track it longer.',FULL,el=10,balls=True)])
@clip('v58','Angle Receiving')
def v58():
    c=1.05;L={**MID,'hL':(.12,.44,.52),'oL':((.25,.80,.40),(.35,-.2,1)),'yaw':6};Ls={**MIDS,'hL':(.04,.48,.46)};Rr={**MID,'hL':(-.12,.44,.50),'oL':((-.55,.75,.40),(-.35,-.2,1)),'yaw':-8};Rs={**MIDS,'hL':(-.03,.48,.46)};A,H,B,st=glue(recv(catchk(c,CR,L,Ls,2.75),c,x=2.0,z=4.3),recv(catchk(c,CR,Rr,Rs,2.75),c,x=2.0,z=4.3,seed=1))
    # the second half comes from the other side
    k=int(st[1]*FPS);a1,h1,b1=recv(catchk(c,CR,L,Ls,2.75),c,x=2.0,z=4.3);a2,h2,b2=recv(catchk(c,CR,Rr,Rs,2.75),c,x=-2.0,z=4.3,seed=1);n=a1.n+1;s=a1.T;A=join(a1,a2,mix=.1);k=A.n-a2.n;s=k/FPS;B1=Thing('ball',A.n);B1.p[:k]=b1.p[:k];B1.q[:k]=b1.q[:k];B1.on[:k]=b1.on[:k];B1.p[k:]=b2.p;B1.q[k:]=b2.q;B1.on[k:]=b2.on;h1=pad(h1,A.n);h2=join(hold(h2.cut(0,.02) if hasattr(h2,'cut') else h2,k/FPS),h2,mix=.03) if 0 else h2
    return dict(men=[CM(A,skin=0),dict(a=h1,no=12,skin=1),dict(a=late(h2,k,A.n),no=4,skin=2)],things=[B1],floor='dirt',shots=[S(.4,c+.6,5.4,30,'Pitch from the third-base side. Go out and get it.',SLOW,el=8,who=[0],hold=.5),S(s+.45,s+c+.6,5.4,-30,'Now the other side. Turn the glove and bring it to the middle.',SLOW,el=8,who=[0],hold=.5),S(.1,A.T-.2,None,176,'Catch it in the middle of the zone.',FULL,el=14,balls=True)])
def late(h,k,n):
    """stands still for k frames, then does h"""
    Q=np.concatenate([np.repeat(h.Q[:1],k,0),h.Q])[:n];r=np.concatenate([np.repeat(h.root[:1],k,0),h.root])[:n];s=np.concatenate([np.repeat(h.shape[:1],k,0),h.shape])[:n];return Act(Q,r,s,off=h.off)
# ---------- throwing ----------
BZ=.20
PWR=sideways(yaw=-88,fR=(-.02,0,BZ),fL=(.0,0,BZ+.66),tL=-22,pR=0,hip=(0,.70,BZ+.28),pitch=4,bend=4,hL=(.44,1.10,.14),oL=((1,.1,.1),(0,-.4,1)),eL=(.2,1,.1),hR=(-.34,1.26,-.04),oR=((-.1,1,-.2),(-.3,.1,-1)),eR=(-.8,.5,-.2),sL='g_mid',sR='ball')
def popthrow(c,rel,cat=None,settle=.65,preset=False):
    """catch in the stance, right foot replaces, left foot at the target, throw"""
    e=cat or P(CR,**MID);g=P(e,sL='g_mid',hip=(0,.44,-.04),yaw=e['yaw']-14,hL=(-.02,.66,.30),hR=(-.07,.64,.28),sR='open',oL=UPB['oL'],oR=UPB['oR'],look=('w',0,1.2,12))
    q=sideways(yaw=-58,fR=(-.03,.0,BZ),tR=-78,fL=(.22,.0,.16),tL=-8,pL=24,hip=(-.02,.68,.12),kL=(.45,0,1),kR=(-1,0,.55),hL=(-.02,.92,.24),hR=(-.07,.92,.24));return [K(c,e),K(c+.12,g),K(c+.30,q,first='R',lift=.6)]+stepthrow(rel-.42,rel,.66,(-.03,BZ),settle=settle)[1:]
def catchthrow(pre,c,rel,z=6.4,say=(),skin=0,r0=.45,shots=None,ball='ball',tk=None,lead=None,floor='dirt',end=1.0,kind='toss',cut=None,fl=.44,man={},turn=0,ramp=(.16,.28),**kw):
    ks=pre+(tk or popthrow(c,rel));c2=rel+fl;T=max(c2+end,ks[-1][0]+.1);ks.append(K(T,ks[-1][1]));n=int(round(T*FPS))+1;g=glove_at(ks,c,MO_,MPOCKET);h=pad(restep(join(face(feeder(kind,r0,c+.1,seed=6),z),face(catcher_of(c2-c+.25,T-c+.25,1.12,seed=6),z),mix=.35),c-.25,c+.1),n);B=Thing(ball,n);B.held(0,r0,h,'R');B.fly(r0,c,g,rps=3);a0=keys(*ks,off=MO_,look=B.p.copy());a=throw(a0,rel,lead or min(.46,rel-c-.16),.6,turn,ramp=ramp);k=int((c+.14)*FPS);a.shape[:k,3:]=a0.shape[:k,3:]
    B.held(c,c+.16,a,'L',off=MPOCKET);B.held(c+.28,rel-.012,a,'R');B.swap(c+.14,c+.30,a,'L',a,'R',oa=MPOCKET);B.held(c2,T,h,'L',off=POCKET);B.fly(rel-.012,c2,rps=14,spin=(-1,0,0))
    d=dict(men=[CM(a,skin=skin,**man),dict(a=h,no=12,skin=2,hand='glove')],things=[B],floor=floor,shots=[S(c-.45 if cut is None else c-.6,rel-.30 if cut is None else c+cut,5.0,-40,say[0],SLOW,el=7,who=[0],hold=.5 if cut is None else 1.0),S(c+.05,rel+.55,5.2,-84,say[1],SLOW,el=6,who=[0],trail=arc_(a,rel-.22,rel+.2)),S(.1,T-.2,None,-150,say[2],FULL,el=11,balls=True),S(.2,rel+.7,None,-70,say[2],FULL,el=9,who=[0])]);d.update(kw);d['act']=a
    if shots:d['shots']=shots(a,c,rel,T)
    d.pop('act');return d
def ready(c,b=None,**k):r=P(b or CR,hL=(.10,.36,.40),oL=((-.15,.4,1),(-.4,-.4,.8)),**k);return [K(0,r),K(c-.45,r)]
@clip('c3','Quick Feet to Throw to Second')
def c3():
    m=P(CR,hL=(.02,.50,.42),oL=UPB['oL'],sL='g_mid',hR=(-.08,.46,.36),oR=UPB['oR'],sR='ball',look=('w',0,1.2,12));ks=[K(0,m),K(.8,m)]
    q=sideways(yaw=-58,fR=(-.03,.0,BZ),tR=-78,fL=(.22,.0,.16),tL=-8,pL=24,hip=(-.02,.68,.12),kL=(.45,0,1),kR=(-1,0,.55),hL=(-.02,.92,.24),hR=(-.07,.92,.24));ks+=[K(1.06,q,first='R',lift=.6),K(1.34,PWR),K(1.95,PWR),K(2.75,m),K(3.2,m)];d=3.2;rel=d+.88;ks+=[K(d+.26,q,first='R',lift=.6)]+stepthrow(rel-.42,rel,.66,(-.03,BZ))[1:];T=rel+1.3;ks.append(K(T,ks[-1][1]));a0=keys(*ks,off=MO_);a=throw(a0,rel,.46,.6,ramp=(.16,.28));k=int((rel-.46)*FPS);a.shape[:k,3:]=a0.shape[:k,3:]
    n=a.n;c2=rel+.44;h=pad(face(catcher_of(c2,T,1.05,seed=6),6.4),n);B=Thing('ball',n);B.held(0,rel-.012,a,'R');B.held(c2,T,h,'L',off=POCKET);B.fly(rel-.012,c2,rps=14,spin=(-1,0,0))
    return dict(men=[CM(a,skin=1),dict(a=h,no=6,skin=0,hand='glove')],things=[B,at('base',0,0,6.1)],floor='dirt',shots=[S(.6,1.14,4.8,34,'Right foot replaces: it lands under your middle.',SLOW,el=9,who=[0],hold=.5),S(1.0,1.6,4.6,-78,'Left foot goes to the target. Elbows up, ready to throw.',SLOW,el=6,who=[0],hold=.7),S(.3,3.0,None,-40,'10 reps without a throw.',FULL,el=9,who=[0]),S(d-.1,T-.2,None,-150,'Then 5 with a throw.',FULL,el=11,balls=True),S(d-.1,rel+.6,None,-74,'Then 5 with a throw.',FULL,el=8,who=[0])])
@clip('v64','Catcher Footwork Standing Up')
def v64():
    q=sideways(yaw=-58,fR=(-.03,.0,BZ),tR=-78,fL=(.22,.0,.16),tL=-8,pL=24,hip=(-.02,.68,.12),kL=(.45,0,1),kR=(-1,0,.55),hL=(-.02,.94,.24),hR=(-.07,.94,.24),sR='open');m=P(CR,**MID,look=(0,.05,1));w=P(PWR,sR='open');ks=[K(0,m),K(.7,m)];t=.7
    for i in range(3):ks+=[K(t+.26,q,first='R',lift=.6),K(t+.54,w),K(t+1.05,w),K(t+1.75,m),K(t+2.05,m)];t+=2.05
    a=keys(*ks,off=MO_);return dict(men=[CM(a,skin=0)],floor='dirt',shots=[S(.5,1.3,5.2,20,'From your stance, move your feet into throwing position.',SLOW,el=7,hold=.3),S(2.6,3.5,5.2,-80,'Side to the target, both elbows up.',SLOW,el=5,hold=.7),S(.3,a.T,None,-36,'No ball first. 10 reps.',FULL,el=9)])
@clip('v65','Shoulder Switch')
def v65():
    c=1.0;rel=c+.86;st=P(CR,hip=(0,.60,-.02),pitch=16,bend=12,fL=(.24,0,.06),fR=(-.20,0,.0),pL=0,pR=0,hL=(.04,.92,.42),oL=MF,hR=(-.10,.86,.34),sR='open');g=P(st,yaw=-46,hip=(0,.66,.02),tR=-70,fL=(.10,.02,.18),tL=-10,hL=(-.02,.96,.26),hR=(-.07,.96,.24),oL=UPB['oL'],oR=UPB['oR'],sL='g_mid',look=('w',0,1.2,12))
    tk=[K(c,st),K(c+.30,g,first='L')]+stepthrow(rel-.42,rel,.64,(-.20,.0),settle=.65)[1:]
    return catchthrow([K(0,P(st,hL=(.10,.80,.36))),K(c-.4,P(st,hL=(.10,.80,.36)))],c,rel,say=('Catch it square to the target, knees bent.','Back foot stays down. Switch shoulders: front one points at the target, then you throw.','Every rep starts from the glove.'),skin=2,tk=tk,cut=.10)
@clip('v66','Throw From Your Knees')
def v66():
    c=1.05;rel=c+.80;b=P(BLK,hip=(0,.44,-.10),pitch=8,bend=10,hL=(.04,.70,.44),oL=MF,hR=(-.10,.62,.34),sR='open',oR=((0,.6,1),(.6,-.2,.5)),look='ball',lift=0);Y=lambda p,y,**k:{**P(p,**k),'yaw':y};g=Y(b,-22,twist=-34,hL=(.0,.74,.24),hR=(-.06,.74,.23),oL=UPB['oL'],oR=UPB['oR'],sL='g_mid',look=('w',0,1.2,12));r=Y(b,8,twist=8,hip=(0,.50,.02),pitch=14,look=('w',0,1.2,12))
    tk=[K(c,b),K(c+.26,g),K(rel-.22,Y(g,-20)),K(rel,r),K(rel+.25,Y(r,12,pitch=24)),K(rel+.75,P(b,hL=(.12,.60,.28),hR=(-.14,.56,.26)))]
    return catchthrow([K(0,b),K(c-.4,b)],c,rel,z=5.6,say=('Start on your knees. Catch it out front.','Turn your shoulders, get your elbow up, and throw over the top.','10 throws.'),skin=1,tk=tk,fl=.40,cut=.12)
@clip('v67','The Dunk')
def v67():
    c=1.05;e=P(CR,**MID)|{'hR':(-.14,.56,.30),'oR':((0,1,.3),(.8,-.1,.5)),'sR':'open'};pr=P(e,hL=(.08,.42,.42));rel=c+.95;q=sideways(yaw=-58,fR=(-.03,.0,BZ),tR=-78,fL=(.22,.0,.16),tL=-8,pL=24,hip=(-.02,.68,.12),kL=(.45,0,1),kR=(-1,0,.55),hL=(-.04,.92,.22),hR=(-.08,.94,.22))
    tk=[K(c,e),K(c+.20,P(e,sL='g_mid',hip=(0,.42,-.08),hL=(-.07,.62,.27),oL=((-.7,.6,.3),(-.7,.1,-.7)),hR=(-.13,.60,.24),oR=((.2,1,.3),(.7,.0,.6)))),K(c+.42,q,first='R',lift=.6)]+stepthrow(rel-.42,rel,.66,(-.03,BZ))[1:]
    return catchthrow([K(0,pr),K(c-.4,pr)],c,rel,skin=0,tk=tk,say=('','',''),shots=lambda a,c,rel,T:[S(c-.45,c+.12,4.4,24,'Bare hand ready by the mitt, fingers up.',SLOW,el=6,who=[0],hold=.4),S(c-.05,c+.42,5.0,-22,'Bring the glove to your hand and dunk the ball in.',SLOW,el=6,fit=[(-.5,.2,.1),(.35,1.6,.3)],hold=.5),S(c+.2,rel+.55,3.8,-84,'Come up ready to throw.',SLOW,el=6,who=[0],trail=arc_(a,rel-.22,rel+.2)),S(.1,T-.2,None,-150,'15 reps.',FULL,el=11,balls=True)])
@clip('v68','Preset Shuffle and Throw')
def v68():
    c=1.05;e=P(CR,0,0,0,**MID)|{'yaw':-24,'fR':(-.20,0,-.12),'tR':-52,'hip':(0,.42,-.08),'tL':10};rel=c+.74;return catchthrow(ready(c,e),c,rel,skin=2,cut=.0,tk=popthrow(c-.0,rel,P(e,hip=(0,.44,-.02))),say=('Start turned a little toward second base.','Get moving as you catch. Right foot down, and throw.','Catch, right foot, throw.'))
@clip('c6','Mitt-to-Hand Transfers')
def c6():
    b=sideways(yaw=-60,hip=(0,.72,.02),fL=(.02,0,.30),fR=(-.02,0,-.24),hL=(.10,1.08,.34),oL=((.0,1,.15),(-.2,-.1,1)),hR=(-.10,1.0,.26),sL='g_mid',sR='open',look=(-.1,-.35,1));t1=dict(hL=(-.01,1.07,.27),oL=((-.45,.8,.35),(-.9,-.1,-.35)),hR=(-.08,1.09,.25),oR=((.35,.85,.35),(.8,.0,-.3)));ear=dict(hL=(.16,1.08,.27),oL=((-.45,.7,.5),(-.6,.0,-.7)),hR=(-.27,1.32,-.02),oR=((-.1,1,-.2),(-.3,.1,-1)),eR=(-.8,.4,-.2),sR='ball',look=('w',0,1.2,12))
    ks=[K(0,b),K(.55,b)];t=.55;ev=[]
    for i in range(4):
        k=1.35 if i<2 else .8;ks+=[K(t+.24*k,P(b,**t1)),K(t+.34*k,P(b,**t1,sR='ball')),K(t+.62*k,P(b,**ear)),K(t+.95*k,P(b,**ear)),K(t+1.25*k,P(b,**t1,sR='ball')),K(t+1.36*k,P(b,**t1)),K(t+1.65*k,b)];ev.append((t+.30*k,t+1.30*k));t+=1.65*k
    a=keys(*ks,off=MO_);B=Thing('ball',a.n);x=0
    for u,v in ev:B.held(x,u,a,'L',off=MPOCKET);B.held(u+.06,v,a,'R');B.swap(u,u+.10,a,'L',a,'R',oa=MPOCKET);x=v+.08;B.swap(v,x,a,'R',a,'L',oa=FBALL['R'],ob=MPOCKET)
    B.held(x,a.T,a,'L',off=MPOCKET);f=[(-.35,.80,.0),(.40,1.62,.3)]
    return dict(men=[CM(a,skin=1,gear=['chest','shins'],hat='cap')],things=[B],floor='dirt',shots=[S(.4,.55+.5,5.2,-30,'Turn the mitt so the pocket faces your bare hand.',SLOW,el=8,fit=f,hold=.6),S(.95,1.9,5.0,-70,'Take it out with a four-seam grip and bring it to your ear.',SLOW,el=6,fit=[(-.5,.7,-.3),(.4,1.65,.3)],hold=.3),S(2.7,a.T,None,-56,'20 reps. Build up speed.',FULL,el=6)])
@clip('c5','Bare-Hand Catching')
def c5():
    k=P(BLK,hip=(0,.46,-.10),pitch=8,bend=10,look='ball',lift=0,hR=(-.18,.46,.10),oR=((.2,-1,.2),(1,0,.2)));c=1.0;mk=lambda x,y:[K(0,P(k,hL=(.10,.55,.34),oL=MF,sL='relax')),K(c-.36,P(k,hL=(.10,.55,.34),oL=MF,sL='open')),K(c,P(k,hL=(x,y,.46),oL=MF,sL='open')),K(c+.08,P(k,hL=(x,y,.43),oL=MF,sL='ball')),K(c+1.1,P(k,hL=(x,y,.43),oL=MF,sL='ball')),K(2.4,P(k,hL=(.10,.55,.34),oL=MF,sL='ball'))]
    one=lambda x,y,s:onetoss(mk(x,y),c,.4,3.0,'toss',ball='tennis',off=None,pocket=FBALL['L'],seed=s);A,H,B,st=glue(one(.05,.62,0),one(-.06,.50,1));s=st[1]
    return dict(men=[MAN(A,hand='none',skin=2,hat='cap'),dict(a=H,no=12,skin=0)],things=[B],shots=[S(.3,c+.4,5.6,46,'No mitt. Get your hand behind the ball.',SLOW,el=5,who=[0],hold=.6),S(s+c-.4,s+c+.9,4.4,14,'Catch it and hold it still for a second.',SLOW,el=5,fit=[(-.4,.2,.2),(.4,1.15,.3)],hold=.3),S(.1,A.T-.1,None,146,'Soft balls. 20 catches.',FULL,el=10,balls=True)])
if __name__=='__main__':
    import sys;build(sys.argv[1:])
