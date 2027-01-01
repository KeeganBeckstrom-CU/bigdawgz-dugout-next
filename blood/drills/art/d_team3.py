"""Infield drills and games: around the square, cone boxes, walls, pepper, pickle, bad hops."""
from fam import *
from d_run import runpath
from d_team import thrower,pad,play,turn_throw,ballpath
from d_team2 import seq,watch,ballup,rundown,still_ball,popkeys,PCH
from d_field import appr,fun,both,rally,footkeys,FH
@clip('f7','Throw Around the Square')
def f7():
    s=7.2;c=1.3;q=.80;fl=.46;per=q+fl;rel=c+q
    # facing the player on his right hand side; step and throw to +z
    k0=[K(0,P(READYG,0,0,-78,hip=(0,.70,-.03),pitch=12,bend=10,hL=(.14,1.08,.36),hR=(-.10,1.08,.34))),K(c-.5,P(READYG,0,0,-78,hip=(0,.70,-.03),pitch=12,bend=10,hL=(.14,1.08,.36),hR=(-.10,1.08,.34))),K(c-.04,P(CATCH,0,0,-78)),K(c,P(CATCH,0,0,-78)),K(c+.16,P(CATCH,0,0,-74,sL='g_mid',hL=(.10,1.05,.27),hR=(.0,1.05,.27),look=('w',0,1.2,12)))]+stepthrow(rel-.44,rel,.62,(-.02,-.24))
    a=throw(keys(*k0,off=GO,look=np.repeat([[-7.,1.4,0]],2,0)),rel,.5,.5,ramp=(.18,.3));b=keys(*k0,off=GO,look=np.repeat([[-7.,1.4,0]],2,0));m=int((c+.16)*FPS);a.shape[:m,3:]=b.shape[:m,3:];a=cut(a,0,rel+.42)
    go=runpath([(-.1,.55),(-.25,2.0),(-.45,s-1.6)],[0,.55,1.75],still=P(STAND,sL='g_mid',pitch=12,hip=(0,.72,0)),v0=1.2,shape=('g_mid','relax'));full=seq(a,go,mix=.16)
    # corners: source at -x, target +z
    T=c+3*per+1.0;n=int(T*FPS)+1;cor=[(0,0,0),(0,s,-90),(-s,s,180)];men=[];A=[]
    for i,(x,z,d) in enumerate(cor):
        w=hold(full,i*per,0) if i else None;u=join(w,full,mix=.02) if i else full;u=pad(u,n);u=cut(u,0,(n-1)/FPS);A.append(u.move(x=x,z=z,deg=d))
    st=thrower(c-fl,T,).move(x=-s,z=0,deg=90);A0=pad(st,n);lst=catcher_of(c+3*per,T,1.14,seed=8).move(x=-s+.0,z=0,deg=0);ex_=pad(lst,n).move(x=-.0,z=-.0)
    B=Thing('ball',n);ev=[('hold',A0,'R',0,c-fl)]
    for i in range(3):ti=c+i*per;ev+=[('hold',A[i],'L',ti,ti+.16),('hold',A[i],'R',ti+.16,ti+q-.012),('swap',ti+.12,ti+.30,A[i],'L',A[i],'R')]
    e=c+3*per;ev+=[('hold',ex_,'L',e,T)];ev+=[('fly',c-fl if i==0 else c+(i-1)*per+q-.012,c+i*per,dict(rps=14,spin=(-1,0,0))) for i in range(4)];ballpath(B,ev)
    bs=[at('base',x,0,z) for x,z in((.35,-.3),(.3,s+.35),(-s-.3,s+.3),(-s-.35,-.3))]
    A0b=A0.move(x=-.9,z=-.6)   # he throws from just beside the corner so the next man can cover it
    B.held(0,c-fl,A0b,'R');B.fly(c-fl,c,rps=14,spin=(-1,0,0));f=dict(follow=(0,0,.2),room=1.25)
    return dict(men=[MAN(A[0],skin=1),MAN(A[1],no=12,skin=0),MAN(A[2],no=4,skin=2),MAN(A0b,no=9,skin=0),MAN(ex_,no=23,skin=1)],things=[B]+bs,floor='dirt',shots=[S(c-.6,rel+.35,5.4,-72,'Catch it with your feet moving. Step and throw to the next corner.',SLOW,el=9,who=[0],trail=arc_(A[0],rel-.24,rel+.2)),S(rel+.1,rel+1.9,4.2,-60,'Follow your throw. Run to the next corner.',SLOW,el=12,**f),S(c-.7,T-.3,None,-160,'Around the square. Go the other way on the whistle.',FULL,el=15,pad=.95,fit=[(-s,0,0),(-s,1.7,s),(.4,1.7,s),(.3,0,0),(0,1.6,0)]),S(c-.7,c+1.9,None,28,'Around the square. Go the other way on the whistle.',FULL,el=17,pad=.86,fit=[(-s,0,0),(-s,1.7,s),(.4,1.7,s),(.3,0,0),(0,1.6,0)])])
