"""First samples: a throw, a ground ball, a swing, a catcher's block and a band exercise."""
from lib import *
def partner(z,x=0,no=12,keys_=None,off=GO,look=None):
    """someone facing back at the player"""
    return keys(*keys_,off=off,look=look,seed=3).move(x=x,z=z,deg=180)
KN=dict(hip=(0,.44,-.02),fL=(.10,0,-.34),pL=88,tL=0,kL=(.15,-1,.6),fR=(-.13,0,.34),tR=-6,kR=(-.1,.3,1))
@clip('t2','One-Knee Throws')
def t2():
    r=2.0;kn=BOX(**{**STAND,**dict(hip=(0,.415,0),yaw=-12,fL=(.07,.0,-.33),pL=90,tL=0,kL=(.1,-1,.35),fR=(-.13,0,.34),tR=-14,kR=(-.12,.2,1),pitch=0,bend=4,hL=(.09,.70,.25),hR=(-.02,.68,.25),sR='ball',look=('w',0,1.1,6))})
    k=[K(0,kn),K(.7,kn),K(1.35,kn,yaw=-40,twist=-22),K(1.75,kn,yaw=-38,twist=-14,hip=(0,.42,.0)),K(r,kn,yaw=14,pitch=8,hip=(0,.425,.05)),K(r+.25,kn,yaw=24,pitch=16,hip=(0,.42,.08)),K(r+.75,kn,yaw=20,pitch=10,hip=(0,.42,.06)),K(r+1.6,kn,yaw=-8,hip=(0,.415,.02),hR=(-.17,.62,.20),sR='relax')]
    a=throw(keys(*k,off=GO),r,lead=.75,end=.75,ramp=(.35,.4));z=6.2;c=r+.42
    look=np.repeat([[0,1.,0]],a.n,0);b=partner(z,keys_=[K(0,CATCH,look=(0,0,1)),K(c-.25,CATCH),K(c,CATCH,hL=(.06,1.10,.44)),K(c+.12,CATCH,hL=(.05,1.06,.34),hR=(-.02,1.07,.36),sL='g_mid'),K(c+1.2,CATCH,hL=(.05,1.02,.28),hR=(-.02,1.02,.30),sL='g_mid')],look=look)
    B=Thing('ball',a.n);B.held(c,a.T,b,'L',pocket=True);B.held(0,r-.02,a).fly(r-.02,c,rps=14,spin=(-1,0,0))
    return dict(men=[dict(a=a,hand='glove'),dict(a=b,hand='glove',no=12,skin=2)],things=[B],floor=None,shots=[
      Shot(0,1.35,.42,az=-62,el=7,who=[0],say='Glove-side knee down. Turn so your front shoulder points at your partner.',tag='Set up'),
      Shot(1.35,r+.75,.26,az=-80,el=6,who=[0],say='Break your hands and throw. Let your arm follow through across your body.',tag='Slow motion',trail=dict(p=a.hand('R',FBALL['R']),t=(r-.30,r+.24))),
      Shot(.9,r+1.0,1.0,az=-42,el=9,say='Aim for the chest.',tag='Full speed',balls=True),
      Shot(.9,r+1.0,1.0,az=-145,el=10,say='Aim for the chest.',tag='Full speed',balls=True)])
@clip('f1','Two-Hand Ground Balls')
def f1():
    c=1.75;z=5.0
    g=[K(0,READYG,look='ball'),K(.55,READYG,hip=(0,.60,-.08),look='ball'),K(1.25,GDN),K(c,GDN),K(c+.12,GDN,sL='g_mid',hR=(.03,.12,.42)),K(c+.6,GDN,hip=(0,.60,-.06),pitch=24,bend=24,hL=(.07,.74,.24),hR=(-.01,.78,.25),oL=((-.45,.6,.5),(-.6,.0,-.7)),oR=((.6,.5,.4),(.4,-.2,-.8)),sL='g_mid',sR='ball',look=(0,-.6,1)),K(c+1.4,GDN,hip=(0,.70,-.04),pitch=12,bend=12,hL=(.07,.90,.24),hR=(-.01,.93,.25),oL=((-.45,.6,.5),(-.6,.0,-.7)),oR=((.6,.5,.4),(.4,-.2,-.8)),sL='g_mid',sR='ball',look=(0,-.1,1))]
    n=int((c+1.4)*FPS)+1;pk=[K(0,STAND,hR=(-.18,.80,.20),sR='ball'),K(.35,STAND,hip=(0,.62,.10),pitch=22,bend=26,fL=(.10,0,.34),fR=(-.14,0,-.22),hR=(-.26,.52,-.28),oR=((-.1,-1,-.3),(0,-.2,1)),sR='ball'),K(.72,STAND,hip=(0,.50,.14),pitch=34,bend=32,fL=(.10,0,.34),fR=(-.14,0,-.22),pR=34,hR=(-.14,.17,.60),oR=((0,-.3,1),(0,1,.3)),sR='ball'),K(.86,STAND,hip=(0,.52,.16),pitch=30,bend=30,fL=(.10,0,.34),fR=(-.14,0,-.22),pR=34,hR=(-.12,.42,.72),oR=((0,.2,1),(0,1,-.2)),sR='open'),K(1.7,STAND,fL=(.10,0,.30),fR=(-.14,0,.14),hip=(0,.78,.2),hR=(-.18,.80,.40),sR='relax')]
    p=partner(z,keys_=pk);rel=.72;B=Thing('ball',n);B.held(0,rel,p,'R');q=B.p[int(rel*FPS)]
    G0=keys(*g,off=GO,look=np.repeat([[0,.04,2.]],n,0));land=G0.hand('L',POCKET)[int(c*FPS)]+[0,.012,.02]
    B.fly(rel,rel+.12,(q[0]*.8,.037,q[2]-.75),spin=(-1,0,0)).roll(rel+.12,c,(land[0],max(.037,land[1]),land[2]),hop=.05,ease=1.15);a=keys(*g,off=GO,look=B.p);B.held(c,a.T,a,'L',off=POCKET)
    return dict(men=[dict(a=a,hand='glove',skin=1),dict(a=p,no=12,skin=0)],things=[B],floor='dirt',shots=[
      Shot(0,1.2,.40,az=35,el=8,who=[0],say='Feet wide, bottom down, glove out front on the ground.',tag='Slow motion'),
      Shot(1.2,c+1.2,.24,az=58,el=9,who=[0],say='Clamp your bare hand on top, then bring the ball to your belly button.',tag='Slow motion',balls=False),
      Shot(0,c+1.2,1.0,az=62,el=12,say='Same thing at game speed.',tag='Full speed',balls=True)])
