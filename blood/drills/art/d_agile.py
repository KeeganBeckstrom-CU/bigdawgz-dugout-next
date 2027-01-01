"""Quick feet, jumps, wall work, juggling."""
from fam import *
from d_floor import sh,cyc,W_,FLAT,ho,PLK,_k
from d_band import UP,HANGR,HANGL,bshots,UPF
from d_team import pad
from d_team2 import watch
WZ=.62
PALMW=dict(oL=((-.08,1,.05),(0,-.05,1)),oR=((.08,1,.05),(0,-.05,1)),sL='open',sR='open')
@clip('v72','Wall Push-Ups')
def v72():
    u=BOX(hip=(0,.835,.05),pitch=19,bend=0,fL=(.10,0,-.24),fR=(-.10,0,-.24),pL=32,pR=32,tL=0,tR=0,hL=W_(.21,1.26,WZ-.006),hR=W_(-.21,1.26,WZ-.006),eL=(1,-.7,-.1),eR=(-1,-.7,-.1),look=(0,.0,1),**PALMW);d=P(u,hip=(0,.80,.18),pitch=26);a=_k(*cyc([d,d,u,u],[.85,.2,.75,.2],6,start=3.0,first=u),tune=False);return ex(a,sh((.3,3.0,90,6,'Hands on the wall, up on your toes. Body in a straight line.','Slow'),(3.0,7.0,130,9,'Lower your chest to the wall, then push back.','Slow'),(7.0,a.T,104,6,'Step back further to make it harder. 10 to 15 reps.','Full speed')),things=[at('homewall',0,0,WZ,180)],man=dict(skin=0))
@clip('v73','Wall Mountain Climbers')
def v73():
    b=BOX(hip=(0,.77,-.08),pitch=24,bend=2,fL=(.10,0,-.46),fR=(-.10,0,-.46),pL=30,pR=30,tL=0,tR=0,kL=(.1,.3,1),kR=(-.1,.3,1),hL=W_(.20,1.24,WZ-.006),hR=W_(-.20,1.24,WZ-.006),eL=(.8,-.8,0),eR=(-.8,-.8,0),look=(0,-.1,1),**PALMW);l=P(b,fL=(.10,.44,.02),pL=20,hip=(-.01,.78,-.06),bend=8);r=P(b,fR=(-.10,.44,.02),pR=20,hip=(.01,.78,-.06),bend=8);q=[]
    ks=[K(0,b),K(2.6,b)];t=2.6
    for i in range(6):t+=.55;ks.append(K(t,[l,r][i%2]));t+=.14;ks.append(K(t,[l,r][i%2]));
    for i in range(16):t+=.27;ks.append(K(t,[l,r][i%2]))
    ks.append(K(t+.4,b));a=_k(*ks,tune=False);return ex(a,sh((.3,2.6,90,6,'Hands on the wall and lean in.','Slow'),(2.6,6.8,124,8,'Drive one knee up, then the other.','Slow'),(6.8,a.T,97,6,'Now go fast. 20 seconds, rest, 3 rounds.','Full speed'),(6.8,a.T,140,10,'Now go fast. 20 seconds, rest, 3 rounds.','Full speed')),things=[at('homewall',0,0,WZ,180)],man=dict(skin=2))
@clip('x9a','Wall Sit','x9')
def x9a():
    c=dict(hL=('c',-.10,.14,.17),hR=('c',.10,.10,.20),oL=((-1,.3,-.1),(0,-.1,-1)),oR=((1,.3,-.1),(0,-.1,-1)),eL=(.6,-1,.3),eR=(-.6,-1,.3),sL='relax',sR='relax');s=BOX(hip=(0,.80,.02),bend=0,fL=(.14,0,.40),fR=(-.14,0,.40),tL=4,tR=-4,pitch=-10,hL=(.24,.80,.04),hR=(-.24,.80,.04),look=(0,0,1));d=BOX(hip=(0,.455,.045),pitch=0,bend=0,fL=(.14,0,.44),fR=(-.14,0,.44),tL=4,tR=-4,kL=(.05,1,.6),kR=(-.05,1,.6),look=(0,0,1),**c);a=_k(K(0,s),K(.7,s),K(2.3,d),K(11.4,d),tune=False);return ex(a,sh((.2,3.2,64,7,'Back flat on the wall. Slide down.','Slow'),(3.2,6.2,90,5,'Knees bent to 90 degrees, right over your feet.','Hold it'),(6.2,a.T,28,8,'Hold for 30 seconds. Don’t rest your hands on your legs.','Hold it')),things=[at('homewall',0,0,-.13,0)],man=dict(skin=1))
