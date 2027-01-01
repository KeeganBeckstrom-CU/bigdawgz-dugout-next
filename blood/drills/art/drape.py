"""Packs the simulated cloth. Every fold in every clip is a mix of a small set of shared fold shapes; a clip only keeps how much of each. python drape.py basis | [ids]"""
import numpy as np,os,sys,glob,gzip,struct
W=os.environ.get('WORK','/home/user/w');OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../test/assets/drill3d/');D=np.load(W+'/cloth.npz');kind=D['kind'];NC=(96,128);G=[np.where(kind==k)[0] for k in(0,1)]
def sims():return [f for f in sorted(glob.glob(W+'/sim/*.npy')) if os.path.exists(W+'/raw/%s.npz'%os.path.basename(f)[:-4].rsplit('_',1)[0])]
def turns(id,j,R=None):
    """which way every bone points, frame by frame, read back from the saved clip"""
    from scipy.spatial.transform import Rotation as Ro
    R=R or np.load(W+'/raw/%s.npz'%id);d=np.split(R['raw'],np.cumsum(R['parts'])[:-1])[2+j*2].reshape(-1,int(R['F'])).astype('i8');c=((np.cumsum(d,1)+32768)%65536-32768).T
    return Ro.from_quat(c[:,3:99].reshape(-1,4)/32000.).as_matrix().reshape(-1,24,3,3)
_tidy=None
def tidy(Y,M,eps=.04):
    """Where a joint has folded flat, a big push in one direction moves the cloth hardly at all. Those pushes can't be seen, so they are
    dropped before the folds are packed and the shared shapes go to what does show. Y (n,nv,3) pushes off the mean, M (n,24,3,3)"""
    global _tidy
    import fabric as F
    if _tidy is None:
        import numba as nb
        @nb.njit(fastmath=True,cache=True)
        def _tidy(Y,M,RO,CI,CV,VS,eps):
            o=np.zeros_like(Y);A=np.zeros((3,3));T=np.zeros((3,3));N=np.zeros((3,3));J=np.zeros((3,3));r=np.zeros(3)
            for f in range(len(Y)):
                for i in range(Y.shape[1]):
                    A[:]=0
                    for k in range(CI.shape[1]):
                        w=CV[i,k]
                        if w>0:
                            j=CI[i,k]
                            if j==7 or j==12:
                                h=0 if j==7 else 1;F.turn(h,-RO[f,h]*VS[i,h],T);A+=w*(M[f,j]@T)
                            else:A+=w*M[f,j]
                    for a in range(3):
                        r[a]=0
                        for b in range(3):N[a,b]=A[0,a]*A[0,b]+A[1,a]*A[1,b]+A[2,a]*A[2,b];r[a]+=N[a,b]*Y[f,i,b]
                        N[a,a]+=eps
                    F.inv3(N,J)
                    for a in range(3):o[f,i,a]=(1+eps)*(J[a,0]*r[0]+J[a,1]*r[1]+J[a,2]*r[2])
            return o
    return _tidy(Y.astype('f4'),M,F.armroll(M),F.CI,F.CV,F.VS,eps)
def shapes(Z,n,r):
    """the n best shared shapes, by power steps on a random start"""
    Q=Z.T@r.randn(len(Z),n+24).astype('f4')
    for _ in range(5):Q=np.linalg.qr(Q)[0];Q=Z.T@(Z@Q)
    Q=np.linalg.qr(Q)[0];b=Z@Q;e,U=np.linalg.eigh(b.T@b);return (Q@U[:,::-1][:,:n]).T
