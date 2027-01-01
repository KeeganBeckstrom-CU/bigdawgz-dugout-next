"""More drills that never had a video: arm care on the floor, targets, two-strike hitting, catcher pop-ups."""
from fam import *
from d_floor import sh,cyc,W_,ho,_k
from d_hit import sw,drive,HM,barrel,BS
from d_team import pad,thrower
from d_team2 import watch,popkeys,PCH,PDN
from d_out import lobber
def stack(parts):
    """reps shot one at a time: each part is ([acts],[things]). Cuts straight from one to the next, so only cut on a new shot"""
    n0=[max(a.n for a in p[0]) for p in parts];ps=[([pad(a,n) for a in p[0]],p[1]) for p,n in zip(parts,n0)];A=[]
    for k in range(len(ps[0][0])):
        L=[p[0][k] for p in ps];b=None if L[0].bat is None else (np.vstack([x.bat[0] for x in L]),np.vstack([x.bat[1] for x in L]));a=Act(np.vstack([x.Q for x in L]),np.vstack([x.root for x in L]),np.vstack([x.shape for x in L]),b,L[0].off);a.miss=max(x.miss for x in L);A.append(a)
    H=[];N=sum(a.n for a in ps[0][0:1][0][:1])
    for k in range(len(ps[0][1])):
        c=Thing(ps[0][1][k].kind,sum(p[0][0].n for p in ps));i=0
        for p in ps:
            n=p[0][0].n;q=p[1][k];m=min(n,q.n);c.p[i:i+m]=q.p[:m];c.q[i:i+m]=q.q[:m];c.on[i:i+m]=q.on[:m]
            if m<n:c.p[i+m:i+n]=q.p[-1];c.q[i+m:i+n]=q.q[-1];c.on[i+m:i+n]=q.on[-1]
            i+=n
        H.append(c)
    st=np.concatenate([[0],np.cumsum([p[0][0].n for p in ps])[:-1]])/FPS;return A,H,st
# ---------- after throwing: I, Y, T, W ----------
PRN=BOX(hip=(0,.115,-.30),pitch=88,bend=-3,fL=(.09,.0,-1.32),fR=(-.09,.0,-1.32),pL=88,pR=88,tL=0,tR=0,kL=(0,-1,.1),kR=(0,-1,.1),eL=(1,.3,-.6),eR=(-1,.3,-.6),sL='thumb',sR='thumb',look=(0,-.75,1),lift=.2)
def arms(x,y,z,f,p,e=None):
    """both arms the same. f: where the knuckles point, p: where the palm faces (his left)"""
    m=lambda v:(-v[0],v[1],v[2]);w=lambda v:('w',*v);d=dict(hL=W_(x,y,z),hR=W_(-x,y,z),oL=(w(f),w(p)),oR=(w(m(f)),w(m(p))))
    if e:d.update(eL=w(e),eR=w(m(e)))
    return d
def prone(id,name,lo,hi,say,az=(58,24,-34),skin=0):
    @clip(id,name,'a9')
    def f():
        d=P(PRN,**lo);u=P(PRN,bend=-9,look=(0,-.62,1),**hi);a=keys(*cyc([u,u,d,d],[.8,2.3,.8,.35],3,first=d),tune=False)
        return ex(a,sh((.3,4.4,az[0],17,say[0],'Slow'),(4.4,8.8,az[1],36,say[1],'Hold'),(8.8,a.T,az[2],30,say[2],'Slow')),things=[at('mat',0,0,-.35)],man=dict(skin=skin))
