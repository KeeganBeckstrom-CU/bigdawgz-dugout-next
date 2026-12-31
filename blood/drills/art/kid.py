"""The player: a 12-year-old. MakeHuman body (CC0) at 12, the derby's uniform refitted to it, all ten fingers rigged."""
import sys;sys.path[:0]=['/home/user/w','/home/user/bigdawgz-dugout-next/blood/steal3d/art']
import numpy as np;from basemh import *;from scipy.spatial import cKDTree;from scipy.spatial.transform import Rotation as R
import body as A
AGE=float(__import__('os').environ.get('AGE','.62'))
V0,T,F,FT,G=base();S=.102;N0=13380
ad=V0.copy()
for r in('caucasian','african'):mac(ad,r+'-male-young',.5)
mac(ad,'universal-male-young-maxmuscle-averageweight',.55);mac(ad,'universal-male-young-averagemuscle-averageweight',.45)
kd=V0.copy()
for ag,w in(('child',AGE),('young',1-AGE)):
    for r in('caucasian','african'):mac(kd,r+'-male-'+ag,.5*w)
    mac(kd,'universal-male-%s-averagemuscle-averageweight'%ag,w*.6);mac(kd,'universal-male-%s-maxmuscle-averageweight'%ag,w*.4)
SK=.1
ad=(ad-[0,ad[:N0,1].min(),0])*S;KY=kd[:N0,1].min();kd=(kd-[0,KY,0])*SK
SB=RIG['bones'];jp=lambda V,n:V[RIG['joints'][n]].mean(0)
hd={b:jp(kd,SB[b]['head']) for b in SB};tl={b:jp(kd,SB[b]['tail']) for b in SB}
FN=['f%d%d%s'%(i,j,s) for s in 'LR' for i in range(1,6) for j in(1,2,3)]
BN=A.BN+FN;BI=BN.index
PAR=A.PAR+[ (BI('hand'+n[-1]) if n[2]=='1' else BI(n[0:2]+str(int(n[2])-1)+n[-1])) for n in FN]
def sided(s):return {'clav'+s:['clavicle.'+s,'shoulder01.'+s],'uarm'+s:['upperarm01.'+s,'upperarm02.'+s],'farm'+s:['lowerarm01.'+s],'twist'+s:['lowerarm02.'+s],'hand'+s:['wrist.'+s],'thigh'+s:['upperleg01.'+s,'upperleg02.'+s],'shin'+s:['lowerleg01.'+s,'lowerleg02.'+s],'foot'+s:['foot.'+s]}
MP={'hips':['root','spine05','pelvis.L','pelvis.R'],'spine1':['spine04'],'spine2':['spine03'],'chest':['spine02','spine01'],'neck':['neck01','neck02','neck03'],'head':['head']};MP.update(sided('L'));MP.update(sided('R'))
for n in FN:MP[n]=['finger%s-%s.%s'%(n[1],n[2],n[3])]
O2N={o:n for n,l in MP.items() for o in l}
def owner(b):
    if b.startswith('toe'):return 'toe'+b[-1]
    while b not in O2N:b=SB[b]['parent']
    return O2N[b]
W=np.zeros((len(kd),len(BN)))
for b,l in WT.items():
    k=BI(owner(b))
    for i,w in l:W[i,k]+=w
W/=np.maximum(W.sum(1),1e-9)[:,None]
def heads(hd):
    B=np.zeros((len(BN),3))
    for i,n in enumerate(BN):
        if n[:3]=='toe':B[i]=np.mean([hd[b] for b in SB if b.startswith('toe') and b.endswith('-1.'+n[-1])],0)
        elif n=='hips':B[i]=(hd['upperleg01.L']+hd['upperleg01.R'])/2+[0,.3*SK*.86,0]
        else:B[i]=hd[MP[n][0]]
    return B
BH=heads(hd)
# ---- refit the derby's clothes, eyes, brows, cap and helmet from the grown body to this one
bi=np.arange(N0);tr=cKDTree(ad[bi]);DS=kd[bi]-ad[bi]
def refit(P):
    d,i=tr.query(P,k=40);s=np.maximum(d[:,:1],.004)*1.0+.012;w=np.exp(-(d/s)**2);w/=w.sum(1)[:,None]
    dp=(DS[i]*w[:,:,None]).sum(1)
    # shrink the gap between cloth and skin a little, the way smaller clothes sit
    near=(ad[bi][i]*w[:,:,None]).sum(1);return P+dp-(P-near)*.06
def normals(P,T_,key=None):
    f=np.cross(P[T_[:,1]]-P[T_[:,0]],P[T_[:,2]]-P[T_[:,0]]);n=np.zeros_like(P)
    for k in range(3):np.add.at(n,T_[:,k],f)
    if key is not None:
        m=np.zeros((key.max()+1,3));np.add.at(m,key,n);n=m[key]
    return n/(np.linalg.norm(n,axis=1)[:,None]+1e-12)
AN=A.v['n'][:,:3]/127.;AUV=A.v['uv']/4096.;MATS=A.VM
AW=np.zeros((A.NV,len(BN)))
for k in range(4):np.add.at(AW,(np.arange(A.NV),A.VB[:,k]),A.VW[:,k])
def old(T_,m):
    t=T_[MATS[T_[:,0]]==m];u,inv=np.unique(t,return_inverse=True);t=inv.reshape(-1,3);P=refit(A.VP[u]);_,key=np.unique(np.round(A.VP[u],4),axis=0,return_inverse=True)
    n=normals(P,t,key.ravel());o=AN[u];n=n*np.where((n*o).sum(1)<0,-1,1)[:,None]
    return dict(P=P,N=n,uv=AUV[u],W=AW[u],Tr=t,mat=np.full(len(u),float(m)),R=A.VP[u].copy())
def skinpart(sel,mat,sub=0):
    ix=np.where(sel)[0];q=np.array([F[i] if len(F[i])==4 else F[i]+[F[i][0]] for i in ix]);uq=np.array([FT[i] if len(FT[i])==4 else FT[i]+[FT[i][0]] for i in ix])
    al=np.array([F[i] if len(F[i])==4 else F[i]+[F[i][0]] for i in np.where(G=='body')[0]]);N=normals(kd,np.vstack([al[:,[0,1,2]],al[:,[0,2,3]]]))
    k=np.c_[q.reshape(-1),uq.reshape(-1)];u,inv=np.unique(k,axis=0,return_inverse=True);inv=inv.reshape(-1,4);t=np.vstack([inv[:,[0,1,2]],inv[:,[0,2,3]]]);t=t[(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2])]
    v=u[:,0];return dict(P=kd[v],N=N[v],uv=T[u[:,1]],W=W[v],Tr=t,mat=np.full(len(v),float(mat)),R=ad[v].copy())
FC=np.array([ad[f].mean(0) for f in F]);FCk=np.array([kd[f].mean(0) for f in F]);bd=G=='body'
dom=np.array([BN[W[f].sum(0).argmax()] for f in F])
isarm=np.array([d[:4] in('uarm','farm','twis','hand') or d[0]=='f' and d[1].isdigit() for d in dom])
headF=bd&(np.isin(dom,['head','neck'])|((FC[:,1]>1.44)&(np.abs(FC[:,0])<.17)))
armF=bd&isarm&(np.abs(FC[:,0])>.235)
if __name__=='__main__':
    print('height',kd[:N0,1].max(),{b:BH[BI(b)].round(3).tolist() for b in A.BN})
    print('hand joints',{b:BH[BI(b)].round(3).tolist() for b in FN[:15]})
