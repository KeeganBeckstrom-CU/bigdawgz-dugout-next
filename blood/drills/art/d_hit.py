"""Hitting drills. The pitcher is toward +z; a right-hander faces -x, so -90 is the camera in front of him."""
from fam import *
def barrel(a,d=None):
    d=d or getattr(a,'reach',.62);return a.bat[0]+R.from_quat(a.bat[1]).apply([0,d,0])
def sw(pre=0,**k):
    a=swing(**k);t=a.tip
    if pre:a=join(hold(a,pre,0),a,mix=.05);pre=a.T-(SW0.n-1)/FPS
    a.tip=t;a.con=pre+SCON;return a
def drive(B,c,tip,to=(.3,1.4,14),T=.6):B.fly(c,c+T,(tip[0]+to[0],to[1],tip[2]+to[2]),spin=(1,0,0),rps=10);return B.off_(c+T)
def tee_ball(a,kind='tee_mid',ball='ball',to=(.3,1.4,14)):
    t=a.tip;B=Thing(ball,a.n).at((t[0],t[1],t[2]),t1=a.con);drive(B,a.con,t,to);return [at(kind,t[0],0,t[2]),B]
TEE={'tee_low':T_top('tee_low'),'tee_mid':T_top('tee_mid'),'tee_high':T_top('tee_high')}
HM=lambda a,**k:dict(a=a,hat='helmet',**k)
def swingshots(a,say,secs=(4,3.6,2.8),t0=None,az=-90,full=True,az2=(-38,-150),end=1.0,**k):
    c=a.con;t0=c-.85 if t0 is None else t0;b=barrel(a);s=[S(t0,c-.27,secs[0],az,say[0],SLOW,el=6),S(c-.27,c,secs[1],az,say[1],SLOW,el=6,hold=1.1,trail=dict(p=b,t=(c-.25,c),w=.05)),S(c,c+.7,secs[2],az,say[2],SLOW,el=6,trail=dict(p=b,t=(c,c+.35),w=.05))]
    if full:s+=[S(c-.9,min(a.T,c+end),None,az2[0],say[3],FULL,el=9),S(c-.9,min(a.T,c+end),None,az2[1],say[3],FULL,el=9)]
    return s
@clip('h2','Tee Work: Line Drives Up the Middle')
def h2():a=sw(.3,height=TEE['tee_mid']);return dict(men=[HM(a)],things=[held_bat(a)]+tee_ball(a),set='cage',fps=60,shots=swingshots(a,('Tee at belt height, even with your front foot. Load and stride.','Hit the ball right where it sits. Head stays down on it.','Swing through it and finish balanced.','Line drive, back up the middle.'),(4.4,4.2,3.2)))
def two(a,b,gap=.35):
    """one swing, reset, another"""
    n=a.n;c=join(a,b,mix=.5);c.con=a.con;c.con2=c.T-(b.T-b.con);c.tip,c.tip2=a.tip,b.tip;return c
@clip('h3','Tee Work: Inside and Outside Pitches')
def h3():
    a=sw(.2,height=TEE['tee_mid'],out=-.05,depth=.20);b=sw(.2,height=TEE['tee_low']+.0,out=.14,depth=-.26);c=two(a,b);k=c.con;k2=c.con2;B1=Thing('ball',c.n).at(a.tip,t1=k);drive(B1,k,a.tip,(3.8,1.4,12));B2=Thing('ball',c.n).at(b.tip,t1=k2);drive(B2,k2,b.tip,(-4.5,1.3,11));q=barrel(c)
    return dict(men=[HM(c,skin=1)],things=[held_bat(c),at('tee_mid',a.tip[0],0,a.tip[2]),at('tee_low',b.tip[0],0,b.tip[2]),B1,B2],set='cage',fps=60,shots=[
      S(k-.95,k,4.6,-90,'“In!” Hit the inside ball out in front and pull it.',SLOW,hold=1.0,trail=dict(p=q,t=(k-.22,k),w=.05)),S(k-.1,k+.55,None,-140,'“In!” Hit the inside ball out in front and pull it.',FULL,el=14,speed=.5) if 0 else Shot(k-.6,k+.6,.6,az=-150,el=16,say='Pull side.',tag=SLOW),
      S(k2-.95,k2,4.6,-90,'“Out!” Let the outside ball travel deeper, by your back leg.',SLOW,hold=1.0,trail=dict(p=q,t=(k2-.22,k2),w=.05)),Shot(k2-.6,k2+.6,.6,az=-150,el=16,say='Drive it the other way.',tag=SLOW),Shot(k2-.8,k2+.9,1,az=-40,el=10,say='A helper calls it as you start your swing.',tag=FULL,hold=.8)])