@clip('x9b','Front Plank','x9')
def x9b():
    e=P(PLK,hip=(0,.212,-.43),pitch=80,bend=0,fL=(.08,0,-1.315),fR=(-.08,0,-1.315),pL=62,pR=62,hL=W_(.13,.045,.30),hR=W_(-.13,.045,.30),oL=((-.05,0,1),(-1,-.1,0)),oR=((.05,0,1),(1,-.1,0)),eL=(.1,-1,-.3),eR=(-.1,-1,-.3),sL='fist',sR='fist',look=(0,-1,.4));k=P(e,hip=(0,.22,-.44),pitch=80,pL=80,pR=80,kL=(0,-1,.2),kR=(0,-1,.2));a=_k(K(0,k),K(.6,k),K(1.5,e),K(9,e),K(9.6,e),tune=False);return ex(a,sh((.2,3.6,64,8,'Up on your elbows and toes. Elbows under your shoulders.','Set up'),(3.6,6.6,90,5,'Straight line from your head to your heels.','Hold it'),(6.6,a.T,28,12,'Squeeze your belly and your glutes. Hold for 30 seconds.','Hold it')),things=[at('mat',0,0,-.45)],man=dict(skin=0))
@clip('x9c','Side Plank','x9')
def x9c():
    # facing +x, his right side down, head toward +z
    e=BOX(hip=(0,.30,-.41),yaw=90,pitch=0,roll=70,bend=0,fL=(.01,.085,-1.165),fR=(-.01,0,-1.126),tL=90,tR=90,nR=82,nL=-82,pL=0,pR=0,kL=(1,.0,.0),kR=(1,.0,.0),hR=W_(.25,.045,.05),oR=((0,1,0),(1,0,0)) if 0 else (('w',1,0,0),('w',0,-1,0)),eR=('w',-.2,-1,.2),hL=W_(.08,.43,-.39),oL=(('w',0,-.2,-1),('w',0,-1,.2)),eL=('w',.2,1,0),sL='relax',sR='relax',look=('w',4,.55,.4));k=P(e);k['hip']=(0,.145,-.40);k['roll']=50;k['hL']=W_(.03,.34,-.38);a=_k(K(0,k),K(2.1,k),K(3.3,e),K(10.5,e),K(11,e),tune=False);return ex(a,sh((.2,3.9,84,7,'Lie on your side, elbow under your shoulder. Lift your hips.','Set up'),(3.9,7.2,58,8,'One straight line. Don’t let your hips sag.','Hold it'),(7.2,a.T,104,14,'Hold for 15 seconds, then switch sides.','Hold it')),things=[at('mat',0,0,-.45)],man=dict(skin=2))
