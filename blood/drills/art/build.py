from gear import *;import struct,gzip,json
def merge(L):
    o={k:np.concatenate([m[k] for m in L]) for k in('P','N','uv','W','mat','R')};c=0;T_=[]
    for m in L:T_.append(m['Tr']+c);c+=len(m['P'])
    o['Tr']=np.vstack(T_);return o
hand=lambda s:bd&np.array([d=='hand'+s or (d[0]=='f' and d[1].isdigit() and d[-1]==s) for d in dom])
parts={}
parts['head']=skinpart(headF,0);parts['arms']=skinpart(armF&~hand('L')&~hand('R'),0);parts['handL']=skinpart(hand('L'),0);parts['handR']=skinpart(hand('R'),0)
for n,T_,m in(('jersey',A.TB,1),('pants',A.TB,2),('belt',A.TB,13),('shoes',A.TB,4),('eyes',A.TB,8),('brows',A.TB,11),('helmet',A.TB,6),('cap',A.TP,7)):parts[n]=old(T_,m)
# short hair: a stack of thin shells over the scalp, each a little further out
q=np.array([f if len(f)==4 else f+[f[0]] for f in F],dtype=int);hs=skinpart(headF,14)
def hairmask(R):
    x,y,z=np.abs(R[:,0]),R[:,1],R[:,2];line=np.interp(z,[-.08,0,.014,.062,.070,.080,.092,.147],[1.638,1.652,1.705,1.720,1.698,1.698,1.738,1.785])
    m=np.clip((y-line+.004)/.014,0,1);er=np.hypot((y-1.703)/.031,(z-.040)/.022);m=np.where(x>.060,m*np.clip((er-.9)/.25,0,1),m);return m
hm=hairmask(hs['R']);keep=(hm[hs['Tr']]>0).any(1);t=hs['Tr'][keep];u,inv=np.unique(t,return_inverse=True);t=inv.reshape(-1,3);L=[];NL=9
for k in range(NL):
    d=.0012+k*.0016;fr=k/(NL-1);dr=np.array([0,-1,-.35])*(fr**2)*.004
    L.append(dict(P=hs['P'][u]+hs['N'][u]*d*(.4+.6*hm[u][:,None])+dr,N=hs['N'][u],uv=np.c_[np.full(len(u),fr),hm[u]],W=hs['W'][u],Tr=t,mat=np.full(len(u),14.),R=hs['R'][u]))
parts['hair']=merge(L)
g=onhand('glove');parts['glove']=g;parts['mitt']=onhand('mitt')
# the belt, the pants' waistband and the shirt's tuck all follow one ring of weights, so nothing gaps when he bends
pq,pw=parts['pants']['P'],parts['pants']['W'];k=(pq[:,1]>.795)&(pq[:,1]<.862);ringA=np.arctan2(pq[k,0],pq[k,2]-.01);ringW=pw[k]
def ring(P):
    a=np.arctan2(P[:,0],P[:,2]-.01);o=np.zeros((len(P),ringW.shape[1]))
    for i in range(len(P)):d=np.angle(np.exp(1j*(ringA-a[i])));w=np.exp(-(d/.22)**2);o[i]=w@ringW/w.sum()
    return o
parts['belt']['W']=ring(parts['belt']['P'])
for n,f in(('pants',lambda y:np.clip((y-.765)/.05,0,1)),('jersey',lambda y:np.clip((.925-y)/.05,0,1))):
    P=parts[n]['P'];b=(f(P[:,1])*(np.abs(P[:,0])<.2))[:,None];parts[n]['W']=parts[n]['W']*(1-b)+ring(P)*b
