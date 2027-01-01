"""Throwing drills"""
from fam import *
KN=BOX(**{**STAND,**dict(hip=(0,.415,0),yaw=-12,fL=(.07,.0,-.33),pL=90,tL=0,kL=(.1,-1,.35),fR=(-.13,0,.34),tR=-14,kR=(-.12,.2,1),pitch=0,bend=4,hL=(.09,.70,.25),hR=(-.02,.68,.25),sR='ball',look=('w',0,1.1,6))})
@clip('t2','One-Knee Throws')
def t2():
    r=2.0;kn=KN;k=[K(0,kn),K(.7,kn),K(1.35,kn,yaw=-40,twist=-22),K(1.75,kn,yaw=-38,twist=-14,hip=(0,.42,.0)),K(r,kn,yaw=14,pitch=8,hip=(0,.425,.05)),K(r+.25,kn,yaw=24,pitch=16,hip=(0,.42,.08)),K(r+.75,kn,yaw=20,pitch=10,hip=(0,.42,.06)),K(r+1.6,kn,yaw=-8,hip=(0,.415,.02),hR=(-.17,.62,.20),sR='relax')]
    return catchplay(k,r,('Glove-side knee down. Turn so your front shoulder points at your partner.','Break your hands, throw, and let your arm follow through across your body.','Aim for the chest.'),lead=.75,end=.75,ramp=(.35,.4),z=6.2)
def normal(rel=1.5,**k):b=sideways();return [K(0,STAND,sR='ball',look=('w',0,1.1,8)),K(.25,STAND,sR='ball',look=('w',0,1.1,8)),*stepthrow(rel-.72,rel,**k)]
WIDE=dict(fR=(0,0,-.36),fL=(.02,0,.40),tL=-25,tR=-86)
def rocker(rel,rocks=2,tee=True):
    """feet stay apart; weight goes back, forward, then throw"""
    b=sideways(**WIDE,hip=(0,.70,.02));tp=dict(hL=(.52,1.08,.10),hR=(-.52,1.02,-.02),oL=None) if tee else {}
    ks=[K(0,b),K(.5,b,**tp)];t=.5
    for i in range(rocks):ks+=[K(t+.5,b,hip=(0,.685,-.12),pL=0,**tp),K(t+1.0,b,hip=(0,.685,.15),pR=10,**tp)];t+=1.0
    rel=t+.95;ks+=[K(t+.5,b,hip=(0,.68,-.13),**tp),K(rel-.14,b,yaw=-50,hip=(0,.68,.12),pR=22,**tp),K(rel,b,yaw=-4,pitch=8,hip=(0,.69,.22),pR=46,tR=-45,tL=-5),K(rel+.24,b,yaw=16,pitch=16,hip=(0,.72,.32),fR=(-.02,.06,-.20),pR=58,tR=-20,tL=-2),K(rel+.8,b,yaw=2,pitch=8,hip=(-.06,.75,.34),fR=(-.18,0,.24),pR=4,tR=-10,tL=2,hL=(.18,.95,.27),hR=(-.18,.92,.26),sR='relax')];return ks,rel
@clip('t3','Sideways Stance Throws')
def t3():ks,r=rocker(0,0);return catchplay(ks,r,('Stand sideways, feet wide, arms in a T. Shift your weight back.','Shift forward and throw. Finish with your chest over your front knee.','Back to front, every throw.'),z=7,skin=1,split=1.0,ramp=(.3,.3),lead=.45)
@clip('p3','Rock Back, Rock Forward Throws')
def p3():ks,r=rocker(0,1,False);return catchplay(ks,r,('Feet already apart. Rock back, rock forward. Keep your head over your belt.','Rock back once more, then throw.','Back, forward, throw.'),z=7,skin=2,pt=dict(skin=1),ramp=(.3,.3),lead=.5)
@clip('t5','Step-Behind Throws')
def t5():
    r=2.15;L=dict(look=('w',0,1.15,9));b0=P(CATCH,sL='g_mid',hL=(.05,1.02,.28),hR=(-.02,1.02,.30),sR='ball',look=('w',0,1.15,9))
    ks=[K(0,b0,0) if 0 else K(0,b0),K(.45,b0),K(.85,sideways(fR=(-.02,0,-.12),fL=(.03,0,.30),hip=(0,.74,.08))),K(1.25,sideways(fR=(.10,0,.50),fL=(.0,0,.30),tL=-70,tR=-96,hip=(.03,.72,.38),kR=(-.2,0,1))),*stepthrow(r-.50,r,.64,(.06,.50))]
    return catchplay(ks,r,('After the catch, step your back foot behind your front foot.','Stay sideways and closed, then throw through your partner.','Gain ground, then throw.'),z=8.2,fl=.46,skin=0,split=1.4,lead=.5,ramp=(.2,.3))
