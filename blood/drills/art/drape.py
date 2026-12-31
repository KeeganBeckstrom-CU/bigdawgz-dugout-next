"""Packs the simulated cloth. Every fold in every clip is a mix of a small set of shared fold shapes; a clip only keeps how much of each. python drape.py basis | [ids]"""
import numpy as np,os,sys,glob,gzip,struct
W=os.environ.get('WORK','/home/user/w');OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../test/assets/drill3d/');D=np.load(W+'/cloth.npz');kind=D['kind'];NC=(44,40);G=[np.where(kind==k)[0] for k in(0,1)]
def basis():
    fs=sorted(glob.glob(W+'/sim/*.npy'));r=np.random.RandomState(1);X=[];per=max(6,min(60,6000//len(fs)))
    for f in fs:a=np.load(f,mmap_mode='r');X.append(np.array(a[np.sort(r.choice(len(a),min(per,len(a)),False))],'f4')/10)   # mm
    X=np.concatenate(X);mean=X.mean(0);o=dict(mean=mean);print('frames',len(X))
    for k,g in enumerate(G):
        Y=(X[:,g]-mean[g]).reshape(len(X),-1);C=Y@Y.T;w,U=np.linalg.eigh(C);i=np.argsort(-w)[:NC[k]];Bv=(U[:,i].T@Y);Bv/=np.linalg.norm(Bv,axis=1)[:,None];co=Y@Bv.T;R_=Y-co@Bv;print(k,'left over mm rms',np.sqrt((R_**2).mean()*3).round(2),'of',np.sqrt((Y**2).mean()*3).round(2));s=np.abs(Bv).max(1);o['b%d'%k]=np.round(Bv/s[:,None]*127).astype('i1');o['s%d'%k]=s/127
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
                X=np.load(W+'/sim/%s_%d.npy'%(id,j)).astype('f4')/10-mean
                for k,g in enumerate(G):Y=X[:,g].reshape(len(X),-1);c=np.round(Y@Pi[k]*8);e.append(np.sqrt(((Y-c/8@Bs[k])**2).mean()*3));out.append(dl(c))
        out+=L[1+men*2:];z=gzip.compress(np.concatenate(out).astype('<i2').tobytes(),9);open(OUT+'clips/%s.bin'%id,'wb').write(z);print(id,len(z)//1024,'KB off',np.round(e,1),flush=True)
if __name__=='__main__':
    a=sys.argv[1:]
    if a[:1]==['basis']:basis();a=a[1:] or [os.path.basename(f)[:-4] for f in sorted(glob.glob(W+'/raw/*.npz'))]
    pack(a)