# ---------- quick feet ----------
FB=dict(hip=(0,.70,.02),pitch=14,bend=12,pL=16,pR=16,tL=0,tR=0,look=(0,-.55,1),sL='relax',sR='relax',eL=(.6,-.3,-1),eR=(-.6,-.3,-1))
def armsw(k):return dict(hL=(.21,1.00+.14*k,.18+.16*k),hR=(-.21,1.00-.14*k,.18-.16*k))
def steps(seq_,dur,start,x0,yaw=0,hipz=.0,wait=.6):
    """seq_: (foot, x, z). Each step takes dur seconds; the body stays over the feet"""
    L,R2=np.array(start[0],float),np.array(start[1],float);mk=lambda i:BOX(**{**FB,**armsw(0 if i is None else (1 if i%2 else -1)),'yaw':yaw,'hip':((L[0]+R2[0])/2,.70,(L[1]+R2[1])/2+hipz),'fL':(L[0],0,L[1]),'fR':(R2[0],0,R2[1]),'tL':yaw+4,'tR':yaw-4});ks=[K(0,mk(None)),K(wait,mk(None))];t=wait
    for i,(f,x,z) in enumerate(seq_):
        if f=='L':L[:]=(x,z)
        else:R2[:]=(x,z)
        t+=dur if np.isscalar(dur) else dur[i];ks.append(K(t,mk(0 if f=='L' else 1),lift=1.1))
    ks.append(K(t+.45,ks[-1][1]));return keys(*ks)
LZ=-1.45;BXS=[LZ+.42*(i+.5)-.07 for i in range(8)]
def ladder_clip(seq_,start,say,yaw=0,skin=0,slow=8,hipz=0,d0=.42,d1=.185,az=(52,112,24)):
    s=steps(seq_[:slow],d0,start,0,yaw,hipz);f=steps(seq_,d1,start,0,yaw,hipz);n=len(seq_)
    a0,a1,a2=az;return dict(men=[dict(a=f,skin=skin,hat='none')],set='room',things=[at('ladder',0,0,LZ)],shots=[S(.4,.6+slow*d1,5.0,a0,say[0],SLOW,el=13,follow=(0,-.14,0),room=.98),S(.3,f.T-.2,max(5.0,f.T-.5),a1,say[1],'Half speed' if f.T<3.6 else FULL,el=13,follow=(0,-.14,0),room=.98),S(.3,f.T-.2,None,a2,say[2],FULL,el=17,follow=(0,-.10,0),room=.98)]+([S(.3,f.T-.2,None,a1+40,say[2],FULL,el=13,follow=(0,-.14,0),room=.98)] if f.T<4.4 else []))
@clip('x10a','Tape Ladder: One Foot In Each','x10')
def x10a():q=[('L' if i%2 else 'R',.06 if i%2 else -.06,z) for i,z in enumerate(BXS)]+[('R',-.10,LZ+3.58),('L',.10,LZ+3.62)];return ladder_clip(q,((.10,LZ-.26),(-.10,LZ-.30)),('One foot in each box. Stay on the balls of your feet.','Light and quick. Pump your arms.','Don’t touch the tape. 3 trips.'),skin=1)
@clip('x10b','Tape Ladder: Two Feet In Each','x10')
def x10b():q=[y for z in BXS for y in(('R',-.10,z),('L',.10,z))]+[('R',-.10,LZ+3.58),('L',.10,LZ+3.58)];return ladder_clip(q,((.10,LZ-.30),(-.10,LZ-.30)),('Two feet in each box. Right, left, then on to the next one.','Light and quick. Pump your arms.','Don’t touch the tape. 3 trips.'),skin=2,d1=.15)
@clip('x10c','Tape Ladder: In-In-Out-Out','x10')
def x10c():
    # faces the side of the ladder and travels along it, to the right
    q=[];
    for z in BXS[::-1][:7]:q+=[('L',-.02,z+.09),('R',-.02,z-.09)] if 0 else [];
    o=[]
    for i,z in enumerate(BXS):o+=[('L',.02,z+.13-.07),('R',.02,z-.02),('L',-.44,z+.30),('R',-.44,z+.12)]
    q=o;return ladder_clip(q,((-.44,LZ-.12),(-.44,LZ-.32)),('Stand sideways. Step in with one foot, then the other.','Then out, out. Keep moving down the ladder.','In, in, out, out. 3 trips.'),yaw=90,skin=0,slow=8,d1=.145,az=(66,112,40))
