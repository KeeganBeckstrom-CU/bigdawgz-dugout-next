"""Drills that never had a video: leads and baserunning, first steps."""
from fam import *
from d_run import runpath,HEL,cyc as _cyc
from d_team import pad
from d_team2 import seq,watch,popkeys
from d_catch import blockrep,CM
# ---------- leads. First base at 0,0, second toward -x, the pitcher toward +z ----------
LDS=BOX(hip=(0,.63,-.06),pitch=27,bend=15,fL=(.34,0,0),fR=(-.34,0,-.03),tL=4,tR=-16,pL=7,pR=7,hL=(.19,.55,.37),hR=(-.19,.55,.37),oL=((-.1,-.8,.6),(-1,0,.2)),oR=((.1,-.8,.6),(1,0,.2)),eL=(.8,-.5,-.6),eR=(-.8,-.5,-.6),sL='relax',sR='relax',look=('w',-4,1.2,9))
def lead(l,r,z=0,**k):return {**LDS,'fL':(l,0,z),'fR':(r,0,z-.03),'hip':((l+r)/2,.63,z-.06),**k}
ONB=BOX(hip=(-.16,.79,-.02),pitch=4,bend=4,fL=(-.02,0,.0),fR=(-.32,0,-.02),tL=2,tR=-8,sL='relax',sR='relax',hL=(.20,.84,.12),hR=(-.20,.84,.12),look=('w',-4,1.2,9))
def takelead(t=.7):
    """left, right, shuffle, shuffle"""
    a=dict(first='R');return [K(0,ONB),K(t,ONB),
     K(t+.42,lead(-.80,-.36,.05,yaw=-46,tL=-50,tR=-44,hip=(-.62,.70,.0),pitch=16,pR=26)),
     K(t+.84,lead(-.80,-1.30,0,yaw=-12,tL=-10,hip=(-1.06,.66,-.03),pitch=22)),
     K(t+1.04,lead(-.84,-1.42,0)),K(t+1.30,lead(-.84,-1.86,0,hip=(-1.42,.62,-.05)),),K(t+1.56,lead(-1.26,-1.88,0)),
     K(t+1.92,lead(-1.26,-2.32,0,hip=(-1.86,.62,-.05))),K(t+2.18,lead(-1.68,-2.34,0))]
E1=lead(-1.68,-2.34,0)
def back_(t,fr=E1):
    """crosses over and steps back to the back corner, from a lead at t"""
    return [K(t,fr,hip=(fr['hip'][0]-.01,.61,-.06)),
     K(t+.12,lead(-1.68,max(fr['fR'][0],-2.34),0,yaw=34,tL=30,hip=(-1.90 if fr['fR'][0]>-2.4 else -1.98,.60,-.05),pitch=30,look=('w',1,.4,0))),
     K(t+.42,lead(-1.68,-1.10,0,yaw=74,tL=64,tR=80,pL=34,hip=(-1.42,.70,-.03),pitch=26,hL=(.24,.80,-.12),hR=(-.20,.98,.30),look=('w',1,.3,0))),
     K(t+.70,lead(-.50,-1.10,-.06,yaw=88,tL=88,tR=80,pR=36,hip=(-.82,.71,-.05),pitch=20,hL=(.20,.98,.30),hR=(-.24,.80,-.12),look=('w',1,.2,0))),
     K(t+.98,lead(-.50,.13,-.09,fR=(.13,.075,-.17),yaw=116,tL=96,tR=128,pL=26,hip=(-.20,.725,-.15),pitch=14,hL=(.26,.86,.16),hR=(-.26,.86,.1),look=('w',2,.8,-2))),
     K(t+1.45,lead(-.30,.13,-.46,fR=(.13,.075,-.17),yaw=128,tL=128,tR=128,hip=(-.06,.75,-.30),pitch=6,bend=5,pL=0,pR=0,hL=(.2,.86,.16),hR=(-.2,.86,.16),look=('w',-3,1.1,6)))]