def onehand(id,name,h,say,drill=None,bat='shortbat',tee=True,skin=0,**kw):
    @clip(id,name,drill)
    def f():
        a=SW0;P_,M=a.fk();o='R' if h=='L' else 'L';sg=-1 if o=='R' else 1
        s=swing(height=TEE['tee_mid'],hands=h,sweet=.47 if bat!='bat' else .62);spot_=lambda x:x.fk()[0][:,3]+np.einsum('nij,j->ni',x.fk()[1][:,3],np.array([sg*-.02,.12,.17]))
        kw_={'h'+o:(spot_(s),None,np.ones(s.n))};fl={'L':FIST['L'],'R':FIST['R']};fl[o]=PALM[o];s2=refit(s,off=fl,**kw_);s2.shape=shapes(s.n,[(0,'grip' if h=='L' else 'open')],[(0,'grip' if h=='R' else 'open')]);s2.bat=s.bat;s2.tip=s.tip;t=s.tip;s2=join(hold(s2,.3,0),s2,mix=.05);s2.tip=t;s2.con=s2.T-(s.n-1)/FPS+SCON;s2.reach=1.03 if bat=='stick' else .62
        return dict(men=[HM(s2,skin=skin)],things=[held_bat(s2,bat)]+(tee_ball(s2) if tee else []),set='cage',fps=60,shots=swingshots(s2,say,(4.4,4.0,3.0)),**kw)
onehand('h4a','One-Hand Tee Swings: Bottom Hand','L',('Bottom hand only. Choke up on a short bat, other hand on your chest.','Lead with the knob. Short to the ball.','Stay through it, then let it finish.','8 swings.'),'h4',skin=2)
onehand('h4b','One-Hand Tee Swings: Top Hand','R',('Top hand only. Choke up, other hand on your chest.','Palm up as you hit it. Short to the ball.','Stay through it toward the middle.','8 swings, then 8 with both hands.'),'h4',skin=2)
onehand('v29','Top-Hand Tee Swings','R',('Top hand on the bat, other hand on your chest.','Palm up at contact, with a little bend in your elbow.','Extend through, then let the hand turn over.','8 swings.'),skin=0)
onehand('v28a','One-Hand Broomstick Swings: Top Hand','R',('Top hand only, on a broomstick or bat. Load up.','Swing through with your palm up.','Reach out, then finish.','8 swings.'),'v28','stick',False,skin=1)
onehand('v28b','One-Hand Broomstick Swings: Bottom Hand','L',('Bottom hand only, palm down. Load up.','Swing, leading with your hand.','Extend all the way through.','8 swings.'),'v28','stick',False,skin=1)
def reflect(m,xm):
    """his reflection in a mirror at x = xm"""
    a=m['a'];r=a.move(x=-2*xm);return {**m,'a':r,'flip':1}
def reflect_bat(a,xm,kind='bat'):
    b=held_bat(a,kind);d=R.from_quat(b.q).apply([0,1,0])*[-1,1,1];b.p=b.p*[-1,1,1]+[2*xm,0,0];q=[]
    for v in d:z=np.array([0,1.,0]) if abs(v[1])<.95 else np.array([0,0,1.]);zz=nrm(np.cross(v,z));q.append(np.stack([np.cross(v,zz),v,zz],1))
    b.q=R.from_matrix(np.array(q)).as_quat();return b