@clip('h2','Tee Work: Line Drives Up the Middle')
def h2():
    a=swing(.70);t=a.tip;T=Thing('tee_mid',2).at((t[0],0,t[2]));k=.70-T_top('tee_mid');B=Thing('ball',a.n).at((t[0],T_top('tee_mid'),t[2]),t1=SCON);B.fly(SCON,SCON+.6,(t[0]+.4,1.35,t[2]+14),spin=(1,0,0),rps=10);B.off_(SCON+.6)
    N=Thing('net',2).at((t[0]+.1,0,t[2]+3.6),q=yq(180))
    return dict(men=[dict(a=a,hat='helmet')],things=[held_bat(a),T,B],set='cage',fps=60,shots=[
      Shot(.35,.93,.22,az=-90,el=6,say='Tee at belt height, even with your front foot. Load and stride.',tag='Slow motion'),
      Shot(.93,SCON+.0,.075,az=-90,el=6,hold=1.2,say='Hit the ball right where it sits. Head stays down on it.',tag='Slow motion',trail=dict(p=a.bat[0]+R.from_quat(a.bat[1]).apply([0,.62,0]),t=(.95,SCON),w=.05)),
      Shot(SCON,1.9,.30,az=-90,el=6,say='Swing through it and finish balanced.',tag='Slow motion',trail=dict(p=a.bat[0]+R.from_quat(a.bat[1]).apply([0,.62,0]),t=(SCON,SCON+.35),w=.05)),
      Shot(.3,2.2,1.0,az=-38,el=9,say='Line drive, back up the middle.',tag='Full speed'),Shot(.3,2.2,1.0,az=-150,el=9,say='Line drive, back up the middle.',tag='Full speed')])
PROPS=json.load(open(W+'/props.json'))['things']
def T_top(k):return PROPS[k]['top']+.010
@clip('a10a','Band Pull-Aparts','a10')
def a10a():
    b=BOX(hip=(0,.80,0),bend=2,fL=(.13,0,0),fR=(-.13,0,0),sL='fist',sR='fist',eL=(1,-.55,-.2),eR=(-1,-.55,-.2),look=(0,0,1));o=dict(oL=((0,.05,1),(0,-1,.05)),oR=((0,.05,1),(0,-1,.05)))
    A=dict(hL=('c',.13,.17,.40),hR=('c',-.13,.17,.40),**o);Z=dict(hL=('c',.52,.17,.10),hR=('c',-.52,.17,.10),oL=((1,.05,.2),(0,-1,0)),oR=((-1,.05,.2),(0,-1,0)),bend=-1)
    ks=[K(0,b,hL=(.24,.80,.10),hR=(-.24,.80,.10)),K(1,b,**A),K(1.6,b,**A)];t=1.6
    for i in range(4):ks+=[K(t+1.1,b,**Z),K(t+1.7,b,**Z),K(t+2.9,b,**A),K(t+3.05,b,**A)];t+=3.05
    a=keys(*ks,off=FIST)
    return dict(men=[dict(a=a,hat='none',skin=2)],set='room',lines=[dict(p=[hp('L'),hp('R')],w=.0022,h=.020,col='#0f8a3c',up=[0,1,0])],shots=[
      Shot(0,4.65,.85,az=22,el=6,say='Hold a light band at shoulder height, arms long.',tag='Slow'),Shot(4.65,7.7,.8,az=22,el=6,say='Pull it apart and squeeze your shoulder blades. Go slow both ways.',tag='2 sets of 12'),Shot(7.7,13.3,.9,az=158,el=8,say='Watch the shoulder blades pinch together.',tag='From behind')])
CR=BOX(hip=(0,.36,-.10),pitch=16,bend=20,fL=(.24,0,.03),fR=(-.24,0,-.02),tL=30,tR=-30,pL=14,pR=14,kL=(.8,.1,1),kR=(-.8,.1,1),hL=(.06,.52,.46),oL=((-.05,.75,.6),(0,-.4,1)),hR=(-.20,.34,.02),oR=((.2,-1,.1),(1,0,0)),eL=(1,-.5,-.2),eR=(-1,0,-.6),sL='g_open',sR='fist',look=(0,.05,1))
if __name__=='__main__':
    import sys;build(sys.argv[1:])
