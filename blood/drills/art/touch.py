"""Last touches on the finished player file: a wider, gently curved cap bill. python touch.py IN OUT  (IN is build.py's kid.bin)"""
import sys,struct,gzip,numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
b=open(sys.argv[1],'rb').read();b=gzip.decompress(b) if b[:2]==b'\x1f\x8b' else b
h=struct.unpack('<4I',b[:16]);D=np.dtype([('p','<i2',4),('r','<i2',4),('n','i1',4),('uv','<i2',2),('b','u1',4),('w','u1',4)])
v=np.frombuffer(b,D,h[1],16).copy();e=16+h[1]*D.itemsize;t=np.frombuffer(b,'<u2',h[2],e).reshape(-1,3)
P=v['p'][:,:3]/16000.;m=v['p'][:,3];T=t[m[t[:,0]]==7];k=np.unique(np.round(P,3),axis=0,return_inverse=True)[1].ravel();n=k.max()+1
l=connected_components(coo_matrix((np.ones(len(T)*2),(np.r_[k[T[:,0]],k[T[:,1]]],np.r_[k[T[:,1]],k[T[:,2]]])),(n,n)),False)[1]
s=np.zeros(len(P),bool)
for q in np.unique(l[k[m==7]]):
    c=(m==7)&(l[k]==q)
    if P[c][:,2].max()>.2 and P[c][:,2].min()>.09:s|=c
p=P[s];x,y,z=p.T;Z=[.105,.125,.155,.185,.200,.215,.230,.237];now=np.interp(z,Z,[.074,.069,.063,.058,.047,.041,.028,.016])
u=np.clip((z-.13)/.1085,0,1);want=.0765*np.maximum(1-u**2.5,.012)**(1/1.9);want=np.where(z<.13,.074+(.0035)*np.clip((z-.105)/.025,0,1),want);r=want/now
arch=np.interp(z,[.105,.155,.20,.238],[.027,.026,.0205,.014]);x2=x*r;ym=np.polyval(np.polyfit([.105,.155,.17,.185,.2,.215,.237],[1.480,1.473,1.470,1.4665,1.4633,1.460,1.4565],2),z);y2=ym+.0014*np.clip(v['n'][s,1]/127.*3,-1,1)-arch*(x2/.0775)**2+.0025;j=np.clip((z-(.152-.047*(x/.074)**2))/.035,0,1);j=j*j*(3-2*j);y2=y*(1-j)+y2*j;N=v['n'][s,:3]/127.
N=np.c_[N[:,0]/r+1.8*x2*N[:,1],N[:,1:]];N/=np.linalg.norm(N,axis=1)[:,None]+1e-9
w=v['p'];w[s,0]=np.round(x2*16000);w[s,1]=np.round(y2*16000);w=v['n'];w[s,:3]=np.round(N*127)
o=b[:16]+v.tobytes()+b[e:];open(sys.argv[2],'wb').write(gzip.compress(o,9,mtime=0));print(s.sum(),'bill points',len(o))
