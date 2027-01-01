"""The new look: five drills staged again from scratch so nobody ever freezes between moves. Same drills, same words as the first set.
Written from the steps and from coaching knowledge plus the same CC0/CMU recordings as before, never from the old videos."""
import fam,d_team
from fam import *
from d_run import runpath
from d_pitch import deliver,PT0
from d_hit import swingshots,tee_ball,TEE,HM,held_bat
from d_team import play,OUTF
import lib,flow
from flow import flow as fl_,TOUCH
for m in(fam,d_team):flow.flowing(m)
keys_=mo_keys=fam.keys
# ---------- ground ball ----------
@clip('f1','Two-Hand Ground Balls')
def f1():
    c=2.15;UP=dict(hL=(.19,.72,.30),hR=(-.17,.72,.30),oL=((-.1,-.3,1),(-.4,.7,.5)),oR=None,sL='g_mid',sR='relax',eL=(1,-.5,-.5),eR=(-1,-.5,-.5),look=(0,-.06,1))
    st=lambda zl,zr,hz,hy,w=.24,**k:BOX(**{**UP,**dict(fL=(w,0,zl),fR=(-w,0,zr),tL=10,tR=-10,hip=(0,hy,hz)),**k})
    G=dict(hL=(.05,.078,.44),hR=(-.07,.21,.45));g=lambda **k:P(GDN,0,0,**k)
    ks=[K(0,st(-1.30,-1.42,-1.38,.765,.16,pitch=6,bend=9)),
        K(.38,st(-1.30,-1.06,-1.22,.750,.19,pitch=9,bend=10,hip=(-.03,.745,-1.22)),first='R'),
        K(.74,st(-.98,-1.02,-1.02,.690,.25,pitch=16,bend=15,hL=(.20,.60,.36),hR=(-.18,.60,.35)),first='L'),
        K(.98,P(READYG,0,-.97,fL=(.31,0,.05),fR=(-.31,0,.02),hip=(0,.600,-.07),hL=(.17,.44,.40),hR=(-.17,.45,.38)),first='both',lift=.7),
        K(1.34,g(fL=(.30,0,-.90),fR=(-.24,0,-.50),pR=0,tR=-14,hip=(-.02,.60,-.66),pitch=30,bend=22,hL=(.14,.36,.46),hR=(-.18,.40,.38)),first='R',lift=1.1),
        K(1.66,g(fL=(.28,0,-.10),fR=(-.28,0,-.36),hip=(.0,.555,-.33),pitch=37,bend=27,hL=(.08,.17,.50),hR=(-.12,.28,.45)),first='L',lift=1.1),
        K(c-.20,g(fL=(.31,0,.10),fR=(-.29,0,-.05),hip=(0,.515,-.19),hL=(.055,.10,.52),hR=(-.09,.235,.49))),
        K(c,g(fL=(.31,0,.10),fR=(-.29,0,-.05),hip=(0,.500,-.12),**G)),
        K(c+.13,g(fL=(.31,0,.10),fR=(-.29,0,-.05),hip=(0,.515,-.06),sL='g_mid',hL=(.05,.15,.36),hR=(.02,.20,.37))),
        K(c+.40,P(UPB,0,0,fL=(.31,0,.10),fR=(-.29,0,-.05),tL=12,tR=-26,pR=20,hip=(.02,.625,.05),yaw=-12)),
        K(c+.70,sideways(yaw=-58,fR=(-.04,0,.28),tR=-74,fL=(.20,.05,.20),pL=10,tL=-20,hip=(.0,.70,.25),hL=(.06,.95,.25),hR=(-.05,.95,.26),pitch=8,bend=9,look=('w',0,1.0,8)),first='R',lift=.9),
        K(c+.98,sideways(yaw=-76,fR=(-.02,0,.28),tR=-84,fL=(.02,0,.76),tL=-34,hip=(.0,.715,.48),hL=(.10,1.03,.26),hR=(-.07,1.03,.24),look=('w',0,1.1,8)),first='L',lift=.9),
        K(c+1.34,sideways(yaw=-66,fR=(-.02,0,.28),tR=-80,fL=(.02,0,.76),tL=-30,hip=(.0,.750,.53),hL=(.08,1.0,.25),hR=(-.07,1.0,.25),pitch=3,bend=7,look=('w',0,1.1,8)))]
    TOUCH[:]=[c];d=both_(*onetoss(ks,c,1.02,5.4),c,('Feet wide, bottom down, glove out front on the ground.','Clamp your bare hand on top like alligator jaws. Bring it to your belly button.','20 of these.'));return d
