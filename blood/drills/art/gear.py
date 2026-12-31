"""Glove, catcher's mitt and catcher's gear, sculpted as smooth solids in the hand's own space (cm) and skinned to the player."""
from kid import *
from skimage.measure import marching_cubes
import fast_simplification as fs
def nrm(v):v=np.asarray(v,float);return v/np.linalg.norm(v)
def hframe(s):
    k=[hd['finger%d-1.%s'%(i,s)] for i in(2,3,4,5)];wr=hd['wrist.'+s];f=nrm(np.mean(k,0)-wr);a=nrm(k[0]-k[3]);a=nrm(a-f*(a@f));p=np.cross(a,f);th=hd['finger1-3.'+s]-wr
    if p@th<0:p=-p
    return wr,a,f,p      # a: toward the thumb side, f: along the fingers, p: out of the palm
def cap(P,a,b,ra,rb):
    a=np.array(a,float);b=np.array(b,float);d=b-a;t=np.clip(((P-a)@d)/(d@d),0,1);return np.linalg.norm(P-a-t[...,None]*d,axis=-1)-(ra+(rb-ra)*t)
def su(a,b,k):h=np.clip(.5+.5*(b-a)/k,0,1);return b*(1-h)+a*h-k*h*(1-h)
def smin(L,k):
    o=L[0]
    for x in L[1:]:o=su(o,x,k)
    return o
def ell(P,c,r):q=(P-np.array(c,float))/np.array(r,float);l=np.linalg.norm(q,axis=-1);return (l-1)*min(r)
def chainsdf(P,pts,rs,k=.3):return smin([cap(P,pts[i],pts[i+1],rs[i],rs[i+1]) for i in range(len(pts)-1)],k)
STALL=[((5.6,8,-.6),(7.4,14.5,-.2),(8.2,20.5,1.4),(8.0,25.2,3.8)),((1.5,8.5,-.9),(2.5,15.5,-.6),(3.1,22.3,1.2),(3.2,26.9,4.0)),((-2.6,8.5,-.9),(-2.4,15.2,-.6),(-2.0,22,1.2),(-1.7,26.5,4.0)),((-6.6,7.4,-.4),(-7.3,13.6,.2),(-7.2,20,1.8),(-6.6,24.6,4.4))]
THUMB=((6.2,2.2,.8),(11.2,8,1.6),(14.2,14.5,3.0),(14.6,19.8,5.0))
K=np.array([1,1,1.45])
def glove(P):
    Q=P*K;q=lambda pts:[np.array(x)*K for x in pts]
    st=[chainsdf(Q,q(s),(2.45,2.58,2.62,2.15)) for s in STALL];fing=smin(st,.55);fing=np.maximum(fing,-np.minimum.reduce([cap(Q,(np.array(STALL[i][1])*.5+np.array(STALL[i+1][1])*.5+[0,2,1.9])*K,(np.array(STALL[i][3])*.5+np.array(STALL[i+1][3])*.5+[0,0,1.9])*K,.35,.45) for i in range(3)]))
    th=chainsdf(Q,q(THUMB),(2.9,2.7,2.5,1.9))
    palm=[cap(Q,(5.6,2.0,.2),(4.6,10,-.4),2.9,2.4),cap(Q,(-5.6,1.4,.3),(-5.6,10,-.4),3.1,2.4),cap(Q,(0,3,-1.2),(0,11,-1.4),3.4,2.6),cap(Q,(2.8,4,-1.2),(3,11,-1.4),2.8,2.4),cap(Q,(-2.8,4,-1.2),(-3,11,-1.4),2.8,2.4),cap(Q,(5.2,.8,.4),(-5.2,.4,.5),2.5,2.7)]
    pm=smin(palm,1.6)
    # the web: a thin curved panel between thumb and first finger
    w=[]
    A=[np.array(x) for x in((9.0,9.4,1.2),(11.4,13.4,2.2),(13.2,17.8,3.9))];B=[np.array(x) for x in((7.6,11.6,.2),(8.6,18.2,1.6),(8.7,24.0,4.2))]
    for t in np.linspace(0,1,9):
        q=lambda C:C[0]*(1-t)*(1-t)+2*C[1]*t*(1-t)+C[2]*t*t
        m=(q(A)+q(B))/2+np.array([0,-.2,-.9]);w.append(chainsdf(P,(q(A),m,q(B)),(.55,.5,.55),.2))
    top=chainsdf(P,(THUMB[3],np.array([11.8,23.0,4.2]),STALL[0][3]),(.8,.7,.8),.3)
    d=smin([su(fing,pm,1.1),th],1.3);d=su(d,su(smin(w,.35),top,.4),.35)
    # room for the hand, open at the wrist, and a hollow for the ball
    d=-su(-d,-(-cap(P,(0,-6,-.5),(0,8.5,-.3),3.0,2.2)-0)*1.0,.5) if 0 else np.maximum(d,-(np.linalg.norm((P-[0,-3.2,-.6])/[4.4,4.2,1.7],axis=-1)-1)*1.7)
    d=np.maximum(d,-(np.linalg.norm(P-[4.6,12.6,7.6],axis=-1)-7.2)+0)
    strap=cap(P,(5.6,1.4,-1.8),(-5.6,1.6,-1.8),1.0,1.0);return su(d,strap,.6)