@clip('v50','Cone Box: Field to Throw')
def v50():
    c=1.35;ks,T=footkeys(c,z0=-.55,rest=.7);k2=[K(T+.6,P(READYG,0,-.35)),K(T+.95,P(READYG,0,-.35))];ks=[(t,{**d,'look':(0,-.35,1) if d['look']=='ball' else d['look'],'sR':'relax' if d['sR']=='ball' else d['sR']}) for t,d in ks]+k2;a=keys(*ks,off=GO);co=[(.48,.28),(-.46,.28),(.52,1.12),(-.42,1.12)]
    return dict(men=[MAN(a,skin=1)],things=[at('cone',u,0,v) for u,v in co],floor='dirt',shots=[S(.3,c+.1,4.8,40,'Four cones in a box, a little wider than your shoulders. Field at the front edge.',SLOW,el=14,hold=.5),S(c+.05,T-.1,5.2,-56,'Bring it in, then right foot, left foot into the box: throwing position.',SLOW,el=12,hold=1.5),S(0,a.T,None,128,'Reset and go again.',FULL,el=20)])
@clip('v51','Cone Weave Shuffle')
def v51():
    # sideways, chest to +z, in and out of a line of cones
    cs=[0,1.0,2.0,3.0];ks=[];t=.4;b=lambda x,z,s,hz=.0:P(READYG,x,z,hip=(0,.57,-.05),fL=(.30 if s else .14,0,.02),fR=(-.30 if s else -.14,0,-.02),pitch=20,bend=16,hL=(.26,.66,.34),hR=(-.26,.66,.32),look=(.5,-.12,1))
    pt=[];xs=np.arange(-.75,3.9,.25)
    for i,x in enumerate(xs):pt.append((x,.42*np.cos((x+.5)*np.pi)))
    ks=[K(0,b(*pt[0],1)),K(t,b(*pt[0],1))]
    for i,(x,z) in enumerate(pt[1:]):t+=.155;ks.append(K(t,b(x,z,i%2),first='L' if not i%2 else 'R',lift=.7))
    t+=.3
    for i,(x,z) in enumerate(pt[::-1][1:]):t+=.155;ks.append(K(t,b(x,z,i%2,),first='R' if not i%2 else 'L',lift=.7,look=(-.5,-.12,1)))
    ks.append(K(t+.4,ks[-1][1]));a=keys(*ks,off=GO);T=a.T;return dict(men=[MAN(a,skin=2)],things=[at('cone',x,0,0) for x in cs],floor='dirt',shots=[S(.3,1.75,5.4,14,'Shuffle in and out. Stay low, feet never cross.',SLOW,el=16,follow=(.2,-.12,0),room=1.35),S(1.75,3.3,5,-28,'Head level, chest up, hands out front.',SLOW,el=12,follow=(.2,-.12,0),room=1.2),S(0,T-.2,None,18,'Now as fast as you can with good feet.',FULL,el=20,fit=[(-.9,0,-.6),(3.9,1.4,.6),(-.9,1.4,.6),(3.9,0,.6)])])