def both_(a,p,B,c,say):
    T=a.T-.02;B.held(c+.45,a.T,a);B.swap(c+.22,c+.48,a,'L',a,'R');a.shape[int((c+.34)*FPS):,3:]=shapes(a.n,[(0,'ball')],[(0,'ball')])[int((c+.34)*FPS):,3:]
    f=dict(follow=(0,0,.12),room=.98)
    return dict(men=[MAN(a,skin=1),MAN(p,no=12,skin=0)],things=[B],floor='dirt',fps=60,shots=[S(.15,c-.42,4.6,40,say[0],SLOW,el=8,who=[0],**f),S(c-.42,c+.80,5.6,56,say[1],SLOW,el=8,who=[0],**f),S(0,T,None,64,say[2],FULL,el=11,balls=True),S(0,T,None,150,say[2],FULL,el=12,balls=True)])
# ---------- step-behind throw ----------
@clip('t5','Step-Behind Throws')
def t5():
    c=.62;r=2.06;look=('w',0,1.15,9);b0=P(CATCH,look=look,hL=(.10,1.02,.34),hR=(-.10,1.00,.34),hip=(0,.745,-.02));o=dict(look=look)
    ks=[K(0,b0,hip=(-.02,.74,-.05)),K(.34,b0,hL=(.08,1.10,.40),hR=(-.07,1.07,.38),hip=(0,.735,.0)),
        K(c,b0,fL=(.15,0,.20),hL=(.06,1.13,.43),hR=(-.05,1.10,.41),hip=(.02,.745,.07)),
        K(c+.16,b0,fL=(.15,0,.20),sL='g_mid',sR='ball',hL=(.05,1.08,.31),hR=(-.01,1.07,.32),hip=(.03,.735,.11),yaw=-14),
        K(c+.46,sideways(yaw=-62,fR=(-.15,0,-.04),pR=22,tR=-46,fL=(.06,0,.24),tL=-44,hip=(.03,.715,.20),hL=(.06,1.02,.25),hR=(-.04,1.02,.26),**o)),
        K(c+.78,sideways(yaw=-90,fR=(.11,0,.56),tL=-66,tR=-98,fL=(.02,0,.24),pL=14,hip=(.05,.700,.43),kR=(-.2,0,1),**o),first='R',lift=.9),
        K(r-.38,sideways(yaw=-92,fR=(.10,0,.56),tR=-94,fL=(.06,.11,.72),pL=-4,tL=-46,hip=(.06,.705,.60),**o)),
        K(r-.15,sideways(yaw=-58,fR=(.09,0,.56),pR=16,tR=-80,fL=(.05,0,1.22),tL=-6,hip=(.06,.690,.94),**o)),
        K(r,sideways(yaw=-4,pitch=7,fR=(.08,0,.60),pR=44,tR=-48,fL=(.05,0,1.22),tL=-2,hip=(.05,.700,1.10),kR=(.3,0,1),**o)),
        K(r+.22,sideways(yaw=20,pitch=18,fR=(.0,.13,.86),pR=54,tR=-14,fL=(.05,0,1.22),tL=0,hip=(.04,.725,1.26),kR=(.2,-.3,1),**o)),
        K(r+.56,sideways(yaw=12,pitch=13,bend=10,fR=(-.13,0,1.58),pR=0,tR=-8,fL=(.05,0,1.22),pL=24,tL=2,hip=(-.05,.720,1.46),hL=(.20,.90,.30),hR=(-.16,.72,.30),sR='relax',sL='g_mid',**o)),
        K(r+.92,sideways(yaw=0,pitch=8,bend=9,fR=(-.13,0,1.58),tR=-8,fL=(.15,0,1.74),tL=6,hip=(.0,.745,1.60),hL=(.19,.92,.30),hR=(-.17,.90,.28),sR='relax',sL='g_mid',**o),first='L',lift=.8),
        K(r+1.25,P(CATCH,0,1.66,look=look,hip=(0,.755,.0),hL=(.13,1.0,.32),hR=(-.11,.98,.32),sL='g_mid'))]
    say=('After the catch, step your back foot behind your front foot.','Stay sideways and closed, then throw through your partner.','Gain ground, then throw.');z=10.2;fl=.46
    TOUCH[:]=[c];base=keys_(*ks,off=GO);a=throw(base,r,.50,.66,ramp=(.22,.34));k=int((c+.30)*FPS);a.shape[:,:3]=base.shape[:,:3];a.shape[:k,3:]=base.shape[:k,3:]
    c2=r+fl;TOUCH[:]=[c2];b=CATCH;th=dict(hR=(-.16,.86,.42),oR=((0,-.4,1),(0,1,.1)),hL=(.16,.96,.26));p=keys_(K(0,b,pitch=13,yaw=14,hip=(0,.735,.06),**th),K(.50,b,hL=(.12,.98,.28),hR=(-.12,.94,.28)),K(c2-.50,b,hL=(.08,1.05,.34),hR=(-.08,1.03,.33),hip=(.02,.74,.02)),K(c2,b,hL=(.06,1.12,.44),hip=(0,.745,.05)),K(c2+.14,b,hL=(.05,1.07,.32),hR=(-.02,1.07,.34),sL='g_mid',hip=(0,.74,.02)),K(max(c2+.7,a.T),b,hL=(.06,.98,.27),hR=(-.02,.98,.29),sL='g_mid',yaw=-12),off=GO,seed=4);p=face(p,z);TOUCH[:]=[]
    B=Thing('ball',a.n);B.held(0,.03,p,'R');B.held(c,c+.2,a,'L',pocket=True);B.fly(.03,c,rps=12,spin=(-1,0,0));B.held(c+.2,r-.012,a);B.swap(c+.05,c+.24,a,'L',a,'R');B.held(c2,a.T,p,'L',pocket=True);B.fly(r-.012,c2,rps=14,spin=(-1,0,0))
    f=dict(follow=(0,0,.30),room=.98);T=min(a.T-.02,r+1.15)
    return dict(men=[MAN(a,skin=0),MAN(p,**PT)],things=[B],fps=60,shots=[S(.25,r-.62,4.8,-62,say[0],SLOW,el=8,who=[0],**f),S(r-.62,r+.60,5.2,-80,say[1],SLOW,el=8,who=[0],trail=arc_(a,r-.26,r+.22),**f),S(0,T,None,-60,say[2],FULL,el=8,who=[0],**f),S(0,T,None,-156,say[2],FULL,el=10,balls=True)])