@clip('h1','Mirror Swings (No Ball)')
def h1():
    a=sw(.3);x=-1.75;c=a.con;m=HM(a,skin=1);b=barrel(a);F=[(-2.6,.0,-.9),(.7,1.9,1.0),(.5,0,.9),(-2.4,1.9,-.6)]
    return dict(men=[m,reflect(m,x)],things=[held_bat(a),reflect_bat(a,x),at('mirror',x,0,.2,90)],set='cage',fps=60,shots=[S(c-.9,c,5.5,118,'Stand where you can see yourself. Swing in slow motion.',SLOW,el=7,hold=1.4),S(c,c+.8,4,118,'Head still, and finish balanced every time.',SLOW,el=7),S(c-.9,c+1.0,None,72,'Then 10 at game speed.',FULL,el=8,hold=.7),S(c-.9,c,4,128,'Freeze at contact. Is your back knee pointing at the pitcher?','Check it',hold=1.6,el=6)])
BST=dict(hip=(0,.70,0),yaw=-90,pitch=6,bend=12,twist=-8,fL=(.02,0,.30),fR=(0,0,-.28),tL=-72,tR=-92,eL=(.5,-.7,.2),eR=(-.3,-.35,-1),sL='grip',sR='grip',look=('w',-.1,1.1,9),bp=(-.13,1.09,.27),bd=(-.38,.90,-.22))
def BS(**k):return BOX(**{**BST,**k})
@clip('h5','Stride and Freeze (Load Check)')
def h5():
    # hands stay on a stick standing by the back foot
    st=dict(bp=('w',-.30,.98,-.22),bd=('w',0,1,.0),aL=-.05,aR=.05);b=BS(**st);s=lambda **k:BS(**st,**k)
    ks=[K(0,b),K(.8,b),K(1.4,s(hip=(.0,.69,-.05),fL=(.03,.13,.24),pL=8)),K(2.0,s(hip=(0,.665,.06),fL=(.02,0,.52),tL=-60)),K(3.0,s(hip=(0,.665,.06),fL=(.02,0,.52),tL=-60)),K(3.8,b),K(4.2,b)];a=keys(*ks,bat='LR',off=FIST);t=held_bat(a,'stick');t.p[:]=[-.30,0.0,-.22];t.q[:]=IDQ
    bad=lambda **k:BS(**{**st,'bp':('w',-.30,.95,.0),'bd':('w',0,.97,.26)},**k);d=keys(K(0,b),K(.5,b),K(1.4,bad(hip=(0,.66,.20),fL=(.02,0,.52),tL=-60)),K(2.6,bad(hip=(0,.66,.20),fL=(.02,0,.52),tL=-60)),bat='LR',off=FIST);n0=a.n;A=join(a,d,mix=.05);T=held_bat(A,'stick');T.p[:]=[-.30,0,-.22];T.q[:]=IDQ;k0=a.T
    dd=R.from_quat(A.bat[1]).apply([0,1,0]);i0=int(k0*FPS);
    for i in range(i0,A.n):v=A.bat[0][i]-T.p[i];v=nrm(v);z=nrm(np.cross(v,[0,1.,.001]));T.q[i]=R.from_matrix(np.stack([np.cross(v,z),v,z],1)).as_quat()
    return dict(men=[HM(A,skin=2)],things=[T],set='cage',shots=[S(0,1.0,3,-90,'Stand a stick up by your back toes. Hold it where you would hold a bat.',SETUP),S(1.0,2.6,6,-90,'Stride toward the pitcher. The stick doesn’t move.',SLOW,hold=1.2),S(k0+.3,k0+2.3,4.2,-90,'Stick tipped forward? You drifted. Keep your hands back.','Not like this'),S(.7,3.0,3.6,-40,'Stride, don’t drift. Land athletic.','10 strides')])