def diveback(t):
    """stays low, pushes off and lays out: right hand to the back corner, face turned away from the throw"""
    Z=-.33;flat=dict(yaw=90,kL=(0,-1,.1),kR=(0,-1,.1),eL=(1,.3,-.5),eR=(-1,.3,-.5),sL='open',sR='open',lift=1.0)
    hand=lambda x,y,z,xl,yl,zl:dict(hR=('w',x,y,z),oR=(('w',1,.05,0),('w',0,-1,.05)),hL=('w',xl,yl,zl),oL=(('w',1,.05,.05),('w',0,-1,.05)))
    b=lambda **k:BOX(**{**flat,**k})
    return [K(t,E1),
     K(t+.16,lead(-1.68,-2.34,0,yaw=46,tL=46,tR=10,hip=(-1.80,.52,-.10),pitch=46,bend=18,pR=20,hL=(.26,.62,.30),hR=(-.20,.62,.34),look=('w',1.2,.1,-.2))),
     K(t+.36,b(hip=(-1.29,.47,-.21),pitch=66,bend=6,fL=(-1.68,0,-.10),fR=(-2.20,.10,-.02),tL=80,tR=90,pL=52,pR=60,kL=None,kR=None,look=('w',1.5,.1,-.3),**hand(-.42,.52,-.06,-.55,.46,-.38))),
     K(t+.52,b(hip=(-1.04,.27,Z),pitch=82,bend=-4,fL=(-1.96,.17,Z-.10),fR=(-2.04,.14,Z+.11),tL=90,tR=90,pL=84,pR=84,look=('w',1.2,.2,-1.0),**hand(-.10,.25,-.14,-.34,.24,-.50))),
     K(t+.68,b(hip=(-.88,.135,Z),pitch=88,bend=-7,fL=(-1.90,.05,Z-.10),fR=(-1.90,.05,Z+.11),tL=90,tR=90,pL=88,pR=88,look=('w',.2,.3,-1.6),**hand(.06,.115,-.14,-.10,.05,-.52))),
     K(t+.84,b(hip=(-.775,.118,Z),pitch=88,bend=-7,fL=(-1.795,.0,Z-.10),fR=(-1.795,.0,Z+.11),tL=90,tR=90,pL=88,pR=88,look=('w',.1,.35,-1.8),**hand(.10,.112,-.14,-.04,.035,-.52))),
     K(t+2.3,b(hip=(-.775,.118,Z),pitch=88,bend=-7,fL=(-1.795,.0,Z-.10),fR=(-1.795,.0,Z+.11),tL=90,tR=90,pL=88,pR=88,look=('w',.1,.35,-1.8),**hand(.10,.112,-.14,-.04,.035,-.52)))]
@clip('r3','Take a Lead and Get Back')
def r3():
    from d_solo import stack
    t=3.75;ks=takelead()+[K(3.0,E1)]+back_(t);ks.append(K(t+2.0,ks[-1][1]));a=keys(*ks);d=.9;b=keys(K(0,E1),*diveback(d),tune=False);A,_,st=stack([([a],[]),([b],[])]);s=st[1]
    fit=[(.2,0,-.3),(-2.5,0,0),(-2.5,1.3,0),(.2,1.3,0)];fd=[(.35,0,-.3),(-2.4,0,0),(-2.3,1.2,0),(.35,.6,0)]
    return dict(men=[dict(a=A[0],skin=1,**HEL)],things=[at('base',.24,0,0)],set='field',floor='dirt',chalk=[[.44,-1,.44,14]],shots=[S(.5,3.2,6.2,14,'Lead off: left, right, shuffle, shuffle. Eyes on the pitcher.',FULL,el=9,fit=fit,pad=.9),S(3.3,t+1.4,6.0,-26,'“Back!” Cross over, two quick steps, foot on the back corner.',SLOW,el=14,fit=fit,pad=.9),S(s+.3,s+d+1.5,5,-16,'If it’s close, dive: stay low, right hand to the back corner, face away from the throw.',SLOW,el=12,fit=fd,pad=.95),S(s+.4,s+d+1.5,None,146,'8 reps.',FULL,el=15,fit=fd,pad=.95)])
def go2(t0,x0,x1=-10.5,T=2.6,v=.95):
    """from a lead, off to second"""
    return runpath([(x0,-.05),(x0-1.6,-.05),(x1,0)],[0,.62,T],still=P(LDS,yaw=90,hip=(0,.63,0)),end=P(STAND,sL='relax'),v1=5.2,shape=('relax','relax'))
