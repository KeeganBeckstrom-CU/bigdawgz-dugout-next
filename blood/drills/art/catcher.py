"""Catcher's gear: helmet with a cage, chest protector, leg guards. Built around the player's own clothes and skinned to him."""
from gear import *
from scipy.spatial import cKDTree
def grid(P,flip=False,close=False):
    """P (r,c,3) to triangles and normals"""
    r,c=P.shape[:2];t=[]
    for i in range(r-1):
        for j in range(c-1):a=i*c+j;t+=[[a,a+1,a+c],[a+1,a+c+1,a+c]]
    t=np.array(t)[:,::-1] if flip else np.array(t);V=P.reshape(-1,3);n=np.cross(V[t[:,1]]-V[t[:,0]],V[t[:,2]]-V[t[:,0]]);N=np.zeros_like(V)
    for k in range(3):np.add.at(N,t[:,k],n)
    return V,N/(np.linalg.norm(N,axis=1)[:,None]+1e-12),t
def part(L):
    """L: [(V,N,T,mat,W,uv)]"""
    o=0;T_=[];
    for l in L:T_.append(l[2]+o);o+=len(l[0])
    P=np.vstack([l[0] for l in L]);return dict(P=P,N=np.vstack([l[1] for l in L]),uv=np.vstack([l[5] for l in L]),W=np.vstack([l[4] for l in L]),Tr=np.vstack(T_),mat=np.hstack([np.full(len(l[0]),float(l[3])) for l in L]),R=P.copy())
def bw(n,b):w=np.zeros((n,len(BN)));w[:,BI(b)]=1;return w
def pad(P,out,th,mat,W,u,flip):
    """a pad with a rounded edge: front sheet pushed out by th in the middle and down to nothing at the rim"""
    V,N,t=grid(P,flip);r,c=P.shape[:2];a=np.minimum(np.linspace(0,1,r),1-np.linspace(0,1,r))[:,None]*r;b=np.minimum(np.linspace(0,1,c),1-np.linspace(0,1,c))[None]*c;e=np.clip(np.minimum(a,b)/2.2,0,1);e=np.sqrt(1-(1-e)**2);Q=P+out*(e[...,None]*th);V,N,t=grid(Q,flip);return (V,N,t,mat,W(V),np.c_[np.full(len(V),u),V[:,1]*4])
def near(p):
    k=cKDTree(p['P']);return lambda V:(lambda d,i:np.einsum('ij,ijk->ik',(1/(d+.004))/(1/(d+.004)).sum(1)[:,None],p['W'][i]))(*k.query(V,6))
