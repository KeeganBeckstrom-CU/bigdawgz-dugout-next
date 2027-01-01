"""Warm-up, strength, jump rope and quick hands: more drills that never had a video."""
from fam import *
from d_run import runpath,HEL
from d_floor import sh,cyc,W_,ho,PLK,_k,LG
from d_band import UP,bshots,UPF
from d_team import pad
from d_team2 import watch
NOHAT=dict(hat='none');GR=dict(set='field',floor='grass')
UPW=P(UP,sL='relax',sR='relax',look=(0,0,1))
def pump(k,y=1.02,z=.22,lo=.20):
    """arms bent: k=1 right hand up in front, left back"""
    f=(y+.10,z+.10);b=(y-.20,-lo+.04);R_=f if k>0 else b;L=b if k>0 else f;return dict(hR=(-.19,R_[0],R_[1]),hL=(.19,L[0],L[1]),eR=(-.5,-.6,-1),eL=(.5,-.6,-1),oR=((.1,.7 if k>0 else -.5,1),(1,0,0)),oL=((-.1,.7 if k<0 else -.5,1),(-1,0,0)))
def travel(n,dt,step,up,hip=.80,pitch=5,heel=16,wait=.5,bob=.015,dip=.0,bend=3):
    """down the field one leg at a time. up(side): where the free foot is, over the standing foot"""
    ks=[K(0,UPW),K(wait,UPW)];z=[0.,0.];t=wait;prev=None
    for i in range(n):
        s='LR'[i%2];o='RL'[i%2];sg=1 if s=='L' else -1;k=i%2;z[1-k]=z[1-k] if i==0 else z[k]+step;zz=z[1-k];t+=dt   # stands on o, lifts s
        u=up(s,sg);f='f'+s;d=dict(hip=(-sg*.045,hip,zz+.02),pitch=pitch,bend=bend,**{f:(sg*.10,u['y'],zz+u['z']),'p'+s:u['p'],'k'+s:u['k'],'f'+o:(-sg*.09,0,zz),'p'+o:heel,'t'+s:0,'t'+o:0},yaw=-sg*3,**pump(1 if s=='L' else -1));ks.append(K(t,P(UPW),**d));z[k]=zz
        if i<n-1:
            nz=zz+step;fr={'f'+s:(sg*.09,0,nz),'p'+s:heel+4,'f'+o:(-sg*.09,.055,zz-.02),'p'+o:38,'k'+s:(sg*.05,.2,1),'k'+o:(-sg*.05,.2,1)};ks.append(K(t+dt*.52,P(UPW),**{**d,**fr,'hip':(0,hip-.022,zz+step*.55+.02),'yaw':0,**pump(.0001 if s=='L' else -.0001)}));ks[-1][1].update({h:tuple((np.array(d[h],float)+np.array(pump(-1 if s=='L' else 1)[h],float))/2) for h in('hL','hR')})
    return ks,t
@clip('x1a','Warm-Up: High Knees','x1')
def x1a():
    ks,t=travel(17,.30,.30,lambda s,g:dict(y=.40,z=.30,p=-4,k=(g*.05,.5,1)),hip=.815,pitch=2);a=keys(*ks,tune=False)
    return dict(men=[dict(a=a,skin=1,hat='cap',hand='none')],**GR,shots=[S(.8,2.6,5.2,78,'Run tall. Drive each knee up to your belt.',SLOW,el=6,follow=(0,0,.2),room=1.1),S(2.4,4.1,4.6,22,'Land on the balls of your feet. Arms pump.',SLOW,el=6,follow=True,room=1.1),S(.3,t,None,58,'20 feet. Quick feet.',FULL,el=8,follow=(0,0,.2),room=1.35)])
@clip('x1b','Warm-Up: Butt Kicks','x1')
def x1b():
    ks,t=travel(17,.28,.32,lambda s,g:dict(y=.50,z=-.36,p=100,k=(g*.05,-1,.42)),hip=.80,pitch=9);a=keys(*ks,tune=False)
    return dict(men=[dict(a=a,skin=2,hat='cap',hand='none')],**GR,shots=[S(.8,2.5,5.2,84,'Jog and kick your heels up to your backside.',SLOW,el=6,follow=(0,0,.15),room=1.1),S(2.3,3.9,4.6,132,'Knees point down. Lean forward a little.',SLOW,el=6,follow=True,room=1.1),S(.3,t,None,56,'20 feet.',FULL,el=8,follow=(0,0,.2),room=1.35)])
