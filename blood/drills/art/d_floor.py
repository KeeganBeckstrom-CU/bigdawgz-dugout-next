"""Stretches and floor work."""
from fam import *
FLAT=((0,.02,1),(0,-1,.02))
_k=keys
def keys(*k,**o):return _k(*k,**{'tune':False,**o})
def W_(x,y,z):return ('w',x,y,z)
def ho(a=0):
    """a hand flat on the floor, fingers turned a degrees"""
    r=np.radians(a);return ((np.sin(r),.0,np.cos(r)),(0,-1,0))
def sh(*l):
    """shots for a stretch: (t0,t1,az,el,words,label[,more])"""
    return [S(q[0],q[1],None,q[2],q[4],q[5],**{**dict(el=q[3],drift=8),**(q[6] if len(q)>6 else {})}) for q in l]
def cyc(poses,times,n,start=.7,first=None,one=None):
    ks=[K(0,first or poses[-1]),K(start,first or poses[-1])];t=start
    for i in range(n):
        for p,d in zip(poses,one if one and i==0 else times):t+=d;ks.append(K(t,p))
    ks.append(K(t+.3,ks[-1][1]));return ks
QUAD=BOX(hip=(0,.43,-.30),pitch=80,bend=2,fL=(.12,0,-.70),fR=(-.12,0,-.70),pL=88,pR=88,tL=0,tR=0,kL=(.05,-1,.6),kR=(-.05,-1,.6),hL=W_(.17,.025,.16),hR=W_(-.17,.025,.16),oL=ho(-6),oR=ho(6),eL=(.7,-.2,-1),eR=(-.7,-.2,-1),sL='open',sR='open',look=(0,-1,.45),lift=.3)
def catcow():
    a=P(QUAD,bend=46,pitch=62,hip=(0,.44,-.30),look=(0,-1,-.35));b=P(QUAD,bend=-26,pitch=92,hip=(0,.425,-.28),look=(0,.25,1));return keys(*cyc([a,a,b,b],[1.25,.35,1.35,.35],4,start=1.2,first=QUAD,one=[1.5,1.0,1.5,1.2]))
def cc(say3):
    a=catcow();return ex(a,sh((.3,3.7,90,4,'On hands and knees. Round your back up to the ceiling.','Slow'),(3.7,6.4,72,5,'Then let your belly drop and look up.','Slow'),(6.4,a.T,38,12,say3,'Slow')),things=[at('mat',0,0,-.25)])
@clip('a1c','Cat-Cow','a1')
def a1c():return cc('Breathe out as you stretch. 10 slow.')
@clip('v10','Cat-Cow Stretch')
def v10():return cc('Slow, 10 times.')
@clip('a1a','Hip 90/90 Switches','a1')
def a1a():
    sit=dict(pitch=-24,bend=12,eL=(1,-.2,-.6),eR=(-1,-.2,-.6),sL='open',sR='open',look=(0,-.1,1),lift=.2,pL=0,pR=0);back=dict(hL=W_(.25,.03,-.42),hR=W_(-.25,.03,-.42),oL=((.6,0,-.8),(0,-1,0)),oR=((-.6,0,-.8),(0,-1,0)))
    mid=BOX(hip=(0,.115,0),yaw=0,fL=(.34,0,.44),fR=(-.34,0,.44),tL=20,tR=-20,kL=(0,1,.1),kR=(0,1,.1),**sit)|back|dict(pitch=-30)
    L=BOX(hip=(0,.115,0),yaw=22,fL=(.02,.0,.46),tL=-38,nL=72,kL=(1,.12,.25),fR=(-.46,.0,-.16),tR=-120,nR=-64,kR=(-.6,.10,1),**{**sit,'pitch':-28,'look':(0,-.1,1)})|back;R_=BOX(hip=(0,.115,0),yaw=-22,fR=(-.02,.0,.46),tR=38,nR=72,kR=(-1,.12,.25),fL=(.46,.0,-.16),tL=120,nL=-64,kL=(.6,.10,1),**{**sit,'pitch':-28,'look':(0,-.1,1)})|back
    a=keys(*cyc([mid,L,L,mid,R_,R_],[.75,.75,.6,.75,.75,.6],3,start=2.8,first=mid));return ex(a,sh((.3,2.8,66,10,'Sit with your knees bent and your hands behind you.','Slow'),(2.8,8.0,34,30,'Drop both knees to one side, then the other. Each leg makes an L.','Slow'),(8.0,a.T,-40,12,'Slow and smooth. 10 each way.','Slow')),things=[at('mat',0,0,0)])
