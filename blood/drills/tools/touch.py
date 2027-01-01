# body parts as capsules: how deep players go into each other, and how deep hands and forearms go into their own chest, legs or head
import sys,os,gzip,json,numpy as np
sys.path.insert(0,'/home/user/bigdawgz-dugout-next/blood/drills/art')
from mo import Act,BN
from multiprocessing import Pool
D='/home/user/bigdawgz-dugout-next/test/assets/drill3d/clips/'
ix=BN.index
fpsof=[30]
CAP=[('hips','chest',.125),('chest','head',.10)]+[(a+s,b+s,r) for s in 'LR' for a,b,r in(('thigh','shin',.075),('shin','foot',.05),('uarm','farm',.045),('farm','hand',.036))]
CAP=[(a,b,r) for a,b,r in CAP if a in BN and b in BN]
def men(b):
    a=np.frombuffer(gzip.decompress(b),'<i2');F,fps,M,T,fo=a[:5].astype(int);o=16;R=[];fpsof[0]=fps
    for m in range(M):
        o+=8;t=np.cumsum(a[o:o+105*F].reshape(-1,F).T.astype(np.int64),0);o+=(105+fo)*F;t=(t+32768)%65536-32768
        try:R.append(Act(t[:,3:99].reshape(F,24,4)/32000.,t[:,:3]/2000,t[:,99:105]).fk())
        except Exception:R.append(None)
    return R
def seg(p1,q1,p2,q2):
    d1,d2,r=q1-p1,q2-p2,p1-p2;a=(d1*d1).sum(1)+1e-9;e=(d2*d2).sum(1)+1e-9;f=(d2*r).sum(1);c=(d1*r).sum(1);b=(d1*d2).sum(1);den=a*e-b*b
    s=np.clip(np.where(den>1e-9,(b*f-c*e)/np.maximum(den,1e-9),0),0,1);t=np.clip((b*s+f)/e,0,1);s=np.clip((b*t-c)/a,0,1);return np.linalg.norm(p1+d1*s[:,None]-p2-d2*t[:,None],axis=1)
def one(i):
    mi=json.load(open(D+i+'.json'))['men'];R=men(open(D+i+'.bin','rb').read());o=[]
    for x,m in enumerate(mi):
        if m.get('flip') and R[x] is not None:R[x]=(R[x][0]*[-1,1,1],R[x][1])
        if R[x] is None:continue
        A=R[x][0];best=None   # his own hands and forearms
        for s in 'LR':
            for a,b,r in(('hand','hand',.03),('farm','hand',.032)):
                for c,d,q in[('hips','chest',.115),('chest','head',.085)]+[(u+v,w+v,z) for v in 'LR' for u,w,z in(('thigh','shin',.065),('shin','foot',.045))]:
                    k=(r+q)-seg(A[:,ix(a+s)],A[:,ix(b+s)],A[:,ix(c)],A[:,ix(d)]);j=k.argmax()
                    if best is None or k[j]>best[0]:best=(k[j],a+s+'-'+c,j/fpsof[0],(k>.02).sum())
        if best[0]>.03:o.append(('own',x,'-',best[1],'%.3f'%best[0],'at %.1f'%best[2],'%d fr'%best[3]))
    for x in range(len(R)):
        for y in range(x+1,len(R)):
            if R[x] is None or R[y] is None:continue
            A,B=R[x][0],R[y][0];best=None
            if np.linalg.norm((A[:,0]-B[:,0]),axis=1).min()>1.6:continue
            for a,b,r in CAP:
                for c,d,s in CAP:
                    k=(r+s)-seg(A[:,ix(a)],A[:,ix(b)],B[:,ix(c)],B[:,ix(d)]);j=k.argmax()
                    if best is None or k[j]>best[0]:best=(k[j],'%s-%s'%(a,c),j/fpsof[0],(k>.02).sum())
            if best[0]>.02:o.append(('men',x,y,best[1],'%.3f'%best[0],'at %.1f'%best[2],'%d fr'%best[3]))
    return i,o
if __name__=='__main__':
    ids=sorted(x[:-5] for x in os.listdir(D) if x.endswith('.json') and x!='index.json');L=[i for i in ids ]
    with Pool(4) as p:
        for i,r in p.imap(one,L,2):
            for q in r:print(i,*q)
