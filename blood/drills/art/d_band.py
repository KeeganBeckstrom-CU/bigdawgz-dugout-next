"""Band work, arm circles and standing stretches."""
from fam import *
from d_floor import sh,cyc,W_,FLAT
GRN='#0f8a3c'
def band(*p,**k):return dict(p=list(p),w=.0012,h=.020,rest=.95 if p[0][0]<0 else .34,col=GRN,up=[0,1,0],**k)
UP=BOX(hip=(0,.80,0),bend=2,fL=(.14,0,0),fR=(-.14,0,0),hL=(.23,.80,.06),hR=(-.23,.80,.06),sL='fist',sR='fist',eL=(1,-.5,-.6),eR=(-1,-.5,-.6),look=(0,0,1))
HANGR=dict(hR=(-.235,.64,.05),sR='relax');HANGL=dict(hL=(.235,.64,.05),sL='relax')
def k3(a,b,n=4,go=1.1,hold_=.5,back=1.4,rest=.2,start=3.0,pre=None):
    q=keys(*cyc([b,b,a,a],[go,hold_,back,rest],n,start=start,first=a),off=FIST);q.s0=start;return q
def bshots(a,say,az=(22,60,158),el=(6,7,8),fit=None,tag='Slow'):
    T=a.T;f={'fit':fit} if fit else {};s0=getattr(a,'s0',None)
    if s0:m=s0+(T-s0)*.55;return sh((.3,s0,az[0],el[0],say[0],tag,f),(s0,m,az[1],el[1],say[1],tag,f),(m,T,az[2],el[2],say[2],tag,f))
    return sh((.3,.3+(T-.3)*.34,az[0],el[0],say[0],tag,f),(.3+(T-.3)*.34,.3+(T-.3)*.70,az[1],el[1],say[1],tag,f),(.3+(T-.3)*.70,T,az[2],el[2],say[2],tag,f))
UPF=[(-.62,.68,-.2),(.62,.68,-.2),(-.62,2.02,.3),(.62,2.02,.3)]
@clip('v5','Band Pull-Apart Y')
def v5():
    o=dict(oL=((.25,1,.1),(0,-.1,1)),oR=((-.25,1,.1),(0,-.1,1)),eL=(1,-.2,-.5),eR=(-1,-.2,-.5));A=P(UP,hL=('c',.36,.78,.12),hR=('c',-.36,.78,.12),**o);Z=P(UP,hL=('c',.60,.62,.02),hR=('c',-.60,.62,.02),bend=-3,**o);a=k3(A,Z);return ex(a,bshots(a,('Arms up in a Y with a light band in your hands.','Pull it apart, then come back slowly.','Squeeze your shoulder blades. 2 sets of 10.'),fit=[(-.75,.7,0),(.75,.7,0),(-.7,2.2,0),(.7,2.2,0)]),lines=[band(hp('L'),hp('R'))],man=dict(skin=1))
@clip('v6','Band No-Money')
def v6():
    e=dict(eL=(.25,-1,-.5),eR=(-.25,-1,-.5));A=P(UP,hL=(.17,1.05,.33),hR=(-.17,1.05,.33),oL=((0,.0,1),(0,1,0)),oR=((0,.0,1),(0,1,0)),**e);Z=P(UP,hL=(.44,1.06,.19),hR=(-.44,1.06,.19),oL=((.85,0,.5),(0,1,0)),oR=((-.85,0,.5),(0,1,0)),bend=0,**e);a=k3(A,Z);return ex(a,bshots(a,('Elbows bent and tucked in, palms up, band in both hands.','Turn your hands out to the sides.','Elbows stay glued to your ribs. 2 sets of 10.'),az=(16,52,-36),el=(8,12,20),fit=UPF),lines=[band(hp('L'),hp('R'))],man=dict(skin=0))
ERA=dict(hR=(-.19,1.05,.31),oR=((.15,0,1),(1,0,-.15)),eR=(-.3,-1,-.5));ERZ=dict(hR=(-.45,1.05,.15),oR=((-.85,0,.45),(.45,0,.85)),eR=(-.3,-1,-.5))
def anc(x,z,y):return at('post',x,0,z),on_thing(0,0,y,.05)
@clip('v7','Band External Rotation')
def v7():
    A=P(UP,**HANGL,**ERA);Z=P(UP,**HANGL,**ERZ);a=k3(A,Z);p,l=anc(1.15,.32,1.0);return ex(a,bshots(a,('Band at elbow height. Elbow at your side, bent to 90 degrees.','Turn your hand out, away from your body. Then slowly back.','Only your forearm moves. 2 sets of 10 each arm.'),az=(10,-42,38),el=(8,8,26),fit=[*UPF,(1.15,1.0,.3)]),things=[p],lines=[band(l,hp('R'))],man=dict(skin=2))