@clip('t10','Hop-Step Long Throws')
def t10():
    r=2.0;b0=P(CATCH,sL='g_mid',hL=(.05,1.02,.28),hR=(-.02,1.02,.30),sR='ball',look=('w',0,1.3,12))
    ks=[K(0,b0),K(.5,b0),K(.85,P(b0,fL=(.10,0,.32),hip=(.02,.72,.18),pR=20,yaw=-14)),K(1.10,sideways(fR=(-.02,.20,.42),fL=(.06,.10,.36),pL=34,tL=-30,tR=-70,yaw=-60,hip=(.02,.84,.46),lift=0)),K(1.34,sideways(fR=(.0,0,.80),fL=(.05,.12,1.06),tR=-88,yaw=-86,hip=(.02,.71,.84))),*stepthrow(r-.42,r,.70,(0,.80))]
    return catchplay(ks,r,('Hop forward, not up. Your back foot replaces your front foot.','Land sideways and throw. Follow your throw.','Hop, land, throw.'),z=11,fl=.62,skin=1,split=1.42,lead=.5,ramp=(.2,.3),h=1.2)
@clip('v15','Shuffle and Throw')
def v15():
    r=2.35;b0=P(CATCH,sL='g_mid',hL=(.05,1.02,.28),hR=(-.02,1.02,.30),sR='ball',look=('w',0,1.15,9));s=lambda z,w=.42,**k:sideways(fR=(0,0,z),fL=(.02,0,z+w),hip=(0,.72,z+w*.45),**k)
    ks=[K(0,b0),K(.35,b0),K(.8,s(-.15)),K(1.05,s(-.15,.62)),K(1.28,s(.22,.26)),K(1.52,s(.22,.66)),K(1.74,s(.62,.28)),*stepthrow(r-.42,r,.64,(0,.62))]
    return catchplay(ks,r,('Catch it, then turn sideways. Shuffle your feet toward your partner.','Stay sideways through the shuffle, then throw through them.','Shuffle, shuffle, throw.'),z=9,fl=.5,skin=2,pt=dict(skin=0),split=1.75,lead=.5,ramp=(.2,.3))
PL=dict(fL=(.21,0,.02),fR=(-.21,0,.0),tL=4,tR=-4,hip=(0,.75,.0),look=('w',0,1.15,8))
def planted(rel=1.9,b=None,y0=-34,**k):
    """feet don't move: turn back, throw, finish"""
    b=b or P(STAND,**PL,sR='ball',hL=(.08,1.02,.25),hR=(-.04,1.0,.26));return [K(0,b),K(rel-1.25,b),K(rel-.55,b,yaw=y0,twist=-26,hip=(-.05,.745,-.03)),K(rel-.15,b,yaw=y0*.8,twist=-12,hip=(-.02,.735,.0)),K(rel,b,yaw=6,pitch=6,hip=(.03,.74,.04)),K(rel+.25,b,yaw=16,pitch=14,hip=(.05,.735,.06)),K(rel+.8,b,yaw=8,pitch=8,hip=(.02,.75,.03)),K(rel+1.3,b,hR=(-.18,.92,.26),sR='relax')]