SHH=P(FOREH,hip=(.02,.52,.02),yaw=6,hL=(.16,.16,.50),hR=(-.02,.30,.44),fL=(.26,0,.42),fR=(-.28,0,-.12))
@clip('v53','Short Hop or High Hop Box')
def v53():
    R0=P(READYG);SH=P(SHH,0,.05);HH=P(READYG,0,-.62,-26,hip=(0,.66,-.02),pitch=14,bend=12,fL=(.14,0,.24),fR=(-.20,0,-.24),hL=(.10,.98,.44),oL=((-.05,1,.2),(0,0,1)),hR=(-.06,.92,.40),oR=((.2,1,.1),(.3,-.1,1)),sL='g_open',sR='open',look='ball');c1=1.5;c2=4.15
    ks=[K(0,R0),K(c1-.5,R0),K(c1-.05,SH,first='L'),K(c1,SH),K(c1+.12,SH,sL='g_mid'),K(c1+.55,P(UPB,0,.05,fL=SHH['fL'],fR=SHH['fR'])),K(c1+1.25,R0),K(c2-.75,R0),K(c2-.08,HH,first='R'),K(c2,HH),K(c2+.12,HH,sL='g_mid',hL=(.10,.95,.36)),K(c2+.6,P(UPB,0,-.62,-20,fL=(.14,0,.24),fR=(-.20,0,-.24))),K(c2+1.1,P(UPB,0,-.62,-20,fL=(.14,0,.24),fR=(-.20,0,-.24)))]
    q=np.repeat([[0,.3,3.]],2,0);a=keys(*ks,off=GO,look=q);n=a.n;T=a.T;z=4.6;r1,r2=c1-.62,c2-.80;h=join(cut(feeder('toss',r1,r1+1.0),0,r1+1.0),feeder('toss',1.0,T-r1),mix=.3);tt=r1+1.0-.3+1.0;r2=tt;h=pad(face(h,z),n);B=Thing('ball',n);l1=a.hand('L',POCKET)[int(c1*FPS)];l2=a.hand('L',POCKET)[int(c2*FPS)]
    B.held(0,r1,h,'R');b1=l1+[0,0,.26];b1[1]=.037;B.fly(r1,c1-.10,b1,rps=2);B.fly(c1-.10,c1,l1,rps=2);B.held(c1,c1+.9,a,'L',off=POCKET);D=Thing('ball',n);D.held(0,r2,h,'R');b2=l2+[0,0,1.05];b2[1]=.037;D.fly(r2,r2+(c2-r2)*.5,b2,rps=2);D.fly(r2+(c2-r2)*.5,c2,l2,rps=2);D.held(c2,T,a,'L',off=POCKET);D.off_(0,c1+1.0);B.off_(c1+1.0)
    lk=np.where((np.arange(n)/FPS<c1+.9)[:,None],B.p,D.p);a=watch(a,lk);return dict(men=[MAN(a,skin=0),dict(a=h,no=12,skin=1)],things=[B,D]+[at('cone',u,0,v) for u,v in((.75,.75),(-.75,.75),(.75,-.95),(-.75,-.95))],floor='dirt',shots=[S(c1-.65,c1+.3,5.2,52,'Short hop: step toward the cone with your left foot and pick it.','Short hop',el=9,who=[0],hold=.6),S(c2-.8,c2+.35,5.6,52,'High hop: drop step back to make room and catch it up high.','High hop',el=9,who=[0],hold=.6),S(.2,T-.2,None,140,'Read it, then move. Never get stuck in between.',FULL,el=16,balls=True)])
