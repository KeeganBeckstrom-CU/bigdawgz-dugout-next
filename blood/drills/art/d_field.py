"""Infield drills. The fielder faces +z, the ball comes from +z."""
from fam import *
from d_run import runpath
SOLO=dict(floor='dirt')
def appr(c,x=0,z=0,z0=-.75,pose=GDN,x0=0,t0=.35,first='R'):
    """ready, then right foot, left foot, down to the ball"""
    return [K(0,P(READYG,x0,z0)),K(max(t0,c-1.25),P(READYG,x0,z0)),K(max(t0+.2,c-1.0),P(READYG,x0,z0+.02,hip=(0,.60,-.06))),K(c-.16,P(pose,x,z),first=first),K(c,P(pose,x,z))]
def fun(c,x=0,z=0,pose=GDN,up=.45):
    """clamp the bare hand on top and bring it to the belly"""
    p=P(pose,x,z);g=P(pose,x,z,sL='g_mid',hR=(.02,.13,.43)) if pose is GDN else P(pose,x,z,sL='g_mid');u=P(UPB,x,z)
    for k in('fL','fR','tL','tR'):u[k]=p[k]
    return [K(c+.12,g),K(c+up,u)]
def both(a,p,B,c,say,split=None,T=None,az=(38,56,66,152),things=(),skin=1,pskin=0,no=12,floor='dirt',set='field',secs=(4.8,5.6),men=(),after=.6,tags=(SLOW,SLOW,FULL),start=0,man={},pt={},el=(8,9,12),**kw):
    T=T or min(a.T,c+1.4);sp=split or max(.4,c-.75);ms=[MAN(a,skin=skin,**man)]+([MAN(p,no=no,skin=pskin,**pt)] if p is not None else [])+list(men)
    q=[S(start,sp,secs[0],az[0],say[0],tags[0],el=el[0],who=[0]),S(sp,min(a.T,c+after),secs[1],az[1],say[1],tags[1],el=el[1],who=[0]),S(start,T,None,az[2],say[2],tags[2],el=el[2],balls=True)]
    if len(az)>3:q.append(S(start,T,None,az[3],say[2],tags[2],el=el[2],balls=True))
    return {**dict(men=ms,things=[B,*things] if B is not None else list(things),floor=floor,set=set,shots=q),**kw}
@clip('f1','Two-Hand Ground Balls')
def f1():c=2.0;ks=appr(c)+fun(c)+[K(c+1.5,P(UPB,0,0,hip=(0,.70,-.03),pitch=12,bend=12,hL=(.06,.92,.25),hR=(-.02,.95,.26),look=(0,-.1,1)))];return both(*onetoss(ks,c,.85,5.2),c,('Feet wide, bottom down, glove out front on the ground.','Clamp your bare hand on top like alligator jaws. Bring it to your belly button.','20 of these.'))
KNEE=BOX(hip=(0,.40,-.02),pitch=12,bend=16,fL=(.22,0,-.36),fR=(-.22,0,-.36),pL=86,pR=86,tL=0,tR=0,kL=(.1,-1,.5),kR=(-.1,-1,.5),lift=0,hL=(.07,.50,.36),hR=(-.07,.52,.36),oL=GDN['oL'],oR=GDN['oR'],eL=(1,-.2,-.4),eR=(-1,-.2,-.4),sL='g_open',sR='open',look='ball')
KGD=dict(KNEE,hip=(0,.33,-.10),pitch=34,bend=30,hL=(.05,.085,.42),hR=(-.05,.20,.44))
KUP=dict(KNEE,pitch=12,bend=18,hL=(.06,.52,.24),hR=(-.02,.55,.25),oL=UPB['oL'],oR=UPB['oR'],sL='g_mid',sR='ball')
@clip('f2','Ground Balls on Your Knees')
def f2():c=1.75;ks=[K(0,KNEE),K(.9,KNEE),K(c-.12,KGD),K(c,KGD),K(c+.12,KGD,sL='g_mid',hR=(.02,.13,.43)),K(c+.6,KUP),K(c+1.5,KUP)];return both(*onetoss(ks,c,.8,4.2),c,('Both knees down. Your knees are the base of a triangle and your glove is the point.','Field it at the point, out front, then bring it to the middle.','15 reps.'),skin=2,things=[at('pad',0,0,-.10)] if 0 else ())
# ---------- quick back and forth with a helper ----------
HB=BOX(hip=(0,.52,-.06),pitch=26,bend=24,fL=(.20,0,.16),fR=(-.18,0,-.10),hL=(.10,.50,.42),hR=(-.10,.48,.42),sR='ball',sL='relax',look=(0,-.12,1))
def helper2(ev,T,hand='R',up=False):
    """ev: [(rel, back)] when he lets each ball go and when the last one comes back to him"""
    b=HB if not up else P(STAND,sL='relax',hL=(.10,.92,.40),hR=(-.08,.92,.40),fL=(.14,0,.12),fR=(-.14,0,-.10));lo=not up;ks=[K(0,b)]
    for r,bk in ev:
        ks+=[K(r-.26,b,hR=(-.24,.44,-.06) if lo else (-.24,.74,-.05),oR=((0,-1,.1),(0,0,1))),K(r,b,hR=(-.09,.20,.52) if lo else (-.10,.92,.46),oR=((0,-.2,1),(0,1,.2))),K(r+.13,b,hR=(-.07,.42,.58) if lo else (-.08,1.12,.48),oR=((0,.3,1),(0,1,-.2)),sR='open')]
        if bk:ks+=[K(bk-.12,b,hR=(-.06,.62 if lo else 1.0,.46),hL=(.06,.60 if lo else .98,.45),oR=((.1,.3,1),(.3,1,-.2)),oL=((-.1,.3,1),(-.3,1,-.2)),sR='open',sL='open'),K(bk,b,hR=(-.045,.60 if lo else .98,.44),hL=(.06,.59 if lo else .96,.44),oR=((.1,.3,1),(.5,.8,-.2)),oL=((-.1,.3,1),(-.5,.8,-.2)),sR='ball',sL='open')]
    ks.append(K(max(T,ks[-1][0]+.1),b,sR=ks[-1][1]['sR']));return ks
