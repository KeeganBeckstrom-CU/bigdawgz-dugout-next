"""The pitcher from the stretch: every way he goes home or throws over, with both feet where a real pitcher puts them.
A right-hander's own space: +z is home, +x is first, -x (where he faces) is third, -z is second. Left-handers are mirrored.
The front edge of the rubber runs along z = -.15. `python3 moves.py out.png [names]` draws them the way a runner sees them.

What real moves look like (Little League University and USA Baseball on holding runners, Human Kinetics' Baserunning and Gold
Glove Baseball, Dustin Pease on left-handed moves, MLB umpire manual on stepping to a base):
- Home: the front heel comes up first and the back foot stays down on the rubber until the ball is on its way.
- A pitcher with his back to the runner has to move his BACK foot first: a jump turn, or a slower step back off the rubber.
- A pitcher facing the runner lifts the same leg either way. If the foot swings back past the rubber he must go home; if it stays
  in front, it can still step at the runner. He can also snap it: back foot off the rubber, quick sidearm flip.
- At second: a spin off the back foot toward his glove side, or the inside move, a full leg lift that keeps turning. The free foot may
  swing past the back of the rubber and he can still throw there (MLB rule 6.02(a)(1) comment: home, "except to throw to second base
  on a pick-off play"), so a good one is the same picture as his pitch until the knee either drives home or keeps coming around."""
from poses import *
FR=np.arange(92,280,2)
_ft=np.mean([fk(R.from_quat(PQ[f]).as_matrix(),PP[f])[BI('footR')] for f in range(92,140)],0)
REC=[(PQ[f]/np.linalg.norm(PQ[f],axis=-1)[:,None],PP[f]-[_ft[0],0,_ft[2]+.10]) for f in FR]
def turn(y,v):y=np.radians(y);return np.array([v[0]*np.cos(y)+v[2]*np.sin(y),v[1],-v[0]*np.sin(y)+v[2]*np.cos(y)])
def key(t,yaw=-90,hip=(0,.90,.12),hL=(.08,1.12,.27),hR=(-.08,1.15,.25),eL=(.6,-1,.2),eR=(-.6,-1,.2),knL=None,knR=None,**k):
    """hands, elbows and knees are given relative to the way his hips face"""
    b=np.array([hip[0],0,hip[2]]);kn=yaw if knL is None else knL;kr=yaw if knR is None else knR
    return t,spec(**{**dict(yaw=yaw,hip=hip,hL=b+turn(yaw,hL),hR=b+turn(yaw,hR),eL=turn(yaw,eL),eR=turn(yaw,eR),kL=turn(kn,(.12,0,1)),kR=turn(kr,(-.12,0,1)),fL=(.03,.076,.36),fR=(0,.076,-.10),tL=-70,tR=-90,bend=4,look=(-.25,-.03,1)),**k})