@clip('a10b','Band Walk-Outs','a10')
def a10b():
    A=P(UP,hip=(0,.76,0),fL=(.16,0,0),fR=(-.16,0,0),**HANGL,**ERA);ks=[K(0,P(A,.35)),K(2.9,P(A,.35))];t=2.9
    for r in range(3):
        for x in(.08,-.20):ks.append(K(t+.62,P(A,x),lift=.5,first='R'));t+=.62
        ks.append(K(t+.9,P(A,-.20)));t+=.9
        for x in(.08,.35):ks.append(K(t+.55,P(A,x),lift=.5,first='L'));t+=.55
        ks.append(K(t+.3,P(A,.35)));t+=.3
    a=keys(*ks,off=FIST);a.s0=2.9;p,l=anc(1.45,.32,1.0);f=[(-.65,0,0),(-.65,1.85,0),(1.45,0,.3),(1.45,1.2,.3)];return ex(a,bshots(a,('Band at elbow height, elbow at your side, hand straight ahead.','Step away from the anchor and hold. Don’t let the band turn you.','Elbow stays glued to your ribs. 2 sets of 8.'),az=(14,-24,40),el=(7,8,18),fit=f),things=[p],lines=[band(l,hp('R'))],man=dict(skin=2))
@clip('v8','Band Sword Pull')
def v8():
    A=P(UP,**HANGL,yaw=4,twist=10,bend=8,hR=(.15,.84,.17),oR=((.6,-.75,.2),(.3,.2,-.9)),eR=(-.6,.2,.8),look=(.2,-.3,1));Z=P(UP,**HANGL,twist=-14,bend=-2,hR=(-.46,1.74,.08),oR=((-.5,.85,.1),(.1,.1,1)),eR=(-1,-.2,-.4),look=(-.3,.25,1));a=k3(A,Z,go=1.2);p,l=anc(.95,.05,.14);return ex(a,bshots(a,('Band low. Grab it by your opposite hip.','Pull up and out, like drawing a sword.','Finish with your arm high, thumb back. 2 sets of 8 each arm.'),az=(8,-34,30),el=(6,6,9),fit=[(-.62,0,0),(-.55,2.02,0),(.95,0,0),(.4,1.8,0)]),things=[p],lines=[band(l,hp('R'),over=[spot('chest',q) for q in [(0.17, 0.03, 0.091), (0.12, 0.08, 0.167), (0.07, 0.14, 0.183), (0.02, 0.2, 0.175), (-0.03, 0.25, 0.141), (-0.08, 0.31, 0.094)]],fw=[spot('chest'),spot('chest',(0,0,.1))])],man=dict(skin=0))
@clip('v9','Band Internal Rotation at 90')
def v9():
    A=P(UP,**HANGL,hR=('c',-.45,.47,-.02),oR=((0,1,-.1),(0,.1,1)),eR=(-1,.05,-.1),fL=(.13,0,.16),fR=(-.13,0,-.14));Z=P(A,hR=('c',-.45,.13,.30),oR=((0,-.12,1),(0,-1,-.12)));a=k3(A,Z);p,l=anc(-.42,-1.15,1.0);return ex(a,bshots(a,('Band behind you. Elbow up at shoulder height, bent to 90 degrees.','Turn your hand forward and down, then slowly back up.','Elbow stays level. Light band only. 2 sets of 8.'),az=(-62,-18,-100),el=(7,8,8),fit=[(-.7,.5,-.9),(.3,1.95,.4),(-.4,1.0,-1.15),(.35,.5,.3)]),things=[p],lines=[band(l,hp('R'))],man=dict(skin=1))
