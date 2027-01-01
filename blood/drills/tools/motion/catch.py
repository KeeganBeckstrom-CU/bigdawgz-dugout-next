"""Balls that jump in the air, and throws or catches with no hand near (cm). python catch.py [ids]"""
import sys,os,json,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from prop import *
def one(i):
    d=np.load(W+'raw/%s.npz'%i);L=np.split(d['raw'],np.cumsum(d['parts'])[:-1]);F=int(d['F']);H=int(L[0][1]);M=int(d['men']);A=[];r=[];J=json.load(open(W+'../bigdawgz-dugout-next/test/assets/drill3d/clips/%s.json'%i))
    def un(x):t=np.cumsum(x.reshape(-1,F).T.astype(np.int64),0);return (t+32768)%65536-32768
    for m in range(M):t=un(L[2+2*m]);A.append(Act(t[:,3:99].reshape(F,24,4)/32000.,t[:,:3]/2000,t[:,99:105]).fk()[0])
    cam=un(L[-1]).astype(float);c=np.abs(np.diff(cam,axis=0));cut=np.r_[True,(c>np.maximum(60,8*np.median(c,0)+40)).any(1)]
    hips=np.stack([a[:,0] for a in A],1);cut|=np.r_[False,(np.linalg.norm(np.diff(hips,axis=0),axis=2)>12./H).any(1)]
    near_cut=np.convolve(cut,np.ones(5),'same')>0
    for k,kind in enumerate(J['things']):
        if kind not in BALL:continue
        t=un(L[2+2*(M+k)]);p=t[:,:3]/1000.;on=t[:,7]>500;v=np.diff(p,axis=0)*H;sp=np.linalg.norm(v,axis=1);dv=None
        hands=np.min([np.linalg.norm(a[:,BI(h)]-p,axis=1) for a in A for h in('handL','handR')],0)
        for j in range(1,F-2):
            if near_cut[j:j+2].any() or not on[j-1:j+3].all():continue
            if sp[j]>45:r.append((round(sp[j]/H*100),'jump',kind,round(j/H,2)))
            # a sudden change of speed in the open: not by a hand, the ground or anything it can hit
            elif j>1 and np.linalg.norm(v[min(j+1,F-2)]-v[j-1])>3 and p[j,1]>.20 and hands[j-1:j+3].min()>.30:r.append((round(float(hands[j])*100),'turn %.0f'%np.linalg.norm(v[min(j+1,F-2)]-v[j-1]),kind,round(j/H,2),p[j].round(2).tolist()))
    return i,sorted(r,key=lambda z:-z[0])[:4],J['things']
if __name__=='__main__':
    ids=sys.argv[1:] or open('/tmp/allids').read().split()
    with Pool(4) as p:R=[x for x in p.imap(one,ids,4) if x[1]]
    for i,r,q in sorted(R,key=lambda x:-x[1][0][0]):print(i,*r,'| '+' '.join(sorted(set(q)-{'ball','tennis'})))
    print(len(R),'of',len(ids))