def rally(pl,z,base,kind='roll',bare=False,flight=.5,back=.42,hold=.55,ball='ball',up=False,first=.55,gap=.42,px=None,pv=.62,tossh=.55,two=False,T_=.5,hop=.04,bz=.55,cat=None):
    """pl: poses the player gets each ball in (already placed). Returns player, helper, ball, times of each catch"""
    t=first+.3;ks=[K(0,base[0] if isinstance(base,list) else base)];ev=[];cs=[];rs=[]
    for i,p in enumerate(pl):
        bs=base[i] if isinstance(base,list) else base;r=t;c=r+flight;cs.append(c);o=c+hold;rs.append(o);bk=o+back;ev.append((r,bk));nx=base[min(i+1,len(pl)-1)] if isinstance(base,list) else base
        u={**p,'hip':(p['hip'][0]*.7,min(p['hip'][1]+.10,.8),p['hip'][2]),'pitch':p['pitch']*.7,'bend':p['bend']*.7,'yaw':p['yaw']*.3,'look':(0,-.1,1),'oL':UPB['oL'],'hL':(.08,tossh-.04,.24),'sL':'g_mid' if not bare else 'relax','hR':(-.04,tossh,.27),'oR':None,'sR':'ball','eR':(-1,-.3,-.3)}
        ks+=[K(r+.06,bs),K(c-.05,p),K(c,p),K(c+.09,p,sL='g_mid' if not bare else 'ball' if bare=='L' else p['sL'],sR='ball' if bare and bare!='L' else p['sR']),K(o-.22,u,hR=(-.14,tossh-.05,.12)),K(o,u,hR=(-.08,tossh+.02,.46),oR=((0,-.1,1),(0,1,.2))),K(o+.12,u,hR=(-.07,tossh+.18,.50),oR=((0,.5,1),(0,1,-.3)),sR='open'),K(o+min(max(.42,.85*abs(nx['hip'][0]-u['hip'][0])),back+gap),nx)];t=bk+gap
    T=ks[-1][0]+T_;ks.append(K(T,ks[-1][1]));T=max(T,ev[-1][1]+.3);ks.append(K(T+.01,ks[-1][1]));off=None if bare else GO;sd='L' if bare=='L' or not bare else 'R';pk=(FBALL['L'] if bare=='L' else FBALL['R']) if bare else POCKET;G=keys(*ks,off=off,look=np.repeat([[0,.05,2.]],2,0));H=face(keys(*helper2(ev,T,up=up),seed=3),z);n=G.n;B=Thing(ball,n);la=G.hand(sd,pk)
    def fill(a):
        prev=0
        for (r,bk),c,o in zip(ev,cs,rs):
            B.held(prev,r,H,'R');l=la[int(round(c*FPS))].copy();l[1]=max(l[1],.037);q=B.p[int(round(r*FPS))]
            if kind=='roll':u=l-q;u[1]=0;D=np.linalg.norm(u);u/=D;g=q+u*min(.5,D*.3);g[1]=.037;B.fly(r,r+.1,g,rps=2);B.roll(r+.1,c,l,hop=hop)
            elif kind=='bounce':u=q-l;u[1]=0;D=np.linalg.norm(u);u/=D;b=l+u*min(bz*.4,.3);b[1]=.037;k=.78;B.fly(r,r+(c-r)*k,b,rps=2);B.fly(r+(c-r)*k,c,l,rps=3)
            else:B.fly(r,c,l,rps=2)
            if bare=='L':B.held(c,o-.34,a,'L');B.held(o-.34,o,a,'R');B.swap(c+.10,o-.24,a,'L',a,'R',oa=FBALL['L'])
            elif bare:B.held(c,o,a,'R')
            else:B.held(c,o-.34,a,'L',off=POCKET);B.held(o-.34,o,a,'R');B.swap(c+.10,o-.24,a,'L',a,'R')
            B.fly(o,bk,H.hand('R',FBALL['R'])[int(round(bk*FPS))],rps=2);prev=bk
        B.held(prev,T,H,'R')
    fill(G);a=keys(*ks,off=off,look=B.p.copy());fill(a);return a,H,B,cs