SHB=BOX(hip=(0,.66,-.05),pitch=22,bend=12,fL=(.24,0,0),fR=(-.24,0,0),pL=8,pR=8,tL=4,tR=-4,sL='relax',sR='relax',hL=(.26,.86,.30),hR=(-.26,.86,.30),eL=(1,-.5,-.3),eR=(-1,-.5,-.3),look=(0,-.05,1))
@clip('x1c','Warm-Up: Side Shuffles','x1')
def x1c():
    ks=[K(0,SHB),K(.6,SHB)];t=.6;x=0
    for d in(1,-1):
        for i in range(5):
            t+=.20;lf=x+.24+(.42 if d>0 else 0);rt=x-.24-(.42 if d<0 else 0);ks.append(K(t,P(SHB,fL=(lf,0,0),fR=(rt,0,0),hip=(x+d*.24,.655,-.05))));t+=.17;x+=d*.42;ks.append(K(t,P(SHB,fL=(x+.20,0,0),fR=(x-.20,0,0),hip=(x+d*.05,.69,-.05))))
        ks.append(K(t+.35,P(SHB,x)));t+=.35
    a=keys(*ks,tune=False);return dict(men=[dict(a=a,skin=0,hat='cap',hand='none')],**GR,shots=[S(.5,2.2,5.4,14,'Low hips, chest up. Push off your back foot.',SLOW,el=6,follow=True,room=1.12),S(2.1,4.0,4.8,-28,'Don’t let your feet click together or cross.',SLOW,el=14,follow=(0,-.1,0),room=1.1),S(.3,t,None,6,'20 feet each way.',FULL,el=8,follow=True,room=1.4)])
@clip('x1d','Warm-Up: Carioca','x1')
def x1d():
    b=P(SHB,hip=(0,.745,-.02),pitch=7,bend=5,hL=(.50,1.12,.14),hR=(-.50,1.12,.14),eL=(.4,-.8,-.4),eR=(-.4,-.8,-.4),look=('w',0,1.2,12));ks=[K(0,b),K(.6,b)];t=.6;L=.15;Rr=-.15
    for i in range(14):
        # moving to his left: right foot crosses in front, left steps, right crosses behind, left steps
        q=i%4;t+=.25
        if q in(0,2):f=1 if q==0 else -1;Rr=L+.17;ks.append(K(t,b,fL=(L,0,0),fR=(Rr,0,.17*f),yaw=30*f,twist=-28*f,tR=20*f,tL=8*f,pL=16,pR=8,kR=(.2,.2,1),hip=(L+.02,.745,-.02)))
        else:L=Rr+.27;ks.append(K(t,P(b,fL=(L,0,0),fR=(Rr,0,.17 if q==1 else -.17),yaw=0,pR=18,pL=8,hip=((L+Rr)/2+.02,.755,0))))
    ks.append(K(t+.5,P(b,(L+Rr)/2,fL=(.16,0,0),fR=(-.16,0,0),hL=(.3,.9,.2),hR=(-.3,.9,.2))));a=keys(*ks,tune=False);return dict(men=[dict(a=a,skin=1,hat='cap',hand='none')],**GR,shots=[S(.6,2.3,5.6,10,'Move sideways. Back foot crosses in front, then behind.',SLOW,el=9,follow=True,room=1.12),S(2.0,3.4,4.6,-32,'Hips turn, shoulders stay square.',SLOW,el=12,follow=(0,-.1,0),room=1.1),S(.3,t+.3,None,20,'20 feet each way.',FULL,el=9,follow=(.2,0,0),room=1.4)])
