"""Throwing warm-up moves and small games."""
from fam import *
from d_hit import *
from d_team import pad,thrower
from d_team2 import watch,rundown
from d_catch import glue
# ---------- before throwing ----------
S0=sideways(sL='relax');BK=dict(hL=(.10,1.03,.24),hR=(-.05,1.02,.25))
def legup(turn=0,**k):return sideways(**{**dict(yaw=-90-turn,fR=(0,0,-.24),fL=(-.10-.10*(turn>8),.40,.02),pL=22,tL=-90-turn,hip=(0,.78,-.20),kL=(-1,.35,.35),sL='relax',pitch=2,bend=5),**k})
def rideout(z=.42,**k):return sideways(**{**dict(yaw=-90,fR=(0,0,-.24),tR=-90,fL=(.0,.07,z),pL=-4,tL=-62,hip=(0,.64,.06),sL='relax',pitch=5,bend=4,side=4),**k})
def warm(ks,say,n=3,skin=0,ends=None,az=(-72,-104,-40)):
    a=keys(*ks,off=None);B=Thing('ball',a.n);B.held(0,a.T,a);T=a.T;t1,t2=ends;return dict(men=[dict(a=a,skin=skin)],things=[B],shots=[S(.3,t1,5.4,az[0],say[0],SLOW,el=6),S(t1,t2,5.2,az[1],say[1],SLOW,el=6),S(.3,T,None,az[2],say[2],'Half speed',el=8)])
@clip('a2a','Front Load and Ride','a2')
def a2a():
    ks=[K(0,S0),K(.6,S0)];t=.6
    for i in range(3):ks+=[K(t+.75,legup()),K(t+1.0,legup()),K(t+1.65,rideout()),K(t+1.95,rideout(.56,fL=(0,0,.62),pL=0,tL=-40,hip=(0,.63,.18))),K(t+2.35,rideout(.56,fL=(0,0,.62),pL=0,tL=-40,hip=(0,.63,.18))),K(t+3.1,S0)];t+=3.2
    ks.append(K(t+.2,S0));return warm(ks,('Lift your front leg and sit into your back hip.','Let your hips ride toward the target before your foot comes down.','Legs first, arm last. 5 each side.'),ends=(1.6,3.2),skin=1)
@clip('a2b','Inward Turn','a2')
def a2b():
    u=legup(26,hip=(.02,.77,-.20),twist=-8);ks=[K(0,S0),K(.6,S0)];t=.6
    for i in range(3):ks+=[K(t+.8,u),K(t+1.2,u),K(t+1.75,rideout()),K(t+2.0,rideout(.56,fL=(0,0,.60),pL=0,tL=-20,yaw=-52,hip=(0,.64,.20))),K(t+2.4,rideout(.56,fL=(0,0,.60),pL=0,tL=-20,yaw=-40,hip=(0,.64,.22))),K(t+3.1,S0)];t+=3.2
    ks.append(K(t+.2,S0));return warm(ks,('Lift your leg and turn your front hip and shoulder in, away from the target.','Then unwind. Hips open first, your chest follows.','Smooth, not hard. 5 each side.'),ends=(1.85,3.2),skin=2,az=(-118,-76,-34))
@clip('a2c','Reverse Lunge to Throw','a2')
def a2c():
    st=sideways(yaw=-70);lu=sideways(yaw=-78,twist=-10,fL=(.02,0,.26),fR=(-.02,0,-.74),pR=52,tR=-60,tL=-30,hip=(0,.50,-.22),pitch=8,bend=6,kL=(-.2,.3,1),kR=(-.4,-1,.4));rel=2.55;ks=[K(0,st),K(.6,st),K(1.35,lu,first='R'),K(1.75,lu)]+[K(rel-.36,sideways(yaw=-84,fR=(-.02,0,-.50),pR=20,tR=-80,fL=(.0,.08,.34),tL=-40,hip=(0,.66,-.08))),K(rel-.15,sideways(yaw=-58,fR=(-.02,0,-.50),pR=30,tR=-70,fL=(0,0,.46),tL=-6,hip=(0,.67,.12)))]+stepthrow(rel-.62,rel,.72,(0,-.26))[3:]
    return catchplay(ks,rel,('Step your throwing-side leg back into a lunge. Load your back hip.','Drive out of the lunge and let the throw come from your legs.','Half speed. 3 each side.'),split=1.75,skin=0,tags=(SLOW,SLOW,FULL),secs=(5.6,5.4),start=.3,lead=.60)
@clip('a2d','Bauers: Step-Behind Throws','a2')
def a2d():
    st=sideways(yaw=-84,fL=(.02,0,-.52),fR=(0,0,-1.02),hip=(0,.75,-.76));rel=2.05;ks=[K(0,st),K(.7,st),K(1.12,sideways(yaw=-90,fL=(.02,0,-.52),fR=(-.16,0,-.34),pR=0,hip=(0,.71,-.46)),first='R')]+stepthrow(rel-.62,rel,.74,(-.04,-.32))[1:];return catchplay(ks,rel,('Start sideways. Swing your back foot behind your front foot.','Land it, then let your body ride into the throw.','Half speed, light ball. 3 each side.'),split=1.1,skin=1,tags=(SLOW,SLOW,FULL),secs=(5.0,5.6),start=.3,z=6.0)