def kneeler(rel,end,x,z,deg,skin=2,ball=True):
    b=BOX(**{**STAND,**dict(hip=(0,.415,0),fL=(.12,0,.32),fR=(-.10,0,-.33),pR=88,tL=4,tR=0,kR=(-.1,-1,.35),kL=(.1,.2,1),pitch=0,bend=8,hL=(.15,.52,.24),sL='relax')});ks=[K(0,b,hR=(-.18,.55,.20),sR='ball'),K(max(.05,rel-.34),b,hR=(-.28,.42,-.10),oR=((-.1,-1,-.3),(0,-.2,1)),sR='ball'),K(rel,b,hR=(-.12,.64,.42),oR=((0,-.1,1),(0,1,.2)),sR='ball'),K(rel+.14,b,hR=(-.10,.86,.40),oR=((0,.8,.6),(0,.6,-.8)),sR='open'),K(rel+.8,b,hR=(-.18,.55,.22),sR='relax'),K(max(end,rel+.9),b,hR=(-.18,.55,.22),sR='relax')];return keys(*ks,seed=4).move(x=x,z=z,deg=deg)
def tossed_swing(id,name,say,mk,flt,skin=0,set='cage',extra=None,height=.72,secs=(4.6,4.0,2.8),man={},helper={},hit=(.3,1.4,14),ball='ball',**kw):
    @clip(id,name)
    def f():
        a=sw(.5,height=height);c=a.con;r=c-flt;p=mk(r,a.T);B=Thing(ball,a.n);B.held(0,r,p);B.fly(r,c,a.tip,rps=2);drive(B,c,a.tip,hit);x=extra(a) if extra else [];s=swingshots(a,say,secs,t0=c-.95)
        F=dict(balls=True);s[3]=S(c-1.1,min(a.T,c+.9),None,kw.pop('azf',-55),say[3],FULL,el=10);s[4]=S(c-1.1,min(a.T,c+.9),None,kw.pop('azb',-155),say[3],FULL,el=10)
        for q in s[:3]:q.who=[0]
        return dict(men=[HM(a,skin=skin,**man),dict(a=p,**{**dict(no=12,skin=2),**helper})],things=[held_bat(a),B,*x],set=set,fps=60,shots=s,**{k:v for k,v in kw.items() if k not in('azf','azb')})
tossed_swing('h6','Side Soft Toss Into a Net',('Helper kneels to the side, a little in front. Load as the ball comes up.','See it, then swing. Same swing as the tee.','Finish balanced.','Soft toss into the zone, line drives into the net.'),lambda r,e:kneeler(r,e,-2.6,1.5,118),.52,skin=1,extra=lambda a:[at('net',a.tip[0]+.2,0,a.tip[2]+3.9,180)])
tossed_swing('h7','Front Toss Behind a Screen',('Helper tosses firm underhand from behind a screen. Load on time.','Be on time. Hit it where it’s pitched.','Drive through it.','Line drive past the screen: 1 point.'),lambda r,e:face(feeder('toss',r,e),5.0,-.95),.50,skin=2,set='field',floor='grass',helper=dict(skin=0),extra=lambda a:[at('lscreen',-.45,0,4.35,0)],azb=-172,azf=-28)
@clip('h8','Stride, Pause, Swing (Stops Lunging)')
def h8():
    a=swing(height=TEE['tee_mid']);t=a.tip;p=.965
    ts=np.concatenate([np.linspace(.2,p,int((p-.2)*FPS)),np.full(int(1.1*FPS),p),np.linspace(p,a.T,int((a.T-p)*FPS))]);b=warp(a,ts);b.tip=t;b.con=SCON-.2+1.1-1/FPS;c=b.con;q=barrel(b);L=p-.2
    return dict(men=[HM(b)],things=[held_bat(b)]+tee_ball(b),set='cage',fps=60,shots=[S(.1,L,3.4,-90,'Stride and land.',SLOW),S(L,L+1.1,2.6,-90,'Pause for a full second. Head stays between your feet.','Pause'),S(L+1.1,c,3.4,-90,'Then swing from there. No lunging.',SLOW,hold=.8,trail=dict(p=q,t=(c-.2,c),w=.05)),S(0,c+.8,None,-40,'Stride, pause, swing.',FULL),S(0,c+.8,None,-150,'Stride, pause, swing.',FULL)])