@clip('x1e','Warm-Up: Walking Lunges With a Twist','x1')
def x1e():
    H=dict(hL=('c',.10,.02,.34),hR=('c',-.10,.02,.34),oL=((-.7,.5,.4),(-.3,-.2,-1)),oR=((.7,.5,.4),(.3,-.2,-1)),eL=(1,-.3,-.2),eR=(-1,-.3,-.2),sL='relax',sR='relax');s=P(UPW,**H);ks=[K(0,s),K(.6,s)];t=.6;z=0;D=.80
    for i in range(4):
        l=i%2==0;f,bk=('L','R') if l else ('R','L');g=1 if l else -1;dn=P(s,**{'f'+f:(g*.10,0,z+D),'f'+bk:(-g*.10,0,z),'p'+bk:52,'p'+f:0,'k'+bk:(0,-.5,1)},hip=(0,.45,z+D*.50),pitch=2,look=(g*.0,-.05,1));tw=P(dn,twist=g*64,look=(g*1.1,0,1));z+=D;up=P(s,**{'f'+f:(g*.10,0,z),'f'+bk:(-g*.08,.16,z+.02),'p'+bk:16,'k'+bk:(0,.3,1)},hip=(g*.05,.80,z))
        ks+=[K(t+.85,dn),K(t+1.45,tw),K(t+1.95,tw),K(t+2.45,dn),K(t+3.1,up)];t+=3.1
    ks.append(K(t+.5,P(s,0,z)));a=keys(*ks,tune=False);return dict(men=[dict(a=a,skin=2,hat='cap',hand='none')],**GR,shots=[S(.4,1.5,3.0,84,'Long step. Drop your back knee until it almost touches.','Slow',el=5,follow=(0,-.12,.25),room=1.05),S(1.45,3.1,4.6,8,'Twist toward your front leg. Front knee stays over your foot.','Slow',el=8,follow=(0,-.08,.2),room=1.05),S(3.7,min(t+.4,10.6),None,100,'Stand up through your front heel and step again. 6 each leg.','Slow',el=6,follow=(0,-.05,.1),room=1.2)])
@clip('x1f','Warm-Up: Arm Circles','x1')
def x1f():
    def at_(u,r,d=1):
        a=2*np.pi*u*d;y,z=.22+r*np.sin(a),.02+r*np.cos(a);X=np.sqrt(max(.60**2-r*r*.8,.1));return dict(hL=('c',X,y,z),hR=('c',-X,y,z),oL=(('c',X,y-.20,z),('c',y-.20,-X,0)),oR=(('c',-X,y-.20,z),('c',-(y-.20),-X,0)),eL=(.2,-.5,-1),eR=(-.2,-.5,-1),sL='open',sR='open')
    ks=[K(0,P(UPW,**at_(0,.04)))];t=.4;ks.append(K(t,ks[0][1]));m=12
    for d in(1,-1):
        n=5
        for i in range(n*m):u=(i+1)/m;r=.06+.32*min(1,u/(n-1));t+=(.75+.35*r/.38)/m;ks.append(K(t,P(UPW,**at_(u,r,d))))
        ks.append(K(t+.35,P(UPW,**at_(0,.06))));t+=.35
    a=keys(*ks,tune=False);return dict(men=[dict(a=a,skin=0,hat='cap',hand='none')],**GR,shots=[S(.2,t*.33,None,16,'Arms straight out. Start with small circles.','Slow',el=6),S(t*.33,t*.5,None,62,'Make them bigger and bigger.','Slow',el=7),S(t*.5,t+.2,None,-24,'Then go backward. 10 each way.','Slow',el=7)])
@clip('x1g','Warm-Up: Build-Up Sprint','x1')
def x1g():
    st=BOX(hip=(0,.74,0),pitch=10,bend=6,fL=(.12,0,.16),fR=(-.12,0,-.14),pR=18,hL=(.2,.8,-.05),hR=(-.18,1.0,.25),sL='relax',sR='relax');a=runpath([(0,0),(0,2.6),(0,8.2),(0,14.5)],[0,1.35,2.95,4.15],still=st,end=P(STAND,sL='relax'),v1=5.9,shape=('relax','relax'))
    return dict(men=[dict(a=a,skin=1,hat='cap',hand='none')],**GR,shots=[S(.1,1.5,4.0,76,'Start with an easy jog.',SLOW,el=6,follow=(0,0,.2),room=1.15),S(1.5,2.9,4.4,72,'Get faster with every step. Stay tall and loose.',SLOW,el=6,follow=(0,0,.3),room=1.15),S(2.8,4.1,4.4,28,'Finish close to full speed. Two of these.',SLOW,el=6,follow=True,room=1.15),S(0,4.1,None,150,'Slow, faster, fast.',FULL,el=10,follow=(0,0,.8),room=1.5)])