def mitt(P):
    n=16;a=np.linspace(-2.35,2.35,n);ring=[np.array([1.5+10.0*np.sin(t),11.5+11.2*np.cos(t)*1.02,2.0+1.2*np.cos(t)+1.4*abs(np.sin(t))]) for t in a]
    rim=smin([cap(P,ring[i],ring[i+1],2.35,2.35) for i in range(n-1)],.4);heel=cap(P,(-5.4,2.2,1.6),(7.4,2.6,1.6),2.9,2.7)
    back=np.maximum(np.linalg.norm((P-[1.5,11.5,-1.2])/[10.6,11.4,2.6],axis=-1)-1,-9)*2.4
    d=smin([rim,heel,back],1.0);d=np.maximum(d,-(np.linalg.norm((P-[2.4,12.4,7.6])/[7.4,8.2,7.2],axis=-1)-1)*7);d=np.maximum(d,-(np.linalg.norm((P-[0,-2.6,-.4])/[4.2,4.6,1.6],axis=-1)-1)*1.6);return su(d,cap(P,(5.2,2.4,-2.2),(-5,2.4,-2.2),1.0,1.0),.6)
def laces(kind):
    L=[];r=.24
    def tie(p,q,rr=r):L.append((p,q,rr))
    if kind=='glove':
        tips=[np.array(s[2])*.45+np.array(s[3])*.55 for s in STALL]
        for i in range(3):
            for o in(0,1.5):
                a,b=tips[i],tips[i+1];
                for sg in(1.35,-1.45):tie(a+[-.9,-o,sg*1.05],b+[.9,-o,sg*1.05])
        for t in np.linspace(.08,.95,7):   # web to thumb and finger
            a=np.array([9.0,9.4,1.2])*(1-t)**2+2*np.array([11.4,13.4,2.2])*t*(1-t)+np.array([13.2,17.8,3.9])*t*t;tie(a+[-.5,.3,.75],a+[1.2,-.5,1.15]);b=np.array([7.6,11.6,.2])*(1-t)**2+2*np.array([8.6,18.2,1.6])*t*(1-t)+np.array([8.7,24.0,4.2])*t*t;tie(b+[.9,-.2,.5],b+[-1.0,.2,1.05])
        for t in np.linspace(-4.6,4.6,6):tie([t,-.6,1.4],[t+.9,-.9,2.0])
    else:
        n=20
        for t in np.linspace(-2.2,2.2,n):c=np.array([1.5+10*np.sin(t),11.5+11.4*np.cos(t),2.0+1.2*np.cos(t)+1.4*abs(np.sin(t))]);o=np.array([np.sin(t),np.cos(t),0]);tie(c+o*2.2+[0,0,.8],c-o*.3+[0,0,2.42])
    return L
def tube(a,b,r,n=6):
    a=np.array(a,float);b=np.array(b,float);d=nrm(b-a);u=nrm(np.cross(d,[.3,.5,.8]));v=np.cross(d,u);P=[];N=[]
    for c,k in((a-d*r*.5,.45),(a,1),(b,1),(b+d*r*.5,.45)):
        for i in range(n):q=u*np.cos(i/n*6.2832)+v*np.sin(i/n*6.2832);P.append(c+q*r*k);N.append(q)
    T_=[[j*n+i,j*n+(i+1)%n,(j+1)*n+i] for j in range(3) for i in range(n)]+[[j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i] for j in range(3) for i in range(n)]
    return np.array(P),np.array(N),np.array(T_)
def solid(f,lo,hi,g,faces):
    ax=[np.arange(a,b,g) for a,b in zip(lo,hi)];X=np.stack(np.meshgrid(*ax,indexing='ij'),-1);D=f(X);v,t,_,_=marching_cubes(D,0,spacing=(g,)*3);v=v+lo
    v,t=fs.simplify(v.astype('f4'),t.astype('i4'),target_count=faces);v=v.astype(float)
    e=.12;N=np.stack([f(v+np.eye(3)[i]*e)-f(v-np.eye(3)[i]*e) for i in range(3)],1);N/=np.linalg.norm(N,axis=1)[:,None]+1e-9
    tn=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]]);fl=(tn*N[t].mean(1)).sum(1)<0;t[fl]=t[fl][:,[0,2,1]]
    return v,N,t
def onhand(kind,s='L',mat=15,size=.0100):
    f,lo,hi=(glove,(-11,-4,-5),(17,31,9)) if kind=='glove' else (mitt,(-14,-4,-6),(17,28,8))
    v,n,t=solid(f,lo,hi,.42,9000);parts=[(v,n,t,mat)]
    for a,b,r in laces(kind):
        p,nn,tt=tube(a,b,r);parts.append((p,nn,tt,17.))
    P=[];N=[];Tt=[];M=[];o=0
    for p,nn,tt,m in parts:P.append(p);N.append(nn);Tt.append(tt+o);M.append(np.full(len(p),m));o+=len(p)
    P=np.vstack(P);N=np.vstack(N);wr,a,fw,pn=hframe(s);B=np.stack([a,fw,pn]);off=wr+fw*.012-pn*.002
    w=np.zeros((len(P),len(BN)));u,vv=P[:,0],P[:,1]
    side=np.clip((u-5.5-(vv-8)*.12)/4.5,0,1);side=side*side*(3-2*side);fin=np.clip((vv-7)/6,0,1)*(1-side);fin=fin*fin*(3-2*fin)
    w[:,BI('f11'+s)]=side;w[:,BI('f31'+s)]=fin*(1-side);w[:,BI('hand'+s)]=1-w.sum(1)
    det=np.linalg.det(B);tr_=np.vstack(Tt)
    if det<0:tr_=tr_[:,[0,2,1]]
    return dict(P=off+(P*size)@B,N=N@B,uv=np.c_[u,vv]/12.,W=w,Tr=tr_,mat=np.hstack(M),R=np.c_[P/20.])
if __name__=='__main__':
    for k in('glove','mitt'):
        m=onhand(k,mat=15);print(k,len(m['P']),len(m['Tr']));np.savez('g_%s.npz'%k,**m)
