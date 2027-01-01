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
g=onhand('glove');parts['glove']=g;parts['mitt']=onhand('mitt',mat=16)
# the belt, the pants' waistband and the shirt's tuck all follow one ring of weights, so nothing gaps when he bends
pq,pw=parts['pants']['P'],parts['pants']['W'];k=(pq[:,1]>.795)&(pq[:,1]<.862);ringA=np.arctan2(pq[k,0],pq[k,2]-.01);ringW=pw[k]
def ring(P):
    a=np.arctan2(P[:,0],P[:,2]-.01);o=np.zeros((len(P),ringW.shape[1]))
    for i in range(len(P)):d=np.angle(np.exp(1j*(ringA-a[i])));w=np.exp(-(d/.22)**2);o[i]=w@ringW/w.sum()
    return o
# the belt is drawn in to lie on the shirt and pants all the way round, also in the small of the back
def snug(b):
    P=b['P'];c=np.array([0,.01]);S_=np.vstack([parts[k]['P'] for k in('jersey','pants')]);S_=S_[(S_[:,1]>.800)&(S_[:,1]<.868)&(np.abs(S_[:,0])<.2)]
    pol=lambda X:(np.arctan2(X[:,0],X[:,2]-c[1]),np.hypot(X[:,0],X[:,2]-c[1]));sa,sr=pol(S_);a,r=pol(P);g=np.linspace(-np.pi,np.pi,121)
    def env(a_,r_,hi):
        o=[]
        for t in g:d=np.abs(np.angle(np.exp(1j*(a_-t))));k=d<.10;o.append(np.percentile(r_[k],hi) if k.any() else np.nan)
        o=np.array(o);k=~np.isnan(o);o=np.interp(g,g[k],o[k]);q=np.r_[o[:-1],o[:-1],o[:-1]];q=np.convolve(q,np.hanning(7)/np.hanning(7).sum(),'same');q=q[120:240];return np.r_[q,q[:1]]
    inn=env(a,r,8);lo=(S_[:,1]<.828);hi=(S_[:,1]>.842);s0,s1=env(sa[lo],sr[lo],88),env(sa[hi],sr[hi],88);t=np.clip((P[:,1]-.818)/.036,0,1);print('belt gap mm, bottom and top',((inn-s0)*1000).round(0)[::10],((inn-s1)*1000).round(0)[::10])
    r2=r+np.interp(a,g,s0-inn)*(1-t)+np.interp(a,g,s1-inn)*t+.006+.006*np.clip(np.cos(a)+.3,0,1);P=P.copy();P[:,0]=np.sin(a)*r2;P[:,2]=c[1]+np.cos(a)*r2;b['P']=P
snug(parts['belt'])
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