# ---------- strength ----------
@clip('x5a','Strength Circuit: Squats','x5')
def x5a():
    u=P(UPW,fL=(.19,0,0),fR=(-.19,0,0),tL=16,tR=-16,hL=(.20,1.05,.34),hR=(-.20,1.05,.34),eL=(.6,-1,0),eR=(-.6,-1,0));d=P(u,hip=(0,.40,-.27),pitch=36,bend=8,hL=(.12,.70,.44),hR=(-.12,.70,.44),kL=(.45,.1,1),kR=(-.45,.1,1),look=(0,.0,1));a=keys(*cyc([d,d,u,u],[1.15,.25,.85,.2],5,start=3.0,first=u),tune=False)
    return ex(a,sh((.3,3.0,88,5,'Feet shoulder width. Sit back like there’s a chair behind you.','Slow'),(3.0,7.9,24,7,'Heels down, chest up. Knees point over your toes.','Slow'),(7.9,a.T,64,6,'10 squats.','Full speed')),man=dict(skin=1))
@clip('x5b','Strength Circuit: Push-Ups','x5')
def x5b():
    w=dict(hL=W_(.25,.025,.06),hR=W_(-.25,.025,.06),eL=(.7,.2,-1),eR=(-.7,.2,-1),look=(0,-1,.35));u=P(PLK,hip=(0,.44,-.42),**w);d=P(PLK,hip=(0,.225,-.335),pitch=84,pL=66,pR=66,**w);a=keys(*cyc([d,d,u,u],[1.0,.12,.75,.15],6,start=3.0,first=u),tune=False)
    return ex(a,sh((.3,3.0,88,5,'Hands a little wider than your shoulders. Body straight.','Slow'),(3.0,7.1,42,9,'Chest almost to the floor, elbows back, then push up.','Slow'),(7.1,a.T,112,8,'8 push-ups. Knees on the floor is okay.','Full speed')),things=[at('mat',0,0,-.45)],man=dict(skin=0))
@clip('x5c','Strength Circuit: Reverse Lunges','x5')
def x5c():
    u=P(UPW,hL=(.16,1.06,.24),hR=(-.16,1.06,.24),eL=(.6,-1,0),eR=(-.6,-1,0));L=P(u,fL=(.11,0,-.72),pL=54,kL=(0,-.5,1),fR=(-.10,0,.02),hip=(-.01,.45,-.30),pitch=6,hL=(.13,.74,.03),hR=(-.13,.74,.03));R_=P(u,fR=(-.11,0,-.72),pR=54,kR=(0,-.5,1),fL=(.10,0,.02),hip=(.01,.45,-.30),pitch=6,hL=(.13,.74,.03),hR=(-.13,.74,.03));a=keys(*cyc([L,L,u,u,R_,R_,u,u],[1.0,.2,.85,.15]*2,3,first=u),tune=False)
    return ex(a,sh((.3,4.7,88,5,'Step straight back and drop your back knee toward the floor.','Slow'),(4.7,9.1,30,7,'Front heel stays down. Stay tall.','Slow'),(9.1,a.T,58,6,'Push through your front foot to stand. 8 each leg.','Slow')),man=dict(skin=2))
@clip('x5d','Strength Circuit: Glute Bridges','x5')
def x5d():
    d=BOX(hip=(0,.105,.0),pitch=-91,bend=0,fL=(.12,0,.44),fR=(-.12,0,.44),tL=4,tR=-4,kL=(.05,1,.3),kR=(-.05,1,.3),hL=W_(.27,.03,.02),hR=W_(-.27,.03,.02),oL=((.1,0,1),(0,-1,0)),oR=((-.1,0,1),(0,-1,0)),eL=(1,-.2,0),eR=(-1,-.2,0),sL='open',sR='open',look=(0,1,.0),lift=.1);u=P(d,hip=(0,.31,.03),pitch=-121,bend=0,look=(0,1,-.25));a=keys(*cyc([u,u,d,d],[.8,.8,.9,.2],5,start=2.6,first=d),tune=False);a=headdown(a,.118)
    return ex(a,sh((.3,2.6,88,6,'On your back, knees bent, feet flat.','Slow'),(2.6,8.0,122,8,'Push through your heels and lift your hips. Squeeze.','Slow'),(8.0,a.T,66,12,'Straight line from knees to shoulders. 10 reps.','Slow')),things=[at('mat',0,0,-.35)],man=dict(skin=1))
