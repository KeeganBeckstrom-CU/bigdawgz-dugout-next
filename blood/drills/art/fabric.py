"""Real cloth: the shirt and pants are simulated over every move, so they hang, fold, stretch and swing the way fabric does.
Small-step position based dynamics. The result is kept as a push on each cloth point in the player's resting pose."""
import numpy as np,os,numba as nb
from numba import njit
W_=os.environ.get('WORK','/home/user/w');D=np.load(W_+'/cloth.npz');V=D['V'].astype('f8');T=D['T'];CW=D['W'][:,:24]+0;kind=D['kind'];B=D['B'].astype('f8');BW=D['BW'];BNm=D['BN'];cand=D['cand'].astype('i4')
import json;rig=json.load(open(W_+'/rig.json'));BH=np.array(rig['head']);NB=54
def skinw(w):
    w=w.copy();w[:,:]=w;i=np.argsort(-w,1)[:,:4].astype('i4');v=np.take_along_axis(w,i,1);v/=v.sum(1)[:,None];return i,v
def w24(W):
    """fingers count as the hand"""
    from numpy import zeros;o=W[:,:24].copy();par=[10]*15+[15]*15
    if W.shape[1]>24:
        for k in range(24,W.shape[1]):o[:,par[k-24]]+=W[:,k]
    return o
CI,CV=skinw(w24(D['W']));BIx,BVx=skinw(w24(BW))
def edges():
    e=np.vstack([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]);o=np.concatenate([T[:,2],T[:,0],T[:,1]]);s=np.sort(e,1);k=s[:,0]*len(V)+s[:,1];od=np.argsort(k,kind='stable');k=k[od];s=s[od];o=o[od];u,i,c=np.unique(k,return_index=True,return_counts=True);E=s[i];two=c==2;bd=np.stack([o[i[two]],o[i[two]+1]],1);border=np.unique(E[c==1]);return E,bd,border
E,BD,BORD=edges();rng=np.random.RandomState(0);E=E[rng.permutation(len(E))];BD=BD[rng.permutation(len(BD))]
y=V[:,1];x=np.abs(V[:,0]);J=kind==0;isB=np.zeros(len(V),bool);isB[BORD]=1
loose=np.where(J,1.055,1.05)          # how much bigger the cloth is than the shape it's modelled on
# where the garments are held: shirt tucked in at the belt, collar, pants at the waist and at the cuffs
pin=np.zeros(len(V));pin[J]=np.clip((.868-y[J])/.020,0,1);pin[J]=np.maximum(pin[J],np.clip((y[J]-1.262)/.012,0,1)*(x[J]<.12));P_=~J;pin[P_]=np.maximum(np.clip((y[P_]-.800)/.02,0,1),np.clip((.095-y[P_])/.012,0,1))
soft=np.zeros(len(V));soft[J]=.0025*np.clip((y[J]-1.16)/.06,0,1)*np.clip((.17-x[J])/.05,0,1)
reach=np.where(J,.060,.045);reach=np.where(J&(y<.93),.012+.5*(y-.85),reach).clip(.004,.06)
# the seam over the shoulder sits on the shoulder: slack gathers at the sleeve end and the waist, not in a ruffle on top of the joint
seam=np.zeros(len(V));seam[J]=(np.clip((x[J]-.085)/.03,0,1)*np.clip((.235-x[J])/.05,0,1)*np.clip((y[J]-1.10)/.06,0,1))
soft=np.maximum(soft,.14*seam);reach=reach*(1-seam)+.010*seam
if 'pin' in D:pin,soft,reach,loose=[D[q].astype('f8') for q in('pin','soft','reach','loose')]      # the second wardrobe brings its own (tailor.py)
gap=D['gap'];thick=np.clip(gap*.9,.0015,.0045)
L0=np.linalg.norm(V[E[:,0]]-V[E[:,1]],axis=1);LB=np.linalg.norm(V[BD[:,0]]-V[BD[:,1]],axis=1)
pe=np.maximum(pin[E[:,0]],pin[E[:,1]]);LR=L0*(1+(loose[E[:,0]]-1)*(1-.75*pe));LBR=LB*(1+(loose[BD[:,0]]-1)*.9)
# an upper arm turns about its own length: all of it at the elbow, hardly any at the shoulder. The painter (stage.js) does the same sum
ARM=np.array([7,12]);AH=BH[ARM].astype('f8');AX=BH[ARM+1]-BH[ARM];AL=np.linalg.norm(AX,axis=1);AX=AX/AL[:,None]
def along(P):t=np.stack([(P-AH[k])@AX[k]/AL[k] for k in(0,1)],1)/.8;t=np.clip(t,0,1);return 1-t*t*(3-2*t)
VS,BS_=along(V),along(B)
def armroll(M):
    o=np.zeros((len(M),2))
    for k,b in enumerate(ARM):
        q=np.einsum('nji,njk->nik',M[:,b-1],M[:,b]);v=np.stack([q[:,2,1]-q[:,1,2],q[:,0,2]-q[:,2,0],q[:,1,0]-q[:,0,1]],1)@AX[k];r=np.degrees(2*np.arctan2(v,1+np.trace(q,axis1=1,axis2=2)))-(10 if k==0 else -10);r=(r+180)%360-180;m=np.abs(r);o[:,k]=np.radians(np.where(m>158,(180-m)*7.1818*np.sign(r),r))
    return o
