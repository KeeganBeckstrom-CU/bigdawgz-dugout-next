"""The second wardrobe: a game jersey and pants cut the way real ones are, a size up. Sleeves come down to the elbow and hang open, the shirt
blouses over the belt, and the pants are full length and break on the shoe. Cloth points are drawn as they are, so every fold that is simulated is seen.
Reads $WORK/kid.npz and rig.json, writes $WORK/cloth.npz (for fabric.py and drape.py). python tailor.py"""
import numpy as np,json,os,trimesh,pymeshlab as ml
from scipy.spatial import cKDTree
W_=os.environ.get('WORK','/home/user/wp')+'/';r=json.load(open(W_+'rig.json'));d=np.load(W_+'kid.npz');P0,T0,WW,R0=d['P'],d['T'],d['W'],d['R']
O=np.load(os.environ.get('BODY','/home/user/w/cloth.npz'));B,BW,BNm=O['B'],O['BW'],O['BN'];BH=np.array(r['head']);BI=r['bones'].index
sm=lambda x,a,b:(lambda u:u*u*(3-2*u))(np.clip((x-a)/(b-a),0,1))
VS=[];TS=[];WS=[];KS=[];RS=[];LS=[];PI=[];RE=[];SO=[];c0=0
def smooth(f,x,n=4):
    import scipy.sparse as sp
    e=np.vstack([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]);N=x.shape[0];A=sp.coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(N,N)).tocsr();A.data[:]=1;g=np.asarray(A.sum(1)).ravel()
    for _ in range(n):x=.5*x+.5*(A@x)/g[:,None]
    return x
