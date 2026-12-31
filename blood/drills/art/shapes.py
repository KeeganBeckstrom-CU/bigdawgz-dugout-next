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
SH['ball']=shape([(30,42,26),(30,42,26),(52,66,40),(62,74,40)],(14,26,24),spread=(5,-4,-4,-4),opp=44)
SH['splay']=shape(A4(6,10,6),(0,0,0),spread=(9,2,-6,-14));SH['point']=shape([(0,2,2),(80,96,62),(80,96,62),(80,96,62)],(30,42,40),opp=38)
SH['claw']=shape(A4(28,44,26),(6,18,14),spread=(8,2,-5,-12),opp=16);SH['change']=shape([(44,58,30),(28,40,24),(28,40,24),(46,56,30)],(16,34,30),spread=(9,2,-3,-10),opp=48)
SH['two']=shape([(4,6,4),(4,6,4),(80,96,62),(80,96,62)],(34,44,40),spread=(7,-5,0,0),opp=42);SH['thumb']=shape(A4(80,96,62),(-14,-4,-4))
SH['g_open']=shape(0,0,glove=(-6,-4,0));SH['g_mid']=shape(0,0,glove=(14,12,0));SH['g_shut']=shape(0,0,glove=(52,34,0))
SH['pinch']=shape([(48,44,22),(40,50,26),(48,54,30),(54,58,30)],(18,26,20),opp=40)
NAMES=list(SH);TAB=np.array([SH[k] for k in NAMES])