@clip('v39','Bad Hop Drill')
def v39():
    g1=P(GDN);g2=P(GDN,0,0,hip=(0,.56,-.10),pitch=30,bend=22,hL=(.06,.44,.42),hR=(-.05,.50,.42),oL=((0,.1,1),(0,.95,.3)),oR=((.2,.3,1),(.3,-.8,.1)));c1=1.55;c2=4.4;ks=[K(0,P(READYG,0,-.4)),K(c1-.8,P(READYG,0,-.4)),K(c1-.12,g1,first='R'),K(c1,g1),K(c1+.12,g1,sL='g_mid',hR=(.02,.13,.43)),K(c1+.5,P(UPB,fL=GDN['fL'],fR=GDN['fR'])),K(c1+1.3,P(READYG,0,-.4)),K(c2-.8,P(READYG,0,-.4)),K(c2-.22,P(GDN,hip=(0,.52,-.12)),first='R'),K(c2,g2),K(c2+.12,g2,sL='g_mid',hR=(.02,.48,.44)),K(c2+.55,P(UPB,fL=GDN['fL'],fR=GDN['fR'])),K(c2+1.1,P(UPB,fL=GDN['fL'],fR=GDN['fR']))]
    a=keys(*ks,off=GO,look=np.repeat([[0,.1,3.]],2,0));n=a.n;T=a.T;z=5.0;r1=c1-1.0;r2=c2-1.0;h1=feeder('roll',r1,r1+1.2);h=pad(face(join(h1,cut(feeder('roll',r2-(h1.T-.3),T-h1.T+.3),0,T-h1.T+.3),mix=.3),z),n);B=Thing('tennis',n);D=Thing('tennis',n);l1=a.hand('L',POCKET)[int(c1*FPS)];l2=a.hand('L',POCKET)[int(c2*FPS)];l1[1]=max(l1[1],.037);zp=1.25
    B.held(0,r1,h,'R');q=B.p[int(r1*FPS)];B.fly(r1,r1+.13,(q[0]*.8,.037,q[2]-.5),rps=2);B.roll(r1+.13,c1,l1,hop=.03);B.held(c1,c1+1.0,a,'L',off=POCKET);B.off_(c1+1.05);D.held(0,r2,h,'R');q=D.p[int(r2*FPS)];D.fly(r2,r2+.13,(q[0]*.8,.037,q[2]-.5),rps=2);tp=c2-.30;D.roll(r2+.13,tp,(l2[0]-.03,.045,zp),hop=.02);D.fly(tp,c2,l2,rps=5);D.held(c2,T,a,'L',off=POCKET);D.off_(0,c1+1.05)
    lk=np.where((np.arange(n)/FPS<c1+1.0)[:,None],B.p,D.p);a=watch(a,lk);pipe=at('pipe',-.6,.01,zp)
    return dict(men=[MAN(a,skin=2),dict(a=h,no=12,skin=0)],things=[B,D,pipe],floor='dirt',shots=[S(c1-.8,c1+.35,4.8,48,'Lay a pipe down and roll soft balls at it. Some come through clean.','True hop',el=9,fit=[(-.5,0,-.5),(.5,1.3,-.3),(.3,0,1.35)],hold=.4),S(c2-.8,c2+.35,5.6,48,'Some hit the pipe and pop up. Stay low and let your hands react.','Bad hop',el=9,fit=[(-.5,0,-.5),(.5,1.3,-.3),(.3,0,1.35)],hold=.5),S(.2,T-.2,None,146,'Attack every ball. Expect the bad hop.',FULL,el=14,balls=True)])