prone('a9a','Floor I: Arms Straight Overhead',arms(.12,.045,.66,(0,0,1),(-1,0,0)),arms(.12,.20,.64,(0,.12,1),(-1,0,0)),('Face down, arms straight above your head, thumbs up.','Lift your arms and hold for 5 seconds. Squeeze your shoulder blades.','Lower slowly. 10 reps, no weight.'),skin=0)
prone('a9b','Floor Y: Arms Up and Out',arms(.42,.045,.56,(.6,0,.8),(-.8,0,.6)),arms(.42,.20,.54,(.6,.12,.8),(-.8,0,.6)),('Same spot, arms out in a Y, thumbs up.','Lift and hold for 5 seconds. Shoulder blades down and back.','Lower slowly. 10 reps.'),skin=1)
prone('a9c','Floor T: Arms Straight Out',arms(.68,.045,.14,(1,0,0),(0,0,1)),arms(.66,.21,.13,(1,.12,0),(0,0,1)),('Arms straight out to the sides in a T, thumbs up.','Lift and pinch your shoulder blades together. Hold 5 seconds.','Lower slowly. 10 reps.'),skin=2)
prone('a9d','Floor W: Elbows Bent',arms(.44,.045,.34,(.35,0,1),(-1,0,.3),(.8,-.1,-1)),arms(.42,.22,.30,(.35,.1,1),(-1,0,.3),(.8,.5,-1)),('Bend your elbows so your arms make a W, thumbs up.','Lift elbows and hands together. Squeeze for 5 seconds.','Lower slowly. 10 reps.'),skin=0)
@clip('a9e','Tennis Ball Squeeze','a9')
def a9e():
    b=BOX(hip=(0,.79,0),bend=3,fL=(.15,0,.02),fR=(-.15,0,-.02),hL=(.22,.82,.08),sL='relax',eR=(-.5,-1,-.4),look=(-.1,-.45,1));o=dict(hR=(-.14,1.06,.34),oR=((.15,.35,1),(.3,1,-.3)));ks=[K(0,b,**o,sR='ball'),K(.8,b,**o,sR='ball')];t=.8
    for i in range(7):ks+=[K(t+.25,b,**o,sR='fist'),K(t+1.0,b,**o,sR='fist'),K(t+1.35,b,**o,sR='ball'),K(t+1.6,b,**o,sR='ball')];t+=1.6
    a=keys(*ks,tune=False);h=a.shape.copy();q=h[:,4]==X('fist');q2=h[:,3]==X('fist')
    # only part of the way to a fist: there's a ball in there
    full=np.where(q&~q2,h[:,5],np.where(q2&q,1,np.where(q2,1-h[:,5],0)))*.42;h[:,3]=X('ball');h[:,4]=X('fist');h[:,5]=full;a.shape=h;B=Thing('tennis',a.n);B.held(0,a.T,a,'R')
    return ex(a,[S(.4,4.8,None,-20,'Hold a tennis ball in your throwing hand.','Slow',el=6),S(4.8,9.0,None,-34,'Squeeze it hard, then let go. Feel your forearm work.','Slow',el=14,fit=[(-.30,.93,.2),(.04,1.24,.45)]),S(9.0,a.T,None,24,'Two rounds of 30 seconds.','Slow',el=6)],things=[B],man=dict(skin=1))
# ---------- throwing at things ----------
@clip('t12','One-Hop Throws Into a Bucket')
def t12():
    rel=1.15;a=thrower(rel,3.2);z=10.5;c1=rel+.60;c2=c1+.24;n=a.n;B=Thing('ball',n);B.held(0,rel-.012,a);B.fly(rel-.012,c1,(0,.037,z-2.2),rps=14,spin=(-1,0,0));B.fly(c1,c2,(0,.15,z-.30),rps=10);B.fly(c2,c2+.05,(0,.09,z-.06),rps=2);B.rest(c2+.05);k=Thing('bucket',2).at((0,.15,z),q=R.from_euler('x',-90,degrees=True).as_quat());N=[at('ball',x,.037,zz) for x,zz in((.42,-.34),(.55,-.22),(.37,-.16),(.60,-.40))]
    return dict(men=[MAN(a,skin=2)],things=[B,k,*N],set='field',floor='grass',shots=[S(.2,rel+.5,5.4,-76,'Bucket on its side, 30 to 40 feet away. Pick a small spot in front of it.',SLOW,el=8,who=[0],trail=arc_(a,rel-.26,rel+.22)),S(c1-.25,c2+.55,5.2,-128,'One hop, right in.',SLOW,el=13,fit=[(-.35,0,z-1.3),(.35,.7,z-1.3),(.35,0,z+.95)],hold=.4),S(.2,3.1,None,-166,'10 throws. Keep your high score on the bucket.',FULL,el=9,fit=[(-.5,0,0),(.5,1.9,0),(.5,.0,z)]),S(.2,3.1,None,-60,'10 throws. Keep your high score on the bucket.',FULL,el=9,who=[0])])
