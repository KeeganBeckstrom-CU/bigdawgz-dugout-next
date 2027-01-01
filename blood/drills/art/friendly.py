"""A relaxed kid's face: the corners of the mouth come up a little, the cheeks with them, and the inner ends of the brows stop frowning.
python friendly.py KID.BIN KID.JSON [amount]   changes kid.bin in place. It marks the file (4th number), so a second run does nothing."""
import sys,struct,gzip,json,numpy as np
b=gzip.decompress(open(sys.argv[1],'rb').read());h=list(struct.unpack('<4I',b[:16]));D=np.dtype([('p','<i2',4),('r','<i2',4),('n','i1',4),('uv','<i2',2),('b','u1',4),('w','u1',4)])
if h[3]&1:print('already done');sys.exit()
K=float(sys.argv[3]) if len(sys.argv)>3 else 1.;v=np.frombuffer(b,D,h[1],16).copy();T=np.frombuffer(b,'<u2',h[2],16+h[1]*32);parts=json.load(open(sys.argv[2]))['parts']
def bump(a,c,s):return np.exp(-((a-c)/s)**2)
for part in('head','brows'):
    s,c=parts[part];t=T[s:s+c].reshape(-1,3).astype(int);q=np.unique(t);P=v['p'][:,:3]/16000.;X=P.copy();x,y,z=np.abs(P[:,0]),P[:,1],P[:,2];sg=np.sign(P[:,0]);f=np.clip((z-.085)/.02,0,1)
    m=bump(x,.0235,.0105)*bump(y,1.3585,.0095)*f;ch=bump(x,.036,.014)*bump(y,1.381,.014)*f;br=bump(x,.013,.010)*bump(y,1.444,.012)*f;lo=bump(x,0,.014)*bump(y,1.352,.008)*f
    X[:,1]+=K*(.0044*m+.0020*ch+.0022*br-.0006*lo);X[:,0]+=sg*K*(.0016*m+.0006*ch);X[:,2]+=K*(-.0012*m+.0016*ch)
    u,inv=np.unique(np.round(P[q]*16000).astype(int),axis=0,return_inverse=True);inv=inv.ravel();ix=np.zeros(len(P),int);ix[q]=inv
    def nor(Y):
        W=np.cross(Y[t[:,1]]-Y[t[:,0]],Y[t[:,2]]-Y[t[:,0]]);o=np.zeros((len(u),3))
        for k in range(3):np.add.at(o,ix[t[:,k]],W)
        return o/(np.linalg.norm(o,axis=1)[:,None]+1e-12)
    a,b_=nor(P),nor(X);N=v['n'][q][:,:3]/127.;sgn=np.sign((N*a[inv]).sum(1))[:,None];N=N+(b_-a)[inv]*sgn;N/=np.linalg.norm(N,axis=1)[:,None]+1e-9
    mv=np.abs(X[q]-P[q]).max(1)>1e-5;v['p'][q[mv],:3]=np.round(X[q[mv]]*16000);v['n'][q[mv],:3]=np.round(N[mv]*127);print(part,mv.sum(),'points moved, most',np.abs(X[q]-P[q]).max()*1000,'mm')
h[3]|=1;open(sys.argv[1],'wb').write(gzip.compress(struct.pack('<4I',*h)+v.tobytes()+T.tobytes(),9))