# ---------- bunts ----------
BUNT=BOX(hip=(0,.60,.02),yaw=-32,pitch=12,bend=16,twist=26,fL=(.10,0,.22),fR=(-.02,0,-.22),tL=-30,tR=-52,pR=12,eL=(.8,-.7,-.1),eR=(-.8,-.7,-.2),sL='grip',sR='pinch',look='ball',bp=('w',.06,.86,.46),bd=('w',-1,.30,.06),aL=.0,aR=.36)
SB=BS(look='ball',aL=-.045,aR=.045)
BUNTT=P(BUNT,hip=(0,.69,.02),yaw=-82,twist=12,pitch=10,bend=10,bp=('w',-.30,1.06,.16),bd=('w',-.75,.62,-.22),aL=-.03,aR=.10)   # the barrel drops away from his head as he starts to turn
BUNTM=P(BUNT,hip=(0,.66,.02),yaw=-58,twist=12,pitch=10,bend=10,bp=('w',-.16,.94,.40),bd=('w',-.95,.33,.06),aL=-.03,aR=.10)   # then it comes out in front, and the top hand slides
def bunt(id,name,say,things=(),low=True,skin=0,z=7,mirror=False,drop=(-.9,1.6),toss=True,tagx=None):
    @clip(id,name)
    def f():
        c=1.75;L={**BUNT,'hip':(0,.50,.02),'bp':('w',.06,.66,.46)};use=L if low else BUNT;e=nrm([-1,.30,.06]);y=use['bp'][2];hit=np.array(use['bp'][1:])+e*.50+[0,0,.045]
        ks=[K(0,SB),K(.55,SB),K(.68,BUNTT),K(.90,BUNTM),K(1.14,BUNT),K(1.45,use),K(c,use),K(c+.10,use,bp=('w',.06,y,.42)),K(c+1.0,use,bp=('w',.06,y,.44)),K(c+1.5,use,bp=('w',.06,y,.44))];n=int((c+1.5)*FPS)+1
        if toss:
            r=c-.62;p=face(feeder('toss',r,c+1.5),z,-.3);B=Thing('ball',n);B.held(0,r,p);B.fly(r,c,hit,rps=3);g=(drop[0],.037,drop[1]);B.fly(c,c+.34,g,rps=5);B.roll(c+.34,c+1.5,(drop[0]*1.7,.037,drop[1]*1.9),hop=.04,ease=2)
            a=keys(*ks,bat='LR',off=FIST,look=B.p);men=[HM(a,skin=skin),dict(a=p,no=12,skin=1)];th=[held_bat(a),B,*things]
            sh=[S(.3,1.2,4.2,-60,say[0],SLOW,who=[0]),S(1.2,c+.35,5.2,-72,say[1],SLOW,who=[0],hold=0),S(.4,c+1.1,None,-18,say[2],FULL,el=10,balls=True),S(.4,c+1.1,None,-160,say[2],FULL,el=14,balls=True)]
        else:
            x=2.2;ks=[K(t,{**d,'look':('w',0,1.1,6)}) for t,d in ks];a=keys(*ks,bat='LR',off=FIST);m=HM(a,skin=skin);r=a.move(deg=180,z=2*x);men=[m,{**m,'a':r,'flip':1}]
            b=held_bat(a);d=R.from_quat(b.q).apply([0,1,0])*[1,1,-1];b.p=b.p*[1,1,-1]+[0,0,2*x];b.q=R.from_matrix(np.array([frame(v,[0,1,.01])[:,[1,0,2]]*[-1,1,1] for v in d])).as_quat();th=[held_bat(a),b,at('mirror',0,0,x),at('plate',-.45,0,.25),*things]
            sh=[S(.3,1.05,4,-60,say[0],SLOW,who=[0]),S(1.0,2.2,5,-70,say[1],SLOW,who=[0]),S(.3,2.4,None,-158,say[2],FULL,el=9),S(.9,2.6,3.2,-150,say[2],'Check it',el=9)]
        return dict(men=men,things=th,set='cage' if not toss else 'field',floor=None if not toss else 'grass',shots=sh)