@clip('p6','Hit 3 Spots: 9-Pitch Strike Test')
def p6():
    from d_pitch import pa,mitt_man,GEAR,PT0
    z=12.2;h=.66;parts=[];r=None
    for i,x in enumerate((.20,0.,-.20)):
        a=pa((.25,2.33,2.08));r=a.rel;c=r+.52;p=mitt_man(c,a.T,z,h,x,seed=5+i);B=Thing('ball',a.n);B.held(0,r-.012,a);B.held(c,a.T,p,'L',off=MPOCKET);B.fly(r-.012,c,rps=16,spin=(-1,0,0));parts.append(([a,p],[B]))
    A,H,st=stack(parts);T=st[1];f=[(-.45,0,-.2),(.5,1.75,.4),(-.45,.2,z),(.5,1.2,z)];g=[(-.55,.15,z-.4),(.55,1.15,z-.4)];q=[]
    for i,(w,tg) in enumerate((('Three pitches to your glove side. Eyes on the mitt.','Glove side'),('Three down the middle. Same delivery.','Middle'),('Three to your arm side. Same delivery again.','Arm side'))):
        s=st[i];q+=[S(s+.25,s+r+.42,2.6,176-6*i,w,tg,el=9,fit=f),S(s+r+.05,s+r+.95,2.2,180,w,tg,el=6,fit=g,hold=.5)]
    q.append(S(st[2]+.2,st[2]+r+.8,None,-86,'Count your strikes out of 9. Seven is an ace.',FULL,who=[0],hold=.8))
    return dict(men=[MAN(A[0],skin=1),dict(a=A[1],hand='mitt',hat='none',gear=GEAR,**PT0)],things=[H[0],at('rubber',0,-.014,-.02),at('plate',0,0,z-.85)],set='field',floor=None,dirt=[[0,.35,1.6,-99],[0,z,1.7,-99]],shots=q)
# ---------- hitting ----------
def choke(a,d=.075):
    """hands slide up the bat"""
    b=held_bat(a);b.p=b.p-R.from_quat(b.q).apply([0,d,0]);return b
@clip('h10','Two-Strike Survival: Stay Alive')
def h10():
    parts=[];cs=[];fl=.50
    for i,(h,hit,T_) in enumerate(((.52,(3.2,1.6,-1.6),.42),(.92,(-3.0,3.4,2.0),.5),(.70,(.6,1.2,14),.6))):
        a=sw(.45,height=h);c=a.con;r=c-fl;p=face(feeder('toss',r,a.T,seed=3+i),5.0,-.95);B=Thing('ball',a.n);B.held(0,r,p);B.fly(r,c,a.tip,rps=2);drive(B,c,a.tip,hit,T_);parts.append(([a,p],[choke(a),B]));cs.append(c)
    A,H,st=stack(parts);b=barrel(A[0],.58);s=[]
    F=[(-1.6,0,-.7),(1.0,2.1,.9),(-1.4,0,.9)]
    s=[S(.02,cs[0]-.25,4.4,-90,'Two strikes: choke up on the bat and widen your feet.','Set up',el=6,who=[0],hold0=.4)]
    for i,(w,tg,sec) in enumerate((('Low one near the zone? Fight it off. Foul ball, you’re alive.','Foul: alive',3.8),('High one? Get a piece of it. Still alive.','Foul: alive',3.6),('Here’s your pitch. Put it in play.','In play',3.6))):
        t=st[i]+cs[i];s.append(S(t-.42,t+.42,sec,(-62,-118,-70)[i],w,tg,el=8,fit=F,trail=dict(p=b,t=(t-.2,t+.1),w=.05)))
    t=st[2]+cs[2];s.append(S(t-1.0,t+.9,None,-160,'Miss and you’re out. How many pitches can you last?',FULL,el=11,balls=True,hold=.9))
    return dict(men=[HM(A[0],skin=1),dict(a=A[1],no=12,skin=0)],things=[*H,at('lscreen',-.45,0,4.35,0),at('plate',-.62,0,.35)],set='field',floor='dirt',fps=60,shots=s)