LG=BOX(hip=(0,.36,.0),pitch=6,bend=2,fL=(.10,0,.42),fR=(-.10,0,-.62),pL=0,pR=72,tL=4,tR=-2,kL=(.1,.2,1),kR=(-.05,-1,.5),sL='open',sR='open',look=(0,.0,1),lift=.4)
@clip('a1b','Long Lunge Stretch','a1')
def a1b():
    kn=dict(hL=(.13,.487,.31),oL=((-.1,-.05,1),(0,-1,-.05)),hR=(.08,.508,.27),oR=((.35,-.05,1),(0,-1,-.05)),eL=(1,.1,-.2),eR=(-1,.1,-.2));up=P(LG,hip=(0,.42,-.10),**kn);dn=P(LG,hip=(0,.30,.20),pitch=2,**kn);a=keys(*cyc([dn,dn,up,up],[1.3,.7,1.2,.2],4,start=2.5,first=up));return ex(a,sh((.3,2.5,-78,5,'Long lunge, back knee down.','Slow'),(2.5,7.8,-64,6,'Push your front knee forward over your toes, heel down.','Slow',dict(fit=[(0,0,-.7),(0,1.0,.4),(0,0,.7)])),(7.8,a.T,24,10,'Chest tall. 8 each leg.','Slow')),things=[at('mat',0,0,0)])
@clip('v2','Low Lunge: Hips to Heel')
def v2():
    b=P(LG,hip=(-.05,.38,-.02),pitch=62,bend=20,fL=(.24,0,.40),tL=14,kL=(.55,.3,1),fR=(-.12,0,-.70),pR=66,kR=(0,-.4,1),hL=W_(.07,.03,.46),hR=W_(-.20,.03,.46),oL=ho(-3),oR=ho(5),eL=(.8,.2,-1),eR=(-.8,.2,-1),look=(0,-.7,1));f=P(b,hip=(-.03,.31,.12),pitch=56,bend=16,look=(0,-.2,1));k=P(b,hip=(-.05,.44,-.26),pitch=74,bend=26,look=(0,-1,.3));a=keys(*cyc([f,f,k,k],[1.3,.6,1.3,.4],3,start=2.9,first=b,one=[1.5,1.0,1.5,.8]));return ex(a,sh((.3,2.9,90,5,'Step into a long lunge, both hands on the ground.','Slow'),(2.9,7.7,68,8,'Press your hips down toward your front heel, then rock back.','Slow'),(7.7,a.T,34,14,'Slow reps, then switch legs.','Slow')),things=[at('mat',0,0,-.15)])