@clip('r4','Run on a Ball in the Dirt')
def r4():
    x0=-1.7;c=1.75;sh=[K(0,lead(-1.0,-1.66)),K(.75,lead(-1.0,-1.66)),K(1.08,lead(-1.0,-2.14,hip=(-1.62,.62,-.05))),K(1.32,lead(-1.46,-2.16)),K(1.66,lead(-1.46,-2.56,hip=(-2.06,.62,-.05))),K(1.90,lead(-1.92,-2.58,hip=(-2.26,.61,-.05))),K(2.24,lead(-1.92,-2.58,hip=(-2.30,.62,-.05)))]
    a=seq(sh,go2(0,-2.25),mix=.36);w=np.array([[2.6,.35,8.4]]);n=a.n;A,H,B=blockrep(c=c,rel=1.05,T=max(a.T,3.),z=7,out=(1.5,1.9));th=135;zc=9.6;xc=3.2
    mv=lambda X_:X_.move(x=xc,z=zc,deg=th+55)
    A=mv(A);H=mv(H);ro=R.from_euler('y',th+55,degrees=True);B.p=ro.apply(B.p)+[xc,0,zc];B.q=(ro*R.from_quat(B.q)).as_quat();A=pad(A,n);H=pad(H,n)
    if B.n<n:
        D=Thing('ball',n);k=B.n;D.p[:k]=B.p;D.q[:k]=B.q;D.on[:k]=B.on;D.p[k:]=B.p[-1];D.on[k:]=1;B=D
    a=watch(a,B,0,2.35,ramp=.25);TT=a.T
    # the second one: caught clean, so back he goes
    from d_solo import stack;from d_catch import recv,catchk,CR,LOWK,LOWS
    c2=1.75;A2,H2,B2=recv(catchk(c2,CR,LOWK,LOWS,3.9),c2,rel=1.05,z=7);r=sh[:-1]+[K(2.0,lead(-1.68,-2.50,0,hip=(-2.12,.60,-.05)))]+back_(2.12,lead(-1.68,-2.50,0,hip=(-2.12,.60,-.05)));r.append(K(3.9,r[-1][1]));r=keys(*r);A2=mv(A2);H2=mv(H2);B2.p=ro.apply(B2.p)+[xc,0,zc];B2.q=(ro*R.from_quat(B2.q)).as_quat();r=watch(r,B2,0,1.95,ramp=.25)
    (a,A,H),(B,),st=stack([([a,A,H],[B]),([r,A2,H2],[B2])]);s=st[1]
    return dict(men=[dict(a=a,skin=2,**HEL),CM(A,skin=0),dict(a=H,no=12,skin=1)],things=[at('base',.24,0,0),B],set='field',floor='dirt',chalk=[[.44,-1,.44,12]],shots=[S(.5,1.9,4.8,24,'Shuffle, shuffle as the ball goes home. Watch it all the way.',FULL,el=8,who=[0]),S(1.05,2.35,4.6,-140,'It’s going to bounce. Read it early.',SLOW,el=16,who=[0,1],balls=True),S(1.8,3.2,4.6,-30,'Go on the bounce. Cross over and sprint.',SLOW,el=8,who=[0],follow=(-.4,0,0),room=1.2),S(s+1.2,s+3.5,5.4,-26,'Caught clean? Cross over and hustle back.',SLOW,el=14,fit=[(.2,0,-.3),(-2.6,0,0),(-2.6,1.4,0),(.2,1.4,0)])])
@clip('r5','Tag Up and Score on a Fly Ball')
def r5():
    # third at 0,0; home toward +z; left field behind and to his left
    c=1.7;go=c+.06;ts=BOX(hip=(0,.66,.02),pitch=20,bend=10,fL=(.12,0,.34),fR=(-.10,.045,-.18),pR=34,tR=-10,hL=(.20,.62,.10),hR=(-.18,.92,.28),eL=(.6,-.3,-1),eR=(-.6,-.6,-.6),sL='relax',sR='relax',look=('w',5,3.5,-10))
    st=keys(K(0,ts),K(.5,ts,hip=(0,.655,.03)),K(go,ts,hip=(0,.645,.07),pitch=24));rn=runpath([(0,.05),(0,1.6),(0,9.5)],[0,.62,2.35],still=ts,end=P(STAND,sL='relax'),v1=5.4,shape=('relax','relax'));a=join(st,rn,mix=.10);n=a.n;fx,fz=5.0,-8.5
    f=pad(keys(*popkeys(c,0,0,0,2.6),off=GO).move(x=fx,z=fz,deg=-30),n);B=Thing('ball',n);g=f.hand('L',POCKET)[int(c*FPS)];p0=(3,6,4.);B.at(p0,t1=.1);B.fly(.1,c,g,p0=p0,rps=5);B.held(c,a.T,f,'L',off=POCKET);f=watch(f,B);a=watch(a,B,0,c+.16,ramp=.22)
    return dict(men=[dict(a=a,skin=0,**HEL),MAN(f,no=12,skin=2)],things=[at('base',0,0,-.24),B],set='field',floor='dirt',chalk=[[-.30,-3,-.30,16]],shots=[S(.2,c-.1,4.6,62,'Back foot on the bag. Watch the catch yourself.',SLOW,el=7,who=[0]),S(.5,c+.35,4.6,-24,'Wait… wait… it touches the glove: go!',SLOW,el=9,who=[0,1]),S(c-.12,c+1.3,4.4,72,'Push off the bag and sprint. No peeking back.',SLOW,el=7,who=[0],follow=(0,0,.4),room=1.15),S(.2,a.T-.1,None,24,'Leave the instant it’s caught, not before.',FULL,el=10,who=[0],follow=(0,0,-.4),room=1.7)])
