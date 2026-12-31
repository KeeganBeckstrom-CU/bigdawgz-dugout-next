import kit as K,outfit as O;from anim import *;import gzip,struct
bt,pt=K.batter,K.pitcher
# one shared vertex buffer: the parts both players wear are stored once
key=lambda m:[tuple(r) for r in np.round(np.c_[m['P'],m['N'],m['mat'],m['uv']],5)]
kb={};vs=[]
def put(m):
    ix=np.zeros(len(m['P']),int)
    for i,k in enumerate(key(m)):
        if k not in kb:kb[k]=len(vs);vs.append((m['P'][i],m['N'][i],m['uv'][i],m['mat'][i],m['W'][i]))
        ix[i]=kb[k]
    return ix[m['Tr']]
Tb=put(bt);Tp=put(pt)
P,N,UV,M,Wt=[np.array(x) for x in zip(*vs)];n=len(P)
def cache(T):  # keep neighbouring triangles together so phones draw it faster
    c=P[T].mean(1);k=np.lexsort((c[:,2].round(2),c[:,0].round(1),c[:,1].round(1)));return T
Tb=cache(Tb);Tp=cache(Tp)
# ambient occlusion, baked from 96 directions
def ao(T):
    S=[P[T].mean(1),P[T[:,0]],P[T[:,1]],P[T[:,2]],P[T[:,:2]].mean(1),P[T[:,1:]].mean(1)];S=np.vstack(S);A=np.zeros(n);B=np.zeros(n);r=np.random.RandomState(1)
    for _ in range(96):
        d=r.randn(3);d/=np.linalg.norm(d);u=nrm(np.cross(d,[.3,.9,.2]));v=np.cross(d,u);g=.011
        q=lambda X:(np.floor(X@u/g).astype(int)+200,np.floor(X@v/g).astype(int)+400)
        Z=np.full((600,800),-9.);a,b=q(S);np.maximum.at(Z,(a,b),S@d);a,b=q(P+N*.006);vis=(P@d)>Z[a,b]-.022;w=np.clip(N@d,0,1);A+=w*vis;B+=w
    return A/np.maximum(B,1e-6)
used=np.zeros(n,bool);used[Tb]=1;a1=ao(Tb);a2=ao(Tp);AO=np.where(used,a1,a2)
o4=np.argsort(-Wt,1)[:,:4];w4=np.take_along_axis(Wt,o4,1);w4=w4/w4.sum(1)[:,None];wi=np.round(w4*255).astype(int);wi[:,0]+=255-wi.sum(1)
vb=np.zeros(n,dtype=[('p','<i2',4),('n','i1',4),('uv','<i2',2),('b','u1',4),('w','u1',4)])
vb['p'][:,:3]=np.round(P*8000);vb['p'][:,3]=M;vb['n'][:,:3]=np.round(N*127);vb['n'][:,3]=np.round(np.clip(AO,0,1)*127);vb['uv']=np.round(np.clip(UV,-7.9,7.9)*4096);vb['b']=o4;vb['w']=wi
def quats(Qs):
    q=np.stack([x.as_quat() for x in Qs],1)
    for i in range(1,len(q)):q[i]*=np.where((q[i]*q[i-1]).sum(1)<0,-1,1)[:,None]
    return np.round(q*32000).astype('<i2')
sw,CT=swing();F=208;sp=[];sq=[]
for k in('low','mid','high'):
    Q,r,bp,bq=sw[k];sp.append(np.c_[r,bp][:F]);sq.append(quats(Q+[bq])[:F])
for i in(0,2):s=np.where((sq[i].astype(int)*sq[1]).sum(-1)<0,-1,1);sq[i]=(sq[i]*s[...,None]).astype('<i2')
Q,r,REL=pitch();pq=quats(Q);pp=r;hr=fk(Q,r)[BN.index('handR')][REL]+Q[BN.index('handR')][REL].apply(GR['R']['grip']-BHm[BN.index('handR')])
WQ,Wr,Wb,Wq=walk();wp=np.c_[Wr,Wb];wq=quats(WQ+[Wq]);print('walk',len(wp),Wr[0],Wr[-1])
print('verts',n,'tris',len(Tb),len(Tp),'release hand',hr)
hd=struct.pack('<16I',0x44424C44,n,(len(Tb)+len(Tp))*3,0,len(Tb)*3,len(Tb)*3,len(Tp)*3,len(BN),F,len(pp),CT,REL,len(wp),0,0,0)
raw=hd+BHm.astype('<f4').tobytes()+np.r_[GR['R']['grip']].astype('<f4').tobytes()+np.array(sp).astype('<f4').tobytes()+pp.astype('<f4').tobytes()+np.array(sq).tobytes()+pq.tobytes()+wp.astype('<f4').tobytes()+wq.tobytes()+vb.tobytes()+np.vstack([Tb,Tp]).astype('<u2').tobytes()
assert n<65536
open('out/players.bin','wb').write(raw);g=gzip.compress(raw,9,mtime=0);open('out/players.bin.gz','wb').write(g);print(len(raw),len(g))