@clip('x3','Side-to-Side Shuffle and React')
def x3():
    D=1.52;b=dict(hip=(0,.60,-.06),pitch=20,bend=16,look=(0,.0,1),eL=(1,-.2,-.5),eR=(-1,-.2,-.5),sL='relax',sR='relax',hL=(.26,.78,.32),hR=(-.26,.78,.32));xl,xr=.26,-.26;ks=[];t=.9
    mk=lambda **k:BOX(**{**b,'hip':((xl+xr)/2,.60,-.06),'fL':(xl,0,.02),'fR':(xr,0,-.02),'tL':10,'tR':-10,**k});ks=[K(0,mk()),K(t,mk())];ev=[]
    def go(s,n,touch=True):
        nonlocal xl,xr,t
        ev.append((t,s))
        for i in range(n):
            d=.46*s
            for f in(('L','R') if s>0 else ('R','L')):
                if f=='L':xl+=d
                else:xr+=d
                t+=.135;ks.append(K(t,mk(),lift=.45))
        if touch:
            cx=D*s;o='L' if s>0 else 'R';w=mk(hip=((xl+xr)/2+.14*s,.44,-.06),pitch=36,bend=28,look=(s*.9,-1,.5),**{('f'+o):((xl if s>0 else xr)+.22*s,0,.02),'h'+o:W_(cx-.02*s,.28,.30),'o'+o:((.3*s,-.9,.3),(.1*s,-.3,-1)),'h'+('R' if s>0 else 'L'):(-.30*s,.70,.05)});t+=.26;ks.append(K(t,w));t+=.10;ks.append(K(t,w));t+=.24;ks.append(K(t,mk()))
    go(1,2);go(-1,5);t+=.15;ks.append(K(t,mk()));go(1,5);go(-1,3,False);t+=.4;ks.append(K(t,mk()));a=keys(*ks)
    st=P(STAND,sL='relax',look=(0,.05,1));pk=[K(0,st)]
    for u,s in ev[:3]:o='L' if s<0 else 'R';pt=P(st,yaw=-14*s*-1 if 0 else 0,**{'h'+o:((.62 if o=='L' else -.62),1.30,.16),'o'+o:((1 if o=='L' else -1,.05,.2),(0,-.4,1)),'s'+o:'point','e'+o:(0,-1,0)});pk+=[K(max(pk[-1][0]+.05,u-.42),st),K(u-.12,pt),K(u+.35,pt),K(u+.75,st)]
    pk.append(K(max(a.T,pk[-1][0]+.05),st));h=face(keys(*pk),3.6);f=[(-1.9,0,.3),(1.9,0,.3),(0,1.75,0)]
    return dict(men=[dict(a=a,skin=1),dict(a=h,no=12,skin=0)],things=[at('cone',-D,0,.32),at('cone',D,0,.32)],shots=[S(.45,ev[1][0]-.05,5.6,-46,'Watch your partner. They point, you shuffle.',SLOW,el=8,who=[0],fit=[(-.9,0,0),(1.9,0,.3),(0,1.75,0)]),S(ev[1][0]-.1,ev[2][0]-.15,4.8,42,'Stay low, don’t cross your feet, and touch the cone.',SLOW,el=8,fit=f),S(.3,a.T-.1,None,172,'20 seconds on, 40 off. 4 rounds.',FULL,el=14,fit=[*f,(0,1.7,3.6)])])