FH=lambda x,**k:P(FOREH,x-.18,0,**k)
BR=dict(sL='relax',sR='open')
KST=dict(KGD,hR=(-.02,.12,.44),oR=((0,-.62,1),(0,.85,.55)),hL=(.16,.30,.30),oL=None,sL='relax',sR='open')
KFO=dict(KST,hip=(-.05,.34,-.08),yaw=-14,hR=(-.36,.12,.36),oR=((-.1,-.6,1),(.1,.85,.55)))
KBA=dict(KST,hip=(.05,.34,-.08),yaw=26,hR=('w',.34,.13,.36),oR=(('w',.3,-.7,.75),('w',-.25,.55,.85)),eR=(-.9,.6,.2))
KG=dict(KGD);KGF=dict(KGD,hip=(.05,.34,-.08),yaw=14,hL=(.36,.10,.36),oL=((.1,-.6,1),(-.1,.85,.55)),hR=(-.12,.34,.22),oR=None,sR='relax',eR=(-.7,-.5,-.8));KGB=dict(KGD,hip=(-.05,.34,-.08),yaw=-26,hL=('w',-.36,.11,.38),oL=(('w',-.3,-.7,.75),('w',.25,.55,.85)),eL=(.9,.6,.2),hR=(-.16,.36,.10),oR=None,sR='relax',eR=(-.7,-.5,-.8))
KB=dict(KNEE,hR=(-.05,.34,.40),hL=(.14,.36,.36),oL=None,oR=((0,-.5,1),(0,.8,.5)),**{k:v for k,v in BR.items()})
def rshots(a,cs,say,az=(40,48,60),T=None,secs=(4.6,4.6,4.4),el=(8,8,12),who=None,ends=.7,pad=1.0):
    q=[]
    for i,c in enumerate(cs[:len(say)-1]):q.append(S(c-.55,c+.35,secs[min(i,2)],az[min(i,len(az)-2)],say[i],SLOW,el=el[0],who=[0],hold=.5,pad=pad))
    q.append(S(0,T or min(a.T,cs[-1]+ends),None,az[-1],say[-1],FULL,el=el[2],balls=True));return q