@clip('x6','Jump Rope')
def x6():
    per=.46;n=26;hy=.90;hz=.13;b=P(UPW,hip=(0,.79,0),pitch=2,fL=(.075,0,0),fR=(-.075,0,0),tL=3,tR=-3,sL='fist',sR='fist',eL=(.7,-.5,-1),eR=(-.7,-.5,-1),oL=((.9,-.1,.45),(0,-.2,1)),oR=((-.9,-.1,.45),(0,-.2,1)))
    h=lambda a:dict(hL=(.40,hy+.022*np.sin(a),hz+.022*np.cos(a)),hR=(-.40,hy+.022*np.sin(a),hz+.022*np.cos(a)));st=1.0;ks=[K(0,b,**h(-np.pi/2)),K(st-.1,b,**h(-np.pi/2),hip=(0,.775,0))];single=lambda i:12<=i<20
    for i in range(n):
        for j,(y,hp,pp) in enumerate(((0,.775,6),(.075,.865,30),(.075,.865,30),(0,.785,14))):
            u=(i+(.0,.34,.62,.86)[j]);t=st+u*per;s=single(i);ff=dict(fL=(.075,y,0),fR=(-.075,y,0)) if not s else (dict(fL=(.0,y,0),fR=(-.10,.26,-.20),pR=50,kR=(0,-.4,1)) if i<16 else dict(fR=(.0,y,0),fL=(.10,.26,-.20),pL=50,kL=(0,-.4,1)));q=dict(pL=pp,pR=pp)|{k:v for k,v in ff.items()};ks.append(K(t,b,**{**dict(first='both',lift=0,hip=(0,hp,0)),**q,**h(-np.pi/2-(u-.48)*2*np.pi)}))
    ks.append(K(st+n*per,b,hip=(0,.775,0),**h(-np.pi/2)));ks.append(K(st+n*per+.5,b,**h(-np.pi/2)));a=keys(*ks,tune=False);N=a.n;t=np.arange(N)/FPS;B=Thing('jumprope',N);F={s:a.hand(s,FIST[s]) for s in 'LR'};m=(F['L']+F['R'])/2;B.p[:]=m;B.on[:]=1
    u=np.clip((t-st)/per,0,n);an=(u-.48)*2*np.pi;g=ss((t-(st-.5))/.5);an=np.where(t<st,np.interp(t,[0,st-.5,st],[-np.pi*.94,-np.pi*.94,-.48*2*np.pi]),an)   # 0: under his feet
    B.q=R.from_euler('x',-an[:,None]).as_quat() if 0 else R.from_euler('x',an[:,None]).as_quat();f=[(-.5,0,0),(.5,0,0),(-.5,1.9,0),(.5,1.9,0),(0,1,.8)]
    return dict(men=[dict(a=a,skin=2,hat='none')],things=[B],set='field',floor='grass',shots=[S(st-.6,st+2.2,5.0,28,'Elbows in. Turn the rope with your wrists.',SLOW,el=6,fit=f),S(st+2.0,st+3.6,4.2,86,'Small jumps, just high enough to clear it. Land soft.',SLOW,el=4,fit=f),S(st+12*per,st+20*per,5.0,-24,'When it’s easy, try one leg, then the other.','Half speed',el=6,fit=f),S(st+15*per,st+n*per,None,14,'30 seconds on, 30 seconds off. 6 rounds.',FULL,el=7,fit=f)])
