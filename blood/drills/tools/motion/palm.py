"""Which clips put a hand inside the body, when, and how deep (meters). Reads the built clips in $WORK/raw. Tests the wrist and the palm, not the fingertips."""
import sys,os,glob,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))+'/../../art')
from multiprocessing import Pool
import mo
from mo import Act
from clear import SP
W=os.environ.get('WORK','/home/user/w')+'/';BH,BI=mo.BH,mo.BI
k=np.load(W+'kid.npz');main=k['W'][:,:24].argmax(1)
HP={}
for s in 'LR':
    v=k['P'][(main==BI('hand'+s))&np.isin(k['mat'],[0,1,2,3,4])]-BH[BI('hand'+s)];a=v.mean(0);HP[s]=np.stack([a*0,a/np.linalg.norm(a)*.035,a/np.linalg.norm(a)*.07])
def depth(P,M,s,ax=.150,bz=.122,zc=.033):
    b=BI('hand'+s);X=P[:,b,None]+np.einsum('fij,vj->fvi',M[:,b],HP[s]);o=np.zeros(len(P))
    for c,lo,hi in SP:
        l=np.einsum('nji,nkj->nki',M[:,BI(c)],X-P[:,None,BI(c)])+BH[BI(c)];x,y,z=l[...,0],l[...,1],l[...,2]-zc
        r=np.sqrt((x/ax)**2+(z/bz)**2);d=np.where((y>lo)&(y<hi),np.maximum(1-r,0)*np.hypot(x,z)/np.maximum(r,1e-6),0);o=np.maximum(o,d.max(1))
    return o
def one(f):
    i=os.path.basename(f)[:-4];d=np.load(f);L=np.split(d['raw'],np.cumsum(d['parts'])[:-1]);F=int(d['F']);r=[]
    for m in range(int(d['men'])):
        t=np.cumsum(L[2+2*m].reshape(-1,F).T.astype(np.int64),0);t=(t+32768)%65536-32768;a=Act(t[:,3:99].reshape(F,24,4)/32000.,t[:,:3]/2000,t[:,99:105]);P,M=a.fk()
        for s in 'LR':
            o=depth(P,M,s)
            if o.max()>.02:r.append((m,s,round(float(o.max()),3),round(o.argmax()/30,1),round(float((o>.02).sum()/30),1)))
    return i,r
if __name__=='__main__':
    ids=sys.argv[1:];fs=[f for f in sorted(glob.glob(W+'raw/*.npz')) if not ids or os.path.basename(f)[:-4] in ids]
    live=set(open('/tmp/allids').read().split());fs=[f for f in fs if os.path.basename(f)[:-4] in live]
    with Pool(4) as p:R=[x for x in p.imap(one,fs,4) if x[1]]
    for i,r in sorted(R,key=lambda x:-max(q[2] for q in x[1])):print(i,*r)
    print(len(R),'of',len(fs))