UP=dict(hR=(-.40,1.34,-.10),eR=(-1,.1,-.4),hL=(.42,1.28,.26),eL=(.6,-.7,-.1))      # arm short, hand on its way to the ear
EAR=dict(hR=(-.34,1.62,.02),eR=(-1,.2,-.1),hL=(.40,1.24,.30),eL=(.6,-.8,-.1))
LET=dict(hR=(.02,1.55,.62),eR=(-1,.1,.1),hL=(.26,1.02,.18),eL=(.8,-.6,-.6))
END=dict(hR=(.26,.88,.46),eR=(-.8,.2,.3),hL=(.30,1.0,.12),eL=(.8,-.5,-.6))
M={};REL={}
def move(n,rel,keys):M[n]=clip(keys);REL[n]=rel
F1=(1,0,.02)
# ---- back to the runner (a righty at first): the back foot has to go first
move('m_jump',.50,[key(0),key(.09,hip=(.01,.87,.11),fR=(0,.12,-.09),pR=34,look=(.1,-.03,1)),
 key(.21,yaw=-48,hip=(.05,.89,.08),fR=(-.01,.15,-.04),tR=-45,pR=20,fL=(.16,.13,.27),tL=-10,pL=18,look=(.8,0,.5),hR=(-.18,1.24,.18),hL=(.16,1.22,.26)),
 key(.31,yaw=-4,hip=(.11,.86,.02),fR=(-.03,.076,.0),tR=6,fL=(.38,.13,.10),tL=55,pL=-8,look=F1,**UP),
 key(.42,yaw=22,hip=(.26,.83,.02),fR=(-.03,.09,.0),tR=16,pR=14,fL=(.68,.076,.05),tL=74,look=F1,**EAR),
 key(.50,yaw=72,hip=(.36,.83,.03),fR=(-.02,.12,.0),tR=40,pR=34,fL=(.68,.076,.05),tL=78,bend=10,look=F1,**LET),
 key(.70,yaw=96,hip=(.46,.84,.03),fR=(.08,.14,.03),tR=70,pR=45,fL=(.68,.076,.05),tL=80,bend=24,look=F1,**END),
 key(1.05,yaw=92,hip=(.60,.90,.02),fR=(.52,.076,-.20),tR=84,fL=(.70,.076,.12),tL=84,bend=8,look=F1,hR=(-.20,1.0,.24),hL=(.20,1.05,.26))])
move('m_step',.80,[key(0),key(.12,hip=(.0,.89,.08),fR=(.0,.15,-.16),pR=22,look=(.2,-.03,1)),
 key(.27,yaw=-78,hip=(.02,.89,-.06),fR=(.02,.076,-.44),tR=-62,look=(.8,0,.5),hR=(-.18,1.10,.18),hL=(.12,1.12,.27)),
 key(.44,yaw=-30,hip=(.06,.88,-.12),fR=(.02,.076,-.44),tR=-20,fL=(.20,.17,.10),tL=10,pL=10,look=F1,hR=(-.40,1.0,-.16),eR=(-1,.2,-.6),hL=(.32,1.22,.28)),
 key(.62,yaw=8,hip=(.18,.85,-.16),fR=(.02,.08,-.44),tR=4,pR=8,fL=(.60,.09,-.14),tL=66,look=F1,**UP),
 key(.72,yaw=30,hip=(.27,.84,-.16),fR=(.02,.10,-.44),tR=20,pR=20,fL=(.66,.076,-.14),tL=76,look=F1,**EAR),
 key(.80,yaw=74,hip=(.36,.84,-.15),fR=(.03,.12,-.43),tR=42,pR=36,fL=(.66,.076,-.14),tL=78,bend=10,look=F1,**LET),
 key(1.0,yaw=96,hip=(.46,.85,-.14),fR=(.12,.14,-.40),tR=70,pR=45,fL=(.66,.076,-.14),tL=80,bend=22,look=F1,**END),
 key(1.3,yaw=92,hip=(.58,.90,-.18),fR=(.50,.076,-.40),tR=84,fL=(.68,.076,-.08),tL=84,bend=8,look=F1,hR=(-.20,1.0,.24),hL=(.20,1.05,.26))])
# ---- just stepping off: straight back, and the arms come down
M['m_off']=clip([key(0),key(.12,hip=(.0,.89,.08),fR=(.0,.15,-.17),pR=20),key(.28,yaw=-86,hip=(.0,.89,-.06),fR=(.02,.076,-.46),tR=-72,hR=(-.20,1.08,.20),hL=(.12,1.08,.26),look=(.1,-.03,1)),
 key(.55,yaw=-60,hip=(.02,.90,-.10),fR=(.02,.076,-.46),tR=-50,fL=(.05,.076,.12),tL=-40,hR=(-.30,.92,.10),hL=(.22,1.0,.24),look=(.4,-.03,1))])
