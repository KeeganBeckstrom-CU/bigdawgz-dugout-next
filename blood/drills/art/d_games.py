"""Partner drills and games that never had a video."""
from fam import *
from d_run import runpath
from d_hit import sw,drive,HM,barrel,BS
from d_team import pad,thrower,relay,play,OUTF,outup,CHS,turn_throw,ballpath
from d_team2 import seq,watch,popkeys,PCH,PDN
from d_out import lobber
from d_solo import stack
GR=dict(set='field',floor='grass')
@clip('o2','Call It: Fly Balls Between Two Players')
def o2():
    ca=1.0;R1=runpath([(-4.6,.6),(-3.0,.35),(-.45,.02)],[0,.75,2.0],still=P(READYG,0,0),end=P(READYG),v1=1.0,shape=('g_mid','relax'));A=seq(R1,popkeys(ca,-.2,.0,50,2.2),mix=.25);c=A.st[1]+ca
    R2=runpath([(4.6,.4),(3.3,.0),(2.1,-1.1),(1.0,-2.3),(.55,-2.9)],[0,.75,1.6,2.45,3.05],still=P(READYG,0,0),end=P(READYG,0,0,look=('w',-.2,1.2,0)),shape=('g_mid','relax'));T=max(A.T,3.9);A=pad(A,int(T*FPS)+1);n=A.n;Bm=pad(R2,n)
    z=9.5;t0=.35;h=pad(lobber(t0,T,z,0,no=12),n);B=Thing('ball',n);B.held(0,t0,h,'R');B.held(c,T,A,'L',off=POCKET);B.fly(t0,c,rps=4);A2=watch(A,B,.3,c+.35);B2=watch(Bm,B,.2,c+.2)
    return dict(men=[MAN(A2,skin=2),MAN(B2,no=22,skin=1),dict(a=h,no=12,skin=0)],things=[B],**GR,shots=[S(.6,1.75,4.8,30,'Coach throws it between you. Both players go hard for it.',SLOW,el=11,fit=[(-3.7,0,.4),(3.7,1.6,0),(-3.7,1.6,.4),(3.7,0,0)],pad=.95),S(1.3,c+.1,5.0,-26,'One calls it, loud and early: “Mine! Mine! Mine!”',SLOW,el=5,who=[0],hold=.5,at=(None,.98,None)),S(1.2,c+.6,3.6,28,'The other one gets behind to back it up.',SLOW,el=14,who=[0,1]),S(.95,c+.8,None,150,'10 each. Then switch sides.',FULL,el=11,fit=[(-3.3,0,.4),(3.3,1.6,0),(-3.3,1.6,.4),(3.3,0,0)],pad=.95)])