@clip('h11','Call the Number: See the Ball Early')
def h11():
    z=5.4;b=STAND;ks=[K(0,b)];t=.5;ev=[]
    for k,shp_ in enumerate(('two','open','point')):
        r=t+1.05;up=dict(hR=(-.27,1.66,.24),oR=((.0,1,.12),(.0,-.12,1)),eR=(-.8,-.5,-.2));fs=dict(fL=(.06,0,.50),fR=(-.10,0,-.10),pR=24)
        ks+=[K(t,b,hL=(.08,1.05,.26),hR=(-.04,1.05,.26)),K(t+.45,b,yaw=-52,twist=-14,fL=(.03,.10,.24),pL=-4,hip=(-.03,.76,-.06),hL=('w',.12,1.18,.44),hR=('w',-.44,1.02,-.22),sR='fist',look=('w',0,1.3,6)),K(r-.08,b,yaw=-8,**fs,hip=(-.02,.73,.20),hL=(.22,1.0,.22),**{**up,'hR':(-.32,1.60,.10)},sR=shp_,look=('w',0,1.3,6)),K(r,b,yaw=0,**fs,hip=(-.02,.73,.22),hL=(.22,.98,.22),**up,sR=shp_,look=('w',0,1.3,6)),K(r+1.05,b,yaw=0,**fs,hip=(-.02,.73,.22),hL=(.22,.98,.22),**up,sR=shp_,look=('w',0,1.3,6)),K(r+1.65,b)];ev.append(r);t=r+2.0
    T=ks[-1][0]+.3;ks.append(K(T,ks[-1][1]));h=face(keys(*ks,seed=6),z,-.55);s0=sw(.1);a=pad(hold(s0,.5,.05),h.n);a=join(a,a,mix=.05);a=cut(a,0,h.T);bt=[]
    # batter: sits in his stance, sways a little, eyes on the hand
    q=BS(look=('w',-.75,1.65,z));kk=[K(0,q)]
    for i,r in enumerate(ev):kk+=[K(r-.55,q),K(r-.05,q,hip=(0,.68,-.05),yaw=-94,fL=(.02,.05,.30),pL=16),K(r+.6,q,hip=(0,.69,-.02))]
    kk.append(K(h.T,q));A=keys(*kk,bat='LR',off=FIST,seed=2);r0,r1,r2=ev;fh=[(-.95,1.05,z-.3),(-.2,1.85,z-.3)]
    return dict(men=[HM(A,skin=2),dict(a=h,no=12,skin=0)],things=[held_bat(A),at('plate',-.62,0,.35)],set='field',floor='dirt',shots=[S(r0-1.0,r0+.7,4.8,166,'Helper makes a throwing motion and holds up fingers where they would let go.',SLOW,el=8,fit=[(-.9,0,-.2),(.5,1.8,-.2),(-1.1,1.8,z),(0,.0,z)]),S(r1-.6,r1+.8,3.8,176,'Look at the release point, not the whole body.','Five!',el=3,fit=fh),S(r2-.5,r2+.8,3.6,-40,'Call the number as fast as you can.','One!',el=6,who=[0]),S(r0-.9,h.T-.2,None,-164,'15 reps.',FULL,el=9,fit=[(-.85,.05,-.2),(.45,1.75,-.2),(-1.0,1.7,z),(0,.0,z)],pad=.94)])