@clip('v3','Lunge Reach and Rotate')
def v3():
    b=P(LG,hip=(-.06,.40,.02),pitch=58,bend=18,fL=(.24,0,.42),tL=14,kL=(.55,.3,1),fR=(-.13,0,-.82),pR=62,kR=(0,-.3,1),hR=W_(-.16,.03,.46),oR=ho(6),hL=('c',.14,.34,.03),oL=((-.4,.8,-.1),(-.6,-.3,-.2)),eL=(1,.4,0),eR=(-1,.1,-.5),look=(0,-1,.8));d=P(b,twist=-26,roll=4,hip=(-.06,.37,.04),bend=26,eL=(.6,-1,.5),look=(-.1,-1,.6));u=P(b,twist=62,hip=(-.06,.41,.02),bend=6,eL=(.2,1,-.1),look=(.9,.6,.5))
    a=keys(*cyc([d,d,u,u],[1.1,.3,1.3,.6],4,start=1.6,first=b,one=[1.4,.9,1.5,1.2]));return ex(a,sh((.3,3.9,64,6,'In a lunge, one hand down, the other by your ear. Elbow reaches for the ground.','Slow'),(3.9,6.6,40,8,'Then rotate and point that elbow at the sky.','Slow'),(6.6,a.T,96,6,'Eyes follow your elbow. 5 each side, then switch.','Slow')),things=[at('mat',0,0,-.15)])
@clip('v4','Hip Circles on Hands and Knees')
def v4():
    def lg(x,y,z,k,p=60,t=0):return P(QUAD,fL=(x,y,z),kL=k,pL=p,tL=t,hip=(-.03,.43,-.30))
    q=lg(.12,0,-.70,(.05,-1,.6),88);o1_=lg(.52,.26,-.52,(1,-.25,.35),60,50);o2=lg(.40,.42,-.86,(1,-.3,-.1),60,30);k=lg(.14,.86,-.86,(.15,-1,-.2),40);k2=lg(.13,.40,-.78,(.05,-1,.1),70)
    a=keys(*cyc([o1_,o1_,o2,k,k,k2,q],[.9,.1,.6,.8,.35,.6,.6],3,start=2.0,first=q,one=[1.1,.6,.7,.9,.8,.7,.6]));return ex(a,sh((.3,3.7,52,12,'On hands and knees. Lift one knee out to the side.','Slow'),(3.7,7.4,112,7,'Rotate it back, kick the heel at the sky, and bring it down.','Slow'),(7.4,a.T,60,8,'Back stays flat. 5 each way, each leg.','Slow')),things=[at('mat',0,0,-.25)])
PLK=BOX(hip=(0,.43,-.42),pitch=70,bend=0,fL=(.09,0,-1.23),fR=(-.09,0,-1.23),pL=58,pR=58,tL=0,tR=0,kL=(0,-1,.3),kR=(0,-1,.3),hL=W_(.18,.025,.06),hR=W_(-.18,.025,.06),oL=ho(-4),oR=ho(4),eL=(.8,.1,-1),eR=(-.8,.1,-1),sL='open',sR='open',look=(0,-1,.5),lift=.3)
@clip('a1d','Yoga Push-Up to Cobra','a1')
def a1d():
    dog=P(PLK,hip=(0,.72,-.60),pitch=128,bend=6,pL=30,pR=30,look=(0,-.3,-1));low=P(PLK,hip=(0,.22,-.38),pitch=80,bend=-4,look=(0,-.6,1));cob=P(PLK,hip=(0,.17,-.30),pitch=52,bend=-34,pL=88,pR=88,look=(0,.5,1));a=keys(*cyc([dog,dog,low,cob,cob],[1.1,.5,1.1,.7,.7],3,first=PLK));return ex(a,sh((.4,5.0,90,5,'Start in a push-up. Push your hips up and back.','Slow'),(5.0,9.2,66,6,'Lower down, then drop your hips and look up.','Slow'),(9.2,a.T,40,12,'Breathe out as you stretch. 5 slow.','Slow')),things=[at('mat',0,0,-.45)])
