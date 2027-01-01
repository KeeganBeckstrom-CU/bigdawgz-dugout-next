"""Feet, legs or hands that pass through cones, tees, buckets, posts, nets and walls (mm deep). python kick.py [ids]"""
import sys,os,json,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from prop import *
#            bottom radius, top radius, height
ST=dict(cone=(.10,.02,.28),tee_mid=(.02,.03,.68),tee_low=(.02,.03,.48),bucket=(.15,.15,.36),post=(.03,.03,1.0),disc=(.0,.0,.01))
WALL=dict(wall=0,homewall=0,lscreen=0,net=0,mirror=0)
def one(i):
    d=np.load(W+'raw/%s.npz'%i);L=np.split(d['raw'],np.cumsum(d['parts'])[:-1]);F=int(d['F']);H=int(L[0][1]);M=int(d['men']);A=[];r=[];J=json.load(open(W+'../bigdawgz-dugout-next/test/assets/drill3d/clips/%s.json'%i))
    def un(x):t=np.cumsum(x.reshape(-1,F).T.astype(np.int64),0);return (t+32768)%65536-32768
    for m in range(M):t=un(L[2+2*m]);A.append(Act(t[:,3:99].reshape(F,24,4)/32000.,t[:,:3]/2000,t[:,99:105]).fk())
    for k,kind in enumerate(J['things']):
        t=un(L[2+2*(M+k)]);p=t[:,:3]/1000.;q=t[:,3:7]/32000.;on=t[:,7]>500
        for m in range(M):
            if J['men'][m].get('flip'):continue
            P=A[m][0]
            for x,y,rr in SEG:
                if x.startswith('foot'):rr=.045
                if kind in ST and kind!='disc':
                    a,b,h=ST[kind]
                    for v in np.linspace(.05,.95,7):
                        c=p+rot(q,np.tile([0,h*v,0.],(F,1)));s=near(c,c+[0,1e-4,0],P[:,BI(x)],P[:,BI(y)])[0];dp=np.where(on,a+(b-a)*v+rr-s,-9);j=dp.argmax()
                        if dp[j]>.02:r.append((round(float(dp[j])*1000),kind,m,x,round(j/H,2),round(float((dp>.02).sum()/H),2)))
                elif kind in WALL:
                    n=rot(q,np.tile([0,0,1.],(F,1)));sd=((P[:,BI(x)]-p)*n).sum(1)
                    w=np.abs(((P[:,BI(x)]-p)*rot(q,np.tile([1.,0,0],(F,1)))).sum(1))<1.0
                    dp=np.where(on&w,rr-np.abs(sd),-9);j=dp.argmax()
                    if dp[j]>.03 or (on&w).any() and np.ptp(np.sign(sd[on&w]))>1:r.append((round(float(dp[j])*1000),kind,m,x,round(j/H,2),'wall'))
    return i,sorted(r,key=lambda z:-z[0])[:3]
if __name__=='__main__':
    ids=sys.argv[1:] or open('/tmp/allids').read().split()
    with Pool(2) as p:R=[x for x in p.imap(one,ids,4) if x[1]]
    for i,r in sorted(R,key=lambda x:-x[1][0][0]):print(i,*r)
    print(len(R),'of',len(ids))