@clip('x4','Long Jump and Stick It')
def x4():
    D=1.38;s=BOX(hip=(0,.80,0),fL=(.15,0,0),fR=(-.15,0,0),bend=3,look=(0,-.05,1),hL=(.24,.82,.10),hR=(-.24,.82,.10));up=P(s,hL=(.20,1.62,.34),hR=(-.20,1.62,.34),pL=22,pR=22,hip=(0,.82,.02),bend=-3);cr=P(s,hip=(0,.50,-.14),pitch=44,bend=22,hL=(.26,.62,-.24),hR=(-.26,.62,-.24),look=(0,-.05,1));ex_=P(s,hip=(0,.90,.40),pitch=24,bend=-2,pL=62,pR=62,hL=(.18,1.62,.42),hR=(-.18,1.62,.42));fl=P(s,hip=(0,1.02,.84),pitch=22,bend=14,fL=(.15,.42,.52),fR=(-.15,.42,.52),pL=34,pR=34,kL=(.1,.4,1),kR=(-.1,.4,1),hL=(.20,1.45,.46),hR=(-.20,1.45,.46));pre=P(s,hip=(0,.74,1.18),pitch=26,bend=18,fL=(.16,.13,D+.08),fR=(-.16,.13,D+.08),pL=-14,pR=-14,kL=(.1,.4,1),kR=(-.1,.4,1),hL=(.24,1.05,.46),hR=(-.24,1.05,.46));ld=P(s,hip=(0,.46,D-.14),pitch=34,bend=22,fL=(.17,0,D),fR=(-.17,0,D),hL=(.26,.78,.42),hR=(-.26,.78,.42),kL=(.3,.2,1),kR=(-.3,.2,1));st=P(ld,hip=(0,.54,D-.10),pitch=26,bend=18);en=P(s,hip=(0,.80,D),fL=(.17,0,D),fR=(-.17,0,D))
    A=[(0,s),(.5,s),(.95,up),(1.42,cr),(1.50,cr),(1.70,ex_),(1.92,fl),(2.10,pre),(2.17,P(ld,hip=(0,.58,D-.18))),(2.32,ld),(2.7,st),(4.2,st),(5.0,en)];a=keys(*[K(t,p,**({'first':'both','lift':0} if 1.6<t<2.2 else {})) for t,p in A]);f=[(0,0,-.3),(0,1.95,.1),(0,0,D+.35),(0,1.6,D)]
    return dict(men=[dict(a=a,skin=2,hat='none')],things=[at('tapeline',0,0,.17)],shots=[S(.4,1.55,4.2,90,'Feet shoulder width. Swing your arms and sit back.',SLOW,el=5,fit=f),S(1.5,2.2,4.4,84,'Jump as far as you can. Arms throw you forward.',SLOW,el=5,fit=f),S(2.15,4.1,3.6,48,'Stick the landing for 2 seconds. Knees bent, no extra steps.','Hold it',el=7,fit=[(-.4,0,D),(.4,1.5,D),(0,0,D+.4),(0,1.5,D-.4)]),S(.6,4.4,None,58,'6 jumps.',FULL,el=8,fit=f)])
# ---------- hands and eyes ----------
def cascade(n,tau,cyc_,start=1.0):
    """juggling: the hands take turns throwing. n balls, one throw every tau seconds"""
    dw=tau*.95;T=start+cyc_*tau+.8;out={'L':.23,'R':-.23};inn={'L':.09,'R':-.09};y=1.04;z=.36
    def hand(s,t):
        k=(t-start)/tau-(0 if s=='R' else 1);u=(k/2)%1;c=dw/(2*tau)   # 0: lets go inside, then out to catch, then scoops in
        if t<start-(0 if s=='R' else -tau)-dw+0:return (inn[s]*1.4,y-.02,z)
        if u<1-c:v=ss(u/(1-c));return (inn[s]+(out[s]-inn[s])*v,y+.03-.02*np.sin(np.pi*v),z)
        v=(u-1+c)/c;return (out[s]+(inn[s]-out[s])*ss(v),y+.03-.12*np.sin(np.pi*v),z)
    b=BOX(hip=(0,.79,0),bend=4,fL=(.15,0,.02),fR=(-.15,0,-.02),oL=((-.1,-.05,1),(0,1,.05)),oR=((.1,-.05,1),(0,1,.05)),eL=(.4,-1,-.4),eR=(-.4,-1,-.4),sL='open',sR='open',look=(0,.22,1));ts=np.arange(0,T,.05);ks=[K(t,b,hL=hand('L',t),hR=hand('R',t)) for t in ts];ks.append(K(T,ks[-1][1]));a=_k(*ks,tune=False)
    N=a.n;o=hoff('L',.0,.085,.062),hoff('R',.0,.085,.062);H={'L':o[0],'R':o[1]};B=[Thing('tennis',N) for _ in range(n)];slot=3 if n==3 else 3
    for i,q in enumerate(B):
        k=i;s='R' if k%2==0 else 'L';t=start+k*tau;q.held(0,min(T,t),a,s,off=H[s])
        while k<cyc_:
            nx=k+3;s2='L' if s=='R' else 'R';t2=start+nx*tau;c=t2-dw
            if nx>=cyc_:q.held(c,T,a,s2,off=H[s2]);q.fly(t,c,rps=.8);break
            q.held(c,t2,a,s2,off=H[s2]);q.fly(t,c,rps=.8);k,s,t=nx,s2,t2
    return watch(a,B[0]) if 0 else a,B