@clip('x11','Catch the Dropped Ball (Reaction)')
def x11():
    Z=.92;b=BOX(hip=(0,.70,-.02),pitch=16,bend=12,fL=(.18,0,.02),fR=(-.18,0,.0),hL=(.22,.80,.20),sL='relax',eR=(-.7,-.3,-.6),look='ball');g=dict(hR=(-.12,.94,.44),oR=((.1,-.1,1),(0,-1,-.1)),sR='open');drops=(1.3,4.0,6.5);ks=[K(0,b,**g),K(.6,b,**g)];ev=[];lag=.17;x=-.12
    for d in drops:
        c=d+.40;ks+=[K(d+lag,b,**g),K(c-.07,b,hip=(0,.655,.02),pitch=26,hR=(x,.50,.47),oR=((.1,-.35,1),(0,-1,-.3)),sR='open'),K(c,b,hip=(0,.645,.02),pitch=27,hR=(x,.42,.47),oR=((.1,-.35,1),(0,-1,-.3)),sR='open'),K(c+.07,b,hip=(0,.64,.02),pitch=27,hR=(x,.385,.47),oR=((.1,-.35,1),(0,-1,-.3)),sR='ball'),K(c+.7,b,hR=(x,.96,.42),oR=((.1,.2,1),(0,1,-.1)),sR='ball')];ev.append(c)
        if d!=drops[-1]:ks+=[K(c+1.15,b,hR=(x,.98,.50),oR=((.1,.1,1),(0,1,-.1)),sR='ball'),K(c+1.55,b,**g)]
    T=ev[-1]+1.2;ks.append(K(T,ks[-1][1]));h=BOX(hip=(0,.79,0),bend=6,fL=(.15,0,0),fR=(-.15,0,-.04),sL='relax',hL=(.2,.84,.12),eR=(-.8,-.3,-.3),look=('w',0,1.0,-1));hd=dict(hR=(.12,1.24,.45),oR=((0,-.2,1),(.1,-1,.1)),sR='ball');hk=[K(0,h,**hd)]
    for i,(d,c) in enumerate(zip(drops,ev)):
        hk+=[K(d-.02,h,**hd),K(d+.05,h,**{**hd,'sR':'open'}),K(c+.7,h,**{**hd,'sR':'open'})]
        if i<2:hk+=[K(c+1.15,h,hR=(.12,1.04,.42),oR=((0,-.1,1),(.1,-1,.1)),sR='ball'),K(c+1.7,h,**hd)]
    hk.append(K(T,hk[-1][1]));H=keys(*hk,seed=7,tune=False);H=pad(face(H,Z),int(T*FPS)+1);n=H.n;B=Thing('tennis',n);a0=keys(*ks,tune=False,look=np.repeat([[x,.8,.46]],n+3,0))
    p=0
    for d,c in zip(drops,ev):
        B.held(p,d,H,'R');q=B.p[int(d*FPS)].copy();e=q-[0,.5*9.81*(c-d)**2,0];B.fly(d,c,e,rps=.5);B.held(c,c+1.12,a0,'R');p=c+1.12
    B.held(ev[-1],T,a0,'R');off=[B.p[int(c*FPS)-1]-a0.hand('R',FBALL['R'])[int(c*FPS)-1] for c in ev];print('hand to ball',np.round(off,3));a=keys(*ks,tune=False,look=B.p.copy())
    f=[(-.35,.35,.4),(.3,.35,.5),(-.3,1.6,0),(.3,1.6,Z)];return dict(men=[dict(a=a,skin=1,hat='none'),dict(a=H,no=12,skin=0,hat='none')],things=[B],set='room',shots=[S(.2,1.75,6.0,-84,'Helper holds a tennis ball at shoulder height. Your hand waits a foot below, palm down.',SLOW,el=5,fit=f),S(drops[1]-.35,ev[1]+.5,6.2,-58,'They drop it with no warning. Snatch it before it hits the floor.',SLOW,el=6,fit=f),S(drops[1]-.8,T-.1,None,-104,'10 each hand.',FULL,el=8,fit=[(-.5,0,0),(.5,0,Z),(-.3,1.7,0),(.3,1.7,Z)])])
@clip('p10','Pitching Motion in a Mirror')
def p10():
    from d_pitch import pa
    a=pa((.42,2.3,1.88),ball=False);a.shape=shapes(a.n,[(0,'g_mid')],[(0,'fist'),(a.rel+.05,'open',.05),(a.rel+.4,'relax',.2)]);zm=2.6;FT=[(-.55,0,-.3),(.5,0,.3),(-.55,1.75,0),(.5,1.75,0),(-.5,1.7,2*zm),(.5,.1,2*zm)];L=.84-.42;st=1.45-.42
    r=a.move(z=2*zm,deg=180);m=dict(a=a,skin=2,hand='glove',hat='cap');return dict(men=[m,{**m,'a':r,'flip':1}],things=[at('mirror',0,0,zm,0)],set='cage',shots=[S(0,L+.12,5.4,-166,'No ball. Lift your leg in slow motion. Tall at the top?','Check 1',el=8,hold=1.0,fit=FT),S(L,st+.05,5.0,-166,'Stride straight at the mirror.','Check 2',el=8,hold=1.0,fit=FT),S(st,a.T-.15,3.8,-118,'Finish over your front leg.','Check 3',el=7,who=[0]),S(0,a.T-.1,None,-168,'10 slow, then 5 at game speed.',FULL,el=9,fit=FT,hold=1.0)])
if __name__=='__main__':
    import sys;build(sys.argv[1:])
