"""Hand shapes: 30 finger turns each (left thumb..pinky, right thumb..pinky), every joint relative to the one before it."""
from kid import *
from gear import hframe,nrm
def shape(f,th,spread=(0,0,0,0),opp=0,glove=None):
    """f: 4 fingers x (knuckle, middle, tip) bend in degrees; th: thumb's three bends; opp: how far the thumb swings across the palm"""
    out=[]
    for s in 'LR':
        wr,a,fw,p=hframe(s);J=lambda n:BH[BI(n+s)]
        for i in range(1,6):
            for j in(1,2,3):
                b='finger%d-%d.%s'%(i,j,s);d=nrm(tl[b]-hd[b])
                if glove:q=R.from_rotvec(fw*0)
                if glove:
                    th_,fi_,cup=glove;hand=np.sign(np.dot(np.cross(a,fw),p))
                    q=R.identity()
                    if i==1 and j==1:q=R.from_rotvec(nrm(np.cross(a,p))*np.radians(th_))
                    if i==3 and j==1:q=R.from_rotvec(nrm(np.cross(fw,p))*np.radians(fi_))
                elif i==1:
                    ax=nrm(np.cross(d,nrm(p-a*.35)));q=R.from_rotvec(ax*np.radians(th[j-1]))
                    if j==1:q=R.from_rotvec(nrm(np.cross(a,p))*np.radians(opp))*q
                else:
                    ax=nrm(np.cross(d,p));q=R.from_rotvec(ax*np.radians(f[i-2][j-1]))
                    if j==1:q=R.from_rotvec(nrm(np.cross(fw,a))*np.radians(spread[i-2]))*q
                out.append(q.as_quat())
    return np.array(out)
A4=lambda *x:[x]*4
SH={}
SH['open']=shape(A4(2,3,2),(0,0,0));SH['relax']=shape([(18,24,14),(22,28,16),(26,32,18),(30,34,18)],(8,12,10),opp=10)
SH['fist']=shape(A4(78,96,62),(30,42,40),opp=38);SH['grip']=shape(A4(58,84,44),(24,34,30),opp=42)
SH['ball']=shape([(14,24,18),(14,24,18),(56,70,44),(66,78,44)],(18,28,26),spread=(5,-3,-4,-4),opp=52)
SH['splay']=shape(A4(6,10,6),(0,0,0),spread=(9,2,-6,-14));SH['point']=shape([(0,2,2),(80,96,62),(80,96,62),(80,96,62)],(30,42,40),opp=38)
SH['claw']=shape(A4(28,44,26),(6,18,14),spread=(8,2,-5,-12),opp=16);SH['change']=shape([(34,56,34),(12,22,16),(12,22,16),(40,54,32)],(18,36,34),spread=(12,2,-2,-12),opp=50)
SH['two']=shape([(8,14,10),(8,14,10),(80,96,62),(80,96,62)],(34,44,40),spread=(2,-3,0,0),opp=50);SH['thumb']=shape(A4(80,96,62),(-14,-4,-4))
SH['g_open']=shape(0,0,glove=(-6,-4,0));SH['g_mid']=shape(0,0,glove=(14,12,0));SH['g_shut']=shape(0,0,glove=(52,34,0))
SH['pinch']=shape([(48,44,22),(40,50,26),(48,54,30),(54,58,30)],(18,26,20),opp=40)
# ---------- grips: every fingertip is put on the ball by a small solver ----------
def ongrip(C,want,start,bend=(75,100,70)):
    """C: ball centre in the hand (thumb side, along fingers, out of the palm). want: for each finger, which way from the ball's centre its tip touches"""
    from scipy.optimize import least_squares
    r=.0366;pad=(.0095,.0078,.0078,.0075,.0068);out=[]
    for s in 'LR':
        wr,a,fw,p=hframe(s);B=np.stack([a,fw,p]);c=wr+np.array(C)@B
        for i in range(1,6):
            bs=['finger%d-%d.%s'%(i,j,s) for j in(1,2,3)];P=[hd[b] for b in bs]+[tl[bs[2]]];d=[nrm(P[k+1]-P[k]) for k in range(3)]
            ax1=nrm(np.cross(d[0],p)) if i>1 else nrm(np.cross(d[0],nrm(p-a*.35)));sp=nrm(np.cross(fw,a)) if i>1 else nrm(np.cross(a,p));tw=d[0]
            def qs_(x):
                o=[R.from_rotvec(sp*np.radians(x[3]))*R.from_rotvec(ax1*np.radians(x[0]))]
                if i==1:o[0]=o[0]*R.from_rotvec(tw*np.radians(x[4]))
                for k in(1,2):o.append(R.from_rotvec(nrm(np.cross(d[k],p) if i>1 else np.cross(d[k],nrm(p-a*.35)))*np.radians(x[k])))
                return o
            def pts(x):
                q=R.identity();X=[P[0]]
                for k,o in enumerate(qs_(x)):q=q*o;X.append(X[-1]+q.apply(P[k+1]-P[k]))
                return X
            t=c+(nrm(want[i-1])*(r+pad[i-1]))@B;st=np.array(start[i-1],float)
            def cost(x):
                X=pts(x);e=list((X[3]-t)*260);
                for u,v in((0,1),(1,2),(2,3)):
                    for w in(.3,.6,.9):e.append(max(0,r+pad[i-1]-np.linalg.norm(X[u]*(1-w)+X[v]*w-c))*600)
                return e+list((x-st)*.006)
            lo=[-25,0,-8,-38,-1] if i>1 else [-40,-20,-20,-20,-60];hi=[95,110,75,38,1] if i>1 else [70,70,75,95,60];x=least_squares(cost,np.clip(st,np.array(lo)+.1,np.array(hi)-.1),bounds=(lo,hi)).x
            if s=='R':print('finger',i,'off by %.0f mm'%(np.linalg.norm(pts(x)[3]-t)*1000),x.round())
            out+=[o.as_quat() for o in qs_(x)]
    return np.array(out)
f0=(20,30,20,0,0);C0=(.006,.112,.047)
SH['ball']=ongrip(C0,((.35,-.35,.87),(.42,.75,-.50),(-.10,.80,-.58),(-.80,.35,-.35),(-.88,-.15,.10)),((20,20,20,50,0),f0,f0,(50,60,40,0,0),(60,70,40,0,0)))
SH['two']=ongrip(C0,((.20,-.35,.90),(.26,.72,-.62),(-.10,.76,-.63),(-.80,.35,-.35),(-.88,-.15,.10)),((20,20,20,50,0),f0,f0,(50,60,40,0,0),(60,70,40,0,0)))
SH['change']=ongrip((.0,.102,.044),((.65,-.20,.70),(.88,.40,.10),(.20,.82,-.52),(-.26,.82,-.50),(-.88,.30,.05)),((20,20,20,50,0),(40,50,30,0,0),f0,f0,(50,60,40,0,0)))
NAMES=list(SH);TAB=np.array([SH[k] for k in NAMES])