# ---------- catcher ----------
@clip('c4','Catcher: Pop-Ups With the Mask Off')
def c4():
    from d_catch import CR
    rel=.55;c=2.75;zp=.42;sq=P(CR,hL=(.10,.36,.40),oL=((-.15,.4,1),(-.4,-.4,.8)));up=P(STAND,sL='g_mid',hip=(0,.74,.0),fL=(.18,0,.06),fR=(-.18,0,-.06),pitch=2,bend=0,hL=(.30,.98,.24))
    grab=dict(hR=('c',-.10,.33,.27),oR=((.55,.75,-.25),(.65,-.2,-.7)),eR=(-1,.1,.1));ks=[K(0,sq),K(.85,sq,look=(0,.35,1)),K(1.22,up,**grab,sR='open',look=(0,.55,1)),K(1.34,up,**grab,sR='pinch',look=(0,.6,1)),K(1.62,up,hR=(-.24,1.66,.38),oR=((.4,.9,.0),(.8,-.3,-.5)),eR=(-1,-.1,.1),sR='pinch',look=(.05,1.0,.8)),K(2.02,P(up,.0,.12,hR=(-.62,1.22,.22),oR=((-.6,.6,.5),(.5,.3,-.8)),sR='pinch',look=(.05,1.0,.8))),K(2.16,P(up,.0,.16,hR=(-.70,1.12,.30),oR=((-.7,.2,.6),(.5,-.3,-.8)),sR='open',look=(.05,1.0,.8)))]
    ks+=[(c+(t-1.),d) for t,d in popkeys(1.,0,zp,0,2.1,lead=.34)[1:]];a=keys(*ks,off={'L':MPOCKET,'R':PALM['R']},tune=False);n=a.n;T=a.T;h=pad(lobber(rel,T,3.4,1.6),n);B=Thing('ball',n);B.held(0,rel,h,'R');B.held(c,T,a,'L',off=MPOCKET);B.fly(rel,c,rps=2);a=watch(a,B,.7);P_,M=a.fk();hd=BI('head');wr=BI('handR');K_=Thing('maskoff',n);K_.on[:]=1;K_.p[:]=P_[:,hd];K_.q[:]=R.from_matrix(M[:,hd]).as_quat()
    i=int(1.36*FPS);j=int(2.14*FPS);dR=M[i,wr].T@M[i,hd];dp=M[i,wr].T@(P_[i,hd]-P_[i,wr]);K_.p[i:]=P_[i:,wr]+np.einsum('nij,j->ni',M[i:,wr],dp);K_.q[i:]=R.from_matrix(np.einsum('nij,jk->nik',M[i:,wr],dR)).as_quat();v=np.array([-2.0,.1,.4]);p0=K_.p[j].copy();q0=R.from_quat(K_.q[j]);tf=(v[1]+np.sqrt(v[1]**2+19.62*max(p0[1]-.10,.01)))/9.81
    for k in range(j,n):
        t=(k-j)/FPS;u=min(t,tf);s=max(0,t-tf);p=p0+v*u;p[1]=max(.10,p0[1]+v[1]*u-4.905*u*u);p=p+np.array([v[0],0,v[2]])*.16*(1-np.exp(-s*5));K_.p[k]=p;K_.q[k]=(R.from_euler('z',(u*330+60*(1-np.exp(-s*5))),degrees=True)*q0).as_quat()
    return dict(men=[MAN(a,skin=1,hand='mitt',hat='none',gear=['chest','shins']),dict(a=h,no=12,skin=2)],things=[B,K_,at('plate',0,0,.75)],set='field',floor='dirt',shots=[S(.25,1.75,5.0,-38,'Ball’s up! Stand, grab your mask and find the ball first.',SLOW,el=5,who=[0],hold=.3),S(1.6,2.75,4.4,-22,'Now toss the mask away from where the ball is coming down.',SLOW,el=7,fit=[(-1.7,0,.3),(.5,2.2,.4),(.4,0,.6)]),S(2.3,c+.6,4.2,48,'Get under it. Two hands, above your eyes.',SLOW,el=4,who=[0],hold=.4,fit=[(-.45,0,.4),(.45,2.15,.4)]),S(.1,T-.2,None,-150,'6 reps.',FULL,el=11,fit=[(-1.6,0,.0),(.6,2.3,.4),(1.9,1.7,3.4)])])
if __name__=='__main__':
    import sys;build(sys.argv[1:])