# bare hand first, then the glove: two clips, so each one is easy to follow. The bare hand is his glove hand.
def soft(d,**k):return dict(KG,sL='open',sR='relax',hR=(-.14,.34,.18),oR=None,eR=(-.7,-.5,-.8))|d
@clip('f12a','Bare-Hand Grounders on Your Knees','f12')
def f12a():
    a,p,B,cs=rally([soft({}),soft({k:v for k,v in KGF.items() if k in('hip','yaw','hL','oL','hR','oR','sR','eR')}),soft({k:v for k,v in KGB.items() if k in('hip','yaw','hL','oL','eL','hR','oR','sR','eR')})],2.3,dict(KNEE,sL='open'),bare='L',ball='tennis');from clear import belly;a=belly(a,pad=.03,front=True,arms='L');a.free='L'
    return dict(men=[dict(a=a,skin=1,hand='none'),dict(a=p,no=12,skin=0)],things=[B],floor='dirt',shots=[S(cs[0]-.5,cs[0]+.3,3.4,40,'No glove. Use your glove hand. Catch it out front with soft fingers.','Straight on',el=9,who=[0],hold=.4),S(cs[1]-.5,cs[1]+.3,3.0,40,'Now to your glove side.','Forehand',el=9,who=[0],hold=.4),S(cs[2]-.5,cs[2]+.3,3.0,30,'Now reach across your body.','Backhand',el=9,who=[0],hold=.4),S(0,cs[2]+1.0,None,64,'5 straight on, 5 forehand, 5 backhand.',FULL,el=12,balls=True)])
@clip('f12b','Same Grounders, Glove On','f12')
def f12b():
    a,p,B,cs=rally([KG,KGF,KGB],2.3,KNEE,ball='tennis')
    return dict(men=[MAN(a,skin=1),dict(a=p,no=12,skin=0)],things=[B],floor='dirt',shots=[S(cs[0]-.5,cs[0]+.3,3.4,40,'Put your glove on. Same soft hands, out front.','Straight on',el=9,who=[0],hold=.4),S(cs[1]-.5,cs[1]+.3,3.0,40,'Glove side. Reach out and let it come to you.','Forehand',el=9,who=[0],hold=.4),S(cs[2]-.5,cs[2]+.3,3.0,30,'Turn the glove over and reach across.','Backhand',el=9,who=[0],hold=.4),S(0,cs[2]+1.0,None,64,'5 straight on, 5 forehand, 5 backhand.',FULL,el=12,balls=True)])