@clip('o5','Outfield Throws to the Cutoff')
def o5():
    c=1.7;rel=c+1.22;L=.30;ks=[K(0,P(READYG,0,-1.3)),K(.35,P(READYG,0,-1.3)),K(c-.14,OUTF,first='R'),K(c,OUTF),K(c+.12,OUTF,sL='g_mid',hR=(.20,.14,.44)),K(c+.34,outup())]
    st=[K(rel-.62,sideways(yaw=-60,hip=(.06,.80,.34),fR=(.02,.16,.40),pR=16,fL=(.10,.06,.34),pL=30,tL=-24),lift=1.2,first='R'),K(rel-.40,sideways(yaw=-88,fR=(.02,0,L+.34),tR=-88,fL=(.04,.10,L+.72),pL=-6,tL=-40,hip=(.03,.72,L+.46))),K(rel-.16,sideways(yaw=-58,fR=(.02,0,L+.34),pR=14,tR=-80,fL=(.02,0,L+1.0),tL=-6,hip=(.02,.70,L+.72))),K(rel,sideways(yaw=-4,pitch=6,fR=(.02,0,L+.38),pR=42,tR=-48,fL=(.02,0,L+1.0),tL=-2,hip=(.02,.71,L+.86),kR=(.3,0,1))),K(rel+.22,sideways(yaw=16,pitch=14,fR=(-.01,.10,L+.58),pR=52,tR=-18,fL=(.02,0,L+1.0),tL=-2,hip=(.03,.74,L+.98),kR=(.2,-.3,1))),K(rel+.65,sideways(yaw=0,pitch=6,bend=8,fR=(-.18,0,L+1.08),tR=-10,fL=(.04,0,L+1.0),tL=5,hip=(-.07,.76,L+1.06),hL=(.18,.95,.27),hR=(-.18,.92,.26),sR='relax'))]
    zc=9.;zb=15.6;d=play(ks,c,rel,None,('Field it out front, then come up moving toward the cutoff.','Crow hop, then throw hard and low, right through the cutoff’s head.','Cutoff: hands up, lined up with the base.'),floor='grass',z=zc,fl=.52,skin=0,st=st,az=(50,-66));n=d['men'][0]['a'].n;T=d['men'][0]['a'].T
    # the cutoff waves with both arms high until the throw comes; a teammate covers the base behind
    cut_=d['men'][1]['a'];up=P(STAND,sL='g_open',hL=(.34,1.72,.10),hR=(-.34,1.72,.10),oL=((.1,1,.0),(0,0,1)),oR=((-.1,1,.0),(0,0,1)),eL=(1,-.3,.1),eR=(-1,-.3,.1),sR='open',look=(0,0,1));m=pad(face(keys(K(0,up),K(.5,P(up,hL=(.42,1.66,.10),hR=(-.42,1.66,.10))),K(1.0,up),K(1.5,P(up,hL=(.42,1.66,.10),hR=(-.42,1.66,.10))),K(2.0,up),K(3,up),off=GO),zc),n)
    B=d['things'][0];r=c;ro=pad(face(feeder('roll',.72,T,seed=8),zc,2.4),n)
    # the ball now comes from a coach beside him
    g=B.p[int(c*FPS)].copy();R0=rolled(n,ro,.72,c,g);k=int(c*FPS);B.p[:k]=R0.p[:k];B.q[:k]=R0.q[:k];B.on[:k]=1;s=max(1.6,rel-.25);C=join(cut(m,0,s),cut(cut_,s-.2,cut_.T),mix=.2);C=pad(C,n);bm=pad(face(keys(K(0,P(READYG)),K(3,P(READYG)),off=GO,seed=8),zb),n)
    d['men']=[MAN(watch(d['men'][0]['a'],B,0,c+.2),skin=0),MAN(C,no=12,skin=2),MAN(bm,no=4,skin=1),dict(a=ro,no=22,skin=1)];d['things'].append(at('base',0,0,zb-.5));S3=d['shots'];S3[2].who=[0];S3[2].az=-34;S3[3]=S(rel-.9,min(T,rel+.9),3.6,176,'Cutoff: hands up, lined up with the base.','Line it up',el=15,fit=[(-.5,0,0),(.6,1.8,0),(-.5,1.9,zc),(.5,0,zb)]);return d
# ---------- games ----------
@clip('g4','Home Run Derby (Wiffle)')
def g4():
    fl=.62;a=sw(.75,height=.78);c=a.con;r=c-fl;z=6.4;a=join(a,hold(a,1.3),mix=.05);a.tip=sw(.75,height=.78).tip;a.con=c;n=a.n;T=a.T;p=pad(face(feeder('toss',r,T,seed=4),z,-.7),n);B=Thing('wiffle',n);B.held(0,r,p);B.fly(r,c,a.tip,rps=3);land=(2.2,.037,18.);tl=min(T-c-.05,1.75);B.fly(c,c+tl,land,rps=6,spin=(-1,0,0));B.roll(c+tl,T,(2.3,.037,19.),ease=2) if T>c+tl+.05 else None
    b=barrel(a,.62);q=held_bat(a);q.kind='wbat';line=[at("cone",x,0,14.2) for x in(-5,-2.5,0,2.5,5)];of=pad(keys(K(0,P(READYG)),K(c+.1,P(READYG)),K(c+.8,P(STAND,sL='relax',look=('w',2.2,3.5,9))),K(T,P(STAND,sL='relax',look=('w',2.2,2.5,9)))),n);of=watch(face(of,15.6,3.8),B,0,T)
    return dict(men=[HM(a,skin=0),dict(a=watch(p,B,c),no=12,skin=1),dict(a=of,no=22,skin=2)],things=[q,B,*line,at('plate',-.62,0,.35)],**GR,fps=60,shots=[S(c-.95,c-.22,4.0,-90,'Set a home run line with cones. 10 swings each.',SLOW,el=6,who=[0]),S(c-.4,c+.35,4.8,-62,'Load early, get your barrel under it a little, and swing hard.',SLOW,el=5,who=[0],trail=dict(p=b,t=(c-.24,c+.1),w=.05),fit=[(-1.5,0,-.7),(.9,2.2,.9),(-1.5,1.9,.9)]),S(c-.1,c+tl+.2,3.4,-168,'Over the line in the air is a homer.','Gone!',el=7,fit=[(-.7,.1,0),(-.7,1.9,0),(.8,1.9,0),(3.0,1.7,15.6),(-1,.0,14.2)]),S(c-1.1,c+tl,None,-176,'Most homers wins.',FULL,el=7,fit=[(-.7,.1,0),(-.7,1.9,0),(.8,1.9,0),(3.0,1.7,15.6),(-1,.0,14.2)])])
