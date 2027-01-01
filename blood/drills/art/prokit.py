"""The second player file: the shipped player with the new wardrobe (tailor.py) and the new glove (leather.py) in place of the old ones.
python prokit.py   reads the shipped kid.bin/kid.json, $WORK/cloth.npz and $WORK/glove.npz; writes test/assets/drill3d/pro/kid.bin, kid.json, and adds to cloth.npz how the drawn points hang on the cloth"""
import numpy as np,json,os,gzip,struct
W_=os.environ.get('WORK','/home/user/wp')+'/';H=os.path.dirname(os.path.abspath(__file__))+'/../../../test/assets/drill3d/'
b=gzip.decompress(open(H+'kid.bin','rb').read());h=struct.unpack('<4I',b[:16]);D=np.dtype([('p','<i2',4),('r','<i2',4),('n','i1',4),('uv','<i2',2),('b','u1',4),('w','u1',4)])
v=np.frombuffer(b,D,h[1],16);T=np.frombuffer(b,'<u2',h[2],16+h[1]*32);J=json.load(open(H+'kid.json'));C=dict(np.load(W_+'cloth.npz'));parts={};VV=[];TT=[];nv=nt=0
def normals(P,t):
    f=np.cross(P[t[:,1]]-P[t[:,0]],P[t[:,2]]-P[t[:,0]]);n=np.zeros_like(P)
    for k in range(3):np.add.at(n,t[:,k],f)
    return n/np.linalg.norm(n,axis=1)[:,None]
G=json.load(open(W_+'rig.json'));HB=np.array(G['head']);IB=G['bones'].index
def slim(q):
    """the upper arm is a little thinner where the sleeve covers it, so a fast throw never pushes skin through the cloth"""
    R=q['r'][:,:3]/8000.;P=q['p'][:,:3]/16000.;skin=q['p'][:,3]==0
    for s,g in(('L',1),('R',-1)):
        A,B=HB[IB('uarm'+s)],HB[IB('farm'+s)];L=np.linalg.norm(B-A);d=(B-A)/L;x=(P-A)@d/L;c=A+np.outer(x*L,d);r=P-c;m=np.linalg.norm(r,axis=1);k=np.clip((.86-x)/.22,0,1);k=k*k*(3-2*k)*np.clip((x-.02)/.15,0,1);on=skin&(g*P[:,0]>.12)&(m<.09)&(x>0)&(x<.9)
        f=np.where(on,1-.34*k,1);P=c+r*f[:,None] if False else np.where(on[:,None],c+r*f[:,None],P);print('slimmed',int(on.sum()))
    q['p'][:,:3]=np.round(P*16000);return q
def four(W):
    o=np.argsort(-W,1)[:,:4];w=np.take_along_axis(W,o,1);w/=w.sum(1)[:,None];i=np.round(w*255).astype(int);i[:,0]+=255-i.sum(1);return o,i
def add(name,q,t):
    global nv,nt
    parts[name]=[nt,t.size];VV.append(q);TT.append(t.ravel()+nv);nv+=len(q);nt+=t.size
GL=dict(np.load(W_+'glove.npz')) if os.path.exists(W_+'glove.npz') else None
for k,(s,c) in J['parts'].items():
    if k in('jersey','pants') or k=='glove' and GL is not None:continue
    t=T[s:s+c].astype(int);u,i=np.unique(t,return_inverse=True);add(k,slim(v[u].copy()),i.reshape(-1,3))
def pack(P,N,R,W,uv,mat,ao):
    q=np.zeros(len(P),D);q['p'][:,:3]=np.round(P*16000);q['p'][:,3]=mat;q['r'][:,:3]=np.round(R*8000);q['n'][:,:3]=np.round(N*127);q['n'][:,3]=np.round(ao*127);q['uv']=np.round(np.clip(uv,-7.9,7.9)*4096);q['b'],q['w']=four(W);return q
if GL is not None:add('glove',pack(GL['P'],GL['N'],GL['R'],GL['W'],GL['uv'],15,GL['ao']),GL['T'])
n0=nv;V=C['V'];t=C['T'];N=normals(V,t);kind=C['kind']
for g,k in enumerate(('jersey','pants')):
    i=np.where(kind==g)[0];f=t[kind[t[:,0]]==g]-i[0];add(k,pack(V[i],N[i],C['R'][i],C['W'][i],np.zeros((len(i),2)),g+1,np.ones(len(i))),f)
vv=np.concatenate(VV);tt=np.concatenate(TT);assert nv<65536,nv
n=len(V);bi=np.zeros((nv,3),int);ba=np.zeros((nv,3));fl=np.zeros(nv,int);bi[n0:]=np.arange(n)[:,None];ba[n0:,0]=1;fl[n0:]=kind+1;C.update(bind=bi,bary=ba,flag=fl);np.savez(W_+'cloth.npz',**C)
O=H+'pro/';os.makedirs(O,exist_ok=True);raw=struct.pack('<4I',h[0],nv,tt.size,h[3])+vv.tobytes()+tt.astype('<u2').tobytes();z=gzip.compress(raw,9,mtime=0);open(O+'kid.bin','wb').write(z);J['parts']=parts;json.dump(J,open(O+'kid.json','w'),separators=(',',':'));print(nv,tt.size//3,len(z))