@clip('v14','Rotation Throws, Feet Planted')
def v14():return catchplay(planted(),1.9,('Face your partner, all ten toes pointed at them.','Feet stay on the ground. Turn from the waist up and throw.','Turn back, turn through.'),z=6,skin=1,lead=.55,az=(-40,-66))
@clip('a5','Turn and Throw, Feet Planted')
def a5():return wallthrow(planted(b=P(STAND,**{**PL,'fL':(.30,0,.02),'fR':(-.30,0,0),'hip':(0,.72,0)},sR='ball',hL=(.10,1.0,.25),hR=(-.04,1.0,.26),sL='relax')),1.9,('Chest faces the wall, feet wide. Turn your shoulders back.','Rotate and throw without moving your feet. Chest finishes at the target.','Easy to medium effort.'),skin=2,spots=[at('square',0,1.15,4.59,180)],az=(-40,-64),lead=.55)
@clip('a3','Backward Toss Into a Wall')
def a3():
    r=1.75;b=P(STAND,sL='relax',sR='ball',fL=(.17,0,.06),fR=(-.17,0,-.06),hip=(0,.76,0),look=(0,-.1,1));h=lambda *v:dict(hR=v)
    ks=[K(0,b,hR=(-.14,1.0,.36)),K(.5,b,hR=(-.14,1.0,.36)),K(1.2,b,hR=(-.10,.66,.42),oR=((0,-.7,.7),(0,-.6,-.7)),bend=20,hip=(0,.70,-.03),eR=(-1,.1,-.2)),K(r,b,hR=(-.24,1.62,-.10),oR=((0,.9,-.5),(0,-.45,-.9)),eR=(-.6,1,.5),bend=-10,hip=(0,.79,.03),look=(0,.25,1)),K(r+.18,b,hR=(-.26,1.55,-.24),oR=((0,.5,-.9),(0,-.9,-.4)),eR=(-.5,1,.6),bend=-13,hip=(0,.80,.03),sR='open',look=(0,.3,1)),K(r+.9,b,hR=(-.27,.82,.14),sR='relax')]
    a=keys(*ks);return wallthrow(None,r,('Back to the wall, a few steps away. Ball out front.','Swing it up and throw it back over your shoulder. Elbow stays up, finish tall.','Easy effort, 10 throws.'),act=a,z=3.0,dirn_=-1,h=1.7,fl=.42,skin=0,az=(-60,-84),split=.6)
@clip('a4','Loose Arm Flips Into a Wall')
def a4():
    ks=[K(0,sideways(sL='relax',hL=(.2,.86,.12),hR=(-.2,.84,.12))),K(.6,sideways(sL='relax',hL=(.2,.86,.12),hR=(-.2,.84,.12))),*stepthrow(1.3,2.0,.42,(0,-.2),sL='relax')]
    return wallthrow(ks,2.0,('Stand sideways to the wall. Let your arm hang loose.','Let it swing through its own circle and flip the ball. No muscle.','Loose and easy. 8 throws.'),skin=1,lead=.75,ramp=(.35,.35),speed=.85,fl=.42)
def circle_arm(t0,b,n,w,up=1.38):
    """ball loops over the head"""
    o=[]
    for i in range(n*4+1):
        a=i/4*2*np.pi;o.append(K(t0+i*w/4,b,hR=('c',-.12-.20*np.cos(a),.63-.03*np.cos(a),.02+.20*np.sin(a)),oR=(('c',-.1,1,.1),('c',0,.1,1)),eR=('c',-1,.35,0),sR='ball'))
    return o
@clip('a6','Overhead Circle Throws')
def a6():
    b=sideways(**{**WIDE,'fR':(0,0,-.24),'fL':(.02,0,.28)},hip=(0,.735,.02),sL='relax',hL=(.30,1.12,.22));w=.75;ks=[K(0,b)]+circle_arm(.6,b,2,w);t=.6+2*w;r=t+.62
    ks+=[K(r-.2,b,yaw=-56,hip=(0,.70,.12),pR=16),K(r,b,yaw=-4,pitch=6,hip=(0,.71,.20),pR=44,tR=-46,tL=-5),K(r+.24,b,yaw=16,pitch=14,hip=(0,.735,.27),pR=55,tR=-22,tL=-2),K(r+.8,b,yaw=4,pitch=6,hip=(-.04,.75,.26),fR=(-.18,0,.16),pR=3,tR=-10,hR=(-.18,.90,.26),sR='relax')]
    return wallthrow(ks,r,('Sideways to the wall. Circle the ball over your head like a lasso.','Let the circle flow right into your throw.','Smooth circle, stay relaxed.'),skin=2,split=t-.05,lead=.5,ramp=(.25,.3))
