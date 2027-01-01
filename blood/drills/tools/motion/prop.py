"""Bats, sticks and balls that pass through a player (mm deep), and bats through balls' tees. Hands and forearms holding the bat don't count. python prop.py [ids]"""
import sys,os,json,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from bump import *
def rot(q,v):   # q is x,y,z,w
    u=q[:,:3];return v+2*np.cross(u,np.cross(u,v)+q[:,3:]*v)
ROD=dict(bat=(.30,.76,.028),shortbat=(.25,.62,.026),stick=(.15,1.07,.0125),wbat=(.3,.76,.02),pipe=None,post=None);BALL=dict(ball=.036,tennis=.033,wiffle=.036,sock=.04)
HEAD=('head',.098,.07)
def one(i):
    d=np.load(W+'raw/%s.npz'%i);L=np.split(d['raw'],np.cumsum(d['parts'])[:-1]);F=int(d['F']);H=int(L[0][1]);M=int(d['men']);A=[];r=[];J=json.load(open(W+'../bigdawgz-dugout-next/test/assets/drill3d/clips/%s.json'%i))
    def un(x):t=np.cumsum(x.reshape(-1,F).T.astype(np.int64),0);return (t+32768)%65536-32768
    for m in range(M):t=un(L[2+2*m]);A.append(Act(t[:,3:99].reshape(F,24,4)/32000.,t[:,:3]/2000,t[:,99:105]).fk())
    for k,kind in enumerate(J['things']):
        t=un(L[2+2*(M+k)]);p=t[:,:3]/1000.;q=t[:,3:7]/32000.;on=t[:,7]>500
        if kind in ROD and ROD[kind]:y0,y1,rb=ROD[kind];a=p+rot(q,np.tile([0,y0,0.],(F,1)));b=p+rot(q,np.tile([0,y1,0.],(F,1)))
        elif kind in BALL:rb=BALL[kind];a=p;b=p+[0,1e-4,0]
        else:continue
        for m in range(M):
            P,R=A[m];S=[(P[:,BI(x)],P[:,BI(y)],z,x) for x,y,z in SEG if not(x.startswith('farm'))]
            h=P[:,BI('head')];c=h+np.einsum('nij,j->ni',R[:,BI('head')],np.array([0,.085,.02]));S.append((c,c+[0,1e-4,0],.095,'skull'))
            for u,v,rr,nm in S:
                s=near(a,b,u,v)[0];dp=np.where(on,rb+rr-s,-9);j=dp.argmax()
                if dp[j]>.02:r.append((round(float(dp[j])*1000),kind,m,nm,round(float(j/H),2),round(float((dp>.02).sum()/H),2)))
    return i,sorted(r,reverse=True)[:3]
if __name__=='__main__':
    ids=sys.argv[1:] or open('/tmp/allids').read().split()
    with Pool(2) as p:R=[x for x in p.imap(one,ids,4) if x[1]]
    for i,r in sorted(R,key=lambda x:-x[1][0][0]):print(i,*r)
    print(len(R),'of',len(ids))
