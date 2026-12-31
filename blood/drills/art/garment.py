"""Makes the simulation cloth: an even mesh for the shirt and pants, how each drawn point hangs on it, and what body part is under each spot. Needs kid.npz"""
from kid import *
import json,pymeshlab as ml,trimesh
W_='/home/user/w/';r=json.load(open(W_+'rig.json'));d=np.load(W_+'kid.npz');P0,T0,WW=d['P'],d['T'],d['W'];out={};c0=0;VS=[];TS=[];WS=[];KS=[];bind=np.zeros((len(P0),3),int);bary=np.zeros((len(P0),3));flag=np.zeros(len(P0),int);SEAM=[]
for gi,(k,h) in enumerate((('jersey',.0125),('pants',.0145))):
    a,n=r['parts'][k];t=T0[a//3:(a+n)//3];used=np.unique(t);_,i0,inv=np.unique(np.round(P0[used],4),axis=0,return_index=True,return_inverse=True);inv=inv.ravel();mp=np.full(len(P0),-1);mp[used]=inv;V=P0[used][i0];tw=mp[t];tw=tw[(tw[:,0]!=tw[:,1])&(tw[:,1]!=tw[:,2])&(tw[:,0]!=tw[:,2])]
    M=trimesh.Trimesh(V,tw,process=False);cc=sorted(trimesh.graph.connected_components(M.face_adjacency,nodes=np.arange(len(tw))),key=len)[-1];big=tw[np.sort(cc)]
    s=ml.MeshSet();s.add_mesh(ml.Mesh(V,big));s.meshing_remove_unreferenced_vertices();s.meshing_isotropic_explicit_remeshing(iterations=12,targetlen=ml.PureValue(h),featuredeg=60,adaptive=False);m=s.current_mesh();v=m.vertex_matrix();f=m.face_matrix().astype(int)
    # weights for skinning: from the nearest drawn points
    tr_=cKDTree(P0[used]);dd,ii=tr_.query(v,8);w=1/(dd+.003)**2;w/=w.sum(1)[:,None];ws=np.einsum('ij,ijk->ik',w,WW[used][ii])
    S=trimesh.Trimesh(v,f,process=False);q,dist,fi=trimesh.proximity.closest_point(S,P0[used]);b=trimesh.triangles.points_to_barycentric(v[f[fi]],q);b=np.clip(b,0,1);b/=b.sum(1)[:,None];bind[used]=f[fi]+c0;bary[used]=b;flag[used]=np.where(dist<.006,gi+1,0)
    print(k,len(v),len(f),'bind off mm max',(dist.max()*1000).round(1),'mean',(dist.mean()*1000).round(2),'edge',S.edges_unique_length.mean().round(4));VS.append(v);TS.append(f+c0);WS.append(ws);KS.append(np.full(len(v),gi));c0+=len(v)
V=np.vstack(VS);Tq=np.vstack(TS);Wc=np.vstack(WS);kind=np.concatenate(KS)
q=np.array([F[i] if len(F[i])==4 else F[i]+[F[i][0]] for i in np.where(G=='body')[0]]);bt=np.vstack([q[:,[0,1,2]],q[:,[0,2,3]]]);bt=bt[(bt[:,0]!=bt[:,1])&(bt[:,1]!=bt[:,2])&(bt[:,0]!=bt[:,2])];u=np.unique(bt);re=np.full(len(kd),-1);re[u]=np.arange(len(u));B=kd[u];BW=W[u];btt=re[bt];BNm=normals(kd,bt)[u]
sel=(np.abs(B[:,0])<.36)&(B[:,1]<1.36);u2=np.where(sel)[0];B,BW,BNm=B[u2],BW[u2],BNm[u2]
td,cand=cKDTree(B).query(V,14);gap=np.einsum('ij,ij->i',V-B[cand[:,0]],BNm[cand[:,0]]);print('body pts',len(B),'gap mm',np.percentile(gap*1000,[1,10,50,90,99]).round(1))
np.savez(W_+'cloth.npz',V=V,T=Tq,W=Wc,kind=kind,bind=bind,bary=bary,flag=flag,B=B,BW=BW,BN=BNm,cand=cand,gap=gap)