@clip('v43','Ball Handling Like a Basketball Player')
def v43():
    b=P(READYG,hip=(0,.60,-.08),pitch=24,bend=20,fL=(.30,0,.06),fR=(-.30,0,-.06),look=(0,-.25,1));L=lambda h,o=((0,-.3,1),(-1,.2,.1)):dict(hL=h,oL=o);R_=lambda h,o=((0,-.3,1),(1,.2,.1)):dict(hR=h,oR=o)
    # around the waist, then a figure 8 through the legs
    sq=[];t=.4;ks=[K(0,b,**L((.10,.72,.36)),**R_((-.06,.72,.38)),sR='ball',sL='g_open')];ks.append(K(t,b,**L((.10,.72,.36)),**R_((-.06,.72,.38)),sR='ball',sL='g_open'));ho='R';ev=[(0,'R')]
    st=P(STAND,hip=(0,.76,0),bend=8,pitch=6,fL=(.20,0,0),fR=(-.20,0,0),look=(0,-.2,1))
    wp=[(.36,dict(hR=(-.34,.86,.02),oR=((0,-.8,.3),(1,0,0)),hL=(.34,.84,.0),oL=((0,-.8,.2),(-1,0,0))),'R'),(.32,dict(hR=(-.05,.90,-.22),oR=((.9,-.2,-.3),(0,.2,1)),hL=(.10,.90,-.24),oL=((-.9,-.2,-.3),(0,.2,1))),'L'),(.32,dict(hL=(.35,.86,.02),oL=((0,-.8,.3),(-1,0,0)),hR=(-.30,.84,.12),oR=((0,-.6,.6),(1,0,0))),'L'),(.32,dict(hL=(.06,.88,.32),oL=((-.8,-.1,.4),(0,.2,-1)),hR=(-.05,.88,.33),oR=((.8,-.1,.4),(0,.2,-1))),'R')]
    for rep in range(2):
        for d,h,w in wp:
            t+=d;ks.append(K(t,st,**h,sR='ball' if w=='R' or ho=='R' else 'open',sL='g_open' if w=='R' else 'g_mid'))
            if w!=ho:ev.append((t,w));ho=w
    low=P(READYG,hip=(0,.54,-.20),pitch=34,bend=34,fL=(.38,0,.04),fR=(-.38,0,-.04),look=(0,-.45,.9),sL='g_open');t+=.45;f8=[(.40,dict(hR=(-.10,0.45,.26),oR=((.3,-.7,-.4),(.6,.2,.2)),hL=(.42,.38,-.02),oL=((-.4,-.8,.1),(-.8,.1,.1))),'R'),(.34,dict(hR=(.02,.33,.02),oR=((.4,-.5,-.8),(.9,.1,0)),hL=(.20,.33,-.10),oL=((-.7,-.6,.2),(-.6,.2,.6))),'L'),(.34,dict(hL=(.46,.38,.10),oL=((-.1,-.8,.4),(-1,0,0)),hR=(-.36,.44,.0),oR=((.3,-.8,.1),(1,.1,.1))),'L'),(.34,dict(hL=(.10,.36,.28),oL=((-.4,-.7,-.3),(-.6,.2,.0)),hR=(-.36,.38,-.04),oR=((.4,-.8,.1),(.8,.1,.1))),'L'),(.34,dict(hL=(-.02,.33,.04),oL=((-.4,-.5,-.8),(-.9,.1,0)),hR=(-.18,.33,-.10),oR=((.7,-.6,.2),(.6,.2,.6))),'R'),(.34,dict(hR=(-.46,.38,.10),oR=((.1,-.8,.4),(1,0,0)),hL=(.36,.44,.0),oL=((-.3,-.8,.1),(-1,.1,.1))),'R')]
    t0=t
    for rep in range(2):
        for d,h,w in f8:
            t+=d;ks.append(K(t,low,**h,sR='ball' if w=='R' or ho=='R' else 'open',sL='g_open' if w=='R' else 'g_mid'))
            if w!=ho:ev.append((t,w));ho=w
    ks.append(K(t+.5,b,**L((.10,.72,.36)),**R_((-.06,.72,.38)),sR='ball',sL='g_open'));a=keys(*ks,off=GO,tune=False);n=a.n;B=Thing('ball',n);T=a.T
    for i,(s,w) in enumerate(ev):e=ev[i+1][0] if i+1<len(ev) else T;B.held(s,e,a,w,off=POCKET if w=='L' else None)
    for s,w in ev[1:]:B.swap(s-.07,s+.07,a,'L' if w=='R' else 'R',a,w)
    return dict(men=[MAN(a,skin=1)],things=[B],floor=None,shots=[S(.3,1.9,5.6,24,'Move the ball from hand to glove, around your back.',SLOW,el=9),S(t0-.1,t0+2.1,6.0,10,'Now a figure 8 through your legs. Eyes up when you can.',SLOW,el=8),S(.2,T-.2,None,-20,'Make up your own moves. 2 minutes.',FULL,el=9)])