# ---------- games ----------
@clip('g2','Pickle (Rundown Game)')
def g2():
    A,F1,B,men,rel,c,n=rundown();bs=[at('base',.0,0,-.5),at('base',0,0,14.0)];f=[(-.6,0,3.2),(.8,1.6,3.2),(-.6,0,13.2),(.8,1.75,13.2)];return dict(men=men,things=[B]+bs,shots=[S(.1,rel-.4,4.8,58,'Runner in the middle. Try to reach a base before you’re tagged.',SLOW,el=8,who=[2],follow=(0,.02,-.3),room=1.45),S(rel-.6,c+.95,5.6,-93,'Fielders close in. One throw, catch it, tag.',SLOW,el=9,who=[1,2],balls=True,fit='body',hold=.3),S(rel-1.2,c+1.2,None,-24,'Tagged out? Switch with the fielder.',FULL,el=11,fit=[(-.6,0,6.4),(.7,1.6,6.4),(-.6,0,13),(.7,1.75,13)],pad=.92),S(rel-1.2,c+1.2,None,-150,'Tagged out? Switch with the fielder.',FULL,el=11,fit=[(-.6,0,6.4),(.7,1.6,6.4),(-.6,0,13),(.7,1.75,13)],pad=.92)])
@clip('g3','Pepper (Tap-Hitting Game)')
def g3():
    s=swing(.62);k=.50;t0=.62;up=np.arange(0,(SCON-t0)/k,1/FPS)*k+t0;st=.085;m=int(3*st/k*FPS);v=np.linspace(0,1,m);tap=SCON+st*(1-(1-v)**3);back=tap[-1]-(tap[-1]-t0)*ss(np.linspace(0,1,int(1.1*FPS)));ts=np.concatenate([np.full(int(.9*FPS),t0),up,tap,np.full(int(.35*FPS),tap[-1]),back]);a=warp(s,ts);a.tip=s.tip;con=.9+(SCON-t0)/k;fl=.62;rel=con-fl;Z=5.6;xb=-1.35;c=con+1.0;T=c+1.9;n=int(T*FPS)+1;a=pad(a,n) if 0 else join(a,hold(a,T-a.T+.05),mix=.05);a.tip=s.tip;n=a.n
    p=pad(face(feeder('toss',rel,T,seed=4),Z),n);ks=[K(0,P(READYG,look='ball')),K(c-.55,P(READYG,look='ball')),K(c-.14,GDN),K(c,GDN),K(c+.12,P(GDN,sL='g_mid',hR=(.02,.13,.43))),K(c+.5,UPB),K(T,UPB)];g0=face(keys(*ks,off=GO,look=np.repeat([[0,.1,2.]],2,0)),Z,xb);g=g0.hand('L',POCKET)[int(c*FPS)].copy();g[1]=max(g[1],.037)
    B=Thing('ball',n);B.held(0,rel,p,'R');B.fly(rel,con,a.tip,rps=2);q=a.tip+(g-a.tip)*.22;q[1]=.037;B.fly(con,con+.26,q,rps=4);B.roll(con+.26,c,g,hop=.05,ease=1.2);m=B.p.copy()*[-1,1,-1]+[xb,0,Z];b=face(keys(*ks,off=GO,look=m),Z,xb);b=pad(b,n);B.held(c,T,b,'L',off=POCKET);w=face(keys(K(0,READYG,look='ball'),K(T,READYG,look='ball'),off=GO,look=B.p*[-1,1,-1]+[1.35,0,Z],seed=9),Z,1.35);w=pad(w,n)
    bt=held_bat(a);bt.kind='bat';return dict(men=[HM(a,skin=1),dict(a=p,no=12,skin=2,hand='glove'),dict(a=b,no=4,skin=0,hand='glove'),dict(a=w,no=22,skin=1,hand='glove')],things=[bt,B],fps=60,shots=[S(rel-.35,con+.12,5.4,-66,'Fielders toss. Just tap it back on the ground, no big swings.',SLOW,el=7,who=[0],hold=.3),S(con-.1,c+.75,4.6,-152,'Fielders stay low and field it clean.',SLOW,el=9,fit=[(-2.1,0,Z),(-1.2,1.3,Z),(-1.6,0,Z-.8)],hold=.2),S(.2,T-.4,None,-116,'Clean field? Keep going. New batter after 10.',FULL,el=13,fit=[(-1.8,0,Z),(1.8,1.7,Z),(0,0,0),(0,1.8,0)]),S(.2,T-.4,None,14,'Clean field? Keep going. New batter after 10.',FULL,el=13,fit=[(-1.8,0,Z),(1.8,1.7,Z),(0,0,0),(0,1.8,0)])])
if __name__=='__main__':
    import sys;build(sys.argv[1:])