@clip('a1f','Shoulder Taps','a1')
def a1f():
    p=P(PLK,fL=(.20,0,-1.23),fR=(-.20,0,-1.23),look=(0,-1,.6));l=P(p,hL=('c',-.13,.16,.10),oL=((-.8,.3,-.2),(-.2,-.3,-1)),eL=(.3,-1,.3),hip=(-.02,.43,-.42));r=P(p,hR=('c',.13,.16,.10),oR=((.8,.3,-.2),(.2,-.3,-1)),eR=(-.3,-1,.3),hip=(.02,.43,-.42));a=keys(*cyc([l,l,p,r,r,p],[.55,.2,.55,.55,.2,.55],4,first=p));return ex(a,sh((.4,3.6,58,7,'Push-up position, feet wide. Tap your opposite shoulder.','Slow'),(3.6,7.0,8,9,'Keep your hips still. Don’t let them rock.','Slow'),(7.0,a.T,90,5,'10 each.','Full speed')),things=[at('mat',0,0,-.45)])
@clip('v11','Walk-Out to Overhead Reach')
def v11():
    pr=BOX(hip=(0,.115,-.30),pitch=88,bend=-4,fL=(.09,.0,-1.32),fR=(-.09,.0,-1.32),pL=88,pR=88,tL=0,tR=0,kL=(0,-1,.1),kR=(0,-1,.1),hL=W_(.29,.03,.36),hR=W_(-.29,.03,.36),oL=ho(-2),oR=ho(2),eL=(1,.5,-.6),eR=(-1,.5,-.6),sL='open',sR='open',look=(0,-.5,1),lift=.2);ks=[K(0,pr),K(.9,pr)];t=.9;z=[.36,.36]
    for rep in range(2):
        for i,q in enumerate((.44,.52,.60,.67,.70)):
            z[i%2]=q;t+=.50;ks.append(K(t,P(pr,hL=W_(.29-.13*(z[0]-.36)/.34,.03,z[0]),hR=W_(-.29+.13*(z[1]-.36)/.34,.03,z[1]),bend=-6)))
        z=[.70,.70];e=P(pr,hL=W_(.15,.025,.70),hR=W_(-.15,.025,.70),bend=-8,look=(0,-.2,1));ks+=[K(t+.4,e),K(t+1.7,e)];t+=1.7
        for i,q in enumerate((.60,.50,.42,.36,.36)):
            z[i%2]=q;t+=.36;ks.append(K(t,P(pr,hL=W_(.29-.13*(z[0]-.36)/.34,.03,z[0]),hR=W_(-.29+.13*(z[1]-.36)/.34,.03,z[1]))))
        ks.append(K(t+.3,pr));t+=.3
    a=keys(*ks);return ex(a,sh((.3,3.8,78,7,'Lie face down. Walk your hands out as far as you can.','Slow'),(3.8,7.2,50,12,'Hold it long, then walk back in.','Slow'),(7.2,a.T,96,6,'5 reps.','Slow')),things=[at('mat',0,0,-.35)])
@clip('v74','Wall Bridge Lifts')
def v74():
    d=BOX(hip=(0,.105,.0),pitch=-91,bend=0,fL=(.11,.44,.53),fR=(-.11,.44,.53),pL=-90,pR=-90,tL=0,tR=0,kL=(.05,1,.1),kR=(-.05,1,.1),hL=W_(.27,.03,.02),hR=W_(-.27,.03,.02),oL=((.1,0,1),(0,-1,0)),oR=((-.1,0,1),(0,-1,0)),eL=(1,-.2,0),eR=(-1,-.2,0),sL='open',sR='open',look=(0,1,.0),lift=.1);u=P(d,hip=(0,.31,.02),pitch=-121,bend=0,look=(0,1,-.25));a=keys(*cyc([u,u,d,d],[.9,2.0,1.0,.3],3,start=2.9,first=d));a=headdown(a,.118);return ex(a,sh((.3,2.9,90,6,'On your back, feet on the wall, knees bent.','Slow'),(2.9,7.1,128,8,'Lift your hips and squeeze. Hold for 2 seconds, then lower.','Slow'),(7.1,a.T,104,16,'12 reps.','Slow')),things=[at('homewall',0,0,.60,180),at('mat',0,0,-.35)])
if __name__=='__main__':
    import sys;build(sys.argv[1:])