# ---- the same back foot, all the way round to second (glove side)
F2=(.02,0,-1)
move('m_spin',.60,[key(0),key(.09,hip=(.01,.87,.11),fR=(0,.12,-.09),pR=34,look=(.1,-.03,1)),
 key(.22,yaw=-20,hip=(.06,.89,.07),fR=(.0,.15,-.03),tR=-10,pR=16,fL=(.26,.16,.18),tL=20,pL=14,look=(1,0,.1),hR=(-.18,1.24,.18),hL=(.16,1.22,.26)),
 key(.37,yaw=58,hip=(.06,.87,-.04),fR=(.0,.076,.02),tR=70,fL=(.28,.14,-.32),tL=110,pL=-6,look=(.5,0,-.8),**UP),
 key(.51,yaw=106,hip=(.03,.83,-.22),fR=(.0,.09,.02),tR=100,pR=14,fL=(.05,.076,-.66),tL=164,look=F2,**EAR),
 key(.60,yaw=160,hip=(.02,.83,-.32),fR=(.0,.12,.01),tR=128,pR=34,fL=(.05,.076,-.66),tL=168,bend=10,look=F2,**LET),
 key(.80,yaw=186,hip=(.01,.84,-.42),fR=(.0,.14,-.08),tR=160,pR=45,fL=(.05,.076,-.66),tL=170,bend=24,look=F2,**END),
 key(1.15,yaw=182,hip=(.0,.90,-.56),fR=(-.18,.076,-.50),tR=172,fL=(.12,.076,-.68),tL=176,bend=8,look=F2,hR=(-.20,1.0,.24),hL=(.20,1.05,.26))])
# ---- the leg lift he shows for everything: heel peels, knee comes up, foot hangs under it
def lift(back,lookH=(-.25,-.03,1)):
    b=dict(look=lookH,hL=(.07,1.20,.25),hR=(-.07,1.22,.22))
    return [key(0),key(.08,fL=(.02,.12,.35),pL=30,hip=(-.01,.90,.09)),key(.22,yaw=-94,hip=(-.04,.91,-.01),fL=(-.22,.40,.12-back*.10),tL=-80,pL=22,knL=-86,**b),
     key(.38,yaw=-98,hip=(-.05,.91,-.05),fL=(-.34,.60,-.02-back*.36),tL=-92,pL=14,knL=-88,**b)]
F3=(-1,0,.02)
# facing the runner (a lefty at first, drawn here as a righty at third): the foot stays in front and steps at him
move('m_lift',.84,lift(0)+[key(.50,yaw=-98,hip=(-.06,.90,-.04),fL=(-.40,.56,.04),tL=-88,pL=-10,look=(-.4,-.03,1),hL=(.08,1.2,.25),hR=(-.08,1.21,.22)),
 key(.64,yaw=-108,hip=(-.16,.87,-.02),fL=(-.56,.28,.14),tL=-84,pL=-18,look=(-.9,0,.5),**{**UP,'hL':(.26,1.24,.34)}),
 key(.75,yaw=-116,hip=(-.28,.83,.0),fL=(-.70,.076,.16),tL=-84,fR=(0,.09,-.10),pR=12,look=F3,**EAR),
 key(.84,yaw=-88,hip=(-.38,.83,.01),fL=(-.70,.076,.16),tL=-84,fR=(-.01,.12,-.10),pR=32,bend=10,look=F3,**LET),
 key(1.04,yaw=-72,hip=(-.48,.84,.03),fL=(-.70,.076,.16),tL=-84,fR=(-.10,.15,-.10),pR=45,bend=22,look=F3,**END),
 key(1.4,yaw=-88,hip=(-.64,.90,.0),fL=(-.72,.076,.16),tL=-86,fR=(-.60,.076,-.16),tR=-90,bend=8,look=F3,hR=(-.20,1.0,.24),hL=(.20,1.05,.26))])