bunt('h9','Bunt Between Cones',('Pivot toward the pitcher and slide your top hand up the bat.','Bend your knees for a low pitch. Catch the ball with the bat.','Through a cone gate is 1 point.'),[at('cone',-1.75,0,2.5),at('cone',-.95,0,2.9),at('cone',1.4,0,2.9),at('cone',2.2,0,2.5)],skin=1,drop=(-.8,1.55))
bunt('v30','Catch It With the Bat',('Square up. Top hand pinches the bat from behind so your fingers stay safe.','Low pitch? Bend your knees, don’t drop the bat. Let the ball come to the bat.','Soft hands, like catching it in a glove.'),skin=2,drop=(-.35,1.4))
bunt('h12','Bunting Stance in a Mirror',('Stand in your normal stance. When someone says “pivot,” turn on your feet.','Slide your top hand up and get the bat out front.','Bat head above your hands? Knees bent?'),skin=0,low=False,toss=False)
@clip('h13','Hip Turns (No Stride)')
def h13():
    b=BS(sL='grip',sR='grip',bp=('c',0,.10,.19),bd=('c',-1,.06,0),aL=-.26,aR=.26,eL=(.4,-1,0),eR=(-.4,-1,0),fL=(.02,0,.34),fR=(0,0,-.32));T=dict(yaw=-6,pitch=4,twist=6,bend=6,hip=(0,.70,.05),tR=-28,pR=44,tL=-46,kR=(.1,0,1),fR=(-.056,0,-.445))
    ks=[K(0,b),K(.8,b)];t=.8
    for i in range(4):ks+=[K(t+.30,b,yaw=-98,hip=(0,.695,-.03)),K(t+.62,b,**T),K(t+1.25,b,**T),K(t+2.0,b),K(t+2.2,b)];t+=2.2
    a=keys(*ks,bat='LR',off=FIST);a.bat=(a.bat[0]-R.from_quat(a.bat[1]).apply([0,.235,0]),a.bat[1])
    return dict(men=[HM(a,skin=2)],things=[held_bat(a)],set='cage',shots=[S(0,1.0,2.6,-90,'Athletic stance, bat across your chest.',SETUP),S(1.0,2.1,5,-90,'Don’t step. Turn your back hip hard toward the pitcher.',SLOW,hold=.8),S(3.0,5.2,4.5,-160,'Back heel comes up. Head stays still.',SLOW),S(5.2,a.T-.1,None,-50,'15 turns, then 10 real dry swings.',FULL)])
@clip('v32','Hips Turn, Chest Waits')
def v32():
    b=BS(bp=('c',-.12,.14,.20),bd=('c',-.35,.90,-.25),fL=(.02,0,.44),fR=(0,0,-.32),hip=(0,.67,.0),twist=-6);H=dict(yaw=-38,twist=-42,hip=(0,.665,.06),pR=22,tR=-58,tL=-46)
    s=swing();c0=SCON;q=keys(K(0,b),K(.8,b),K(2.0,b,**H),K(3.0,b,**H),bat='LR',off=FIST);u=cut(s,.99,s.T);u.root=u.root+(q.root[-1]-u.root[0])*[1,0,1];d=(q.root[-1]-s.root[int(.99*FPS)])*[1,0,1];u.bat=(u.bat[0]+d,u.bat[1]);a=join(q,u,mix=.12);c=a.T-(s.T-SCON);br=barrel(a)
    return dict(men=[HM(a,skin=1)],things=[held_bat(a)],set='cage',fps=60,shots=[S(.2,.8,3.2,-90,'Get to your launch position, stride foot down.',SETUP),S(.8,2.6,5.5,-90,'Start turning your hips. Your chest stays where it is.',SLOW,hold=.8),S(2.8,c+.5,4.6,-90,'Then let the rest go: knee, hip, chest.',SLOW,trail=dict(p=br,t=(c-.2,c+.25),w=.05)),S(.8,c+.9,None,-35,'10 reps.',FULL)])