def wallrally(pl,rest,z=2.6,gap=1.0,hop='short',bare=True,tb=.62,rel0=.7,skin=1,throwpose=None,hold_=.75):
    """throws low at a wall, picks the hop. pl: poses for each catch"""
    tp=throwpose or P(STAND,hip=(0,.66,0),pitch=18,bend=14,fL=(.16,0,.18),fR=(-.18,0,-.12),yaw=-8);ks=[K(0,tp,hR=(-.20,.86,.20),sR='ball')];rel=rel0;ev=[]
    for p in pl:
        c=rel+tb;ks+=[K(rel-.26,tp,yaw=-34,hR=(-.40,.98,-.14),oR=((-.3,.5,-.8),(0,.8,-.3)),sR='ball'),K(rel,tp,yaw=6,hR=(-.18,.92,.46),oR=((0,-.1,1),(0,-.6,.6)),sR='ball'),K(rel+.12,tp,yaw=12,hR=(-.06,.66,.50),oR=((.1,-.5,1),(.2,-.9,-.2)),sR='open'),K(c-.06,p),K(c,p),K(c+.12,p,sR='ball' if bare else p['sR'],sL=p['sL'] if bare else 'g_mid'),K(c+hold_-.3,tp,hR=(-.18,.84,.22),hL=(.10,.84,.26),sR='ball')];ev.append((rel,c));rel=c+hold_
    ks.append(K(rel+.1,ks[-1][1]));off=None if bare else GO;a=keys(*ks,off=off,look=np.repeat([[0,.1,1.5]],2,0));n=a.n;B=Thing('tennis',n);pr=0;sd,pk=('R',FBALL['R']) if bare else ('L',POCKET);la=a.hand(sd,pk)
    for r,c in ev:
        B.held(pr,r,a,'R');l=la[int(c*FPS)].copy();q=B.p[int(r*FPS)];hit=np.array([(q[0]+l[0])/2,.42,z-.037]);b=l+np.array([0,0,.22]);b[1]=.037;T1=.20;T3=.09;B.fly(r,r+T1,hit,rps=6);B.fly(r+T1,c-T3,b,rps=4);B.fly(c-T3,c,l,rps=2)
        if bare:pr=c
        else:B.held(c,c+.3,a,'L',off=POCKET);B.held(c+.45,c+.46,a,'R');B.swap(c+.18,c+.45,a,'L',a,'R');pr=c+.45
    B.held(pr,a.T,a,'R');return watch(a,B),B,ev,z
BF=P(FOREH,sL='relax',hL=(.30,.40,.20),oL=None,yaw=-10,hip=(-.05,.50,-.02),fL=(.24,0,-.10),fR=(-.34,0,.24),pR=0,tR=-20,hR=(-.32,.15,.46),oR=((-.1,-.62,1),(.1,.85,.55)),sR='open',eR=(-1,-.2,-.4));BB=P(BF,hip=(.06,.50,.0),yaw=26,fR=(.12,0,.32),fL=(.30,0,-.18),hR=('w',.36,.15,.44),oR=(('w',.3,-.7,.75),('w',-.25,.55,.85)),eR=(-.9,.6,.2),pL=14)
@clip('v48','Wall Bounce Short Hops (Bare Hand)')
def v48():
    a,B,ev,z=wallrally([BF,BF,BB,BB],None);T=a.T;return dict(men=[dict(a=a,skin=0,hand='none')],things=[B,at('wall',0,0,z,180)],shots=[S(ev[0][0]-.3,ev[0][1]+.3,5.2,74,'No glove. Throw a tennis ball low on the wall and pick it right after it hits the ground.','Forehand',el=12,hold=.5),S(ev[2][0]-.2,ev[2][1]+.3,5.2,-78,'Now backhand. Reach across, fingers down.','Backhand',el=12,hold=.5),S(.2,T-.2,None,140,'Soft hands. Keep it going.',FULL,el=16,fit=[(-.6,0,-.6),(.6,1.5,-.6),(0,0,2.5)])])