SR=P(READYG,look='ball');GL=P(GDN,.32,0,);GR=P(GDN,-.32,0)
@clip('f13','Side-to-Side Pick-Up Grounders')
def f13():a,p,B,cs=rally([P(GDN,.62),P(GDN,-.62),P(GDN,.62)],2.6,[P(READYG,0),P(READYG,.35),P(READYG,-.35)],flight=.85,hold=.62,gap=.3);return dict(men=[MAN(a,skin=2),dict(a=p,no=12,skin=1)],things=[B],floor='dirt',shots=rshots(a,cs[:3],('Shuffle to your left. Beat the ball to the spot and field it out front.','Toss it back, then shuffle right for the next one.','20 total. Keep your feet moving.'),ends=.5))
@clip('v46','Ozzie Drill (Quick Rolls on Knees)')
def v46():a,p,B,cs=rally([KGF,KGB,KGF,KGB],2.2,KNEE,flight=.42,hold=.40,back=.36,gap=.26,tossh=.42);return dict(men=[MAN(a,skin=0),dict(a=p,no=12,skin=2)],things=[B,at('pad',0,-.02,-.12)],floor='dirt',shots=rshots(a,cs,('Kneel on a pad, hands out front. Reach left and pick it.','Flip it right back, then reach across for the backhand.','Fast and smooth. Quick rolls, left and right.')))
SHF=P(FOREH,hip=(.06,.52,-.02),hL=(.26,.16,.46));SHB=P(BACKH,hip=(-.08,.52,.0),hL=('w',-.34,.16,.50))
@clip('f5','Short Hop Catches')
def f5():a,p,B,cs=rally([SHF,SHF,SHB,SHB],2.9,READYG,kind='bounce',flight=.52,hold=.6,up=True);return dict(men=[MAN(a,skin=1),dict(a=p,no=12,skin=0)],things=[B],floor='dirt',shots=[S(cs[0]-.55,cs[0]+.35,4.6,46,'Go get it right after it bounces. One hand, off your glove-side foot.',SLOW,el=7,hold=.5,who=[0]),S(cs[2]-.55,cs[2]+.35,4.6,34,'Backhand: turn the glove over and push out through the ball.',SLOW,el=7,hold=.5,who=[0]),S(0,cs[3]+.5,None,62,'10 forehand, then 10 backhand. Little bounce in your feet.',FULL,el=11,balls=True)])
BHS=P(GDN,fL=(.36,0,.06),fR=(-.36,0,.0),hip=(0,.47,-.10),hR=(-.03,.15,.50),oR=((0,-.9,.6),(0,.5,.85)),hL=(.16,.34,.34),oL=None,**BR);BH2=dict(BHS,hL=(.05,.16,.50),oL=((-.1,-.9,.6),(-.3,.5,.85)),hR=(-.05,.16,.50),oR=((.1,-.9,.6),(.3,.5,.85)),sL='open')
BHR=P(READYG,fL=(.36,0,.06),fR=(-.36,0,.0),**BR)
@clip('v45','Bare-Hand Short Hop Picks')
def v45():a,p,B,cs=rally([BHS,BHS,BH2],2.8,BHR,kind='bounce',bare=True,flight=.52,hold=.55,up=True,ball='tennis');return dict(men=[dict(a=a,skin=2),dict(a=p,no=12,skin=1)],things=[B],floor='dirt',shots=[S(cs[0]-.55,cs[0]+.35,5,44,'Wide stance, no glove, fingers pointing down.',SLOW,el=7,hold=.5,who=[0]),S(cs[2]-.55,cs[2]+.35,5,20,'Pick back through the ball. Then do it with two hands.',SLOW,el=7,hold=.5,who=[0]),S(0,cs[2]+.6,None,62,'Soft hands. See it off the ground.',FULL,el=11,balls=True)])
GD2=P(GDN,hip=(0,.50,-.08),hL=(.05,.15,.48),hR=(-.05,.24,.48))
@clip('v49','Pancake Glove Short Hops')
def v49():a,p,B,cs=rally([GD2]*3,2.9,READYG,kind='bounce',flight=.52,hold=.6,up=True,ball='tennis');return dict(men=[MAN(a,skin=0),dict(a=p,no=12,skin=2)],things=[B],floor='dirt',shots=rshots(a,cs[:3],('Wait for the short hop with your glove flat and open.','Come through the ball. Bare hand covers it every time.','Two hands. 20 reps.'),az=(40,30,62)))
@clip('v47','Feed the Chickens')
def v47():
    n=4;zs=[0,-.75,-1.5,-2.25];ps=[P({**SHF,'hL':(.26,.16,.46)},0,z) if i%2==0 else P({**SHB,'hL':(-.10,.16,.52),'oL':((.25,-.75,.75),(.6,.55,.6))},0,z) for i,z in enumerate(zs)];bs=[P(READYG,0,z+.35 if i else z) for i,z in enumerate(zs)]
    a,p,B,cs=rally(ps,3.0,bs,kind='bounce',flight=.5,hold=.45,back=.4,gap=.2,up=True)
    # the helper walks in as the fielder backs up
    t=np.arange(p.n)/FPS;w=np.interp(t,[0,.6,cs[-1]+.3],[0,0,2.1]);from d_run import cyc
    wk=runpath([(0,3.3),(0,3.0),(0,.9)],[0,.8,cs[-1]+.6],still=P(STAND,sL='relax'),shape=('relax','relax')).move() if 0 else None
    A,L=[],[];sp=.55;ks=helper2([(c-.5,c+.85) for c in cs],p.T,up=True);k2=[];stp=np.arange(0,p.T,.42)
    for t_,d in ks:
        z=float(np.interp(t_,[0,.6,cs[-1]+.3],[0,0,2.1]));s=1 if int(t_/.36)%2 else -1;k2.append((t_,P(d,0,z,fL=(.13,0,.16*s),fR=(-.13,0,-.16*s))))
    H=face(keys(*k2,seed=3),3.0);H=join(H,hold(H,max(0,a.n-H.n)/FPS+.1),mix=.03);B2=Thing('ball',a.n);la=a.hand('L',POCKET);prev=0
    for c in cs:
        r=c-.5;o=c+.45;bk=o+.4;B2.held(prev,r,H,'R');l=la[int(round(c*FPS))];q=B2.p[int(round(r*FPS))];u=q-l;u[1]=0;u/=np.linalg.norm(u);b=l+u*.2;b[1]=.037;B2.fly(r,r+.39,b,rps=2);B2.fly(r+.39,c,l,rps=3);B2.held(c,o-.3,a,'L',off=POCKET);B2.held(o-.3,o,a,'R');B2.swap(c+.08,o-.16,a,'L',a,'R');B2.fly(o,bk,H.hand('R',FBALL['R'])[int(round(bk*FPS))],rps=2);prev=bk
    B2.held(prev,a.T,H,'R');return dict(men=[MAN(a,skin=1),dict(a=H,no=12,skin=0)],things=[B2],floor='dirt',shots=[S(cs[0]-.6,cs[0]+.8,5.2,50,'Your partner walks at you, tossing short hops. Pick it and toss it back.',SLOW,el=9,balls=True),S(cs[1]-.75,cs[1]+.55,5.2,62,'Keep backpedaling. Forehand, then backhand.',SLOW,el=8,who=[0]),S(cs[1]-.7,cs[3]+.6,None,44,'Keep going for 30 seconds.',FULL,el=10,balls=True,pad=.97)])