# the good move: knee high, eyes on the catcher, the foot hanging right over the rubber but never past the back edge (z = -.30).
# Up to HUNG seconds it is the same picture as his pitch, then he steps at first as far toward home as he is allowed (under 45 degrees)
HUNG=.52
def hang():
    b=dict(hL=(.07,1.20,.25),hR=(-.07,1.22,.22))
    return [key(0),key(.08,fL=(.02,.12,.35),pL=30,hip=(-.01,.90,.09)),key(.22,yaw=-95,hip=(-.04,.91,-.01),fL=(-.22,.42,.08),tL=-82,pL=22,knL=-90,**b),
     key(.38,yaw=-101,hip=(-.05,.92,-.05),fL=(-.34,.64,-.13),tL=-94,pL=14,knL=-98,**b),key(HUNG,yaw=-102,hip=(-.05,.92,-.05),fL=(-.35,.65,-.15),tL=-95,pL=12,knL=-100,**b)]
move('m_hang',1.0,hang()+[key(.66,yaw=-102,hip=(-.08,.90,-.02),fL=(-.42,.52,.06),tL=-80,pL=-6,hL=(.08,1.2,.25),hR=(-.08,1.21,.22)),
 key(.80,yaw=-108,hip=(-.17,.87,.03),fL=(-.54,.26,.28),tL=-72,pL=-16,look=(-.5,-.02,.9),**{**UP,'hL':(.26,1.24,.34)}),
 key(.91,yaw=-114,hip=(-.28,.83,.08),fL=(-.62,.076,.36),tL=-72,fR=(0,.09,-.10),pR=12,look=F3,**EAR),
 key(1.0,yaw=-88,hip=(-.36,.83,.10),fL=(-.62,.076,.36),tL=-72,fR=(-.01,.12,-.10),pR=32,bend=10,look=F3,**LET),
 key(1.2,yaw=-72,hip=(-.44,.84,.13),fL=(-.62,.076,.36),tL=-74,fR=(-.10,.15,-.10),pR=45,bend=22,look=F3,**END),
 key(1.56,yaw=-88,hip=(-.58,.90,.12),fL=(-.64,.076,.36),tL=-80,fR=(-.54,.076,-.04),tR=-90,bend=8,look=F3,hR=(-.20,1.0,.24),hL=(.20,1.05,.26))])
# the snap: back foot hops off the rubber, sidearm flip
move('m_snap',.40,[key(0),key(.10,hip=(-.01,.87,.08),fR=(-.01,.15,-.18),pR=22,look=(-.5,-.02,.9),hR=(-.18,1.18,.18)),
 key(.22,yaw=-108,hip=(-.03,.86,-.02),fR=(.02,.076,-.40),tR=-100,fL=(-.06,.12,.26),tL=-80,look=F3,hR=(-.46,1.16,-.04),eR=(-1,-.1,-.5),hL=(.28,1.14,.30)),
 key(.32,yaw=-104,hip=(-.12,.84,-.05),fR=(.02,.09,-.40),tR=-98,pR=8,fL=(-.34,.076,.12),tL=-86,look=F3,hR=(-.52,1.26,.04),eR=(-1,.0,-.4),hL=(.32,1.10,.28)),
 key(.40,yaw=-82,hip=(-.18,.84,-.04),fR=(.01,.11,-.39),tR=-94,pR=24,fL=(-.34,.076,.12),tL=-86,look=F3,hR=(-.14,1.26,.60),eR=(-1,.0,.0),hL=(.26,1.0,.18),bend=8),
 key(.62,yaw=-70,hip=(-.24,.86,-.04),fR=(-.06,.12,-.36),tR=-90,pR=34,fL=(-.34,.076,.12),tL=-86,look=F3,hR=(.18,1.04,.50),eR=(-.8,.1,.2),hL=(.28,1.0,.14),bend=14),
 key(1.0,yaw=-86,hip=(-.30,.90,-.06),fR=(-.28,.076,-.26),tR=-90,fL=(-.36,.076,.12),tL=-88,look=F3,hR=(-.20,1.0,.24),hL=(.20,1.05,.26))])