def ao(P,N,T_,ex=None,res=.009,rays=128):
    XP=np.vstack([P]+([ex[0]] if ex else []));XT=np.vstack([T_]+([ex[1]+len(P)] if ex else []))
    S_=np.vstack([XP[XT].mean(1),XP[XT[:,0]],XP[XT[:,1]],XP[XT[:,2]],XP[XT[:,:2]].mean(1),XP[XT[:,1:]].mean(1)]);r=np.random.RandomState(1);a_=np.zeros(len(P));b_=np.zeros(len(P))
    for _ in range(rays):
        d=nrm(r.randn(3));d[1]=d[1] if r.rand()<.7 else abs(d[1]);u=nrm(np.cross(d,[.3,.9,.2]));v=np.cross(d,u);q=lambda X:(np.floor(X@u/res).astype(int)+260,np.floor(X@v/res).astype(int)+260)
        Zb=np.full((520,520),-9.);i,j=q(S_);np.maximum.at(Zb,(i,j),S_@d);i,j=q(P+N*.006);vis=(P@d)>Zb[i,j]-.02;w=np.clip(N@d,0,1);a_+=w*vis;b_+=w
    return a_/np.maximum(b_,1e-6)
wear=['head','arms','handL','handR','jersey','pants','belt','shoes'];M=merge([parts[k] for k in wear]);full=ao(M['P'],M['N'],M['Tr']);c=0
for k in wear:n=len(parts[k]['P']);parts[k]['ao']=full[c:c+n];c+=n
for k in('eyes','brows','cap','helmet'):parts[k]['ao']=ao(parts[k]['P'],parts[k]['N'],parts[k]['Tr'],(parts['head']['P'],parts['head']['Tr']))
for k in('glove','mitt'):parts[k]['ao']=ao(parts[k]['P'],parts[k]['N'],parts[k]['Tr'],None,.005)
parts['hair']['ao']=.45+.55*parts['hair']['uv'][:,0]
try:
    import catcher;parts.update(catcher.make(parts,ao))
except ImportError as e:print(e)
names=list(parts);V=merge([parts[k] for k in names]);aov=np.concatenate([parts[k]['ao'] for k in names]);n=len(V['P']);assert n<65536,n
w=V['W'];o4=np.argsort(-w,1)[:,:4];w4=np.take_along_axis(w,o4,1);w4/=w4.sum(1)[:,None];wi=np.round(w4*255).astype(int);wi[:,0]+=255-wi.sum(1)
vb=np.zeros(n,dtype=[('p','<i2',4),('r','<i2',4),('n','i1',4),('uv','<i2',2),('b','u1',4),('w','u1',4)])
vb['p'][:,:3]=np.round(V['P']*16000);vb['p'][:,3]=V['mat'];vb['r'][:,:3]=np.round(V['R']*8000);vb['n'][:,:3]=np.round(V['N']*127);vb['n'][:,3]=np.round(np.clip(aov,0,1)*127);vb['uv']=np.round(np.clip(V['uv'],-7.9,7.9)*4096);vb['b']=o4;vb['w']=wi
rng={};c=0
for k in names:rng[k]=[c*3,len(parts[k]['Tr'])*3];c+=len(parts[k]['Tr'])
wrL=hframe('L');wrR=hframe('R');loc=lambda h,P:(h[0]+P[0]*h[1]+P[1]*h[2]+P[2]*h[3])
rig=dict(bones=BN,par=PAR,head=BH.round(5).tolist(),parts=rng,hand={s:[x.round(5).tolist() for x in hframe(s)] for s in 'LR'},pocket=loc(wrL,(.045,.145,.040)).round(5).tolist(),mpocket=loc(wrL,(.024,.125,.045)).round(5).tolist())
raw=struct.pack('<4I',0x44524c31,n,len(V['Tr'])*3,0)+vb.tobytes()+V['Tr'].astype('<u2').tobytes()
open('kid.bin','wb').write(raw);json.dump(rig,open('rig.json','w'));np.savez('kid.npz',P=V['P'],W=V['W'],T=V['Tr'],mat=V['mat'],R=V['R'],N=V['N'])
print(n,len(V['Tr']),len(raw),len(gzip.compress(raw)),{k:v[1]//3 for k,v in rng.items()})