# ---------- by yourself ----------
@clip('v40','Drop-and-Pick Short Hops')
def v40():
    f=P(SHF,look='ball');b=P(SHB,look='ball');up=lambda p,x:{**p,'hip':(p['hip'][0],.60,p['hip'][2]),'pitch':20,'bend':22,'hR':(x,.66,.46),'oR':((0,-.3,1),(0,-1,-.2)),'sR':'ball','hL':(.22,.36,.34) if x>-.2 else (-.02,.36,.36),'oL':((0,-.6,1),(0,.85,.55)),'sL':'g_open'}
    ks=[];ev=[];t=.5
    for i,(p,x) in enumerate(((f,.16),(f,.16),(b,-.26),(b,-.26))):
        if i==0:ks.append(K(0,up(p,x)))
        ks+=[K(t,up(p,x)),K(t+.06,up(p,x),sR='open'),K(t+.42,p,hR=(-.22,.50,.10),sR='open'),K(t+.56,p,hR=(-.22,.50,.10),sR='open')];ev.append((t,t+.50));q=((b if i==1 else p),(-.26 if i>=1 else .16));ks+=[K(t+1.05,{**up(*q),'hL':(.02,.60,.36),'hR':(-.02,.64,.36),'sL':'g_mid'}),K(t+1.45,up(*q))];t+=1.6
    a=keys(*ks,off=GO,look=np.repeat([[0,.1,.6]],2,0));B=Thing('ball',a.n);pr=0;R_=a.hand('R',FBALL['R']);L=a.hand('L',POCKET)
    for t0,c in ev:
        B.held(pr,t0,a,'R');l=L[int(c*FPS)];q=R_[int(t0*FPS)];b_=np.array([l[0]*.75+q[0]*.25,.037,l[2]*.75+q[2]*.25+.03]);tb=t0+np.sqrt(2*(q[1]-.037)/9.81);B.fly(t0,tb,b_,rps=.5);B.fly(tb,c,l,rps=1);B.held(c,c+.35,a,'L',off=POCKET);B.held(c+.75,c+.76,a,'R');B.swap(c+.35,c+.75,a,'L',a,'R');pr=c+.75
    B.held(pr,a.T,a,'R');a2=keys(*ks,off=GO,look=B.p.copy());return dict(men=[MAN(a2,skin=1)],things=[B],floor='dirt',shots=[S(.35,1.35,5,46,'Drop the ball in front of you and pick it right after it hits.',SLOW,el=8,hold=.4),S(3.55,4.6,5,28,'Now backhand. Short and firm, no swiping.',SLOW,el=8,hold=.4),S(0,6.6,None,40,'Forehand, then backhand.',FULL,el=10)])