@clip('v70','Tennis Ball Juggling')
def v70():
    a,B=cascade(2,.33,13);b,C=cascade(3,.33,22);n1=a.n;A=join(a,b,mix=.05);n=A.n;k=n-b.n;th=[]
    for i in range(3):
        q=Thing('tennis',n)
        if i<2:q.p[:k]=B[i].p[:k];q.q[:k]=B[i].q[:k];q.on[:k]=1
        q.p[k:]=C[i].p;q.q[k:]=C[i].q;q.on[k:]=1;th.append(q)
    s=k/FPS;f=[(-.42,.62,.1),(.42,.62,.1),(-.3,1.98,.3),(.3,1.98,.3)];return dict(men=[dict(a=A,skin=1,hat='none')],set='room',things=th,shots=[S(.6,3.6,6.4,14,'Two balls first. Toss one, then toss the other when the first is at the top.',SLOW,el=5,fit=f),S(s+.7,s+4.0,5.6,-14,'Now three. Same height every time, right in front of your eyes.',SLOW,el=5,fit=f),S(s+.5,s+b.T-.2,None,24,'Count your catches. Try to get 10 in a row.',FULL,el=7,fit=[(-.4,0,0),(.4,0,0),(0,2.0,.3)])])
@clip('v71','Over-the-Shoulder Catches')
def v71():
    b=BOX(hip=(0,.79,0),bend=3,fL=(.15,0,.04),fR=(-.15,0,-.04),sL='relax',sR='ball',look=(0,.05,1),hL=(.20,.98,.24),hR=(-.18,.96,.26),oR=((0,0,1),(0,1,0)))
    def rep(t,s):
        o='L' if s=='R' else 'R';g=1 if s=='L' else -1;bk=dict([('h'+s,(g*.15,.92,-.25)),('o'+s,((-g*.5,-.5,-.5),(0,.35,-1) if 0 else (0,.6,-.8))),('e'+s,(g,.1,-.5)),('s'+s,'ball')]);up=dict([('h'+s,(g*.17,1.12,-.27)),('o'+s,((-g*.3,.5,-.7),(0,1,-.2))),('e'+s,(g,.1,-.5)),('s'+s,'open')]);ct=dict([('h'+s,(g*.12,1.12,.42)),('o'+s,((0,.2,1),(0,1,-.2))),('s'+s,'open'),('e'+s,(g*.4,-1,-.3))])
        rl=t+.62;c=rl+.78;oth={'h'+o:(-g*.22,.95,.22),'s'+o:'relax','o'+o:None};return [K(t+.42,b,**bk,**oth,bend=8,look=(0,.1,1)),K(rl,b,**up,**oth,bend=-1,look=(0,.5,1)),K(rl+.30,b,**{**ct,'h'+s:(g*.22,1.02,.22)},**oth,look='ball'),K(c,b,**ct,**oth,look='ball'),K(c+.10,b,**{**ct,'h'+s:(g*.12,1.06,.40),'s'+s:'ball'},**oth,look='ball')],rl,c
    ks=[K(0,b),K(.4,b)];t=.4;ev=[]
    for s in('R','R','L','L'):
        k,r,c=rep(t,s);
        if ev and ev[-1][2]!=s:ks.append(K(t+.02,b,hL=(.05,1.02,.34),hR=(-.05,1.02,.34),oL=((-.3,.2,1),(-.6,.8,0)),oR=((.3,.2,1),(.6,.8,0)),sL='open',sR='ball'));t+=.12;k,r,c=rep(t,s)
        ks+=k;ev.append((r,c,s));t=c+.35
    ks.append(K(t+.2,ks[-1][1]));a0=_k(*ks,look=np.repeat([[0,1.6,1.]],2,0),tune=False);B=Thing('tennis',a0.n);pt=0;pre='R'
    for i,(r,c,s) in enumerate(ev):
        if s!=pre:m=pt+.38;B.held(pt,m,a0,pre);B.swap(m,m+.2,a0,pre,a0,s,oa=FBALL[pre]);B.held(m+.2,r,a0,s)
        else:B.held(pt,r,a0,s)
        B.held(c,c+.1,a0,s);B.fly(r,c,rps=1.5);pt=c;pre=s
    B.held(pt,a0.T,a0,pre);a=_k(*ks,look=B.p.copy(),tune=False);f=[(-.45,.6,-.3),(.45,.6,-.3),(0,2.35,0),(0,.8,.5)];return dict(men=[dict(a=a,skin=0)],things=[B],shots=[S(.35,ev[0][1]+.25,6.2,-84,'Reach behind your back and toss it up over your shoulder.',SLOW,el=5,fit=f,hold=.3),S(ev[1][0]-.3,ev[1][1]+.25,5.0,-28,'Find it with your eyes and catch it out in front.',SLOW,el=5,fit=f,hold=.3),S(ev[2][0]-.5,a.T,None,24,'Do both sides. 10 each.',FULL,el=7,fit=f)])