@clip('a7','Figure-8 Rock and Throw')
def a7():
    b=sideways(**WIDE,sL='relax',hL=(.30,1.0,.22));ks=[K(0,b,hip=(0,.70,.02))];T=1.15
    for i in range(17):
        a=i/8*2*np.pi;ks.append(K(.5+i*T/8,b,hip=(0,.695,.02-.13*np.sin(a)),pR=max(0,-8*np.sin(a)),hR=(-.10-.26*np.sin(a),1.0+.17*np.sin(2*a),.33),oR=((-.5*np.sin(a),.2,1),(.5,0,.5))))
    t=.5+2*T;r=t+.85;ks+=[K(t+.35,b,hip=(0,.685,-.13)),K(r-.15,b,yaw=-52,hip=(0,.68,.12),pR=20),K(r,b,yaw=-4,pitch=8,hip=(0,.69,.22),pR=46,tR=-45,tL=-5),K(r+.24,b,yaw=16,pitch=16,hip=(0,.72,.32),pR=58,tR=-20,tL=-2),K(r+.8,b,yaw=2,pitch=8,hip=(-.05,.75,.32),fR=(-.18,0,.22),pR=4,tR=-10,hR=(-.18,.92,.26),sR='relax')]
    a=throw(keys(*ks),r,.5,.6,ramp=(.25,.3));d=wallthrow(None,r,('Sideways, feet wide. Draw a figure 8 with the ball while you rock back and forth.','On the last rock forward, throw.','Back, front, throw.'),act=a,skin=0,split=t+.1,secs=(5.5,5));d['shots'][0].trail=arc_(a,.5,t,n=40,w=.022);return d
@clip('a8','Full-Effort Turn and Throw')
def a8():
    r=2.35;ks=[K(0,P(STAND,sL='relax',sR='ball',look=('w',0,1.2,6))),K(.3,P(STAND,sL='relax',sR='ball',look=('w',0,1.2,6))),K(.75,P(STAND,yaw=-60,z=.0,fL=(.05,0,.24),fR=(0,0,-.1),hip=(.02,.73,.1),tL=-40,tR=-80,sL='relax',sR='ball',hL=(.10,1.0,.24),hR=(-.02,1.0,.25))),K(1.15,sideways(sL='relax',fL=(.05,0,.24),fR=(.06,0,.52),yaw=-108,tR=-104,tL=-70,hip=(.03,.70,.40))),K(1.5,sideways(sL='relax',yaw=-104,fR=(.06,0,.52),fL=(.0,.16,.72),hip=(.03,.71,.52))),*stepthrow(r-.45,r,.74,(.05,.52),sL='relax')]
    return wallthrow(ks,r,('Warm up all the way first. Step in and turn your back hip away from the wall.','Stride hard and let it go. Stay on a straight line.','The only one near full effort. 3 throws.'),z=5.6,fl=.26,h=1.0,skin=1,split=1.5,lead=.5,ramp=(.22,.3),after=1.1)
def taped(id,name,kind,spot,say,z,h=1.2,**k):
    @clip(id,name)
    def f():
        ks=normal(1.55);act=None
        if kind=='sock':act=throw(keys(*ks),1.55,.62,.6,ramp=(.28,.32)).move(z=.95);act=join(act,hold(act,.75),mix=.05)   # nearer the room's own wall, with time for the sock to drop
        d=wallthrow(ks,1.55,say,z=z,kind=kind,h=h,spots=[at(spot,0,h,z-.006,180)],split=.95,secs=(4.5,5.5),act=act,**k)
        if kind=='sock':d['shots'][-1].az=-164
        return d