# ---------- charge, field, throw home ----------
@clip('o3','Charge, Field, Throw Home')
def o3():
    r=runpath([(0,-7.9),(0,-5.5),(0,-1.18)],[0,.80,1.78],still=P(READYG,0,0),v1=3.9,shape=('g_open','relax'),phase=.36)
    c=.52;rel=c+1.14;H=('w',0,1.2,12);CH=P(OUTF,0,0,fL=(.09,0,.14),fR=(-.13,.05,-.62),pR=56,kR=(-.1,-.2,1),hip=(-.02,.535,-.06),hL=(.30,.085,.44))
    G2=P(BOX(),0,0,yaw=-22,pitch=26,bend=18,hip=(-.02,.665,.58),fL=(.09,.04,.24),pL=40,fR=(-.12,0,.80),tR=-44,hL=(.10,.80,.28),hR=(-.02,.82,.27),oL=UPB['oL'],oR=UPB['oR'],sL='g_mid',sR='ball',look=H)
    ks=[K(0,P(CH,0,0,fL=(.09,.10,-1.02),pL=20,fR=(-.13,0,-.98),pR=10,hip=(-.02,.68,-1.04),pitch=30,bend=22,hL=(.27,.55,.38),hR=(-.20,.60,.20))),
        K(.24,P(CH,0,0,fL=(.09,.10,-.34),pL=-4,fR=(-.13,0,-.86),pR=34,hip=(-.02,.60,-.62),pitch=40,bend=27,hL=(.30,.27,.46),hR=(-.10,.42,.28)),lift=1),
        K(c,CH,lift=1,first='L'),K(c+.11,P(CH,0,0,hip=(-.02,.55,.14),fR=(-.13,.10,-.34)),sL='g_mid',hL=(.27,.17,.34),hR=(.14,.24,.38)),K(c+.34,G2,first='R')]
    L=1.66;st=[K(rel-.60,sideways(yaw=-58,hip=(0,.785,1.08),fR=(-.06,.12,1.14),pR=20,fL=(.04,.22,1.20),pL=10,tL=-30),lift=1.4,first='L'),
        K(rel-.38,sideways(yaw=-88,fR=(-.05,0,L-.10),tR=-86,fL=(0,.09,L+.26),pL=-6,tL=-40,hip=(0,.705,L+.00)),lift=1),
        K(rel-.15,sideways(yaw=-58,fR=(-.05,0,L-.10),pR=16,tR=-80,fL=(0,0,L+.72),tL=-6,hip=(0,.685,L+.34))),
        K(rel,sideways(yaw=-4,pitch=8,fR=(-.05,0,L-.06),pR=44,tR=-48,fL=(0,0,L+.72),tL=-2,hip=(0,.70,L+.54),kR=(.3,0,1))),
        K(rel+.22,sideways(yaw=20,pitch=22,fR=(-.08,.15,L+.34),pR=54,tR=-16,fL=(0,0,L+.72),tL=0,hip=(0,.725,L+.76),kR=(.2,-.3,1))),
        K(rel+.54,sideways(yaw=12,pitch=16,bend=11,fR=(-.17,0,L+1.16),pR=0,tR=-8,fL=(0,0,L+.72),pL=26,hip=(-.07,.715,L+1.02),hL=(.21,.90,.30),hR=(-.15,.70,.32),sR='relax')),
        K(rel+.86,sideways(yaw=2,pitch=9,bend=9,fR=(-.17,0,L+1.16),tR=-8,fL=(.15,0,L+1.50),tL=6,hip=(0,.745,L+1.32),hL=(.19,.90,.30),hR=(-.17,.88,.28),sR='relax'),first='L',lift=.9),
        K(rel+1.20,sideways(yaw=0,pitch=5,bend=7,fR=(-.15,0,L+1.42),tR=-8,fL=(.15,0,L+1.50),tL=6,hip=(0,.765,L+1.44),hL=(.18,.92,.28),hR=(-.17,.90,.27),sR='relax'),first='R',lift=.7)]
    TOUCH[:]=[c];d=play(ks,c,rel,None,('Charge it hard. Field it outside your glove-side foot on the run.','Crow hop: right foot hops through and turns you sideways. Then throw low.','Straight through the cutoff to home. 5 reps.'),run=r,st=st,roll=-.95,z=11.6,fl=.55,skin=1,floor=None,fol=(0,-.05,.2),lead=.5,secs=(4.6,5.6),az=(52,-64),gap=.36);TOUCH[:]=[];d['fps']=60
    for s in d['shots'][:3]:s.room=1.02
    return d