@clip('x8','One-Bounce Wall Catches')
def x8():
    z=3.0;b=BOX(hip=(0,.70,0),pitch=12,bend=10,fL=(.20,0,.04),fR=(-.20,0,-.04),sL='relax',sR='ball',look='ball',hL=(.22,.90,.28),hR=(-.20,.92,.30));ks=[K(0,b)];t=.7;ev=[]
    for s in('R','R','L','L','R','L'):
        o='L' if s=='R' else 'R';g=1 if s=='L' else -1;q=lambda h,f,p,sh:P(b,**{'h'+s:h,'o'+s:(f,p),'s'+s:sh,'s'+o:'relax'});r=t;c=r+.92
        ks+=[K(r-.24,q((g*.28,.80,-.05),(0,-.8,.3),(0,.3,1),'ball')),K(r,q((g*.16,1.0,.46),(0,.2,1),(0,.6,.6),'ball')),K(r+.12,q((g*.14,1.18,.46),(0,.7,.8),(0,.5,-.7),'open')),K(c-.28,q((g*.15,.80,.40),(0,.2,1),(0,1,.1),'open')),K(c,q((g*.15,.84,.44),(0,.2,1),(0,1,.1),'open')),K(c+.10,q((g*.15,.80,.38),(0,.2,1),(0,1,.1),'ball'))];ev.append((r,c,s));t=c+.62
    ks.append(K(t-.2,ks[-1][1]));a0=keys(*ks,look=np.repeat([[0,1.,2.]],2,0));B=Thing('tennis',a0.n);pt=0;pre='R'
    for r,c,s in ev:
        if s!=pre:B.held(pt,pt+.12,a0,pre);B.held(r-.26,r,a0,s);B.swap(pt+.12,r-.26,a0,pre,a0,s,oa=FBALL[pre])
        else:B.held(pt,r,a0,s)
        l=a0.hand(s,FBALL[s])[int(c*FPS)].copy();q0=B.p[int(r*FPS)];B.p[int(round(c*FPS))]=l;h=np.array([q0[0]*.8+l[0]*.2,1.12,z-.037]);g=np.array([l[0]*.95,.037,1.12]);B.fly(r,r+.27,h,rps=4);B.fly(r+.27,c-.26,g,rps=4);B.fly(c-.26,c,l,rps=4);B.held(c,c+.05,a0,s);pt=c;pre=s
    B.held(pt,a0.T,a0,pre);a=keys(*ks,look=B.p.copy());f=[(-.5,0,-.3),(.5,1.75,-.3),(0,0,z),(0,1.5,z)];return dict(men=[dict(a=a,skin=1)],things=[B,at('wall',0,0,z,180)],shots=[S(.35,ev[0][1]+.25,5.8,118,'Toss the ball off a wall and let it bounce once.',SLOW,el=8,fit=f,hold=.3),S(ev[2][0]-.15,ev[2][1]+.25,5.2,68,'Catch it with your bare hand, out in front.',SLOW,el=7,fit=[(-.5,0,0),(.5,1.8,0),(.2,0,1.1)],hold=.3),S(ev[2][1],a.T,None,142,'20 catches each hand.',FULL,el=12,fit=f)])
