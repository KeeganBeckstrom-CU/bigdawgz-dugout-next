import numpy as np,glob,os,sys
sys.path.insert(0,'/home/user/bigdawgz-dugout-next/blood/drills/art')
import json;from scipy.spatial.transform import Rotation as R
rig=json.load(open('/home/user/w/rig.json'));BN=rig['bones'];H=np.array(rig['head']);B=BN.index;FPS=120
def twist(M,p,c,e):
    a=H[B(e)]-H[B(c)];a=a/np.linalg.norm(a);q=R.from_matrix(np.swapaxes(M[:,B(p)],1,2)@M[:,B(c)]).as_quat();t=2*np.degrees(np.arctan2(q[:,:3]@a,q[:,3]));return (t+180)%360-180
rows={}
def add(k,id,v,m,t,x=''):rows.setdefault(k,[]).append((v,id,m,round(t,2),x))
fs=sorted(glob.glob('/tmp/fk/*.npz'))
for f in fs:
    d=np.load(f);id=os.path.basename(f)[:-4];mi=0
    while 'P%d'%mi in d:
        P,M=d['P%d'%mi],d['M%d'%mi];n=len(P);seen=np.zeros(n,bool)
        for (a,b),w in zip(d['shots'],d['who']):
            if w=='None' or str(mi) in w or mi==0:seen[max(1,int(a*FPS)+1):max(2,int(b*FPS)-1)]=1
        if not seen.any():mi+=1;continue
        T=np.arange(n)/FPS
        for s in 'LR':
            for nm,p,c in(('hiptwist','hips','thigh'+s),('footturn','shin'+s,'foot'+s)):
                t=np.degrees(np.arccos(np.clip((M[:,B(p)][:,:,0]*M[:,B(c)][:,:,0]).sum(1),-1,1)));t[~seen]=0;i=t.argmax();add(nm,id,t[i],mi,T[i],s+' %.0f%%'%(100*(t[seen]>60).mean()))
        js=[B(x) for x in('hips','chest','head')];A=np.zeros(n);A[1:-1]=np.linalg.norm(np.diff(P[:,js],2,axis=0),axis=2).max(1)*FPS**2;A[~seen]=0
        i=A.argmax();add('jerk',id,A[i],mi,T[i])
        js=[B(x+s) for x in('hand','shin','foot') for s in 'LR'];q=np.zeros((n,6));q[1:-1]=np.linalg.norm(np.diff(P[:,js],2,axis=0),axis=2)*FPS**2;q[~seen]=0;i=np.unravel_index(q.argmax(),q.shape);add('limbjerk',id,q[i],mi,T[i[0]],['handL','handR','kneeL','kneeR','footL','footR'][i[1]])
        # turning speed jumps, catches flips
        for b in('hips','chest','head','thighL','thighR','uarmL','uarmR'):
            w=np.zeros(n);w[1:]=R.from_matrix(np.swapaxes(M[:-1,B(b)],1,2)@M[1:,B(b)]).magnitude()*FPS;dw=np.zeros(n);dw[1:]=np.abs(np.diff(w));dw[~seen]=0;i=dw.argmax();add('flip',id,dw[i],mi,T[i],b)
        for s in 'LR':
            f_=P[:,B('toe'+s)];y=f_[:,1];lo=np.percentile(np.minimum(P[:,B('toeL'),1],P[:,B('toeR'),1]),2);dn=(y<lo+.008);sp=np.r_[0,np.linalg.norm(np.diff(f_[:,[0,2]],axis=0),axis=1)];dn&=np.r_[True,np.abs(np.diff(y))*FPS<.04];dn&=seen;c=best=0;at=0;st=0
            for t in range(n):
                c=c+sp[t] if dn[t] else 0
                if c>best:best=c;at=t
            add('slide',id,best,mi,T[at],s)
        mi+=1
if __name__=='__main__':
    print(len(fs),'clips')
    for k,n,mn in(('hiptwist',60,60),('footturn',40,55),('jerk',30,40),('flip',30,8),('limbjerk',25,0),('slide',40,.05)):
        best={}
        for r in rows[k]:
            if r[0]>best.get(r[1],(mn,))[0]:best[r[1]]=r
        L=sorted(best.values(),reverse=True);print('\n'+k,len(L),':',' '.join('%s/%d@%s%s=%.3g'%(r[1],r[2],r[3],r[4] and '('+r[4]+')',r[0]) for r in L[:n]))