# ---------- circles ----------
def circ(base,n,per,R_=.50,side='R',back=.62,x=.10,wall=False,start=.8):
    """the biggest circle the arm can make: forward, up past the ear, and behind"""
    ks=[];s=-1 if side=='R' else 1;m=16;sh_=1.36
    def at_(u):
        a=2*np.pi*u-np.pi/2;z=np.cos(a);y=np.sin(a);zz=z*R_*(1 if z>0 else back);o=(np.clip(-z,0,1)*.13)*s;f=(s*.1,y,z if z>0 else z*.9);p=(-s*.98,.05,0) if not wall else (s,0,0);tw=(-6*z if side=='R' else 6*z) if z<0 else -4*z*(-s);return dict(**{'h'+side:(s*(.185+(.02 if wall else .02))+o*(0 if wall else 1),sh_+y*R_*.98+(.04 if y>.7 else 0),zz),'o'+side:(f,p),'e'+side:(s,-.3,-.3),'s'+side:'open'},bend=2-7*np.clip(y,0,1),twist=tw)
    ks=[K(0,P(base,**at_(0))),K(start,P(base,**at_(0)))]
    for i in range(1,n*m+1):ks.append(K(start+i*per/m,P(base,**at_(i/m%1))))
    ks.append(K(ks[-1][0]+.3,ks[-1][1]));return keys(*ks)
@clip('a11a','Slow Shoulder Circles','a11')
def a11a():
    a=circ(P(UP,**HANGL),3,4.7);return ex(a,bshots(a,('Make the biggest, slowest circle you can with one arm.','Reach forward, up by your ear, then behind you.','The rest of your body stays still. 5 each way.'),az=(-78,-34,-142),el=(5,7,7),fit=[(-.3,0,-.5),(-.3,1.95,.55),(.25,0,.3),(-.3,2.0,-.3)]),man=dict(skin=1))
@clip('a1e','Wall Windmill','a1')
def a1e():
    a=circ(P(UP,**HANGL,fL=(.14,0,.14),fR=(-.10,0,-.10)),3,4.6,wall=True,back=.9);return ex(a,bshots(a,('Stand with your side to a wall, hand on the wall.','Draw a big circle with your arm.','Keep your hand close to the wall. 8 each side.'),az=(62,24,112),el=(6,7,8),fit=[(-.3,0,-.5),(-.3,1.95,.55),(.25,0,.3),(-.3,2.0,-.3)]),things=[at('homewall',-.30,0,0,90)],man=dict(skin=2))
@clip('a11b','Elbow Circles','a11')
def a11b():
    e=dict(eR=(-.35,-1,.1),look=(-.15,-.1,1));L=P(UP,**HANGL,hR=('c',-.20,.10,.52),oR=((0,.0,1),(0,1,0)),sR='open',**e);LD=P(L,oR=((0,0,1),(0,-1,0)));B_=P(UP,**HANGL,hR=('c',-.20,.24,.24),oR=((0,.95,.0),(0,-.1,-1)),sR='open',**e);BD=P(B_,oR=((0,.95,.1),(-.2,0,1)))
    a=keys(*cyc([B_,BD,BD,LD,L,L],[1.1,.8,.2,1.1,.8,.2],3,first=L));return ex(a,bshots(a,('Arm out in front. Bend your elbow.','Turn your palm away, straighten, then turn it back up.','Slow. Your elbow stays in one spot. 10 reps.'),az=(-50,-82,20),el=(7,6,8),fit=[(-.45,.95,0),(.2,.95,.1),(-.3,1.88,0),(-.2,1.4,.62)]),man=dict(skin=0))
@clip('a11c','Shoulder Blade Circles','a11')
def a11c():
    b=P(UP,**HANGL,**HANGR);u=P(b,shrug=20,hL=(.24,.69,.06),hR=(-.24,.69,.06));bk=P(b,shrug=8,bend=-5,hL=(.26,.67,-.06),hR=(-.26,.67,-.06));d=P(b,shrug=-9,bend=-2,hL=(.24,.62,0),hR=(-.24,.62,0));f=P(b,shrug=2,bend=10,hL=(.21,.63,.15),hR=(-.21,.63,.15));a=keys(*cyc([u,bk,d,f],[.95,.95,.95,.95],4,first=b));return ex(a,bshots(a,('Shrug your shoulders up to your ears.','Roll them back, down, then forward.','Arms hang loose. 10 slow circles.'),az=(20,88,156),el=(6,6,9),fit=[(-.38,.72,0),(.38,.72,0),(-.3,1.88,0),(.3,1.88,0)]),man=dict(skin=1))