# ---------- a whole pitch, windup to finish ----------
def windup():
    """the whole recorded delivery: the little step back, the lift, the throw and the walk out of it"""
    b=moc('124_01',236,520).move(deg=18);q=b.fk()[0][FPS:int(1.42*FPS),BI('footR')].mean(0)*[1,0,1]
    def part(f0,f1):a=moc('124_01',f0,f1).move(deg=18);a.root=a.root-q;a._P=None;a.off=GO;return a
    f0=112;pre=lib.gloved(part(f0,272),90,91);post=part(482,636);A=join(pre,lib.PITCH2 if 0 else cut(lib.PITCH2,0,(518-236)/120),mix=(272-236)/120);A=join(A,post,mix=(518-482)/120);A.off=GO
    r=(236-f0)/120+PREL;A.shape=shapes(A.n,[(0,'g_mid')],[(0,'ball'),(r+.05,'open',.05),(r+.3,'relax',.2)]);A.rel=r;return A
@clip('p8','Short Bullpen: 20 Pitches')
def p8():
    a=windup();r=a.rel;a.root=a.root+[0,.155,0];t=np.arange(a.n)/FPS;a.root[:,1]-=ss((t-(r-.385))/.25)*.068;a._P=None;k=(112-236)/120
    d=deliver(a,('Full warm-up first. Then 10 fastballs: 5 to each side of the plate.','5 changeups with the same arm speed.','Last 5: catcher calls the spot. Stay at 20.'),z=14.0,fl=.58,rubber=False,things=[at('mound',0,0,.0),at('plate',0,0,13.2)],skin=1,secs=(5,5));d['dirt']=[[0,.3,2.2,-99],[0,13.6,1.9,-99]];d['fps']=60
    s=d['shots'];T=a.T-.02;s[0].t0=.1;s[1].t1=min(T,r+.75);s[2].t0=max(0,r-2.1);s[2].t1=min(T,r+.95);s[3].t0=max(0,r-1.9);s[3].t1=min(T,r+1.0);return d
