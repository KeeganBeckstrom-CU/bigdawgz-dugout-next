from char import *
from PIL import Image
MD='assets/makehuman-data/'
def fit(rel,V=V,W=W):
    """puts a MakeHuman garment on our body: positions, weights, faces with uv per corner -> unique verts"""
    z=np.load(MD+rel+'.npz');L=open(MD+rel+'.mhclo').read().split('\n');sc=np.ones(3);R_=[];go=False
    for l in L:
        t=l.split()
        if not t or t[0][0]=='#':continue
        if t[0] in('x_scale','y_scale','z_scale'):
            a='xyz'.index(t[0][0]);sc[a]=abs(V[int(t[1]),a]-V[int(t[2]),a])/float(t[3])
        elif t[0]=='verts':go=True
        elif go and t[0].isdigit():
            if len(t)>=9:R_.append(list(map(float,t[:9])))
            elif len(t)==1:R_.append([float(t[0])]*3+[1,0,0,0,0,0])
        elif go and R_:break
    R_=np.array(R_);ix=R_[:,:3].astype(int);w=R_[:,3:6];P=(V[ix]*w[:,:,None]).sum(1)+R_[:,6:9]*sc
    WW=(W[ix]*np.clip(w,0,None)[:,:,None]).sum(1);WW/=WW.sum(1)[:,None]+1e-9
    fv=z['fvert'].astype(int);fu=z['fuvs'].astype(int);uv=z['texco']
    P=(P-[0,Y0,0])*S
    return P,WW,fv,fu,uv
def unweld(P,W_,fv,fu,uv,N):
    k=np.c_[fv.reshape(-1),fu.reshape(-1)];u,inv=np.unique(k,axis=0,return_inverse=True);q=inv.reshape(-1,4)
    T_=np.vstack([q[:,[0,1,2]],q[:,[0,2,3]]]);T_=T_[(T_[:,0]!=T_[:,1])&(T_[:,1]!=T_[:,2])&(T_[:,0]!=T_[:,2])]
    return dict(P=P[u[:,0]],W=W_[u[:,0]],uv=uv[u[:,1]],N=N[u[:,0]],Tr=T_)
def qn(P,fv):
    N=np.zeros_like(P)
    for a,b,c in((0,1,2),(0,2,3)):
        f=np.cross(P[fv[:,b]]-P[fv[:,a]],P[fv[:,c]]-P[fv[:,a]])
        for k in(a,b,c):np.add.at(N,fv[:,k],f)
    return N/(np.linalg.norm(N,axis=1)[:,None]+1e-12)
def basemesh(sel):
    Fq=np.array([F[i] if len(F[i])==4 else F[i]+[F[i][0]] for i in np.where(sel)[0]]);Uq=np.array([FT[i] if len(FT[i])==4 else FT[i]+[FT[i][0]] for i in np.where(sel)[0]]);return Fq,Uq