@clip('r6','Go From First to Third')
def r6():
    # runs toward +z to second at 0,D, turns left (toward +x) to third
    D=13.;st=P(LDS,yaw=90,hip=(0,.63,0))
    a=runpath([(0,1.6),(-.05,4.6),(-1.25,D-4.2),(-.42,D-.20),(2.7,D+.75),(7,D+.35),(11.6,D+.02)],[0,.95,1.75,2.62,3.35,4.15,5.05],still=st,end=P(STAND,sL='relax'),v1=5,shape=('relax','relax'));t=np.arange(a.n)/FPS;P_=a.fk()[0]
    tg=np.repeat([[16,1.6,D+2.5]],a.n,0);w=ss((t-1.9)/.3)*ss((2.35-t)/.15)*.9+ss((t-2.9)/.3)*.8;a2=refit(a,look=(tg,np.clip(w,0,1)));a2.shape=a.shape
    return dict(men=[dict(a=a2,skin=1,**HEL)],things=[at('base',-.24,0,0),at('base',-.02,0,D+.02),at('base',13,0,D+.1)],set='field',floor='dirt',shots=[S(0,1.5,4.0,-62,'Start from your lead and run hard. Swing out a little before second.',SLOW,el=9,follow=(0,0,.3),room=1.2),S(1.75,3.0,5.4,-64,'Peek at your third-base coach. Lean in, hit the inside corner of second.',SLOW,el=11,follow=(.2,0,.3),room=1.25),S(2.8,4.4,3.6,-30,'Pick up the coach again and run straight to third.',SLOW,el=9,follow=(.3,0,0),room=1.2),S(0,5.0,None,-152,'Finish standing or sliding. 4 reps.',FULL,el=20,follow=(.4,0,1.0),room=1.8)])
@clip('x2','Fast First 3 Steps')
def x2():
    b=BOX(hip=(0,.64,-.04),pitch=30,bend=12,fL=(.13,0,.18),fR=(-.13,.0,-.16),pR=26,pL=6,tL=2,tR=-4,hL=(.20,.66,-.12),hR=(-.18,.88,.32),eL=(.6,-.2,-1),eR=(-.6,-.7,-.6),sL='relax',sR='relax',look=(0,-.15,1));u=P(b,hip=(0,.76,-.0),pitch=10,bend=5,pR=6,hL=(.2,.86,.1),hR=(-.2,.86,.14))
    st=keys(K(0,u),K(.35,u),K(.95,b),K(1.30,b,hip=(0,.625,.0),pitch=34));rn=runpath([(0,.0),(0,1.15),(0,4.6),(0,7.6)],[0,.52,1.30,2.35],still=b,end=P(STAND,sL='relax'),v1=1.2,lean=1.5,shape=('relax','relax'));a=join(st,rn,mix=.10)
    return dict(men=[dict(a=a,skin=2,hat='cap',hand='none')],things=[at('tapeline',0,0,.32,0)],set='field',floor='grass',shots=[S(.2,1.3,3.6,74,'Athletic start: low, weight on the balls of your feet.',SLOW,el=6),S(1.2,2.7,6.4,78,'Three hard steps. Stay low, push the ground behind you.',SLOW,el=6,follow=(0,-.05,.3),room=1.1),S(2.5,3.6,2.8,60,'Then coast. Walk back.',SLOW,el=7,follow=(0,0,.2),room=1.2),S(.4,3.6,None,24,'8 reps. Every one at full speed.',FULL,el=8,follow=(0,0,-.2),room=1.5)])
if __name__=='__main__':
    import sys;build(sys.argv[1:])