# ---------- tee swing ----------
def alive(a,pre=.80):
    """the hitter settles in first: the recorded moments before the swing, hands and bat never still"""
    f1=196+30;f0=196-int(pre*FPS);s=a;b=moc('124_07',f0,f1);q=moc('124_07',196,470).fk()[0][0,0]*[1,0,1];b.root=b.root-q;b._P=None;b.off=a.off;P,M=b.fk();n=b.n;t=np.arange(n)/FPS
    k=int(pre*FPS);g1=s.bat[0]+R.from_quat(s.bat[1]).apply([0,.145,0]);g0=(P[:,BI('handL')]+P[:,BI('handR')])/2;g=g0-g0[k]+g1[0];w=ss((pre+.02-t)/.35)
    d0=R.from_quat(s.bat[1][0]).apply([0,1,0]);wob=np.c_[np.sin(t*2*np.pi*1.05)*.26,0*t,np.cos(t*2*np.pi*1.05+.3)*.22]*w[:,None];g=g+np.c_[np.sin(t*2*np.pi*1.05+1)*.022,np.sin(t*2*np.pi*.9)*.016,np.cos(t*2*np.pi*1.05)*.020]*w[:,None];bd=d0+wob;bd/=np.linalg.norm(bd,axis=1)[:,None]
    lk=np.repeat([[0,1.1,9.]],n,0);o=refit(b,bat=(g,bd,'LR'),look=lk,down=.95);o.shape=np.repeat(s.shape[:1],n,0);z=join(o,s,mix=30/FPS);z.tip=s.tip;z.con=z.T-(s.T-s.con);return z
@clip('h2','Tee Work: Line Drives Up the Middle')
def h2():
    a=alive(swing(height=TEE['tee_mid']));c=a.con;b=barrel_(a);say=('Tee at belt height, even with your front foot. Load and stride.','Hit the ball right where it sits. Head stays down on it.','Swing through it and finish balanced.','Line drive, back up the middle.')
    return dict(men=[HM(a)],things=[held_bat(a)]+tee_ball(a),set='cage',fps=60,shots=[S(c-1.25,c-.24,4.6,-90,say[0],SLOW,el=6),S(c-.24,c+.10,3.6,-90,say[1],SLOW,el=6,trail=dict(p=b,t=(c-.25,c+.08),w=.05)),S(c+.10,c+.95,3.2,-90,say[2],SLOW,el=6,trail=dict(p=b,t=(c+.0,c+.35),w=.05)),S(.05,min(a.T-.02,c+1.05),None,-38,say[3],FULL,el=9),S(.05,min(a.T-.02,c+1.05),None,-150,say[3],FULL,el=9)])
from d_hit import barrel as barrel_
if __name__=='__main__':
    import sys;build(sys.argv[1:])