@clip('t1','Four-Seam Grip Check')
def t1():
    b=BOX(hip=(0,.79,0),bend=3,fL=(.15,0,.02),fR=(-.15,0,-.02),hL=(.20,.96,.22),sL='relax',look=(0,.25,1),eR=(-.5,-1,-.4));ct=dict(hR=(-.10,1.10,.36),oR=((0,.1,1),(0,1,-.1)));dg=dict(hR=(-.10,1.05,.35),oR=((0,.1,1),(0,1,-.1)));tu=dict(hR=(-.10,1.20,.36),oR=((0,.2,1),(0,1,-.1)));sh_=dict(hR=(-.07,1.30,.40),oR=((.25,.80,.50),(.10,.50,-.85)),look=(-.15,-.12,1));sw=dict(hR=(-.07,1.30,.40),oR=((.10,1,-.05),(-.75,.05,-.6)),look=(-.15,-.12,1))
    ks=[K(0,b,**ct,sR='ball'),K(.5,b,**ct,sR='ball')];t=.5;ev=[]
    for i in range(3):
        ks+=[K(t+.25,b,**dg,sR='ball'),K(t+.42,b,**tu,sR='open'),K(t+1.02,b,**ct,sR='open'),K(t+1.10,b,**dg,sR='ball'),K(t+1.5,b,**ct,sR='ball'),K(t+1.95,b,**sh_,sR='ball'),K(t+2.5,b,**sh_,sR='ball'),K(t+2.9,b,**sw,sR='ball'),K(t+3.3,b,**sw,sR='ball'),K(t+3.8,b,**ct,sR='ball')];ev.append((t+.42,t+1.02));t+=3.8
    a=_k(*ks,tune=False);B=Thing('ball',a.n);p=0
    for r,c in ev:B.held(p,r,a);p=c
    B.held(p,a.T,a)
    for r,c in ev:B.fly(r,c,rps=2.3)
    r,c=ev[0];f=[(-.35,.9,.1),(.3,.9,.1),(-.2,1.85,.2),(.2,1.85,.2)];cl=[(-.20,1.20,.36),(.06,1.46,.40)];return dict(men=[dict(a=a,skin=0)],things=[B],shots=[S(.4,c+.4,5.0,-14,'Toss the ball up and catch it. Don’t look at it.',SLOW,el=5,fit=f),S(c+.75,c+1.45,4.2,8,'Feel for the horseshoe. Two fingers across the seams, thumb underneath.',SLOW,el=7,fit=[(-.17,1.23,.38),(.05,1.43,.42)],dist=.62,hold=.4),S(c+1.5,c+2.25,4.0,-10,'Now check it. Hold it like an egg.',SLOW,el=6,fit=cl,hold=.4),S(ev[1][0]-.4,ev[1][0]+2.9,None,-20,'20 tosses.',FULL,el=6,fit=f)])
if __name__=='__main__':
    import sys;build(sys.argv[1:])