@clip('f16','Glove-to-Hand Transfers')
def f16():
    b=P(STAND,look=(0,-.02,1));g=dict(b,hL=(.08,1.0,.30),oL=((-.5,.75,.35),(-.75,-.3,-.5)),hR=(-.02,1.02,.30),oR=((.65,.4,.45),(.6,-.15,-.7)),sL='g_mid',sR='ball');o=dict(b,hL=(.12,1.0,.30),oL=((-.2,.95,.2),(-.5,-.1,.6)),hR=(-.20,1.06,.20),oR=((.1,1,.1),(.3,-.1,1)),sR='ball',sL='g_open')
    ks=[K(0,dict(g,sR='open'))];ev=[];t=.5
    for i in range(5):ks+=[K(t,g),K(t+.12,g),K(t+.42,o),K(t+.62,o),K(t+.92,dict(g,sL='g_open')),K(t+1.02,dict(g,sR='open')),K(t+1.25,dict(g,sR='open',hR=(-.07,1.02,.30)))];ev.append(t);t+=1.3
    a=keys(*ks,off=GO);B=Thing('ball',a.n).held(0,a.T,a,'L',off=POCKET)
    for t in ev:B.held(t+.12,t+.95,a,'R');B.swap(t,t+.14,a,'L',a,'R');B.swap(t+.94,t+1.04,a,'R',a,'L',FBALL['R'],POCKET)
    k=dict(el=10,at=(-.02,1.12,.12),dist=1.9,fov=24);return dict(men=[MAN(a,skin=2)],things=[B],shots=[S(.3,1.0,4.6,-18,'Turn your glove toward your throwing hand.',SLOW,**k),S(1.0,1.9,4.6,-18,'Pull the ball out with two fingers across the seams.',SLOW,**k),S(1.9,7.6,None,16,'Count clean grips for 30 seconds. 3 rounds.',FULL,el=6,at=(0,1.0,.1),dist=3.0)])
@clip('f14','Glove Flips for Soft Hands')
def f14():
    b=P(STAND,sR='relax',hR=(-.24,.82,.14),look='ball');dn=dict(hL=(.06,.98,.42),oL=((-.25,.05,1),(0,-1,.05)),sL='g_shut');u=dict(hL=(.06,1.05,.42),oL=((-.25,.10,1),(0,-1,.1)),sL='g_shut');ct=dict(hL=(.06,1.0,.42),oL=((-.25,.25,1),(0,1,-.2)),sL='g_open');BK_=hoff('L',.02,.13,-.055);ks=[K(0,b,**ct)];ev=[];t=.7;ks=[K(0,b,**dn),K(.35,b,**dn)]
    for i in range(5):ks+=[K(t-.12,b,**{**dn,'hL':(.06,.93,.42)}),K(t,b,**u),K(t+.24,b,**{**ct,'hL':(.06,1.03,.42)}),K(t+.42,b,**ct),K(t+.52,b,**{**ct,'hL':(.06,.97,.42),'sL':'g_mid'}),K(t+.70,b,**ct)];ev.append((t,t+.44));t+=1.4;ks+=[K(t-.44,b,**dn),K(t-.3,b,**dn)]
    a=keys(*ks,off=GO,look=np.repeat([[.05,1.1,.45]],2,0));B=Thing('ball',a.n).held(0,ev[0][0],a,'L',off=BK_)
    for i,(t0,c) in enumerate(ev):
        B.held(c,c+.35,a,'L',off=POCKET);B.fly(t0,c,rps=1);nx=ev[i+1][0] if i<4 else a.T
        B.held(c+.75,nx,a,'L',off=BK_);B.fly(c+.35,c+.76,rps=1)
    k=dict(el=8,at=(.05,1.08,.2),dist=2.4,fov=24);return dict(men=[MAN(a,skin=0)],things=[B],shots=[S(.3,1.35,5,24,'Squeeze your glove shut and rest the ball on the outside.',SLOW,**k),S(1.35,2.7,5,24,'Pop it up, turn the glove over and catch it soft.',SLOW,**k),S(1.9,7.0,None,40,'Flip it again as soon as it lands. 30 flips.',FULL,el=8,at=(0,.98,.1),dist=3.1)])
def footkeys(c,taps=0,thr=True,x=0,z=0,z0=-.75,t0=.35,rest=.5):
    """right, left, field; right, left, throwing position. No ball"""
    ks=appr(c,x,z,z0,t0=t0);t=c
    for i in range(taps):ks+=[K(t+.14,P(GDN,x,z,hL=(.05,.17,.38))),K(t+.27,P(GDN,x,z))];t+=.27
    ks+=[K(t+.15,P(GDN,x,z,sL='g_mid',hR=(.02,.13,.43))),K(t+.50,P(UPB,x,z,fL=(.31,0,.10),fR=(-.29,0,-.05)))]
    if thr:ks+=[K(t+.95,sideways(fR=(x-.02,0,z+.42),fL=(x+.02,0,z+.70),hip=(x,.72,z+.55)),first='R'),K(t+1.25,sideways(fR=(x-.02,0,z+.42),fL=(x+.0,0,z+.98),hip=(x,.70,z+.64),hL=(.44,1.10,.14),hR=(-.40,1.14,-.06),oL=None)),K(t+1.25+rest,sideways(fR=(x-.02,0,z+.42),fL=(x+.0,0,z+.98),hip=(x,.70,z+.64),hL=(.44,1.10,.14),hR=(-.40,1.14,-.06),oL=None))];t+=1.25
    return ks,t+rest