@clip('f4','Grounders Off a Wall (Solo)')
def f4():
    c=1.62;r0=.55;st=P(STAND,hip=(0,.70,0),pitch=14,bend=10,yaw=-8,fL=(.16,0,.16),fR=(-.18,0,-.14));ks=[K(0,st,z=-.7,hR=(-.2,.9,.2),sR='ball') if 0 else K(0,P(st,0,-.7,hR=(-.2,.9,.2),sR='ball')),K(r0-.24,P(st,0,-.7,yaw=-34,hR=(-.40,1.02,-.14),oR=((-.3,.6,-.8),(0,.8,-.3)),sR='ball')),K(r0,P(st,0,-.7,yaw=6,hR=(-.18,.98,.46),oR=((0,-.1,1),(0,-.6,.6)),sR='ball')),K(r0+.12,P(st,0,-.7,yaw=12,hR=(-.05,.70,.48),oR=((.1,-.5,1),(.2,-.9,-.2)),sR='open')),K(c-.15,P(GDN),first='R'),K(c,P(GDN))]+fun(c);rel=c+1.38;ks+=stepthrow(rel-.62,rel,.62,(-.02,.42));z=4.6
    a0=keys(*ks,off=GO,look=np.repeat([[0,.2,3]],2,0));T=a0.T;n=a0.n;B=Thing('tennis',n);l=a0.hand('L',POCKET)[int(c*FPS)].copy();l[1]=max(.037,l[1]);B.held(0,r0,a0,'R');B.fly(r0,r0+.26,(0,.30,z-.037),rps=8);B.fly(r0+.26,r0+.50,(0,.037,z-1.2),rps=5);B.roll(r0+.50,c,l,hop=.07);a=throw(a0,rel,.5,.6,ramp=(.2,.3));k=int((c+.3)*FPS);a.shape[:k,3:]=a0.shape[:k,3:];B.held(c,c+.35,a,'L',off=POCKET);B.held(c+.35,rel-.012,a);B.swap(c+.16,c+.42,a,'L',a,'R');B.fly(rel-.012,rel+.22,(0,.5,z-.037),rps=12,spin=(-1,0,0));B.fly(rel+.22,rel+.5,(0,.037,z-1.4),rps=6);B.roll(rel+.5,T,(.1,.037,1.9),ease=1.4) if T>rel+.6 else None
    a=watch(a,B,0,rel-.7);return dict(men=[MAN(a,skin=1)],things=[B,at('wall',0,0,z,180)],shots=[S(.1,c+.1,5,158,'Throw it low off the wall, then come get it. Field it out front.',SLOW,el=12,fit=[(-.5,0,-1.1),(.5,1.6,-1.0),(0,0,2.4)],hold=.4),S(c,rel+.35,5.4,-62,'Right foot, left foot through the ball into your throwing position.',SLOW,el=9,trail=arc_(a,rel-.24,rel+.2)),S(0,T-.1,None,-142,'Throw it again. 3 minutes, rest, 3 times.',FULL,el=14,fit=[(-.5,0,-1.1),(.5,1.6,-1.0),(0,0,4.0),(0,1.4,4.0)]),S(0,rel+.4,None,56,'Throw it again. 3 minutes, rest, 3 times.',FULL,el=10)])