@clip('a11d','Upper Back Stretch Over a Chair','a11')
def a11d():
    b=BOX(hip=(0,.52,.03),pitch=0,bend=6,fL=(.14,0,.46),fR=(-.14,0,.46),kL=(.1,1,.4),kR=(-.1,1,.4),hL=('c',.07,.37,-.105),hR=('c',-.07,.37,-.105),oL=((-.9,.35,-.1),(.1,-.1,1)),oR=((.9,.35,-.1),(-.1,-.1,1)),eL=(1,.25,-.1),eR=(-1,.25,-.1),sL='relax',sR='relax',look=('c',0,.1,1) if 0 else (0,.0,1),lift=0);z=P(b,bend=-30,pitch=-5,look=(0,1.1,1));f=P(b,bend=12);a=keys(*cyc([z,z,f],[1.5,.9,1.5],3,start=2.8,first=b));a.s0=2.8;return ex(a,bshots(a,('Sit tall with your hands behind your head.','Lean your upper back over the top of the chair and look up.','Breathe out as you go back. 10 slow.'),az=(84,56,24),el=(6,8,8)),things=[at('chair',0,0,0)],man=dict(skin=2))
# ---------- standing stretches ----------
WIDE=P(UP,hip=(0,.76,0),fL=(.34,0,0),fR=(-.34,0,0),tL=14,tR=-14)
@clip('v1a','Standing Twists','v1')
def v1a():
    g=dict(hL=('c',.24,.14,.34),hR=('c',-.24,.14,.34),oL=((-1,.0,.1),(0,-1,0)),oR=((1,.0,.1),(0,-1,0)),eL=(1,0,.1),eR=(-1,0,.1),sL='relax',sR='relax');g.update(hL=('c',.05,.10,.30),hR=('c',-.05,.14,.30));l=P(WIDE,yaw=0,twist=58,**g);l['yaw']=22;r=P(WIDE,twist=-58,**g);r['yaw']=-22;l['look']=(1,0,.6);r['look']=(-1,0,.6);l['look']=('w',4,1.3,-1);r['look']=('w',-4,1.3,-1)
    a=keys(*cyc([l,l,r,r],[1.15,.25,1.15,.25],5,start=2.7,first=P(WIDE,**g)));a.s0=2.7;return ex(a,bshots(a,('Feet wide, arms up in front of your chest.','Turn as far as you can to one side, then the other.','Your feet stay planted.'),az=(10,-28,150),el=(6,14,8)),man=dict(skin=0))
@clip('v1b','Side Reaches','v1')
def v1b():
    def s(k):
        # leaning to one side, the OTHER arm goes up and over his head; the near hand slides down his thigh
        o='R' if k>0 else 'L';n='L' if k>0 else 'R';return P(WIDE,hip=(-.05*k,.75,0),roll=-7*k,side=-34*k,**{'h'+o:('c',-.125*k,.86,.03),'o'+o:((.45*k,1,0),(k,-.45,.1)),'e'+o:(-k,.5,-.1),'s'+o:'open','h'+n:(.27*k,.56,.10),'o'+n:((.1*k,-1,.2),(-k,0,0)),'s'+n:'relax'},look=(0,0,1))
    a_,b_=s(1),s(-1);t=keys(*[K(0,WIDE),K(.7,WIDE)]+[K(.7+x,p) for x,p in((.01,WIDE),)][:0],off=None) if 0 else None;a=keys(*cyc([a_,a_,WIDE,b_,b_,WIDE],[1.3,.8,1.0,1.3,.8,1.0],2,first=P(WIDE,sL='relax',sR='relax')));m=a.tip if 0 else 0;return ex(a,bshots(a,('Feet wide. Reach one arm up and over to the side.','Feel the stretch down your ribs. Then the other way.','Don’t lean forward.'),az=(6,-26,172),el=(6,7,8)),man=dict(skin=1))