taped('t6','Throw at a Taped Square on a Wall','tennis','square',('Tape a square chest high. Pick a small spot inside it.','Same throwing motion every time.','Hit 7 of 10? Take two steps back.'),5.6,skin=2)
taped('t13','Indoor Sock-Ball Target Throws','sock','square',('Roll a pair of socks into a tight ball. Tape a square on the wall.','Use your real throwing motion, 10 to 12 feet away.','20 throws. Count your hits.'),4.49,set='room',wall=None,skin=0,man=dict(hat='none'),fl=.30,after=1.5)
taped('g8','Target Tic-Tac-Toe','tennis','grid9',('Draw a big tic-tac-toe grid on a wall.','Take turns. Hit a square to claim it.','Three in a row wins.'),5.4,h=1.25,skin=1)
@clip('t7','Fast Catch-and-Throw')
def t7():
    # two quick exchanges, both ways
    fl=.36;z=5.2;c0=.55;gap=.78;r0=c0+gap;c1=r0+fl;r1=c1+gap;c2=r1+fl;r2=c2+gap;c3=r2+fl;T=c3+.9
    def man(cs,rs,seed):
        ks=[K(0,CATCH)];
        for c,r in zip(cs,rs):
            ks+=[K(c,CATCH,hL=(.05,1.12,.42)),K(c+.10,CATCH,hL=(.03,1.08,.32),hR=(-.03,1.09,.33),sL='g_mid',sR='ball')]
            if r:ks+=[K(r-.36,sideways(yaw=-55,fL=(.10,0,.18),fR=(-.10,0,-.16),tL=-20,tR=-66,hip=(0,.74,.0))),K(r-.14,sideways(yaw=-46,fL=(.09,0,.34),fR=(-.10,0,-.16),tL=-8,tR=-60,pR=12,hip=(0,.73,.10))),K(r,sideways(yaw=-2,pitch=4,fL=(.09,0,.34),fR=(-.10,0,-.14),tL=-4,tR=-36,pR=34,hip=(0,.74,.18))),K(r+.22,sideways(yaw=10,pitch=8,fL=(.09,0,.34),fR=(-.14,0,.02),tL=0,tR=-16,pR=14,hip=(0,.75,.20),hL=(.2,1.0,.26),hR=(-.1,1.0,.3),sR='relax')),K(r+.5,CATCH)]
        ks.append(K(T,CATCH if rs[-1] else ks[-1][1]));return ks
    n=int(T*FPS)+1;k1=man([c0,c2],[r0,r2],0);k2=man([c1,c3],[r1,None],1);B=Thing('ball',n);lk=np.repeat([[0,1.15,3.]],n,0)
    def do(lk1,lk2):
        a=keys(*k1,off=GO,look=lk1);b=keys(*k2,off=GO,look=lk2,seed=2)
        for r in(r0,r2):a=throw(a,r,.33,.3,ramp=(.16,.2),grip='ball')
        b=throw(b,r1,.33,.3,ramp=(.16,.2));sh=lambda cs,rs:shapes(n,[(0,'g_open')]+[x for c in cs for x in((c+.08,'g_mid'),(c+.75,'g_open'))],[(0,'open')]+[x for c,r in zip(cs,rs) for x in(((c+.12,'ball'),(r+.04,'open',.05)) if r else ((c+.12,'ball'),))]);a.shape=sh([c0,c2],[r0,r2]);b.shape=sh([c1,c3],[r1,None]);return a,face(b,z)
    a,b=do(lk,lk);B.fly(0,c0,a.hand('L',POCKET)[int(c0*FPS)],p0=(.1,1.3,z-1),rps=10)
    def seg_(a_,c,r,b_,c_):B.held(c,c+.14,a_,'L',pocket=True);h=path(a_);i,j=int((c+.14)*FPS),int((c+.26)*FPS);u=ss(np.linspace(0,1,j-i+1))[:,None];B.held(c+.26,r-.01,a_);B.p[i:j+1]=B.p[i]*(1-u)+h[i:j+1]*u;B.on[i:j+1]=1;B.held(c_,min(T,c_+.2),b_,'L',pocket=True);B.fly(r-.01,c_,rps=12,spin=(-1,0,0))
    seg_(a,c0,r0,b,c1);seg_(b,c1,r1,a,c2);seg_(a,c2,r2,b,c3);B.held(c3,T,b,'L',pocket=True);Bm=B.p.copy();Bm2=R.from_euler('y',180,degrees=True).apply(Bm-[0,0,z]);s=B.p.copy();a,b=do(Bm,Bm2)
    return dict(men=[MAN(a),MAN(b,**PT)],things=[B],shots=[S(.2,c0+.55,5,-48,'Catch it in the middle of your body with two hands.',SLOW,who=[0]),S(c0+.2,r0+.35,5.5,-76,'Get the ball out of your glove fast. Short steps.',SLOW,who=[0]),S(0,T,None,-24,'30 seconds. Count the catches.',FULL,el=9,balls=True),S(0,T-.4,None,-156,'30 seconds. Count the catches.',FULL,el=9,balls=True)])