@clip('g1','Wall Ball 500')
def g1():
    f=P(CATCH,hL=(.12,1.34,.40),look='ball');h=P(GDN,.0,.0,hip=(0,.56,-.06),hL=(.06,.36,.46),hR=(-.05,.42,.42),pitch=30,bend=22);g=P(GDN);st=P(STAND,hip=(0,.74,0),yaw=-8,fL=(.16,0,.16),fR=(-.18,0,-.14));z=4.4;cs=[];ks=[K(0,st,hR=(-.2,.9,.2),sR='ball')];rel=.7;ev=[]
    for p,tb,kind in((f,.75,0),(h,.95,1),(g,1.15,2)):
        c=rel+tb;ks+=[K(rel-.30,st,yaw=-48,hR=(-.44,1.16,-.18),oR=((-.2,.9,-.3),(0,.3,-1)),sR='ball',hL=(.30,1.0,.30)),K(rel,st,yaw=6,pitch=6,hR=(-.20,1.42,.40),oR=((0,.6,.8),(0,-.6,.6)),sR='ball'),K(rel+.14,st,yaw=16,pitch=12,hR=(-.02,.96,.50),oR=((.1,-.5,1),(.2,-.9,-.2)),sR='open'),K(c-.1,p),K(c,p),K(c+.12,p,sL='g_mid'),K(c+.55,st,hL=(.08,.98,.30),hR=(-.04,1.0,.30),sL='g_mid',sR='ball')];ev.append((rel,c,kind));rel=c+1.05
    ks.append(K(rel-.2,ks[-1][1]));a=keys(*ks,off=GO,look=np.repeat([[0,1.,3]],2,0));n=a.n;B=Thing('tennis',n);pr=0;la=a.hand('L',POCKET)
    for r,c,kd in ev:
        B.held(pr,r,a,'R');l=la[int(c*FPS)].copy();l[1]=max(l[1],.037)
        if kd==0:B.fly(r,r+.25,(0,2.0,z-.037),rps=6);B.fly(r+.25,c,l,rps=6)
        elif kd==1:B.fly(r,r+.25,(0,1.5,z-.037),rps=6);B.fly(r+.25,c-.30,(l[0],.037,1.35),rps=5);B.fly(c-.30,c,l,rps=5)
        else:B.fly(r,r+.25,(0,.5,z-.037),rps=6);B.fly(r+.25,r+.48,(0,.037,z-1.1),rps=5);B.roll(r+.48,c,l,hop=.05)
        B.held(c,c+.35,a,'L',off=POCKET);B.held(c+.52,c+.53,a,'R');B.swap(c+.2,c+.52,a,'L',a,'R');pr=c+.52
    B.held(pr,a.T,a,'R');a=watch(a,B);F=[(-.6,0,-.6),(.6,1.9,-.6),(0,0,z-.2),(0,2.0,z-.2)];return dict(men=[MAN(a,skin=2)],things=[B,at('wall',0,0,z,180)],shots=[S(r-.35,c+.4,sec,az,w,tg,el=el,hold=.5,**kw) for (r,c,k),az,el,kw,w,tg,sec in zip(ev,(-166,48,-58),(9,9,11),(dict(fit=F),dict(fit='body',balls=False),dict(fit='body',balls=False)),('Throw it off the wall. Catch it in the air: 100 points.','One hop: 50 points.','A grounder: 25 points. Drop one and you lose 50.'),('In the air: 100','One hop: 50','Grounder: 25'),(4.2,4.2,4.4))]+[S(.3,ev[1][1]+.3,None,-36,'First to 500 wins.',FULL,el=8)])
@clip('f3','Cap-Brim Grounders: Glove Out Front')
def f3():
    c=1.9;ks=appr(c)+fun(c)+[K(c+1.4,P(UPB,hip=(0,.70,-.03),pitch=12,bend=12,hL=(.06,.92,.25),hR=(-.02,.95,.26),look=(0,-.1,1)))];a,p,B=onetoss(ks,c,.8,5.2)
    # the cap, turned over with the brim in his teeth
    M=a.fk()[1][:,5];C=Thing('capoff',a.n);C.path(a.point('head',(0,-.022,.108)),(R.from_matrix(M)*R.from_euler('x',14,degrees=True)).as_quat())
    d=both(a,p,B,c,('Flip your cap over and bite the brim so it sticks out. It blocks your view up close.','You can only see the ball if your glove is out front. Reach, and watch it all the way in.','10 reps.'),skin=2,things=[C]);d['men'][0]['hat']='none';return d
if __name__=='__main__':
    import sys;build(sys.argv[1:])