@clip('h14','Hit a Sock Ball With Your Hand')
def h14():
    c=1.55;r=.85;b=P(STAND,yaw=-70,fL=(.25,0,.04),fR=(-.25,0,.0),tL=20,tR=-8,hip=(0,.72,0),sL='pinch',sR='open',look='ball',hL=(.05,.86,.32),oL=((0,0,1),(0,1,0)))
    hit=np.array([-.36,1.02,.36]);sd=dict(hR=(-.40,1.12,-.16),oR=((-.5,.8,-.2),(.3,.1,1)),eR=(-1,.1,-.3))
    ks=[K(0,b,**sd),K(r-.25,b,hL=(.05,.76,.32),**sd),K(r,b,hL=(.05,1.0,.36),**sd),K(r+.15,b,hL=(.10,1.12,.30),sL='open',**sd),K(c-.2,b,hL=(.24,1.0,.12),sL='relax',yaw=-74,hip=(0,.715,-.04),**sd),K(c,b,yaw=-24,hip=(0,.715,.06),pR=26,tR=-52,hR=('w',*(hit-[.0,.0,.03])),oR=(('w',-1,.15,.15),('w',.1,.05,1)),sL='relax',hL=(.26,.98,.10)),K(c+.22,b,yaw=6,hip=(0,.72,.10),pR=38,tR=-40,hR=(.16,1.16,.42),oR=((.4,.5,.6),(.8,.1,-.4)),sL='relax',hL=(.28,.96,.05)),K(c+.9,b,yaw=-30,hR=(-.10,1.0,.32),sL='relax',hL=(.2,.9,.2)),K(c+1.4,b,**sd)]
    n=int((c+1.4)*FPS)+1;B=Thing('sock',n)
    def bl(a):B.held(0,r,a,'L',off=hoff('L',0,.09,.05));B.fly(r,c,hit,rps=1);B.fly(c,c+.45,(-.2,.9,3.0),rps=3);B.off_(c+.45);return B
    bl(keys(*ks,look=np.zeros((2,3))+[0,1,2]));a=keys(*ks,look=B.p.copy());bl(a)
    return dict(men=[dict(a=a,hat='none',skin=0)],things=[B],set='room',shots=[S(0,1.15,4.4,-70,'Toss a sock ball up with one hand.',SLOW),S(1.15,c+.4,5.5,-80,'Watch it, then hit it with your other hand like it’s a bat.',SLOW,hold=0),S(0,c+1.1,None,-30,'10 each hand.',FULL),S(0,c+1.1,None,-140,'10 each hand.',FULL)])
@clip('v31','Ball or Strike? (Aggressive Takes)')
def v31():
    a=SW0;s=swing();t1=.90;up=cut(s,.1,t1);k=1.6;c=t1-.1+.32
    ts=np.concatenate([np.linspace(.1,.93,int(.83*FPS)),.93+.03*np.sin(np.linspace(0,np.pi/2,int(.3*FPS))),np.full(int(.9*FPS),.96)]);b=warp(s,ts);P_,M=b.fk();n=b.n;tg=np.array([s.tip[0],.80,s.tip[2]-.35]);r=c-.66
    p=face(feeder('toss',r,b.T),7.2,-.4);B=Thing('ball',n);B.held(0,r,p);B.fly(r,c,tg,rps=6);B.fly(c,min(b.T-.05,c+.3),tg+[0,-.12,-3.0]);B.off_(c+.3)
    b=refit(b,bat=(b.bat[0]+R.from_quat(b.bat[1]).apply([0,.145,0]),R.from_quat(b.bat[1]).apply([0,1,0]),'LR'),look=(np.where(np.arange(n)[:,None]<c*FPS,B.p,tg+[0,-.2,-.3]),ss((np.arange(n)/FPS-r+.2)/.4)))
    return dict(men=[HM(b,skin=2),dict(a=p,no=12,skin=0)],things=[held_bat(b),B,at('plate',s.tip[0],0,s.tip[2]-.45)],set='field',shots=[S(0,c-.1,5,-90,'Load on every pitch like you’re going to swing.',SLOW,who=[0]),S(c-.6,c+.35,5,-60,'Don’t swing. Call “ball” or “strike” before it gets to you.',SLOW,who=[0]),S(0,b.T-.1,None,-18,'Try to call it earlier each time.',FULL,el=9),S(0,b.T-.1,None,-165,'Try to call it earlier each time.',FULL,el=9)])
if __name__=='__main__':
    import sys;build(sys.argv[1:])