# the inside move at second: a full lift that keeps turning
move('m_inside',1.03,lift(0)+[key(0.52,yaw=-122,hip=(-.05,.91,-.07),fL=(-.44,.56,-.20),tL=-124,pL=6,tR=-104,knL=-130,look=(-.6,-.02,.6),hL=(.08,1.2,.25),hR=(-.08,1.21,.22)),
 key(0.69,yaw=-190,hip=(-.03,.89,-.13),fL=(-.34,.40,-.50),tL=-170,tR=-150,pR=8,knL=-190,look=(-1,0,-.5),hL=(.14,1.2,.28),hR=(-.20,1.20,.16)),
 key(0.84,yaw=-236,hip=(-.02,.86,-.20),fL=(-.12,.18,-.66),tL=-186,tR=-220,pR=4,knL=-220,look=F2,**UP),
 key(0.93,yaw=-250,hip=(-.01,.83,-.28),fL=(.0,.076,-.72),tL=-194,tR=-250,pR=12,knL=-215,look=F2,**EAR),
 key(1.03,yaw=-202,hip=(.0,.83,-.38),fL=(.0,.076,-.72),tL=-192,tR=-232,pR=34,fR=(0,.12,-.11),knL=-195,bend=10,look=F2,**LET),
 key(1.27,yaw=-176,hip=(.0,.84,-.48),fL=(.0,.076,-.72),tL=-190,tR=-200,pR=45,fR=(0,.14,-.18),knL=-190,bend=24,look=F2,**END),
 key(1.66,yaw=-178,hip=(.0,.90,-.62),fL=(.08,.076,-.74),tL=-184,tR=-186,fR=(-.20,.076,-.58),bend=8,look=F2,hR=(-.20,1.0,.24),hL=(.20,1.05,.26))])
# ---- going home: my legs until he strides, the recorded pitch above them and all of it after
def smooth(a,b,x):x=np.clip((x-a)/(b-a),0,1);return x*x*(3-2*x)
def slerp(a,b,t):
    s=np.where((a*b).sum(-1)<0,-1,1)[:,None];q=a*(1-t)+b*s*t;return q/np.linalg.norm(q,axis=-1)[:,None]
def recorded(i):
    i=np.clip(i,0,len(REC)-1.001);k=int(i);t=i-k;return slerp(REC[k][0],REC[k+1][0],t),REC[k][1]*(1-t)+REC[k+1][1]*t
def home(front,start,speed,n,legs,out,feet):
    """front: the start he poses; then the recording from frame `start`, with the front foot steered along `feet`"""
    o=[];FT=PC([f[0] for f in feet],np.array([f[1] for f in feet]),axis=0);end=feet[-1][0]
    for j in range(n):
        t=j/30;q,r=recorded(start+(t-legs)*speed if t>legs else start)
        w=smooth(out[0],out[1],t);a=front[min(j,len(front)-1)];q=slerp(np.asarray(a[0]),q,w);r=np.asarray(a[1])*(1-w)+r*w
        if t<end:
            k=1-smooth(end-.14,end,t);X=R.from_quat(q).as_matrix();P=fk(X,r);v=FT(t);keep=q.copy()
            limb(X,P[BI('thighL')],'thighL','shinL','footL',v[:3],(-1,.12,.25),X[0]);f=eul(v[3],v[4],0)@eul(5,0,0).T;X[BI('footL')]=f;X[BI('toeL')]=f
            q=slerp(keep,R.from_quat(R.from_matrix(X).as_quat()).as_quat(),k)
        o.append((q,r))
    return o
def going(back):
    f=lift(back);return clip(f+[key(.9,**{'yaw':-98,'hip':(-.05,.91,-.05),'fL':(-.34,.60,-.02-back*.36),'tL':-92})])