@njit(fastmath=True,cache=True)
def turn(k,t,o):
    """the 3x3 turn by t about arm k's length"""
    x,y_,z=AX[k,0],AX[k,1],AX[k,2];s=np.sin(t);c=np.cos(t);d=1-c
    o[0,0]=c+x*x*d;o[0,1]=x*y_*d-z*s;o[0,2]=x*z*d+y_*s;o[1,0]=x*y_*d+z*s;o[1,1]=c+y_*y_*d;o[1,2]=y_*z*d-x*s;o[2,0]=x*z*d-y_*s;o[2,1]=y_*z*d+x*s;o[2,2]=c+z*z*d
@njit(fastmath=True,cache=True)
def pose(M,O,I,Wt,P,out,ro,S,mv):
    """M (nb,3,3), O (nb,3): bone turns and shifts"""
    q=np.zeros(3);T_=np.zeros((3,3))
    for v in range(len(P)):
        a=0.;b=0.;c=0.
        for k in range(I.shape[1]):
            w=Wt[v,k]
            if w<=0:continue
            j=I[v,k];m=M[j];p=P[v]
            if j==7 or j==12:
                h=0 if j==7 else 1;turn(h,-ro[h]*S[v,h],T_);hx,hy,hz=AH[h,0]*mv,AH[h,1]*mv,AH[h,2]*mv;dx=p[0]-hx;dy=p[1]-hy;dz=p[2]-hz
                q[0]=hx+T_[0,0]*dx+T_[0,1]*dy+T_[0,2]*dz;q[1]=hy+T_[1,0]*dx+T_[1,1]*dy+T_[1,2]*dz;q[2]=hz+T_[2,0]*dx+T_[2,1]*dy+T_[2,2]*dz;p=q
            a+=w*(m[0,0]*p[0]+m[0,1]*p[1]+m[0,2]*p[2]+O[j,0]);b+=w*(m[1,0]*p[0]+m[1,1]*p[1]+m[1,2]*p[2]+O[j,1]);c+=w*(m[2,0]*p[0]+m[2,1]*p[1]+m[2,2]*p[2]+O[j,2])
        out[v,0]=a;out[v,1]=b;out[v,2]=c
@njit(fastmath=True,cache=True)
def inv3(m,o):
    a,b,c,d,e,f,g,h,i=m[0,0],m[0,1],m[0,2],m[1,0],m[1,1],m[1,2],m[2,0],m[2,1],m[2,2];D_=a*(e*i-f*h)-b*(d*i-f*g)+c*(d*h-e*g);D_=1/D_
    o[0,0]=(e*i-f*h)*D_;o[0,1]=(c*h-b*i)*D_;o[0,2]=(b*f-c*e)*D_;o[1,0]=(f*g-d*i)*D_;o[1,1]=(a*i-c*g)*D_;o[1,2]=(c*d-a*f)*D_;o[2,0]=(d*h-e*g)*D_;o[2,1]=(b*g-a*h)*D_;o[2,2]=(a*e-b*d)*D_
