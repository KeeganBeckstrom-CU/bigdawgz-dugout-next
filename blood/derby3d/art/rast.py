import numpy as np
from PIL import Image
def tex(p,size=None):
    i=Image.open(p).convert('RGBA');
    if size:i=i.resize((size,size),Image.LANCZOS)
    return np.asarray(i).astype(np.float32)/255
def render(meshes,eye,at,fov,W,H,L=((.5,.7,.6),),bg=None,amb=.42):
    """textured software renderer with smooth normals and normal maps; meshes: P,N,uv,Tr,tex[,nm,tint]"""
    eye=np.array(eye,float);at=np.array(at,float);f=at-eye;f/=np.linalg.norm(f);r=np.cross(f,(0,1,0));r/=np.linalg.norm(r);u=np.cross(r,f);s=H/2/np.tan(np.radians(fov/2))
    im=np.zeros((H,W,4),np.float32);zb=np.full((H,W),1e9);idm=np.zeros((H,W),np.uint8)
    for mi,m in enumerate(meshes):
        P=m['P']-eye;x,y,z=P@r,P@u,P@f;X=W/2+x/z*s;Y=H/2-y/z*s;T=m['tex'];th,tw=T.shape[:2];nm=m.get('nm');cut=m.get('cut',0)
        for a,b,c in m['Tr']:
            xs=X[[a,b,c]];ys=Y[[a,b,c]];x0,x1=int(max(0,xs.min())),int(min(W-1,xs.max()+1));y0,y1=int(max(0,ys.min())),int(min(H-1,ys.max()+1))
            if x1<x0 or y1<y0:continue
            d=(ys[1]-ys[2])*(xs[0]-xs[2])+(xs[2]-xs[1])*(ys[0]-ys[2])
            if abs(d)<1e-9:continue
            gx,gy=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5)
            w0=((ys[1]-ys[2])*(gx-xs[2])+(xs[2]-xs[1])*(gy-ys[2]))/d;w1=((ys[2]-ys[0])*(gx-xs[2])+(xs[0]-xs[2])*(gy-ys[2]))/d;w2=1-w0-w1
            k=(w0>=-1e-6)&(w1>=-1e-6)&(w2>=-1e-6)
            if not k.any():continue
            zz=w0*z[a]+w1*z[b]+w2*z[c];S=zb[y0:y1+1,x0:x1+1];k&=zz<S
            if not k.any():continue
            B=np.stack([w0[k],w1[k],w2[k]],1);uv=B@m['uv'][[a,b,c]];ui=(uv[:,0]*tw).astype(int)%tw;vi=((1-uv[:,1])*th).astype(int)%th;col=T[vi,ui]
            if cut:
                q=col[:,3]>cut
                if not q.any():continue
                kk=np.zeros_like(k);kk[k]=q;k=kk;B=B[q];uv=uv[q];col=col[q];ui=ui[q];vi=vi[q]
            n=B@m['N'][[a,b,c]]
            if nm is not None:
                p=m['P'][[a,b,c]];t=m['uv'][[a,b,c]];e1,e2=p[1]-p[0],p[2]-p[0];d1,d2=t[1]-t[0],t[2]-t[0];dt=d1[0]*d2[1]-d1[1]*d2[0]
                if abs(dt)>1e-12:
                    tg=(e1*d2[1]-e2*d1[1])/dt;bt=(e2*d1[0]-e1*d2[0])/dt;tg/=np.linalg.norm(tg)+1e-9;bt/=np.linalg.norm(bt)+1e-9;q=nm[vi,ui,:3]*2-1;n=q[:,:1]*tg+q[:,1:2]*bt+q[:,2:3]*n
            n/=np.linalg.norm(n,axis=1)[:,None]+1e-9;n=np.where((n@-f)[:,None]<-.2,-n,n)
            sh=amb*(.7+.3*n[:,1])
            for l in L:l=np.array(l)/np.linalg.norm(l);sh=sh+.62*np.clip(n@l*.85+.15,0,1)
            rgb=(col[:,:3]**2.2)*sh[:,None]
            S[k]=zz[k];im[y0:y1+1,x0:x1+1][k]=np.c_[rgb,np.ones(len(rgb))];idm[y0:y1+1,x0:x1+1][k]=mi+1
    im[...,:3]=np.clip(im[...,:3],0,1)**(1/2.2)
    return im,idm