@clip('f15','Ground Ball Footwork, No Ball')
def f15():
    c=1.5;ks,T=footkeys(c);a=keys(*[(t,{**d,'look':(0,-.35,1) if d['look']=='ball' else d['look'],'sR':'relax' if d['sR']=='ball' else d['sR']}) for t,d in ks],off=GO);return dict(men=[MAN(a,skin=1)],set='room',things=[],shots=[S(.3,c+.05,5,44,'Right foot, left foot, field a pretend ball out front.',SLOW,hold=.5),S(c+.05,T,5.4,-50,'Bring it to your belly. Right foot, left foot, throwing position.',SLOW,hold=.5),S(0,T,None,60,'15 reps. Smooth, not rushed.',FULL,el=10),S(0,T,None,-36,'15 reps. Smooth, not rushed.',FULL,el=10)])
@clip('v41','Right-Left, Tap-Tap')
def v41():
    c=1.4;ks,T=footkeys(c,2);a=keys(*[(t,{**d,'look':(0,-.35,1) if d['look']=='ball' else d['look'],'sR':'relax' if d['sR']=='ball' else d['sR']}) for t,d in ks],off=GO);return dict(men=[MAN(a,skin=2)],things=[],floor='dirt',shots=[S(.25,c+.05,4.6,50,'Step right, then left, into your fielding position.',SLOW),S(c-.05,c+.6,4.4,84,'Flat back. Tap your glove on the ground twice.',SLOW,el=6),S(c+.6,T,3.4,-50,'Then right-left and a fake throw.',SLOW),S(0,T,None,56,'10 with taps, then add the fake throw.',FULL,el=10)])
@clip('f6','Ground Ball Footwork Around Cones')
def f6():
    c=1.75;ks,T=footkeys(c,z0=-1.0);ks=[(t,d) for t,d in ks if t<=c+.55];r=c+1.35;ks+=stepthrow(r-.60,r,.62,(-.02,.42));a0=lambda lk:keys(*ks,off=GO,look=lk);G=glove_at([k for k in ks],c);T=ks[-1][0];p=face(feeder('roll',.7,T),6.4);G[1]=max(G[1],.037);B=rolled(int(round(T*FPS))+1,p,.7,c,G);a=throw(a0(B.p.copy()),r,.5,.6,ramp=(.2,.3));a.shape[:int((c+.35)*FPS),3:]=a0(B.p.copy()).shape[:int((c+.35)*FPS),3:];B.held(c,c+.5,a,'L',off=POCKET);B.held(c+.5,r-.012,a);B.swap(c+.2,c+.5,a,'L',a,'R')
    p=join(cut(p,0,1.6),face(catcher_of(r+.42-1.6+.2,T,1.1),6.4),mix=.2);B.held(r+.42,T,p,'L',pocket=True);B.fly(r-.012,r+.42,rps=14,spin=(-1,0,0));C=[at('cone',.62,0,-.55),at('cone',-.62,0,-.55),at('cone',.75,0,.25)] if 0 else [at('cone',0,0,-1.55),at('cone',-.80,0,.25),at('cone',.80,0,.25)]
    return dict(men=[MAN(a,skin=0),MAN(p,**PT)],things=[B,*C],floor='dirt',shots=[S(.4,c+.08,5,44,'Start at the back cone. Right foot, left foot, field it at the front.',SLOW,el=12,who=[0],hold=.4),S(c+.08,r+.45,5.6,-58,'Right foot, left foot, throw. Your feet never stop.',SLOW,el=9,who=[0]),S(.2,r+.5,None,62,'10 with no ball, then 10 with a rolled ball.',FULL,el=14,who=[0]),S(0,T,None,154,'10 with no ball, then 10 with a rolled ball.',FULL,el=14,balls=True)])
if __name__=='__main__':
    import sys;build(sys.argv[1:])