def make(parts,ao):
    out={};J=parts['jersey'];JP=J['P'];near_=near(J)
    # ---- chest: follow the shirt's front
    f=JP[(np.abs(JP[:,0])<.20)&(JP[:,2]>-.03)];b=JP[(np.abs(JP[:,0])<.20)&(JP[:,2]<.03)]
    def surf(S,x,y,sg):m=(np.abs(S[:,0]-x)<.03)&(np.abs(S[:,1]-y)<.03);return sg*np.max(sg*S[m][:,2]) if m.any() else .05*sg
    from scipy.ndimage import gaussian_filter as G
    ys=np.linspace(.870,1.262,44);hw=np.interp(ys,[.87,.90,.97,1.06,1.16,1.215,1.262],[.045,.085,.125,.140,.146,.142,.098]);U=np.linspace(-1,1,33);X_=hw[:,None]*U;Z=np.array([[surf(f,x,min(y,1.24),1) for x in r] for r,y in zip(X_,ys)]);Z=G(Z,2.0);P=np.stack([X_,np.repeat(ys[:,None],33,1),Z+.004],-1);o=np.stack([X_*2.6,0*X_,0*X_+1],-1);o/=np.linalg.norm(o,axis=-1)[...,None];L=[pad(P,o,.030,18,near_,0,False)]
    for sg in(-1,1):   # shoulder caps
        n=14;a=np.linspace(-1,1,n);c=np.array([sg*.172,1.205,.018]);S=[]
        for v in np.linspace(-.9,.9,10):
            S.append([c+np.array([sg*(.062*np.cos(v)*np.cos(w*1.15)-.020),.062*np.sin(v)*.9+.018,.082*np.sin(w*1.25)]) for w in a])
        S=np.array(S);oo=S-c;oo/=np.linalg.norm(oo,axis=-1)[...,None];L.append(pad(S+oo*.012,oo,.014,18,lambda V:.6*near_(V)+.4*bw(len(V),'uarm'+('L' if sg>0 else 'R')),1,sg>0))
    def strap(p,q,w=.014):
        t=np.linspace(0,1,22);c=np.outer(1-t,p)+np.outer(t,q);d=nrm(np.array(q)-p);s=np.array([-d[1],d[0]]);R_=[]
        for k in(-w,w):xy=c+s*k;R_.append([[x,y,surf(b,x,y,-1)-.007] for x,y in xy])
        V,N,t_=grid(np.array(R_));N=N*np.sign(-N[:,2:3]+1e-9) if 1 else N;return V,N,t_,19,near_(V),np.zeros((len(V),2))
    L+=[strap((-.115,1.225),(.12,.93)),strap((.115,1.225),(-.12,.93))];out['chest']=part(L)
    # ---- leg guards
    L=[];Q=parts['pants']['P'];SH=parts['shoes']['P']
    for s,sg in(('L',1),('R',-1)):
        kn=BH[BI('shin'+s)];ak=BH[BI('foot'+s)];q=Q[(Q[:,0]*sg>0)&(Q[:,1]<.62)]
        def ring(y,a0,a1,n,ex):
            k=q[np.abs(q[:,1]-y)<.022];c=np.array([(k[:,0].min()+k[:,0].max())/2,(k[:,2].min()+k[:,2].max())/2]);r=np.max(np.linalg.norm(k[:,[0,2]]-c,axis=1));rx=(np.ptp(k[:,0]))/2+ex;rz=(np.ptp(k[:,2]))/2+ex;A=np.linspace(a0,a1,n);return np.stack([c[0]+rx*np.sin(A),0*A+y,c[1]+rz*np.cos(A)],-1)
        for y0,y1,m,ex,bul,aw,mat,u in((.115,.40,18,.006,.006,1.75,18,0),(.385,.535,12,.012,.026,1.45,20,0),(.525,.60,8,.010,.012,1.1,18,1)):
            R_=np.array([ring(y,-aw*(1-.12*((v-.5)*2)**4),aw*(1-.12*((v-.5)*2)**4),25,ex+bul*np.sin(np.pi*np.clip(v*.9+.05,0,1))) for v,y in zip(np.linspace(0,1,m),np.linspace(y0,y1,m))]);R_=np.stack([G(R_[...,k],(1,0)) for k in range(3)],-1);c=R_.mean(1,keepdims=True)-[0,0,.03];oo=(R_-c)*[1,0,1];oo/=np.linalg.norm(oo,axis=-1)[...,None];bn='shin'+s if u==0 else 'thigh'+s
            L.append(pad(R_,oo,.014,mat,(lambda b_:lambda V:bw(len(V),b_))(bn),u,False))
        # the flap over the shoe
        k=SH[(SH[:,0]*sg>0)];S=[]
        for v in np.linspace(0,1,9):
            z=.052+v*.085;m=k[np.abs(k[:,2]-z)<.02];cx=(m[:,0].min()+m[:,0].max())/2;top=m[:,1].max();w=np.ptp(m[:,0])/2;S.append([[cx+(w+.006)*np.sin(a),top*np.clip(np.cos(a*.92),.0,1)**.6+.008,z] for a in np.linspace(-1.25,1.25,15)])
        S=np.array(S);oo=np.zeros_like(S);oo[...,1]=1;oo[...,0]=(S[...,0]-S[...,0].mean(1,keepdims=True))*12;oo/=np.linalg.norm(oo,axis=-1)[...,None];L.append(pad(S,oo,.010,18,lambda V:bw(len(V),'foot'+s),0,True))
        for y in(.20,.31,.47):
            r=ring(y,1.2,5.08,16,.006);V,N,t=grid(np.stack([r-[0,.011,0],r+[0,.011,0]]));N=np.sign(((V-V.mean(0))*N).sum(1))[:,None]*N;L.append((V,N,t,19,bw(len(V),'shin'+s),np.zeros((len(V),2))))
    out['shins']=part(L)
    # ---- helmet and cage
    c=np.array([0,1.452,.036]);rx,ry_,rz=.109,.120,.128;L=[];el=np.linspace(-.62,1.5706,26);az=np.linspace(-np.pi,np.pi,49)
    op=lambda e:np.interp(e,[-.62,-.35,.0,.30,.46,.52],[1.02,1.08,1.05,.92,.62,.0])
    S=[]
    for e in el:
        h=op(e);a=np.linspace(h,2*np.pi-h,49);flare=1+.05*np.clip(-e-.2,0,1)
        S.append(np.stack([rx*np.sin(a)*np.cos(e)*flare,ry_*np.sin(e)+0*a,rz*np.cos(a)*np.cos(e)*flare],-1)+c)
    V,N,t=grid(np.array(S));sgn=np.sign(((V-c)*N).sum(1).mean());N*=sgn;t=t if sgn>0 else t[:,::-1];L.append((V,N,t,20,bw(len(V),'head'),np.zeros((len(V),2))))
    def pipe(pts,r,m=19):
        for a,b_ in zip(pts[:-1],pts[1:]):v,n,tt=tube(a,b_,r,7);L.append((v,n,tt,m,bw(len(v),'head'),np.zeros((len(v),2))))
    edge=lambda sg:[c+np.array([sg*rx*np.sin(op(e))*np.cos(e),ry_*np.sin(e),rz*np.cos(op(e))*np.cos(e)])*1.0 for e in np.linspace(-.62,.52,13)]
    pipe(edge(1),.0050);pipe(edge(-1),.0050);bar=lambda y,fr,wx:[np.array([wx*np.sin(a),y,c[2]+.035+fr*np.cos(a)]) for a in np.linspace(-1.32,1.32,13)]
    for y,fr,wx in((1.496,.112,.098),(1.440,.138,.104),(1.413,.142,.104),(1.386,.136,.098),(1.362,.118,.082)):pipe(bar(y,fr,wx),.0034)
    for x in(-.052,-.018,.018,.052):pipe([np.array([x,y,c[2]+.035+fr*np.sqrt(max(0,1-(x/wx)**2))+.002]) for y,fr,wx in((1.440,.138,.104),(1.413,.142,.104),(1.386,.136,.098),(1.362,.118,.082))],.0030)
    for x in(-.058,.058):pipe([np.array([x,1.496,c[2]+.035+.112*np.sqrt(1-(x/.098)**2)]),np.array([x*1.12,1.468,c[2]+.035+.128*np.sqrt(1-(x*1.12/.102)**2)]),np.array([x*1.1,1.440,c[2]+.035+.138*np.sqrt(1-(x*1.1/.104)**2)])],.0030)
    out['mask']=part(L)
    for k,p in out.items():p['ao']=np.clip(ao(p['P'],p['N'],p['Tr'],None,.007),.35,1) if k!='mask' else .55+.45*ao(p['P'],p['N'],p['Tr'],None,.006)
    return out
