import sys,os,glob,numpy as np
sys.path.insert(0,'/home/user/bigdawgz-dugout-next/blood/drills/art')
from multiprocessing import Pool
from mo import Act,BN
W='/home/user/w/';k=np.load(W+'kid.npz');ok=np.isin(k['mat'],[0,1,2,3,4]) if 1 else 0
idx=np.where(ok)[0][::12];P0=k['P'][idx];WW=k['W'][idx];main=WW[:,:24].argmax(1)
import mo
BH=mo.BH[:24]
def one(f):
    i=os.path.basename(f)[:-4];d=np.load(f);L=np.split(d['raw'],np.cumsum(d['parts'])[:-1]);F=int(d['F']);r=[]
    for m in range(int(d['men'])):
        t=np.cumsum(L[2+2*m].reshape(-1,F).T.astype(np.int64),0);t=(t+32768)%65536-32768;root=t[:,:3]/2000;Q=t[:,3:99].reshape(F,24,4)/32000.;a=Act(Q,root,t[:,99:105]);P,M=a.fk();fr=np.arange(0,F,4)
        best={}
        for b in range(24):
            s=(main==b)&((P0[:,2]-BH[b][2]>-.03)|(not BN[b].startswith('toe')))
            if s.sum()==0:continue
            v=P0[s]-BH[b];y=P[fr][:,b,None,1]+np.einsum('fj,vj->fv',M[fr][:,b,1],v);c=y.min(1);j=c.argmin()
            best[BN[b]]=(round(float(c[j]),3),round(fr[j]/30,1),round(float((c<-.022).mean()),2))
        w=[(n,*x) for n,x in best.items() if x[0]<-.022]
        if w:r.append((m,sorted(w,key=lambda q:q[1])[:4]))
    return i,r
if __name__=='__main__':
    ids=sys.argv[1:];fs=[f for f in sorted(glob.glob(W+'raw/*.npz')) if not ids or os.path.basename(f)[:-4] in ids]
    live={l.strip() for l in open('/tmp/ids').read().split()}
    with Pool(4) as p:
        for i,r in p.imap(one,fs,4):
            if r and i in live:print(i,r)