@clip('t8','Catch With Points: First to 21')
def t8():
    d=catchplay(normal(1.55),1.55,('Your partner holds the glove still at the chest and chin.','Aim small. Throw to the middle of the glove.','Glove never moves: 2 points. Moves a little: 1.'),z=9.5,fl=.52,h=1.2,skin=1,pt=dict(skin=0),split=.95,secs=(4,5));p=d['men'][1]['a'];d['shots'].insert(1,S(1.2,2.35,3.5,24,'Hold the target still. Catching it without moving the glove is worth 2.',SLOW,who=[1],az_=0) if 0 else Shot(1.2,2.35,sec=3.5,az=150,el=6,say='Hold the target still. Catching it without moving the glove is worth 2.',tag=SLOW,who=[1]));return d
@clip('t9','Long Toss: Back Up Every 5 Throws')
def t9():
    a=throw(keys(*normal(1.55,stride=.74),off=GO),1.55);r=1.55;men=[];B=Thing('ball',a.n);z=13;fl=1.15;B.held(0,r-.012,a);T=r+fl+1.0;a=join(a,hold(a,T-a.T+.05),mix=.03);p=face(catcher_of(r+fl,a.T,1.25),z);B=Thing('ball',a.n);B.held(r+fl,a.T,p,'L',pocket=True).held(0,r-.012,a).fly(r-.012,r+fl,rps=14,spin=(-1,0,0))
    mk=[at('disc',1.0,0,q) for q in(4,7,10,13)]
    return dict(men=[MAN(a,skin=2),MAN(p,no=12,skin=1)],things=[B,*mk],shots=[S(0,1.0,3,-64,'Start close. After every 5 throws, take three big steps back.',SETUP,who=[0]),S(1.0,2.2,5.5,-80,'Let it out with an easy arc.',SLOW,who=[0],trail=arc_(a,r-.26,r+.22)),S(.6,T,None,-150,'Stop at the last distance you can reach with no pain.',FULL,el=12,balls=True),S(.6,T,None,-20,'Then come back in the same way, throwing on a line.',FULL,el=12,balls=True)])
@clip('v13','Wrist Flick Catch')
def v13():
    r=1.7;z=3.4;b=P(STAND,hip=(0,.77,0),sL='g_mid',sR='ball',look=('w',0,1.2,3.4),hL=(.12,1.06,.26));e=dict(eR=('c',-.55,-.55,.75));o=lambda y,f,p:dict(oR=((0,*f),(0,*p)))
    up=dict(hR=('c',-.25,.36,.20),oR=((0,1,-.25),(0,.25,1)),**e);ks=[K(0,b,hR=(-.12,1.0,.28)),K(.7,b,**up),K(1.45,b,**{**up,'oR':((0,.75,-.75),(0,.75,.75))}),K(r,b,**{**up,'hR':('c',-.23,.36,.27),'oR':((0,.8,.6),(0,-.6,.8))}),K(r+.12,b,**{**up,'hR':('c',-.22,.31,.31),'oR':((0,-.35,1),(0,-1,-.35)),'sR':'open'}),K(r+.7,b,**{**up,'hR':('c',-.22,.31,.31),'oR':((0,-.45,1),(0,-1,-.45)),'sR':'open'}),K(r+1.3,b,hR=(-.18,.92,.26),sR='relax')]
    a=keys(*ks,off=GO);d=catchplay(None,r,('Ball up, elbow even with your shoulder. Four-seam grip.','Flick your wrist. Fingers finish pointing at your partner.','10 to 15 flicks, catching out front.'),act=a,z=z,fl=.42,h=1.18,skin=0,split=1.2);d['shots'][1].az=-70;d['shots'].insert(2,S(1.4,2.2,3.5,-62,'Only the hand and wrist do the work.','Close up',who=[0],fit=[(-.4,1.0,.1),(-.05,1.45,.5)],at=None));return d
@clip('v21','Split-Stance Throws')
def v21():
    r=1.7;b=sideways(fR=(-.04,0,-.40),fL=(.04,0,.40),tL=-8,tR=-60,yaw=-50,hip=(0,.68,.0),pR=10);ks=[K(0,b),K(.6,b),K(r-.5,b,yaw=-66,hip=(0,.675,-.06)),K(r-.15,b,yaw=-46,hip=(0,.675,.10),pR=26),K(r,b,yaw=-2,pitch=6,hip=(0,.68,.18),pR=44,tR=-40),K(r+.25,b,yaw=12,pitch=14,hip=(0,.69,.25),pR=52,tR=-26),K(r+1.0,b,yaw=4,pitch=8,hip=(0,.69,.18),pR=46,hR=(-.18,.88,.26),sR='relax')]
    return catchplay(ks,r,('Start split, front side lined up with the target.','Feel the arm lead and the body follow.','Easy effort, 10 throws.'),z=7,skin=1,pt=dict(skin=0),speed=.9,lead=.6)
