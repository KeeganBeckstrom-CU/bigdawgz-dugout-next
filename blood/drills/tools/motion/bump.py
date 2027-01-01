"""Which clips have two players passing through each other, when, and how deep (mm). Every limb and trunk is a capsule. python bump.py [ids]"""
import sys,os,glob,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))+'/../../art')
from multiprocessing import Pool
import mo
from mo import Act
from clear import near
W=os.environ.get('WORK','/home/user/w')+'/';BI=mo.BI
SEG=[('hips','chest',.115),('chest','neck',.10),('neck','head',.075)]+[(a+s,b+s,r) for s in 'LR' for a,b,r in(('thigh','shin',.068),('shin','foot',.050),('foot','toe',.04),('uarm','farm',.042),('farm','hand',.034))]
def one(f):
    i=os.path.basename(f)[:-4];d=np.load(f);L=np.split(d['raw'],np.cumsum(d['parts'])[:-1]);F=int(d['F']);A=[];r=[]
    for m in range(int(d['men'])):
        t=np.cumsum(L[2+2*m].reshape(-1,F).T.astype(np.int64),0);t=(t+32768)%65536-32768;A.append(Act(t[:,3:99].reshape(F,24,4)/32000.,t[:,:3]/2000,t[:,99:105]).fk()[0])
    for m in range(len(A)):
        for k in range(m+1,len(A)):
            b=(0,None)
            for a0,a1,ra in SEG:
                for c0,c1,rc in SEG:
                    q,_,_=near(A[m][:,BI(a0)],A[m][:,BI(a1)],A[k][:,BI(c0)],A[k][:,BI(c1)]);p=ra+rc-q;j=p.argmax()
                    if p[j]>b[0]:b=(float(p[j]),(a0,c0,round(j/30,1),round(float((p>.02).sum()/30),1)))
            if b[0]>.02:r.append((m,k,round(b[0]*1000),*b[1]))
    return i,len(A),r
if __name__=='__main__':
    ids=sys.argv[1:] or open('/tmp/allids').read().split()
    with Pool(4) as p:R=list(p.imap(one,[W+'raw/%s.npz'%i for i in ids],4))
    for i,n,r in sorted([x for x in R if x[2]],key=lambda x:-max(q[2] for q in x[2])):print(i,n,*r)
    print(sum(n>1 for _,n,_ in R),'clips with more than one player')