z0=-.02
# the recording lets go at its 54th picture
M['m_home']=home(going(1),24,(54-24)/.54,48,.36,(.34,.64),[(0,(.03,.076,.36,-70,0)),(.08,(.02,.12,.35,-70,30)),(.22,(-.22,.42,.04,-82,22)),(.38,(-.36,.62,-.34,-96,14)),(.50,(-.40,.56,-.26,-92,10)),(.62,(-.46,.34,.36,-60,4)),(.74,(-.46,.16,.84,-30,-4)),(.84,(-.42,.09,1.04,-14,0))]);REL['m_home']=.90
M['m_slide']=home(clip([key(0),key(.5,hip=(-.04,.88,.10))]),27,(54-27)/.52,40,.05,(.0,.26),[(0,(.03,.076,.36,-70,0)),(.08,(.02,.12,.38,-66,22)),(.24,(-.14,.15,.60,-52,8)),(.40,(-.34,.12,.92,-28,-6)),(.50,(-.42,.08,1.04,-14,0))]);REL['m_slide']=.57
# the same hang, and then the foot does swing past the back edge: now he has to go home
_h=[(k[0],k[1]) for k in hang()]
_f=clip(_h+[key(1.1,yaw=-102,hip=(-.05,.92,-.05),fL=(-.35,.65,-.15),tL=-95,pL=12,knL=-100,hL=(.07,1.20,.25),hR=(-.07,1.22,.22))])
M['m_hung']=home(_f,24,(54-24)/.54,54,.54,(HUNG,.82),
 [(0,(.03,.076,.36,-70,0)),(.08,(.02,.12,.35,-70,30)),(.22,(-.22,.42,.08,-82,22)),(.38,(-.34,.64,-.13,-94,14)),(HUNG,(-.35,.65,-.15,-95,12)),(.62,(-.38,.60,-.36,-96,12)),(.70,(-.41,.53,-.20,-90,9)),(.80,(-.46,.34,.36,-60,4)),(.92,(-.46,.16,.84,-30,-4)),(1.02,(-.42,.09,1.04,-14,0))]);REL['m_hung']=1.08
M['m_hung']=[(slerp(np.asarray(_f[min(j,len(_f)-1)][0]),q,w),np.asarray(_f[min(j,len(_f)-1)][1])*(1-w)+np.asarray(r)*w) for j,(q,r) in enumerate(M['m_hung']) for w in [smooth(HUNG-.02,HUNG+.15,j/30)]]
# the good inside move: his own pitch, eyes on the catcher, foot back past the rubber, and only then around to second
LATE=.46
_g=clip([key(0),key(.38,yaw=-98,hip=(-.05,.91,-.05),fL=(-.36,.62,-.34),tL=-96,pL=14,knL=-90),
 key(.60,yaw=-124,hip=(-.05,.91,-.08),fL=(-.42,.56,-.36),tL=-126,pL=6,tR=-106,knL=-134,look=(-.6,-.02,.6),hL=(.08,1.2,.25),hR=(-.08,1.21,.22)),
 key(.76,yaw=-190,hip=(-.03,.89,-.13),fL=(-.34,.40,-.52),tL=-170,tR=-150,pR=8,knL=-190,look=(-1,0,-.5),hL=(.14,1.2,.28),hR=(-.20,1.20,.16)),
 key(.91,yaw=-236,hip=(-.02,.86,-.20),fL=(-.12,.18,-.66),tL=-186,tR=-220,pR=4,knL=-220,look=F2,**UP),
 key(1.0,yaw=-250,hip=(-.01,.83,-.28),fL=(.0,.076,-.72),tL=-194,tR=-250,pR=12,knL=-215,look=F2,**EAR),
 key(1.1,yaw=-202,hip=(.0,.83,-.38),fL=(.0,.076,-.72),tL=-192,tR=-232,pR=34,fR=(0,.12,-.11),knL=-195,bend=10,look=F2,**LET),
 key(1.34,yaw=-176,hip=(.0,.84,-.48),fL=(.0,.076,-.72),tL=-190,tR=-200,pR=45,fR=(0,.14,-.18),knL=-190,bend=24,look=F2,**END),
 key(1.73,yaw=-178,hip=(.0,.90,-.62),fL=(.08,.076,-.74),tL=-184,tR=-186,fR=(-.20,.076,-.58),bend=8,look=F2,hR=(-.20,1.0,.24),hL=(.20,1.05,.26))])
