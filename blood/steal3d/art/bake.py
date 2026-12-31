"""Packs every pose into moves.bin and writes clips.blood, the list of where each one starts.
python3 bake.py <folder with 09_01.bvh from the CMU motion capture database>"""
import sys,gzip,struct;from run import *;import body;from moves import M as MOVES,REL
run,speed,secs=stride(sys.argv[1]+'/09_01.bvh',24);S['run']=run+[run[0]]
# the recorded pitch from leg lift to follow-through, moved so the back foot starts on the rubber
fr=np.arange(92,280,2);foot=np.mean([fk(R.from_quat(PQ[f]).as_matrix(),PP[f])[BI('footR')] for f in range(92,140)],0)
S['pitch']=[(PQ[f]/np.linalg.norm(PQ[f],axis=-1)[:,None],PP[f]-[foot[0],0,foot[2]+.10]) for f in fr]
S.update(MOVES)
# the hitter waiting, from the recorded swing
raw=body.raw;at=64+300;sp=np.frombuffer(raw,'<f4',3*F*6,at).reshape(3,F,6);at+=3*F*24+K*12;sq=np.frombuffer(raw,'<i2',3*F*100,at).reshape(3,F,25,4)/32000.
B=[20,64];S['bat']=[(sq[1,f,:24],sp[1,f,:3]) for f in B];bats=[np.r_[sp[1,f,3:],sq[1,f,24]] for f in B]
names=list(S);roots=[];qs=[];lines=[];n=0
for k in names:
    last=None
    for q,r in S[k]:
        q=np.asarray(q);
        if last is not None:q=q*np.where((q*last).sum(-1)<0,-1,1)[:,None]
        last=q;roots.append(r);qs.append(q)
    lines.append((k.upper(),n,len(S[k])));n+=len(S[k])
def fewer(T,cell):
    """The same body with far fewer triangles, for anyone standing far away: nearby corners share one."""
    U=np.unique(T);far=np.where(np.isin(VM[U],(0,6,7,8,11)),cell*.8,cell);head=VP[U,1]>1.5
    key=np.c_[np.round(VP[U]/far[:,None]).astype(int),np.where(VM[U]==11,0,VM[U])];_,inv=np.unique(key,axis=0,return_inverse=True);inv=inv.ravel()
    rep=np.zeros(inv.max()+1,int);best=np.full(inv.max()+1,9e9);c=np.stack([np.bincount(inv,VP[U,i]) for i in range(3)],1)/np.bincount(inv)[:,None];d=np.linalg.norm(VP[U]-c[inv],axis=1)
    for i in np.argsort(-d):rep[inv[i]]=U[i]
    M=np.zeros(NV,int);M[U]=rep[inv];X=M[T];X=X[(X[:,0]!=X[:,1])&(X[:,1]!=X[:,2])&(X[:,0]!=X[:,2])];return np.unique(X,axis=0)
a,b=fewer(TB,.026),fewer(TP,.026)
qi=np.round(np.array(qs)*32000).astype('<i2');ro=np.array(roots,'<f4');ba=np.array(bats,'<f4')
raw=struct.pack('<8I',0x53544c33,n,len(a)*3,len(b)*3,0,0,0,0)+ro.tobytes()+ba.tobytes()+qi.tobytes()+np.vstack([a,b]).astype('<u2').tobytes()
g=gzip.compress(raw,9,mtime=0);open(SITE+'steal3d/moves.bin','wb').write(g)
with open(HERE+'/../clips.blood','w') as o:
    o.write('/// Where each pose starts in moves.bin and how many frames it has. Written by art/bake.py.\nnamespace steal3d\n\n')
    for k,s,c in lines:o.write(f'pub const {k}: u64 = {s}\n'+(f'pub const {k}_N: u64 = {c}\n' if c>1 else ''))
    o.write('/// When the ball leaves his hand, in seconds.\n'+''.join(f'pub const {k.upper()}_REL: f32 = {v:.3f}\n' for k,v in REL.items()))
    o.write(f'pub const POSES: u64 = {n}\n/// How far one running stride carries, in meters.\npub const STRIDE: f32 = {speed*secs:.3f}\n')
print(n,'frames',len(a),len(b),'triangles (from',len(TB),len(TP),')',len(raw),len(g))
if len(sys.argv)>2:
    TBo,TPo=body.TB,body.TP;I=[shot(*S['c_cap'][0],'batter',eye=(1,1.3,3),w=300,h=420)];body.TB,body.TP=a,b
    I+=[shot(*S[k][i],w,eye=(1,1.3,3),w=300,h=420) for k,i,w in(('c_cap',0,'batter'),('f_ready',0,'pitcher'),('pitch',2,'pitcher'),('pitch',55,'pitcher'),('bat',1,'batter'))];sheet(I,6,sys.argv[2])