for gi,(k,h) in enumerate((('jersey',.0104),('pants',.0114))):
    a,n=r['parts'][k];t=T0[a//3:(a+n)//3];used=np.unique(t);_,i0,inv=np.unique(np.round(P0[used],4),axis=0,return_index=True,return_inverse=True);inv=inv.ravel();mp=np.full(len(P0),-1);mp[used]=inv;V=P0[used][i0];tw=mp[t];tw=tw[(tw[:,0]!=tw[:,1])&(tw[:,1]!=tw[:,2])&(tw[:,0]!=tw[:,2])]
    M=trimesh.Trimesh(V,tw,process=False);cc=sorted(trimesh.graph.connected_components(M.face_adjacency,nodes=np.arange(len(tw))),key=len)[-1];big=tw[np.sort(cc)];Ru,Wu=R0[used][i0],WW[used][i0]
    g=ml.MeshSet();g.add_mesh(ml.Mesh(V,big));g.meshing_remove_unreferenced_vertices();g.meshing_isotropic_explicit_remeshing(iterations=12,targetlen=ml.PureValue(h),featuredeg=60,adaptive=False);m=g.current_mesh();v=m.vertex_matrix();f=m.face_matrix().astype(int)
    S=trimesh.Trimesh(V,big,process=False);q,_,fi=trimesh.proximity.closest_point(S,v);b=np.clip(trimesh.triangles.points_to_barycentric(V[big[fi]],q),0,1);b/=b.sum(1)[:,None];Rv=np.einsum('ij,ijk->ik',b,Ru[big[fi]]);Wv=np.einsum('ij,ijk->ik',b,Wu[big[fi]]);v0=v.copy();loose=np.full(len(v),1.01)
    if k=='jersey':
        for s,sg in(('L',1),('R',-1)):
            A,E=BH[BI('uarm'+s)],BH[BI('farm'+s)];L=np.linalg.norm(E-A);ax=(E-A)/L;u=(v0-A)@ax/L;on=(v0[:,0]*sg>.13);w=sm(v0[:,0]*sg,.150,.215)*on;hem=np.percentile(u[on&(v0[:,0]*sg>.2)],99.5);c=A+ax*(u*L)[:,None]-[0,.004,0];rad=v0-c
            u2=u+(.90-hem)*sm(u,.02,hem);k_=1+.10*sm(u,0,.3)+.42*sm(u,.15,hem);tgt=A+ax*(u2*L)[:,None]+rad*k_[:,None]+np.array([0,-.010,0])*sm(u,.2,hem)[:,None];v=v+(tgt-v0)*w[:,None]
        y=v0[:,1];tor=1-sm(np.abs(v0[:,0]),.150,.20);c=np.c_[v0[:,0]*0,v0[:,1],v0[:,0]*0+.012];ease=.030*sm(y,1.24,1.08)+.022*sm(y,1.05,.93);ease*=sm(y,.845,.905);dr=(v0-c)*[1,0,1];l=np.linalg.norm(dr,axis=1)[:,None];v=v+dr/np.maximum(l,.02)*(ease*tor)[:,None]*(.75+.5*np.abs(dr[:,2:]/np.maximum(l,.02)))
        loose+=.045*tor*sm(y,.84,.89)*sm(y,1.05,.95)+.02*sm(np.abs(v0[:,0]),.17,.24)
        pin=np.clip((.866-v[:,1])/.018,0,1);pin=np.maximum(pin,np.clip((y-1.262)/.012,0,1)*(np.abs(v0[:,0])<.12))
        x=np.abs(v0[:,0]);yoke=np.clip((x-.085)/.03,0,1)*np.clip((.215-x)/.05,0,1)*np.clip((y-1.16)/.05,0,1);soft=np.maximum(.0025*np.clip((y-1.18)/.06,0,1)*np.clip((.17-x)/.05,0,1),.10*yoke)
        reach=np.where(v[:,1]<.93,.012+.75*(v[:,1]-.85),.085).clip(.004,.085);reach=reach*(1-yoke)+.014*yoke
    else:
        y=v0[:,1]
        for sg in(1,-1):
            s='L' if sg>0 else 'R';hp,kn,an=BH[BI('thigh'+s)],BH[BI('shin'+s)],BH[BI('foot'+s)];on=v0[:,0]*sg>0;yy=[an[1],kn[1],hp[1]];cx=np.interp(y,yy,[an[0],kn[0],hp[0]]);cz=np.interp(y,yy,[an[2],kn[2],hp[2]]);dr=np.c_[v0[:,0]-cx,y*0,v0[:,2]-cz];l=np.linalg.norm(dr,axis=1)[:,None];e=.007+.011*sm(y,.72,.50)-.005*sm(y,.36,.10);e*=sm(y,.82,.70);ins=sm(v0[:,0]*sg,.0,.05);v=v+on[:,None]*dr/np.maximum(l,.02)*e[:,None]*np.where(y>.60,ins,1)[:,None]
        v[:,1]=np.where(y<.30,.30-(.30-y)*(.30-.040)/(.30-y.min()),y);loose+=.035*sm(y,.30,.18)+.02*sm(y,.62,.5)*sm(y,.30,.38);pin=np.clip((y-.800)/.02,0,1);soft=np.zeros(len(v));reach=np.where(y>.74,.03,.075)
    # the cloth follows the body part it lies over, blended wide so nothing creases where two parts meet
    dd,ii=cKDTree(B).query(v,6);w=1/(dd+.004)**2;w/=w.sum(1)[:,None];wb=np.einsum('ij,ijk->ik',w,BW[ii]);far=np.linalg.norm(v-v0,axis=1);mix=sm(far,.02,.045)[:,None];far2=(sm(np.abs(v0[:,0]),.16,.20) if k=='jersey' else 0*far)[:,None];mix=np.maximum(mix*(far2>0),far2);Wv=smooth(f,Wv*(1-mix)+wb*mix,5);Wv/=Wv.sum(1)[:,None]
    print(k,len(v),len(f),'y',v[:,1].min().round(3),v[:,1].max().round(3),'x',v[:,0].max().round(3))
    VS.append(v);TS.append(f+c0);WS.append(Wv);KS.append(np.full(len(v),gi));RS.append(Rv);LS.append(loose);PI.append(pin);RE.append(reach);SO.append(soft);c0+=len(v)
V=np.vstack(VS);kind=np.concatenate(KS);td,cand=cKDTree(B).query(V,24);gap=np.einsum('ij,ij->i',V-B[cand[:,0]],BNm[cand[:,0]]);n=len(V);idx=np.arange(n)
np.savez(W_+'cloth.npz',V=V,T=np.vstack(TS),W=np.vstack(WS),kind=kind,R=np.vstack(RS),B=B,BW=BW,BN=BNm,cand=cand,gap=gap,loose=np.concatenate(LS),pin=np.concatenate(PI),reach=np.concatenate(RE),soft=np.concatenate(SO))