@clip('g5','Wall Strikeout (Pitch vs. Hit)')
def g5():
    rel=1.45;a=thrower(rel,3.4);n=a.n;T=a.T;z=9.6;xb=.62;c=rel+.58;B=Thing('tennis',n);B.held(0,rel-.012,a);hit=(.02,.78,z-.04);B.fly(rel-.012,c,hit,rps=12,spin=(-1,0,0));B.fly(c,c+.42,(.1,.037,z-1.9),rps=5);B.roll(c+.42,T,(.2,.037,z-4.2),ease=1.7)
    b=BS(look='ball');s=[K(0,b),K(rel-.35,b),K(rel+.10,b,hip=(0,.69,-.05),yaw=-94,fL=(.02,.07,.32),pL=14),K(rel+.34,b,hip=(0,.69,.02),fL=(.02,0,.40),pL=0),K(c+.1,b,hip=(0,.69,.02),fL=(.02,0,.40)),K(c+.9,b,hip=(0,.71,0),look=('w',0,1.2,3)),K(T,b,look=('w',0,1.2,3))]
    # the hitter stands at the wall facing the pitcher
    lk=B.p*[-1,1,-1]+[-.95 if 0 else .95*-1,0,z-.75];h=keys(*s,bat='LR',off=FIST,look=lk,seed=3).move(x=-.95,z=z-.75,deg=180);bt=held_bat(h)
    f=[(-1.3,0,z-1.2),(.5,1.8,z-1.2),(.5,0,z)];return dict(men=[MAN(a,skin=1,hand='none'),HM(h,no=12,skin=2)],things=[B,bt,at('wall',0,0,z,180),at('zone',0,.80,z-.03,180)],**GR,shots=[S(.2,rel+.45,5.0,-74,'Chalk a strike zone on a wall. Pitch a tennis ball.',SLOW,el=7,who=[0],trail=arc_(a,rel-.26,rel+.22)),S(rel+.05,c+.5,4.8,176,'Hits the box with no swing? That’s a strike.',SLOW,el=5,fit=f,hold=.5),S(.3,T-.3,None,-164,'3 outs per side. Swing at the good ones.',FULL,el=10,fit=[(-.5,0,0),(.6,1.8,0),(-1.3,0,z),(.6,1.8,z)])])
@clip('g6','Knockout Grounders (Last One In)')
def g6():
    c=1.55;rel=c+1.05;ks=[K(0,P(READYG,0,-.75)),K(.5,P(READYG,0,-.75)),K(c-.15,GDN,first='R'),K(c,GDN)];from d_field import fun;ks+=fun(c);d=play(ks,c,rel,(-.02,.42),('Everyone in a line. Coach rolls or hits a grounder.','Field it clean and throw it back. You stay in.','Bobble it and you’re out. Last one standing wins.'),z=7.2,skin=1,roll=.55,az=(40,-58));n=d['men'][0]['a'].n;T=d['men'][0]['a'].T
    for i,(x,no,sk) in enumerate(((1.7,22,0),(3.3,4,2),(-1.7,9,2))):
        w=P(READYG,hip=(0,.70,-.03),pitch=14,bend=12,hL=(.18,.72,.34),hR=(-.17,.72,.32),look='ball') if i!=1 else P(STAND,look='ball');a=keys(K(0,w),K(1.2,w,hip=(.03,w['hip'][1]-.01,w['hip'][2])),K(2.4,w,hip=(-.03,w['hip'][1],w['hip'][2])),K(max(3,T),w),off=GO,look=d['things'][0].p-[x,0,-1.0],seed=11+i).move(x=x,z=-1.0);d['men'].append(MAN(pad(a,n),no=no,skin=sk))
    q=d['shots'];F=[(-1.9,0,-1.2),(3.5,1.8,-1.2),(3.4,0,-.6)];q[0]=S(.1,c-.25,3.8,14,'Everyone in a line. Coach rolls or hits a grounder.',SLOW,el=10,fit=F);q.insert(1,S(c-.55,c+.25,3.6,42,'Field it clean…',SLOW,el=8,who=[0],hold=.4));q[2].say='…and throw it back. You stay in.';q[3]=S(.2,min(T,rel+.9),None,166,'Bobble it and you’re out. Last one standing wins.',FULL,el=12,fit=[*F,(0,1.8,7.2),(0,0,7.2)]);q[4]=S(.2,min(T,rel+.9),None,24,'Bobble it and you’re out. Last one standing wins.',FULL,el=12,fit=F);return d