@clip('v1c','Stir the Pot Circles','v1')
def v1c():
    hh=dict(hL=(.14,.80,.36),hR=(-.14,.80,.36),oL=((-.8,-.3,.4),(-.2,-1,0)),oR=((.8,-.3,.4),(.2,-1,0)),sL='relax',sR='relax');ks=[];n=10;t0=.8;q=lambda u:P(WIDE,hip=(-.07*np.sin(u),.72,-.09*np.cos(u)),pitch=50+14*np.cos(u),bend=34+8*np.cos(u),side=-26*np.sin(u),twist=10*np.sin(u),hL=(.13+.24*np.sin(u),.33-.05*np.cos(u),.44+.13*np.cos(u)),hR=(-.13+.24*np.sin(u),.33-.05*np.cos(u),.44+.13*np.cos(u)),sL='relax',sR='relax',look=(.4*np.sin(u),-1,.8))
    ks=[K(0,q(0)),K(t0,q(0))];t=t0
    for i in range(1,2*n+1):t+=2.6/n;ks.append(K(t,q(2*np.pi*i/n)))
    t+=.5;ks.append(K(t,q(0)))
    for i in range(1,2*n+1):t+=2.6/n;ks.append(K(t,q(-2*np.pi*i/n)))
    ks.append(K(t+.3,q(0)));a=keys(*ks);return ex(a,bshots(a,('Feet wide. Lean over and let your upper body hang.','Draw big, slow circles, like stirring a pot.','Then go the other way.'),az=(24,66,-20),el=(7,8,16)),man=dict(skin=2))
@clip('v12','Three-Way Cone Reach')
def v12():
    b=P(UP,hip=(-.03,.79,0),fR=(-.05,0,0),tR=0,fL=(.09,.22,-.20),pL=30,kL=(.1,-.2,1),hL=(.26,.95,.16),hR=(-.26,.95,.16),sL='relax',sR='relax',look=(0,-.6,1));co=[(-.05,.66),(.46,.46),(-.56,.46)]
    def t(x,z,s):
        p=P(b,hip=(-.04,.52,-.16),pitch=58,bend=26,yaw=np.degrees(np.arctan2(x+.05,z))*.55,fL=(.10,.42,-.62),pL=50,kL=(.1,-1,.2),**{'h'+s:W_(x,.27,z-.02),'o'+s:((0,-.8,.6),(0,-.6,-.8)),'s'+s:'relax'});o='R' if s=='L' else 'L';p['h'+o]=(.34*(1 if o=='L' else -1),.62,-.05);p['look']=('w',x,.2,z);return p
    q=[t(co[0][0],co[0][1],'R'),t(co[1][0],co[1][1],'L'),t(co[2][0],co[2][1],'R')];P_=[];
    for x in q:P_+=[x,x,b]
    a=keys(*cyc(P_,[1.05,.25,1.0]*3,2,first=b),tune=False);return ex(a,bshots(a,('Stand on one leg. Cones in front, left and right.','Reach down and touch each one. Your other foot never touches.','Slow and balanced. 3 rounds each leg.'),az=(34,-30,86),el=(9,10,8),fit=[(-.6,0,.5),(.55,0,.5),(-.3,1.75,0),(.3,1.75,0),(0,.4,-.6)]),things=[at('cone',x,0,z) for x,z in co],man=dict(skin=0))
@clip('x7','One-Leg Balance Reaches')
def x7():
    b=P(UP,hip=(-.03,.79,0),fR=(-.05,0,0),tR=0,fL=(.10,.12,.02),pL=10,hL=(.34,1.02,.10),hR=(-.34,1.02,.10),sL='relax',sR='relax',look=(0,-.45,1));f=P(b,hip=(-.03,.66,-.10),pitch=14,fL=(.0,.05,.62),pL=-10,hL=(.38,1.05,.2),hR=(-.38,1.05,.2));s=P(b,hip=(-.08,.66,-.04),pitch=16,roll=6,fL=(.62,.05,.0),pL=0,tL=10,hL=(.44,1.05,.12),hR=(-.40,1.05,.16));k=P(b,hip=(-.03,.66,-.02),pitch=36,bend=12,fL=(.02,.05,-.62),pL=36,kL=(.1,-1,.4),hL=(.34,.96,.30),hR=(-.34,.96,.30),look=(0,-.6,1));a=keys(*cyc([f,f,b,s,s,b,k,k,b],[.95,.3,.8]*3,2,first=b));return ex(a,bshots(a,('Stand on one leg. Reach your other foot forward.','Then out to the side, then back. Never touch down.','Standing knee stays over your toes. 5 trips each leg.'),az=(40,-24,88),el=(7,8,6)),man=dict(skin=1))
if __name__=='__main__':
    import sys;build(sys.argv[1:])