@njit(fastmath=True,cache=True)
def sim(M,O,V,CI,CV,B,BNm,BI,BV,cand,E,L,BD,LB,pin,soft,reach,thick,ns,floor,wind,pre,RO,VS,BS_):
    T_=np.zeros((3,3));n=len(M);nv=len(V);dt=1./120/ns;U=np.zeros((n,nv,3),np.float32);x=np.zeros((nv,3));v=np.zeros((nv,3));s0=np.zeros((nv,3));s1=np.zeros((nv,3));b0=np.zeros((len(B),3));b1=np.zeros((len(B),3));n0=np.zeros((len(B),3));Z=np.zeros_like(O[0]);px=np.zeros((nv,3));near=cand[:,0].copy();sk=np.zeros((nv,3))
    pose(M[0],O[0],CI,CV,V,s1,RO[0],VS,1.);x[:]=s1;pose(M[0],O[0],BI,BV,B,b1,RO[0],BS_,1.);ab=2e-7/dt/dt*1.;ac=1.2e-7/dt/dt
    im=np.where(pin>=.999,0.,1.)
    for f in range(-pre,n):
        g=max(f,0);s0[:]=s1;b0[:]=b1;pose(M[g],O[g],CI,CV,V,s1,RO[g],VS,1.);pose(M[g],O[g],BI,BV,B,b1,RO[g],BS_,1.);pose(M[g],Z,BI,BV,BNm,n0,RO[g],BS_,0.)
        for i in range(nv):   # the body point under each cloth point
            best=1e9
            for k in range(cand.shape[1]):
                j=cand[i,k];d=(x[i,0]-b1[j,0])**2+(x[i,1]-b1[j,1])**2+(x[i,2]-b1[j,2])**2
                if d<best:best=d;near[i]=j
        for q in range(ns):
            u=(q+1.)/ns
            for i in range(nv):
                for k in range(3):sk[i,k]=s0[i,k]*(1-u)+s1[i,k]*u;px[i,k]=x[i,k]
                if im[i]==0:
                    for k in range(3):x[i,k]=sk[i,k]
                    continue
                for k in range(3):
                    sv=(s1[i,k]-s0[i,k])*120.;v[i,k]+=(sv-v[i,k])*(dt*5.0)       # air and rubbing: drifts toward moving with the body
                    x[i,k]+=v[i,k]*dt
                x[i,1]-=9.81*dt*dt
            for e in range(len(E)):
                a,b=E[e,0],E[e,1];wa,wb=im[a],im[b];w=wa+wb
                if w==0:continue
                dx=x[a,0]-x[b,0];dy=x[a,1]-x[b,1];dz=x[a,2]-x[b,2];l=np.sqrt(dx*dx+dy*dy+dz*dz)+1e-12;c=l-L[e];k=-c/(w+(ac if c<0 else 0.))/l;x[a,0]+=wa*k*dx;x[a,1]+=wa*k*dy;x[a,2]+=wa*k*dz;x[b,0]-=wb*k*dx;x[b,1]-=wb*k*dy;x[b,2]-=wb*k*dz
            for e in range(len(BD)):
                a,b=BD[e,0],BD[e,1];wa,wb=im[a],im[b];w=wa+wb
                if w==0:continue
                dx=x[a,0]-x[b,0];dy=x[a,1]-x[b,1];dz=x[a,2]-x[b,2];l=np.sqrt(dx*dx+dy*dy+dz*dz)+1e-12;c=l-LB[e];k=-c/(w+ab*20.)/l;x[a,0]+=wa*k*dx;x[a,1]+=wa*k*dy;x[a,2]+=wa*k*dz;x[b,0]-=wb*k*dx;x[b,1]-=wb*k*dy;x[b,2]-=wb*k*dz
            for i in range(nv):
                if im[i]==0:continue
                p=max(pin[i]*.5,soft[i])
                if p>0:
                    for k in range(3):x[i,k]+=(sk[i,k]-x[i,k])*p
                dx=x[i,0]-sk[i,0];dy=x[i,1]-sk[i,1];dz=x[i,2]-sk[i,2];l=np.sqrt(dx*dx+dy*dy+dz*dz);R=reach[i]
                if l>R:
                    k=R/l;x[i,0]=sk[i,0]+dx*k;x[i,1]=sk[i,1]+dy*k;x[i,2]=sk[i,2]+dz*k
                j=near[i];nx,ny,nz=n0[j,0],n0[j,1],n0[j,2];m=np.sqrt(nx*nx+ny*ny+nz*nz)+1e-12;nx/=m;ny/=m;nz/=m;ox=b0[j,0]*(1-u)+b1[j,0]*u;oy=b0[j,1]*(1-u)+b1[j,1]*u;oz=b0[j,2]*(1-u)+b1[j,2]*u
                d=(x[i,0]-ox)*nx+(x[i,1]-oy)*ny+(x[i,2]-oz)*nz-thick[i]
                if d<0:
                    x[i,0]-=nx*d;x[i,1]-=ny*d;x[i,2]-=nz*d
                    # grip: the part of the slide along the skin that friction takes away
                    vx=x[i,0]-px[i,0]-(b1[j,0]-b0[j,0])/ns;vy=x[i,1]-px[i,1]-(b1[j,1]-b0[j,1])/ns;vz=x[i,2]-px[i,2]-(b1[j,2]-b0[j,2])/ns;vn=vx*nx+vy*ny+vz*nz;fr=.45;x[i,0]-=fr*(vx-vn*nx);x[i,1]-=fr*(vy-vn*ny);x[i,2]-=fr*(vz-vn*nz)
                if x[i,1]<floor:x[i,1]=floor
            for i in range(nv):
                for k in range(3):v[i,k]=(x[i,k]-px[i,k])/dt*.9992
        if f>=0:
            A=np.zeros((3,3));I=np.zeros((3,3));N_=np.zeros((3,3));J_=np.zeros((3,3))
            for i in range(nv):
                A[:]=0
                for k in range(CI.shape[1]):
                    w=CV[i,k]
                    if w>0:
                        j=CI[i,k]
                        if j==7 or j==12:h=0 if j==7 else 1;turn(h,-RO[f,h]*VS[i,h],T_);A+=w*(M[f,j]@T_)
                        else:A+=w*M[f,j]
                # undo the skinning, gently where the joint has folded flat (armpit, groin), so a small push never turns into a spike
                for a in range(3):
                    for b in range(3):N_[a,b]=A[0,a]*A[0,b]+A[1,a]*A[1,b]+A[2,a]*A[2,b]+(.03 if a==b else 0.)
                inv3(N_,J_)
                for a in range(3):
                    for b in range(3):I[a,b]=(J_[a,0]*A[b,0]+J_[a,1]*A[b,1]+J_[a,2]*A[b,2])*1.03
                dx=x[i,0]-s1[i,0];dy=x[i,1]-s1[i,1];dz=x[i,2]-s1[i,2]
                for a in range(3):U[f,i,a]=I[a,0]*dx+I[a,1]*dy+I[a,2]*dz
    return U
def run(M,P,ns=6,pre=90):
    """M (n,24,3,3) bone turns, P (n,24,3) bone places -> push on every cloth point, in the resting pose"""
    O=P-np.einsum('nbij,bj->nbi',M,BH[:24]);return sim(M.astype('f8'),O.astype('f8'),V,CI,CV,B,BNm,BIx,BVx,cand,E,LR,BD,LBR,pin,soft,reach,thick,ns,.006,0.,pre,armroll(M),VS,BS_)
if __name__=='__main__':
    import time
    M=np.tile(np.eye(3),(60,24,1,1));P=np.tile(BH[:24],(60,1,1));t=time.time();U=run(M,P);print('first',time.time()-t);t=time.time();U=run(M,P);print(time.time()-t,np.percentile(np.linalg.norm(U[-1],axis=1)*1000,[10,50,90,99,100]).round(1),'still moving mm/frame',(np.linalg.norm(U[-1]-U[-2],axis=1).max()*1000).round(2))