@clip('g7','Glove Flip Circle (Spell OUT)')
def g7():
    Rr=1.55;N=4;ang=[0,90,180,270];order=[0,2,1,3,0];dt=1.12;fl=.44;t0=.75;ev=[]   # who has it, one after another
    rl=[t0+i*dt for i in range(len(order)-1)];ct=[0]+[r+fl for r in rl];T=ct[-1]+1.1;n=int(T*FPS)+1;pos=[np.array([Rr*np.sin(np.radians(a)),0,Rr*np.cos(np.radians(a))]) for a in ang];rest=P(READYG,hip=(0,.69,-.03),pitch=14,bend=10,hL=(.10,.92,.40),oL=((-.05,.35,1),(-.15,.85,-.1)),hR=(-.20,.80,.22),sR='relax',sL='g_open',look='ball');acts=[]
    def loc(i,p):return ry(-(ang[i]+180))@(np.array(p,float)-pos[i])
    for i in range(N):
        ks=[(0,dict(rest))];
        for j,w in enumerate(order):
            if w!=i:continue
            if j>0:cc=ct[j];s=loc(i,pos[order[j-1]]);dx=np.clip(s[0]*.07,-.12,.12);C=P(rest,hL=(.08+dx,1.02,.46),oL=((-.05,.7,.8),(-.1,.5,-.9) if 0 else (0,.75,.6)));ks+=[(cc-.32,dict(rest)),(cc,C),(cc+.10,P(C,hL=(.08+dx,.90,.38),sL='g_mid',oL=((-.05,.1,1),(0,1,.0))))]
            if j<len(order)-1:
                r=rl[j];s=loc(i,pos[order[j+1]]);u=s/np.linalg.norm(s);yaw=np.degrees(np.arctan2(u[0],u[2]))*.45;dn=P(rest,sL='g_mid',hL=(.10+u[0]*.05,.70,.30),oL=((0,-.05,1),(0,1,.05)),hip=(0,.665,-.03))|{'yaw':yaw};up=P(rest,sL='g_open',hL=(.08+u[0]*.30,.98,.40+.10*u[2]),oL=((u[0]*.6,.15,1),(0,1,-.1)),hip=(0,.71,.0))|{'yaw':yaw};fo=P(rest,sL='g_open',hL=(.08+u[0]*.34,1.18,.42+.06*u[2]),oL=((u[0]*.5,.75,.6),(0,.6,-.7)))|{'yaw':yaw}
                ks+=[(r-.24,dn),(r,up),(r+.14,fo),(r+.62,dict(rest))]
        ks.append((T,dict(rest)));ks.sort(key=lambda k:k[0]);kk=[]
        for t,d in ks:
            if kk and t-kk[-1][0]<.05:continue
            kk.append(K(t,d))
        acts.append(kk)
    mk=lambda lk:[keys(*k,off=GO,seed=3*i,look=(lk-pos[i])@ry(-(ang[i]+180)).T,tune=False).move(x=pos[i][0],z=pos[i][2],deg=ang[i]+180) for i,k in enumerate(acts)]
    A=mk(np.repeat([[0,1.,0]],n+2,0));B=Thing('ball',n)
    for j,w in enumerate(order):B.held(ct[j],rl[j] if j<len(rl) else T,A[w],'L',off=POCKET)
    for j,r in enumerate(rl):B.fly(r,ct[j+1],rps=1.5)
    A=mk(np.vstack([B.p,B.p[-1:],B.p[-1:]]))
    for j,w in enumerate(order):B.held(ct[j],rl[j] if j<len(rl) else T,A[w],'L',off=POCKET)
    for j,r in enumerate(rl):B.fly(r,ct[j+1],rps=1.5)
    F=[(-Rr-.3,0,0),(Rr+.3,0,0),(0,1.7,-Rr),(0,1.7,Rr),(0,0,Rr)];return dict(men=[MAN(a,no=(7,12,22,4)[i],skin=(1,2,0,1)[i]) for i,a in enumerate(A)],things=[B],**GR,shots=[S(.15,ct[1]+.2,4.8,38,'Stand in a circle. Flip it to anyone, using only your glove.',SLOW,el=17,fit=F),S(rl[1]-.35,ct[2]+.25,4.8,150,'Scoop it up with a stiff wrist. No throwing hand.',SLOW,el=9,fit=F,pad=.8),S(rl[2]-.35,ct[3]+.25,3.2,-62,'Bad flip or a drop is a letter.',SLOW,el=12,fit=F),S(.1,T-.1,None,12,'Spell O-U-T and you’re out.',FULL,el=22,fit=F)])