# "Throw like your position" is three drills in one, so it is three clips
@clip('v16a','Throw Like an Infielder','v16')
def v16a():
    c=.9;r=2.35;ks=[K(0,GDN,look=(0,-.6,1)),K(c-.3,GDN,look=(0,-.6,1)),K(c,P(UPB,hip=(0,.60,-.02))),K(c+.38,sideways(fR=(-.06,0,.06),fL=(.04,0,.40),hip=(0,.70,.20))),K(c+.66,sideways(fR=(-.02,0,.42),fL=(.04,0,.66),hip=(0,.72,.52))),*stepthrow(r-.42,r,.64,(-.02,.42))];a=throw(keys(*ks,off=GO),r,.5,.6,ramp=(.2,.3));d=catchplay(None,r,('Start with the ball in your glove, down in your fielding position.','Bring it up to your chest, shuffle toward your target and throw.','Field, shuffle, throw. Same transfer every time. 10 throws.'),act=a,z=9,fl=.5,skin=2,pt=dict(skin=1),split=1.55,catch=.5);B=d['things'][0];B.held(0,.9,a,'L',pocket=True);return d
@clip('v16b','Throw Like an Outfielder','v16')
def v16b():
    from d_team2 import PCH,PDN
    r=2.35;c=.55;p=P(PCH,0,-.42,sL='g_mid',look=(0,.35,1),fL=(.13,0,-.30),fR=(-.13,0,-.62),pR=22,hip=(0,.745,-.44));q=P(PDN,0,-.30,fL=(.13,0,-.02),fR=(-.13,0,-.52),pR=40,hip=(0,.74,-.16),yaw=-10,look=('w',0,1.2,12),sR='ball')
    ks=[K(0,p),K(c,p),K(c+.42,q,first='L',lift=.7),K(c+.80,sideways(fR=(-.02,.18,.36),fL=(.06,.10,.34),pL=34,tL=-30,tR=-70,yaw=-60,hip=(.02,.84,.40),lift=0)),K(c+1.06,sideways(fR=(.0,0,.76),fL=(.05,.12,1.02),tR=-88,yaw=-86,hip=(.02,.71,.80))),*stepthrow(r-.42,r,.70,(0,.76))]
    a=throw(keys(*ks,off=GO),r,.5,.6,ramp=(.2,.3));d=catchplay(None,r,('Start as if you just caught a fly ball: ball in your glove, up high, moving forward.','Take it to your chest, hop onto your back foot and throw over the top.','Catch, hop, throw. Get your body going toward the target. 10 throws.'),act=a,z=11,fl=.62,skin=1,split=c+.62,catch=.3,h=1.2);B=d['things'][0];B.held(0,c+.40,a,'L',pocket=True);d['shots'][0].fit=[(-.3,0,-.75),(.3,1.98,.45)];return d
@clip('v16c','Throw Like a Catcher','v16')
def v16c():
    from d_catch import CR,MID,CM,popthrow
    c=.8;r=c+.86;ks=[K(0,P(CR,**MID)),K(c-.1,P(CR,**MID))]+popthrow(c,r);T=max(r+1.35,ks[-1][0]+.1);ks.append(K(T,ks[-1][1]));k0=keys(*ks,off=MO_);a=throw(k0,r,.46,.6,ramp=(.16,.28));k=int((c+.14)*FPS);a.shape[:k,3:]=k0.shape[:k,3:]
    d=catchplay(None,r,('Start in your stance with the ball in your mitt.','Right foot replaces, left foot to the target. Take the ball out by your chest.','Up and throw, quick feet first. 10 throws.'),act=a,z=9,fl=.5,skin=0,pt=dict(skin=2),split=c+.30,catch=c+.28,floor='dirt');B=d['things'][0];B.held(0,c+.16,a,'L',off=MPOCKET);B.swap(c+.14,c+.30,a,'L',a,'R',oa=MPOCKET);d['men'][0]=CM(a,skin=0);return d
if __name__=='__main__':
    import sys;build(sys.argv[1:])