M['m_late']=[(slerp(np.asarray(M['m_home'][min(j,47)][0]),np.asarray(q),w),np.asarray(M['m_home'][min(j,47)][1])*(1-w)+np.asarray(r)*w) for j,(q,r) in enumerate(_g) for w in [smooth(LATE-.06,LATE+.14,j/30)]];REL['m_late']=1.10
def check():
    """The two feet tell the truth: which one leaves the ground first, and which side of the rubber the front one ends up on."""
    for n,c in M.items():
        P=[fk(R.from_quat(q).as_matrix(),r) for q,r in c];L=np.array([p[BI('footL')] for p in P]);B=np.array([p[BI('footR')] for p in P])
        up=lambda F:next((i for i in range(len(F)) if np.linalg.norm(F[i]-F[0])>.035),99);back_first=n in('m_jump','m_step','m_spin','m_snap','m_off')
        assert (up(B)<up(L))==back_first,(n,up(B),up(L))
        if n in('m_home','m_slide','m_lift','m_inside','m_late','m_hang','m_hung'):assert np.abs(B[:int((.2 if n=='m_slide' else .45)*30)]-B[0]).max()<.05,(n,'the back foot slid')
        if n in('m_home','m_hung','m_late'):assert L[:22,2].min()<-.27,(n,L[:22,2].min())
        if n=='m_lift':assert L[:,2].min()>-.15
        if n=='m_hang':   # the balk rule: no part of the foot past the back edge, and a step nearer first than home
            T=np.array([p[BI('toeL')] for p in P]);assert min(L[:,2].min(),T[:,2].min())-.05>-.30,(n,L[:,2].min(),T[:,2].min())
            s=L[int(REL[n]*30)]-B[0];assert -s[0]>abs(s[2]),(n,'more than 45 degrees',s)
        if n in REL and n not in('m_home','m_slide','m_hung'):   # a step has to gain ground toward the base he throws to
            to=np.array({'m_jump':(1,0,0),'m_step':(1,0,0),'m_spin':(0,0,-1),'m_inside':(0,0,-1),'m_late':(0,0,-1)}.get(n,(-1,0,0)));k=int(REL[n]*30);assert (L[k]-L[0])@to>.28,(n,L[k]-L[0])
# until he commits, nobody could tell the good move from the pitch
_a,_b=[np.array([fk(R.from_quat(q).as_matrix(),r) for q,r in M[n][:int(HUNG*30)]]) for n in('m_hang','m_hung')];print('good move, biggest difference before he commits: %.3f m'%np.abs(_a-_b).max());assert np.abs(_a-_b).max()<.02
_a,_b=[np.array([fk(R.from_quat(q).as_matrix(),r) for q,r in M[n][:int(LATE*30)]]) for n in('m_late','m_home')];print('good inside move, biggest difference before he commits: %.3f m'%np.abs(_a-_b).max());assert np.abs(_a-_b).max()<.03
check()
if __name__=='__main__':
    from PIL import Image,ImageDraw
    I=[];names=sys.argv[2:] or list(M);N=int(os.environ.get("N",9))
    for n in names:
        c=M[n];eye=(4,1.5,.05) if n in('m_jump','m_step','m_off') else (-4,1.5,.05) if n in('m_lift','m_snap','m_hang','m_hung') else (.3,1.5,-4) if n in('m_spin','m_inside','m_late') else (-4,1.5,.05)
        for i in np.linspace(0,min(len(c)-1,int(REL.get(n,.55)*30+7)),N).astype(int):
            im=Image.fromarray(shot(*c[i],'pitcher',eye=eye,at=(0,.85,.1),w=190,h=250,tall=2.2));ImageDraw.Draw(im).text((4,4),f'{n} {i/30:.2f}',fill=(255,255,255));I.append(np.array(im))
    sheet(I,N,sys.argv[1])