@clip('g10','Seated Quick-Toss Race')
def g10():
    z=1.85;sit=BOX(hip=(0,.115,0),pitch=-4,bend=12,fL=(.30,.0,.60),fR=(-.30,.0,.60),pL=0,pR=0,tL=14,tR=-14,kL=(.5,1,.3),kR=(-.5,1,.3),lift=0,hL=(.12,.58,.34),oL=((-.1,.7,.7),(-.15,-.4,1)),hR=(-.14,.56,.30),oR=((.2,.5,.9),(.5,.3,-.5)),eL=(.8,-.8,-.2),eR=(-.8,-.8,-.2),sL='g_open',sR='relax',look='ball');rl=[];ct=[];t=.6;fl=.30;tr=.42;m=9;who=[]
    for i in range(m):rl.append(t);ct.append(t+fl);who.append(i%2);t+=fl+tr
    T=t+.5;n=int(T*FPS)+1;kk=[]
    for p in(0,1):
        ks=[(0,P(sit,sR='ball' if p==0 else 'relax'))]
        for i in range(m):
            r,c=rl[i],ct[i]
            if who[i]==p:ks+=[(r-.13,P(sit,hR=(-.18,.46,.16),oR=((0,-.4,1),(0,.6,.9)),sR='ball',hL=(.16,.56,.32))),(r,P(sit,hR=(-.10,.62,.46),oR=((0,.2,1),(0,1,.1)),sR='ball')),(r+.09,P(sit,hR=(-.09,.76,.48),oR=((0,.7,.7),(0,.7,-.7)),sR='open'))]
            else:ks+=[(c-.12,P(sit,hR=(-.08,.58,.36),sR='open')),(c,P(sit,hL=(.05,.62,.42),hR=(-.07,.60,.36),sR='open')),(c+.10,P(sit,hL=(.05,.58,.34),hR=(-.01,.60,.35),oR=((.5,.3,.6),(.6,.1,-.7)),sR='ball',sL='g_mid')),(c+.20,P(sit,hL=(.10,.56,.33),hR=(-.10,.54,.28),sR='ball'))]
        ks.append((T,ks[-1][1]));ks.sort(key=lambda q:q[0]);o=[]
        for q in ks:
            if o and q[0]-o[-1][0]<.03:continue
            o.append(K(*q))
        kk.append(o)
    def mk(lk):return [keys(*kk[0],off=GO,look=lk,tune=False),keys(*kk[1],off=GO,look=lk*[-1,1,-1]+[0,0,z],seed=5,tune=False).move(z=z,deg=180)]
    def ball(A):
        B=Thing('tennis',n);pr=0
        for i in range(m):
            a,b=A[who[i]],A[1-who[i]];r,c=rl[i],ct[i]
            if i==0:B.held(0,r,a,'R')
            B.held(c,c+.06,b,'L',off=POCKET);nx=rl[i+1] if i+1<m else T;B.held(c+.14,nx,b,'R');B.swap(c+.05,c+.14,b,'L',b,'R');
        for i in range(m):B.fly(rl[i],ct[i],rps=1)
        return B
    B=ball(mk(np.repeat([[0,.6,z/2]],n+2,0)));A=mk(np.vstack([B.p,B.p[-1:],B.p[-1:]]));B=ball(A);F=[(-.45,0,-.3),(.45,0,z+.3),(-.2,.98,-.1),(.2,.98,z+.1)]
    return dict(men=[MAN(A[0],skin=0),MAN(A[1],no=12,skin=2)],things=[B],**GR,shots=[S(.2,ct[1]+.1,5.0,-84,'Sit facing each other, 6 feet apart. Soft ball, gloves on.',SLOW,el=9,fit=F,pad=.98),S(rl[2]-.15,rl[4]+.1,5.6,-52,'Glove, hand, toss. Get it out of your glove fast.',SLOW,el=12,fit=F,pad=.98),S(.3,T-.3,None,-118,'30 seconds. Count your catches.',FULL,el=10,fit=F,pad=1.12)])
if __name__=='__main__':
    import sys;build(sys.argv[1:])
