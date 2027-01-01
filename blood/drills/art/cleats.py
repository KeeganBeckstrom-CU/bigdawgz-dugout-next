"""Molded cleats under the shoes, as a part of their own ("cleats") at the end of the player file. Only the field drills draw it; on wood and turf he wears the same shoe flat.
python cleats.py KID.BIN KID.JSON   changes both in place. Safe to run again; run it last."""
import sys,struct,gzip,json,numpy as np
b=gzip.decompress(open(sys.argv[1],'rb').read());h=list(struct.unpack('<4I',b[:16]));D=np.dtype([('p','<i2',4),('r','<i2',4),('n','i1',4),('uv','<i2',2),('b','u1',4),('w','u1',4)]);J=json.load(open(sys.argv[2]));parts=J['parts']
v=np.frombuffer(b,D,h[1],16).copy();T=np.frombuffer(b,'<u2',h[2],16+h[1]*32).copy()
if 'cleats' in parts:s,c=parts.pop('cleats');n0=int(T[s:s+c].min());T=T[:s];v=v[:n0]
s,c=parts['shoes'];q=np.unique(T[s:s+c]);P=v['p'][q][:,:3]/16000.;N=v['n'][q][:,:3]/127.;sole=q[(N[:,1]<-.7)&(P[:,0]>0)];S=v['p'][sole][:,:3]/16000.
# where they sit under the left foot: across (0 inside edge, 1 outside edge), along, size
SPOT=[(.16,-.022,1),(.84,-.022,1),(.16,.018,1),(.84,.018,1),(.15,.078,1),(.85,.070,1),(.50,.092,.85),(.12,.112,1),(.88,.106,1),(.20,.146,1),(.82,.142,1),(.50,.158,.9)]
K=8;H=.0095;nv=[];nt=[]
for side in(1,-1):
    for u,z,k in SPOT:
        e=S[np.abs(S[:,2]-z)<.014];x=e[:,0].min()*(1-u)+e[:,0].max()*u;near=sole[np.argmin((S[:,0]-x)**2+(S[:,2]-z)**2)];y=S[np.argsort((S[:,0]-x)**2+(S[:,2]-z)**2)[:4],1].min()
        a=np.arange(K)/K*2*np.pi;tilt=(u-.5)*.9;out=[]
        for r,d,ny in((1,.002,-.1),(.66,-H,-.35)):   # wide where it meets the sole, narrow at the tip; longer across than along
            for t in a:out.append((np.array([x+np.cos(t)*.0078*k*r,y+d,z+np.sin(t)*.0052*k*r+np.cos(t)*tilt*.004]),(np.cos(t),ny,np.sin(t))))
        for t in a:out.append((np.array([x+np.cos(t)*.0078*k*.66,y-H,z+np.sin(t)*.0052*k*.66+np.cos(t)*tilt*.004]),(0,-1,0)))
        j=len(v)+len(nv);o=np.zeros(len(out),D);X=np.array([i[0] for i in out]);M=np.array([i[1] for i in out],float);M/=np.linalg.norm(M,axis=1)[:,None]
        if side<0:near=q[np.argmin(((v['p'][q][:,:3]/16000.-v['p'][near][:3]/16000.*[-1,1,1])**2).sum(1))];X=X*[-1,1,1];M=M*[-1,1,1]
        o['p'][:,:3]=np.round(X*16000);o['p'][:,3]=4;r0=v['r'][near][:3]/8000.;p0=v['p'][near][:3]/16000.;R=r0+(X-p0);R[:,1]=-.05;o['r'][:,:3]=np.round(R*8000);o['n'][:,:3]=np.round(M*127);o['n'][:,3]=100;o['b']=v['b'][near];o['w']=v['w'][near];nv+=list(o)
        f=[(i,(i+1)%K,K+(i+1)%K) for i in range(K)]+[(i,K+(i+1)%K,K+i) for i in range(K)]+[(2*K,2*K+i,2*K+i+1) for i in range(1,K-1)]
        nt+=[(j+A,j+B,j+C) if side>0 else (j+A,j+C,j+B) for A,B,C in f]
nv=np.array(nv,D);nt=np.array(nt)
# the same way round as the shoe's own triangles
def way(V,t):X=V['p'][t][:,:,:3]/16000.;return np.median(np.sign((np.cross(X[:,1]-X[:,0],X[:,2]-X[:,0])*(V['n'][t][:,:,:3]/127.).mean(1)).sum(1)))
A=np.concatenate([v,nv])
if way(A,nt)!=way(A,T[s:s+c].reshape(-1,3)):nt=nt[:,[0,2,1]]
parts['cleats']=[len(T),nt.size];T=np.concatenate([T,nt.ravel().astype('<u2')]);assert len(A)<65536
h[1],h[2]=len(A),len(T);z=gzip.compress(struct.pack('<4I',*h)+A.tobytes()+T.tobytes(),9);open(sys.argv[1],'wb').write(z);json.dump(J,open(sys.argv[2],'w'));print('cleats',len(nv),'points',nt.size//3,'triangles',len(z))