def basis():
    fs=sims();r=np.random.RandomState(1);X=[];TM=[];per=max(6,min(60,6000//len(fs)))
    for f in fs:
        id,j=os.path.basename(f)[:-4].rsplit('_',1);a=np.load(f,mmap_mode='r');i=np.sort(r.choice(len(a),min(per,len(a)),False));X.append(np.array(a[i],'f4')/10);TM.append(turns(id,int(j))[i])   # mm
    X=np.concatenate(X);mean=X.mean(0);X=tidy(X-mean,np.concatenate(TM));o=dict(mean=mean);print('frames',len(X),flush=True)
    for k,g in enumerate(G):
        Y=X[:,g].reshape(len(X),-1);w=np.ones(len(X),'f4')
        for it in range(2):     # the hard frames count for more the second time
            Bv=shapes(Y*w[:,None],NC[k],r);R_=Y-(Y@Bv.T)@Bv;e=np.sqrt((R_.reshape(len(Y),-1,3)**2).sum(2).max(1));w=w*np.clip(e/np.median(e),.6,2.5).astype('f4')**.5
        print(k,'left over mm rms',np.sqrt((R_**2).mean()*3).round(2),'of',np.sqrt((Y**2).mean()*3).round(2),'worst point',np.percentile(e,[50,90,99]).round(),flush=True);s=np.abs(Bv).max(1);o['b%d'%k]=np.round(Bv/s[:,None]*127).astype('i1');o['s%d'%k]=s/127
    np.savez(W+'/basis.npz',**o);nv=len(kind);n0=len(G[0]);assert (G[0]==np.arange(n0)).all()
    # file: counts, resting points, mean push, triangles, how the drawn points hang on it, then the fold shapes
    fl=D['flag'];nd=len(fl);hang=np.zeros(nd,dtype=[('i','<u2',4),('b','u1',4)]);b=np.round(D['bary']*255).astype(int);b[:,0]=255-b[:,1]-b[:,2];hang['i'][:,:3]=D['bind'];hang['i'][:,3]=fl>0;hang['b'][:,:3]=b.clip(0,255);T=D['T'].astype('<u2')
    raw=struct.pack('<8I',nv,n0,len(T),nd,NC[0],NC[1],0,0)+D['V'].astype('<f4').tobytes()+(mean/1000).astype('<f4').tobytes()+np.concatenate([o['s0'],o['s1']]).astype('<f4').tobytes()+T.tobytes()+hang.tobytes()+o['b0'].reshape(NC[0],-1,3).tobytes()+o['b1'].reshape(NC[1],-1,3).tobytes()
    z=gzip.compress(raw,9);open(OUT+'cloth.bin','wb').write(z);print('cloth.bin',len(raw),len(z))
def dl(c):c=np.round(c).astype(int);assert np.abs(c).max()<32768,np.abs(c).max();d=np.vstack([c[:1],np.diff(c,axis=0)]);d=(d+32768)%65536-32768;return d.T.ravel().astype('<i2')
def pack(ids,o=None):
    o=o or np.load(W+'/basis.npz');mean=o['mean'];Bs=[o['b%d'%k].astype('f4')*o['s%d'%k][:,None].astype('f4') for k in(0,1)];Pi=[np.linalg.pinv(b) for b in Bs]
    for id in ids:
        R=np.load(W+'/raw/%s.npz'%id);L=np.split(R['raw'],np.cumsum(R['parts'])[:-1]);men=int(R['men']);out=[L[0].copy()];ok=all(os.path.exists(W+'/sim/%s_%d.npy'%(id,j)) for j in range(men));out[0][4]=sum(NC) if ok else 0;e=[]
        for j in range(men):
            out+=[L[1+j*2],L[2+j*2]]
            if ok:
                X=np.load(W+'/sim/%s_%d.npy'%(id,j)).astype('f4')/10-mean;X=tidy(X,turns(id,j,R))
                for k,g in enumerate(G):Y=X[:,g].reshape(len(X),-1);c=np.round(Y@Pi[k]);e.append(np.sqrt(((Y-c@Bs[k])**2).mean()*3));out.append(dl(c))
        out+=L[1+men*2:];z=gzip.compress(np.concatenate(out).astype('<i2').tobytes(),9);open(OUT+'clips/%s.bin'%id,'wb').write(z);print(id,len(z)//1024,'KB off',np.round(e,1),flush=True)
if __name__=='__main__':
    a=sys.argv[1:]
    if a[:1]==['basis']:basis();a=a[1:] or [os.path.basename(f)[:-4] for f in sorted(glob.glob(W+'/raw/*.npz'))]
    pack(a)
