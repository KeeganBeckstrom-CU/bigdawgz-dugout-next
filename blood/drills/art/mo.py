"""Motion for the drill clips. A player's move is written as key poses (where the feet, hips and hands go) and solved into bone turns,
or read from the CMU motion capture library and put on our player. Facing +z, his left is +x, meters, seconds.
Work files live in $WORK (default /home/user/w)."""
import numpy as np,json,os
from scipy.spatial.transform import Rotation as R,Slerp
W=os.environ.get('WORK','/home/user/w');CMU=os.environ.get('CMU','/home/user/as/cmu')
rig=json.load(open(W+'/rig.json'));BN=rig['bones'][:24];PAR=rig['par'][:24];BH=np.array(rig['head']);BI=BN.index;FPS=120
from shapes_names import NAMES
def nrm(v):
    v=np.asarray(v,float)
    return v/max(float(np.sqrt((v*v).sum())),1e-9)
from math import sin as _s,cos as _c,radians as _r,sqrt as _q
def eul(y,p,r=0):
    y,p,r=_r(float(y)),_r(float(p)),_r(float(r));a,b,c,d,e,f=_c(y),_s(y),_c(p),_s(p),_c(r),_s(r)
    return np.array([[a*e+b*d*f,-a*f+b*d*e,b*c],[c*f,c*e,-d],[-b*e+a*d*f,b*f+a*d*e,a*c]])
ry=lambda y:eul(y,0)
def cr(a,b):
    """a cross b, quick for single vectors"""
    a,b=np.asarray(a,float),np.asarray(b,float)
    if a.ndim==1 and b.ndim==1:
        x,y,z=a.tolist();u,v,w=b.tolist();return np.array([y*w-z*v,z*u-x*w,x*v-y*u])
    a,b=np.broadcast_arrays(a,b);o=np.empty(a.shape);a0,a1,a2,b0,b1,b2=a[...,0],a[...,1],a[...,2],b[...,0],b[...,1],b[...,2];o[...,0]=a1*b2-a2*b1;o[...,1]=a2*b0-a0*b2;o[...,2]=a0*b1-a1*b0;return o
def rv(v):
    """a turn about v by its length, as a matrix"""
    v=np.asarray(v,float)
    if v.ndim>1:return R.from_rotvec(v).as_matrix()
    x,y,z=v.tolist();t=(x*x+y*y+z*z)**.5
    if t<1e-10:return np.eye(3)
    x/=t;y/=t;z/=t;c=float(np.cos(t));s=float(np.sin(t));k=1-c
    return np.array([[c+x*x*k,x*y*k-z*s,x*z*k+y*s],[y*x*k+z*s,c+y*y*k,y*z*k-x*s],[z*x*k-y*s,z*y*k+x*s,c+z*z*k]])
def frame(x,z):
    x=nrm(x);z=np.asarray(z,float);z=nrm(z-x*(z@x));return np.stack([x,cr(z,x),z],1)
def slerp(a,b,t):
    """a,b matrices"""
    q=R.from_matrix(np.stack([a,b]));return (q[0]*R.from_rotvec((q[0].inv()*q[1]).as_rotvec()*t)).as_matrix()
def slerpt(A,B,w):
    """A and B are whole moves of one joint (n,3,3), blended by w. The turn between them keeps going the same way round, so it can't flip when they're nearly opposite"""
    A=np.asarray(A);B=np.asarray(B);w=np.asarray(w,float);qa=R.from_matrix(A);v=(qa.inv()*R.from_matrix(B)).as_rotvec();n=len(v)
    for i in range(1,n):
        l=np.linalg.norm(v[i]);
        if l<1e-6:continue
        ax=v[i]/l;c=[v[i]+ax*2*np.pi*k for k in(-1,0,1)];v[i]=c[int(np.argmin([np.linalg.norm(x-v[i-1]) for x in c]))]
    # of the two ways round, take the one that turns least while the blend is happening
    m=w*(1-w)+1e-6;L=np.linalg.norm(v,axis=1);u=v/np.maximum(L,1e-9)[:,None]
    if (m*L).sum()>(m*np.abs(L-2*np.pi)).sum():v=u*(L-2*np.pi)[:,None]
    return (qa*R.from_rotvec(v*w[:,None])).as_matrix()
def slerpc(a,b,t,st,key):
    """slerp that remembers, frame to frame, which way round it was going"""
    qa=R.from_matrix(a);v=(qa.inv()*R.from_matrix(b)).as_rotvec();l=np.linalg.norm(v);p=st.get(key)
    if p is not None and l>1e-6:v=min((v+v/l*2*np.pi*k for k in(-1,0,1)),key=lambda x:np.linalg.norm(x-p))
    st[key]=v;return (qa*R.from_rotvec(v*t)).as_matrix()
def headturns(C,L,down=.58):
    """how the head turns to look along L (n,3). It never flips when the thing he's watching passes behind him or straight overhead. C: the chest"""
    from scipy.ndimage import gaussian_filter1d as gf
    n=len(L);lf=np.einsum('nji,nj->ni',C,L/np.maximum(np.linalg.norm(L,axis=1),1e-6)[:,None]);hz=np.hypot(lf[:,0],lf[:,2]);azs=np.arctan2(lf[:,0],lf[:,2]);j0=int(np.argmin(np.abs(azs)-hz));u=azs.copy()
    for i in range(j0+1,n):u[i]=u[i-1]+(azs[i]-u[i-1]+np.pi)%(2*np.pi)-np.pi
    for i in range(j0-1,-1,-1):u[i]=u[i+1]+(azs[i]-u[i+1]+np.pi)%(2*np.pi)-np.pi
    azs=np.clip(u,-1.35,1.35)*np.clip(hz/.35,0,1)**.7;els=np.clip(np.arctan2(lf[:,1],np.maximum(hz,1e-6)),-1.1,1.0);els=np.where(els<-.25,-.25+(els+.25)*down,els)   # the eyes do the rest of looking down, so his face stays in view
    if n>30:azs=gf(slew(azs,.075),3.5,mode='nearest');els=gf(slew(els,.07),3.,mode='nearest')
    f=np.einsum('nij,nj->ni',C,np.stack([np.sin(azs)*np.cos(els),np.sin(els),np.cos(azs)*np.cos(els)],1));r0=np.einsum('nij,nj->ni',C,np.stack([np.cos(azs),0*azs,-np.sin(azs)],1));cu=C[:,1,1]
    # keep his eyes level, but never by a twist when he looks nearly straight up or down
    rl=cr(np.array([0,1.,0]),f);l=np.linalg.norm(rl,axis=1);rl=rl/np.maximum(l,1e-6)[:,None];w=.65*ss(np.clip((cu-.25)/.45,0,1))*ss(np.clip((l-.25)/.4,0,1))*ss(np.clip(((r0*rl).sum(1)-.2)/.5,0,1))
    r=r0*(1-w[:,None])+rl*w[:,None];r-=f*(r*f).sum(1)[:,None];r/=np.linalg.norm(r,axis=1)[:,None];return np.stack([r,cr(f,r),f],2)
def slew(x,m):
    """x with no step bigger than m, without lagging behind"""
    f=x.copy();b=x.copy()
    for i in range(1,len(x)):f[i]=f[i-1]+np.clip(x[i]-f[i-1],-m,m)
    for i in range(len(x)-2,-1,-1):b[i]=b[i+1]+np.clip(x[i]-b[i+1],-m,m)
    return (f+b)/2
LEN={s:(np.linalg.norm(BH[BI('shin'+s)]-BH[BI('thigh'+s)]),np.linalg.norm(BH[BI('foot'+s)]-BH[BI('shin'+s)])) for s in 'LR'}
HF={s:[np.array(x) for x in rig['hand'][s]] for s in 'LR'}   # wrist, toward the thumb, along the fingers, out of the palm
HB={s:frame(HF[s][1],HF[s][2]) for s in 'LR'}
def hoff(s,a,f,p):h=HF[s];return a*h[1]+f*h[2]+p*h[3]
PALM={s:hoff(s,.0,.070,.022) for s in 'LR'};POCKET=hoff('L',.045,.145,.040);MPOCKET=hoff('L',.024,.125,.045)
FBALL={s:hoff(s,.006,.112,.047) for s in 'LR'};FIST={s:hoff(s,0,.072,.026) for s in 'LR'}
def place(R_,P,s,off):return P+R_@off
D0=dict(hip=(0,.80,0),yaw=0,pitch=0,roll=0,bend=3,twist=0,side=0,fL=(.13,0,0),fR=(-.13,0,0),tL=8,tR=-8,pL=0,pR=0,nL=0,nR=0,kL=None,kR=None,
 hL=(.27,.80,.08),hR=(-.27,.80,.08),oL=None,oR=None,eL=(.5,-.3,-.8),eR=(-.5,-.3,-.8),look=(0,-.05,1),sL='relax',sR='relax',shrug=0,
 bp=None,bd=None,aL=-.045,aR=.045,lift=1,first=None)
NUM=['yaw','pitch','roll','bend','twist','side','tL','tR','pL','pR','nL','nR','shrug','aL','aR']
class Act:
    """what a player does: turns (n,24,4), hips (n,3), hand shapes, and maybe the bat he holds"""
    def __init__(s,Q,root,shape,bat=None,off=None,wild=False):s.Q,s.root,s.shape,s.bat=Q,root,shape,bat;s.off=off or {'L':PALM['L'],'R':PALM['R']};s.miss=0;s.mt=''
    n=property(lambda s:len(s.root));T=property(lambda s:(len(s.root)-1)/FPS)
    def fk(s):
        if getattr(s,'_P',None) is None or len(s._P)!=s.n:
            M=R.from_quat(s.Q.reshape(-1,4)).as_matrix().reshape(-1,24,3,3);P=np.zeros((s.n,24,3));P[:,0]=s.root
            for i in range(1,24):P[:,i]=P[:,PAR[i]]+M[:,PAR[i]]@(BH[i]-BH[PAR[i]])
            s._P,s._M=P,M
        return s._P,s._M
    def point(s,b,off=(0,0,0)):P,M=s.fk();return P[:,BI(b)]+M[:,BI(b)]@np.asarray(off,float)
    def hand(s,side,off):return s.point('hand'+side,off)
    def move(s,x=0,z=0,deg=0,y=0):
        r=R.from_euler('y',deg,degrees=True);q=(r*R.from_quat(s.Q.reshape(-1,4))).as_quat().reshape(s.Q.shape);a=Act(q,r.apply(s.root)+[x,y,z],s.shape,None if s.bat is None else (r.apply(s.bat[0])+[x,y,z],(r*R.from_quat(s.bat[1])).as_quat()),s.off);a.miss=s.miss;return a
def depop(a):
    from iron import iron;return iron(depop0(a))
def depop0(a):
    """a joint in the arm that jumps in a frame or two, with calm on both sides, is a fault and not a move: share the jump out over the frames around it. Hands on a bat are left alone"""
    if a.bat is not None or a.n<30:return a
    M=R.from_quat(a.Q.reshape(-1,4)).as_matrix().reshape(-1,24,3,3);n=a.n;hit=False;L={}
    for b in range(24):
        if not BN[b].startswith(('clav','uarm','farm','hand')):continue
        l=np.einsum('nji,njk->nik',M[:,PAR[b]],M[:,b]);L[b]=l
        for _ in range(5):
            v=np.zeros(n);v[1:]=np.degrees((R.from_matrix(l[:-1]).inv()*R.from_matrix(l[1:])).magnitude());i=1;again=False
            while i<n:
                if v[i]<11:i+=1;continue
                j=i
                while j+1<n and v[j+1]>v[i]*.3 and j-i<4:j+=1
                q=max(np.median(v[max(1,i-5):max(2,i-1)]),np.median(v[min(n-1,j+2):min(n,j+6)]) if j+2<n else 0)
                pk=v[i:j+1].max();sd=max(v[i-1],v[j+1] if j+1<n else 0)
                if pk>2.6*q+5 or (j-i<3 and pk>2.2*sd+2):
                    J=(R.from_matrix(l[i-1]).inv()*R.from_matrix(l[j])).as_rotvec();h=int(8+np.degrees(np.linalg.norm(J))/9);e=ss(np.linspace(0,1,2*h+1));l0=l.copy()
                    for k in range(max(0,i-h),min(n,j+h+1)):
                        if k<i:l[k]=l0[k]@rv(J*e[h-(i-1-k)])
                        elif k<j:l[k]=l0[i-1]@rv(J*.5)
                        else:l[k]=l0[k]@rv(-J*(1-e[min(h+k-j,2*h)]))
                    again=hit=True;i=j+h
                i=max(i,j)+1
            if not again:break
    if hit:
        for b in range(24):
            if b in L:M[:,b]=np.einsum('nij,njk->nik',M[:,PAR[b]],L[b])
        q=R.from_matrix(M.reshape(-1,3,3)).as_quat().reshape(n,24,4)
        for b in L:a.Q[:,b]=q[:,b]
        a._P=None
    return a
def pch(T,V,t):
    """smooth through the keys, still at both ends"""
    T=np.asarray(T,float);V=np.asarray(V,float);V=V.reshape(len(T),-1);n=len(T)
    if n==1:return np.repeat(V,len(t),0)
    h=np.diff(T)[:,None];d=np.diff(V,axis=0)/h;m=np.zeros_like(V)
    if n>2:
        w1=2*h[1:]+h[:-1];w2=h[1:]+2*h[:-1];ok=d[:-1]*d[1:]>0;m[1:-1]=np.where(ok,(w1+w2)/(w1/np.where(ok,d[:-1],1)+w2/np.where(ok,d[1:],1)),0)
    i=np.clip(np.searchsorted(T,t,'right')-1,0,n-2);u=np.clip((t-T[i])/h[i,0],0,1)[:,None];H=h[i]
    return (2*u**3-3*u**2+1)*V[i]+(u**3-2*u**2+u)*H*m[i]+(3*u**2-2*u**3)*V[i+1]+(u**3-u**2)*H*m[i+1]
def pcv(T,V,t):
    """the same, but every key's value may itself move: V is (keys, frames, 3)"""
    T=np.asarray(T,float);n=len(T);f=np.arange(len(t))
    if n==1:return V[0]
    i=np.clip(np.searchsorted(T,t,'right')-1,0,n-2);h=np.diff(T)
    def slope(k):
        a=np.clip(k-1,0,n-1);b=np.clip(k+1,0,n-1);ok=(k>0)&(k<n-1);h0=h[np.clip(k-1,0,n-2)][:,None];h1=h[np.clip(k,0,n-2)][:,None];d0=(V[k,f]-V[a,f])/h0;d1=(V[b,f]-V[k,f])/h1;s=(d0*d1>0)&ok[:,None];w1=2*h1+h0;w2=h1+2*h0
        return np.where(s,(w1+w2)/(w1/np.where(s,d0,1)+w2/np.where(s,d1,1)),0)
    u=np.clip((t-T[i])/h[i],0,1)[:,None];H=h[i][:,None]
    return (2*u**3-3*u**2+1)*V[i,f]+(u**3-2*u**2+u)*H*slope(i)+(3*u**2-2*u**3)*V[i+1,f]+(u**3-u**2)*H*slope(i+1)
ss=lambda u:np.clip(u,0,1)**3*(np.clip(u,0,1)*(np.clip(u,0,1)*6-15)+10)
def seg(T,t):
    T=np.asarray(T,float)
    if len(T)==1:return np.zeros(len(t),int),np.zeros(len(t))
    i=np.clip(np.searchsorted(T,t,'right')-1,0,len(T)-2);return i,np.clip((t-T[i])/np.diff(T)[i],0,1)
def feet(T,ks,s,t):
    """where a foot is: planted feet don't creep, moving feet take a step"""
    V=np.array([k['f'+s] for k in ks],float);y_=np.array([k['t'+s] for k in ks],float);p_=np.array([k['p'+s] for k in ks],float);lf=np.array([k['lift'] for k in ks],float)
    if len(ks)==1:o=np.ones((len(t),1));return V[0]*o,y_[0]*o[:,0],p_[0]*o[:,0]
    i,u=seg(T,t);a=pch(T,V,t);yw=pch(T,y_,t)[:,0];pt=pch(T,p_,t)[:,0]
    d=np.linalg.norm((V[1:]-V[:-1])[:,[0,2]],axis=1)[i];flat=(V[:-1,1]<.005)[i]&(V[1:,1]<.005)[i]&(d>.025)
    # when both feet move, the one nearer to where he's going goes first
    o='R' if s=='L' else 'L';V2=np.array([k['f'+o] for k in ks],float);d2=np.linalg.norm((V2[1:]-V2[:-1])[:,[0,2]],axis=1);a0=np.full(len(ks)-1,.08);a1=np.full(len(ks)-1,.92)
    for j in range(len(ks)-1):
        dv=V[j+1]-V[j]
        if d2[j]>.025 and np.linalg.norm(dv[[0,2]])>.025 and ks[j+1]['first']!='both':
            ld=ks[j+1]['first'] or ('L' if ((V[j]-V2[j])@dv)*(1 if s=='L' else -1)>0 else 'R')
            wd=np.clip(SWING/max(T[j+1]-T[j],1e-3),.46,.74)   # quick feet overlap: a foot needs about a fifth of a second to get there
            if ld==s:a0[j]=.08-(wd-.46)*.2;a1[j]=a0[j]+wd
            else:a1[j]=.92+(wd-.46)*.2;a0[j]=a1[j]-wd
            if wd>.46:QUICK.append((round(float(T[j]),2),round(float(T[j+1]-T[j]),2),s))
    v=np.clip((u-a0[i])/(a1[i]-a0[i]),0,1);rush=np.clip((.30-np.diff(np.asarray(T,float))[i]*(a1[i]-a0[i]))/.12,0,1)[:,None];e0=(3*v*v-2*v**3)[:,None];e=(ss(v)[:,None]*.6+e0*.4)*(1-rush)+e0*rush;b=V[i]*(1-e)+V[i+1]*e;lift=np.minimum(.03+.16*d,.13)*lf[i+1]*np.maximum(np.sin(np.pi*v),0)**1.8;b[:,1]+=lift
    a=np.where(flat[:,None],b,a);pt=pt+np.where(flat,np.minimum(d*70,26)*lf[i+1]*(np.maximum(np.sin(np.pi*np.clip(v/.55,0,1)),0)**1.5-.45*np.sin(np.pi*np.clip((v-.6)/.4,0,1))),0)
    return a,yw,pt
def foot(p,t,h,s,n=0):
    """ankle spot and the two foot bones for a foot at p (ankle's shadow on the ground), toes turned t, heel up h (or toes up when negative), n: laid over on its outside edge (negative: inside edge)"""
    if abs(n)>.5:
        u=min(1,abs(n)/90);N=R.from_euler('Z',(-1 if s=='L' else 1)*n,degrees=True).as_matrix();b=ry((1 if s=='L' else -1)*5.3)
        a0=foot(p,t,h,s)[0];return a0*(1-u)+np.array([p[0],p[1]+.050,p[2]])*u,eul(t,h)@N@b.T,eul(t,h*.5)@N@b.T
    Y=ry(t);F=eul(t,h);piv=np.array([0,-.0631,.121 if h>0 else -.045]);G=np.array([p[0],p[1],p[2]])+Y@np.array([0,0,piv[2]]);an=G-F@piv
    tp=np.interp(h,[0,55,85,180],[0,0,85,180]) if h>0 else h
    b=ry((1 if s=='L' else -1)*5.3);return an,F@b.T,eul(t,tp)@b.T
def limb(M,P,a,b,c,tgt,pole,base,twist=0):
    A,B,C=BH[BI(a)],BH[BI(b)],BH[BI(c)];l1=np.linalg.norm(B-A);l2=np.linalg.norm(C-B);d=np.asarray(tgt,float)-P;D0_=np.linalg.norm(d);D=np.clip(D0_,abs(l1-l2)+.03,(l1+l2)*.9985);d=nrm(d);k=(l1*l1-l2*l2+D*D)/(2*D);h=np.sqrt(max(l1*l1-k*k,1e-6))
    v=np.asarray(pole,float);v=nrm(v-d*(v@d));e=P+d*k+v*h;w=P+d*D;bp=B-(A+C)/2;bd=nrm(C-A);bp=nrm(bp-bd*(bp@bd))
    # rolled by the hinge, which never lines up with the bone, so a tightly folded arm or leg can't flip over
    M[BI(a)]=frame(e-P,v*k-d*h)@frame(B-A,bp).T;M[BI(b)]=frame(w-e,v*(D-k)+d*h)@frame(C-B,bp).T;return w,D0_-D
def twist_m(M,ax):
    """how far a turn goes around one line"""
    t=M[0,0]+M[1,1]+M[2,2]
    if t<=-.9:return twist_of(R.from_matrix(M),ax)
    w=.5*_q(1+t);k=.25/w;a=2*np.arctan2(k*((M[2,1]-M[1,2])*ax[0]+(M[0,2]-M[2,0])*ax[1]+(M[1,0]-M[0,1])*ax[2]),w);return (a+np.pi)%(2*np.pi)-np.pi
def twist_of(q,ax):v=q.as_quat();a=2*np.arctan2(v[:3]@ax,v[3]);return (a+np.pi)%(2*np.pi)-np.pi
def calm(st,s,C,d,pole,keep=False,lim=7.):
    """the way the elbow points, held to a speed an elbow can really turn, so it can't snap across when the hand lines up with it"""
    if st is None:return pole
    d=nrm(np.asarray(d,float));v=np.asarray(pole,float);v=v-d*(v@d);p=st.get(s)
    if p is None:v=nrm(v) if np.linalg.norm(v)>1e-6 else pole
    else:
        p=C@p;p=nrm(p-d*(p@d));l=np.linalg.norm(v)/max(np.linalg.norm(pole),1e-9)
        if l<.02:v=p
        else:
            v=nrm(v);a=np.arctan2(cr(p,v)@d,p@v)
            if abs(a)>2.6 and st.get('d'+s):a=abs(a)*st['d'+s]     # nearly opposite: keep going the way it was going
            m=np.radians(st.get('lim',lim)*min(1,l/.3+.15));a=np.clip(a,-m,m);v=p*np.cos(a)+cr(d,p)*np.sin(a)
            if keep and abs(a)>1e-4:st['d'+s]=np.sign(a)
    if keep:st[s]=C.T@v
    return v
def arm(M,P3,s,tgt,off,ori,pole,batdir=None,st=None):
    """tgt: where the hand's working point goes. ori: a hand turn (3x3) or None to hang off the forearm"""
    C=M[3];sg=1 if s=='L' else -1;c0=P3+C@(BH[BI('clav'+s)]-BH[3]);sh0=c0+C@(BH[BI('uarm'+s)]-BH[BI('clav'+s)])
    # the collarbone gives: up when the arm goes up, forward when it reaches
    d=C.T@(np.asarray(tgt)-sh0);r=np.linalg.norm(d);d=d/max(r,1e-6);k=np.clip(r/.5,0,1);up=np.clip(d[1]+.25,0,1.25)*k*21;fw=np.clip(d[2],-.7,1)*k*13
    cl=C@R.from_euler('ZY',[sg*up,-sg*fw],degrees=True).as_matrix();M[BI('clav'+s)]=cl;sh=c0+cl@(BH[BI('uarm'+s)]-BH[BI('clav'+s)])
    H=ori;loc=BH[BI('hand'+s)]-BH[BI('farm'+s)];w=np.asarray(tgt)-(H@off if H is not None else nrm(np.asarray(tgt)-sh)*np.linalg.norm(off)*.9)
    lo=.19 if batdir is None else .15   # hands on a bat sit closer to the back shoulder
    out=lambda w:w if np.linalg.norm(w-sh)>=lo else w+C[:,2]*(np.sqrt(max(lo**2-np.linalg.norm((w-sh)-C[:,2]*((w-sh)@C[:,2]))**2,0))-(w-sh)@C[:,2])
    e=(1. if EW is None else EW[min(EI[0],len(EW)-1)]) if EASE and H is not None and batdir is None else 0
    if e>.002:
        p2,H2,_=wristed(sh,w,np.asarray(tgt,float),np.asarray(off,float),H,np.asarray(pole,float),s,C,P3,legs(M,P3))
        if p2 is not pole:
            EI[1]+=1;d=nrm(w-sh);v=pole-d*(pole@d);u=p2-d*(p2@d);l=np.linalg.norm(pole);pole=nrm(arc_(nrm(v),nrm(u),e))*l if np.linalg.norm(v)>1e-6 and np.linalg.norm(u)>1e-6 else p2;H=H2 if e>.998 else slerp(H,H2,e);w=np.asarray(tgt)-H@off
    for _ in range(4 if (H is None or batdir is not None) else 1):
        wr,miss=limb(M,sh,'uarm'+s,'farm'+s,'hand'+s,out(w),calm(st,s,C,out(w)-sh,pole),C)
        if batdir is not None:fa=M[BI('farm'+s)]@loc;H=frame(batdir,fa)@HB[s].T;w=np.asarray(tgt)-H@off
        elif ori is None:H=M[BI('farm'+s)]@REL[s];w=np.asarray(tgt)-H@off
    wr,miss=limb(M,sh,'uarm'+s,'farm'+s,'hand'+s,out(w),calm(st,s,C,out(w)-sh,pole,True),C)
    f=M[BI('farm'+s)].copy();ax=nrm(f@loc);tw=twist_m(H@f.T,ax);M[BI('farm'+s)]=rv(ax*tw*.22)@f;M[BI('twist'+s)]=rv(ax*tw*.62)@f;M[BI('hand'+s)]=H
    return wr,miss
EASE=True;EW=None;EI=[0,0]
def arc_(a,b,u):
    q=arc(a,b);return R.from_rotvec(q.as_rotvec()*u).apply(a)
def inside(a):
    """how deep either forearm goes into the body or a leg, and how fast the hands and elbows jerk, frame by frame"""
    P,M=a.fk();o=np.zeros(a.n);j=np.zeros(a.n);g=lambda b:P[:,BI(b)]
    def seg(p1,q1,p2,q2):
        d1,d2,r=q1-p1,q2-p2,p1-p2;a_=(d1*d1).sum(1)+1e-9;e=(d2*d2).sum(1)+1e-9;f=(d2*r).sum(1);c=(d1*r).sum(1);b=(d1*d2).sum(1);den=a_*e-b*b
        x=np.clip(np.where(den>1e-9,(b*f-c*e)/np.maximum(den,1e-9),0),0,1);t=np.clip((b*x+f)/e,0,1);x=np.clip((b*t-c)/a_,0,1);return np.linalg.norm(p1+d1*x[:,None]-p2-d2*t[:,None],axis=1)
    for s in 'LR':
        E,W=g('farm'+s),g('hand'+s);W=E+(W-E)*.9;o=np.maximum(o,.161-seg(E,W,g('hips'),g('chest')))
        for q in 'LR':
            for x,y,r_ in(('thigh','shin',.075),('shin','foot',.05)):o=np.maximum(o,r_+.036-seg(E,W,g(x+q),g(y+q)))
        for X in(E,g('hand'+s)):
            if a.n>6:k=np.linalg.norm(X[6:]-2*X[3:-3]+X[:-6],axis=1);j[3:-3]=np.maximum(j[3:-3],k)
    return o,j
def guarded(fn):
    """elbows go where the wrist is easiest, except where that would put an arm into the body or make it jump: there they ease back to where the pose put them"""
    import functools
    @functools.wraps(fn)
    def go(*p,**k):
        global EW,EASE
        from scipy.ndimage import maximum_filter1d as mx,gaussian_filter1d as gf
        EW=None;EI[1]=0;a=fn(*p,**k)
        if not EI[1] or not EASE or a.bat is not None:return a
        st=(a.miss,);EASE=False
        try:b=fn(*p,**k)
        finally:EASE=True
        ob,jb=inside(b);bad=np.zeros(a.n);best=None
        for q in range(3):
            oa,ja=inside(a);x=((oa>np.maximum(ob,.012)+.012)|(ja>np.maximum(jb*1.35,.030))).astype(float);sc=np.clip(oa-np.maximum(ob,.012)-.012,0,None).sum()+np.clip(ja-np.maximum(jb*1.35,.030),0,None).sum()
            if best is None or sc<best[0]-1e-9:best=(sc,a)
            if not x.any():break
            if q==2:break
            bad=np.maximum(bad,mx(x,31+40*q));EW=1-np.clip(gf(mx(bad,31),8,mode='nearest'),0,1)
            try:a=fn(*p,**k)
            finally:EW=None
        if best[0]>.25:best=(0,b)
        return best[1]
    return go
GR=np.radians(np.arange(-80,81,8.))
def hinge(s):
    A,B,C_=BH[BI('uarm'+s)],BH[BI('farm'+s)],BH[BI('hand'+s)];bd=nrm(C_-A);bp=B-(A+C_)/2;bp=nrm(bp-bd*(bp@bd));x=nrm(C_-B);return x,nrm(bp-x*(bp@x))
HINGE={s:hinge(s) for s in 'LR'}
def forearm(s,S,E,w,H):
    """how far the forearm has to turn, from thumb-up, to put the hand that way: about 90 each way is all there is. Takes whole rows of shoulders, elbows, wrists and hand turns"""
    u=lambda a:a/np.maximum(np.linalg.norm(a,axis=-1),1e-9)[...,None];F=u(w-E);y=E-S;y=u(y-F*(y*F).sum(-1)[...,None]);x,b=HINGE[s];g=H@x;q=H@b;g,q,F=np.broadcast_arrays(g,q,F)
    # bring the hand's own side line back to the forearm first, so only the turn is left
    c=cr(g,F);k=(F*g).sum(-1)[...,None];q=q*k+cr(c,q)+c*(c*q).sum(-1)[...,None]/np.maximum(1+k,.05)
    return np.degrees(np.arctan2((cr(y,q)*F).sum(-1),(y*q).sum(-1)))
LEGR=np.array([.075,.05,.075,.05])+.036
def legs(M,P3):
    """where the thighs and shins are, so an elbow knows to stay off them"""
    h=P3.copy()
    for i in(3,2,1):h=h-M[i-1]@(BH[i]-BH[i-1])
    a,b=[],[]
    for q in 'LR':
        t,k,f=BI('thigh'+q),BI('shin'+q),BI('foot'+q);p=h+M[0]@(BH[t]-BH[0]);n=p+M[t]@(BH[k]-BH[t]);e=n+M[k]@(BH[f]-BH[k]);a+=[p,n];b+=[n,e]
    return np.array(a),np.array(b)
SEGU=np.array([0,.25,.5,.75,.93])
def onleg(sh,E,w,L):
    """how deep each elbow choice would put the arm into a leg"""
    X=(E[:,None]+(w-E)[:,None]*SEGU[:,None]).reshape(-1,3);X=np.vstack([X,(sh+(E-sh)*.6)]);a,b=L;d=b-a;u=np.clip(((X[:,None]-a)*d).sum(2)/(d*d).sum(1),0,1);k=LEGR-np.linalg.norm(X[:,None]-(a+d*u[...,None]),axis=2);k=np.clip(k.max(1),0,None);n=len(E);return np.maximum(k[:5*n].reshape(n,5).max(1),k[5*n:])
def wristed(sh,w,tgt,off,H,pole,s,C,Cp,lg=None):
    """people swing the elbow to wherever the wrist has to bend and turn least, and no wrist bends past about 80 degrees. Gives the elbow's pole, the hand's turn and the wrist's spot"""
    ax=HINGE[s][0];l1=np.linalg.norm(BH[BI('farm'+s)]-BH[BI('uarm'+s)]);l2=np.linalg.norm(BH[BI('hand'+s)]-BH[BI('farm'+s)]);sg=1 if s=='L' else -1;floor=tgt[1]<.05
    for q in range(3):
        d=w-sh;D0=np.linalg.norm(d);D=min(max(D0,abs(l1-l2)+.03),(l1+l2)*.9985);d=d/max(D0,1e-9);k=(l1*l1-l2*l2+D*D)/(2*D);h=np.sqrt(max(l1*l1-k*k,1e-6));v=pole-d*(pole@d);nv=np.linalg.norm(v)
        if nv<1e-6:return pole,H,w
        v=v/nv;u=cr(d,v);V=v*np.cos(GR)[:,None]+u*np.sin(GR)[:,None];E=sh+d*k+V*h;F=(w-E);F/=np.linalg.norm(F,axis=1)[:,None];g=H@ax;b=np.degrees(np.arccos(np.clip(F@g,-1,1)));T=np.abs(forearm(s,sh,E,w,H));m=len(GR)//2
        L=(E-Cp)@C;tor=np.clip(.20-sg*L[:,0],0,1)*(np.abs(L[:,2])<.16)*(L[:,1]<.22)
        if q==0 and b[m]<58 and T[m]<95:return pole,H,w
        c=(0 if lg is None else onleg(sh,E,w,lg)**2*9e3)+np.clip(b-58,0,None)**2/90+np.clip(T-95,0,None)**2/160+(np.degrees(GR)/24)**2+(tor/.03)**2*2+np.clip(-E[:,1]+.08,0,1)*400;wt=np.exp(-(c-c.min())/1.2);p=(V*wt[:,None]).sum(0);p=nrm(p)
        e=sh+d*k+p*h;f=nrm(w-e);bd=np.degrees(np.arccos(np.clip(f@g,-1,1)));lim=92. if floor else 78.
        if bd<=lim:break
        x=cr(g,f);z=(bd-lim)*.9;turn=lambda z:rv(nrm(x)*np.radians(z))@H
        if lg is not None:
            # easing the hand moves the wrist: never into a leg
            n=tgt-turn(z)@off;was=onleg(w,w[None],w,lg)[0];z*=1-np.clip((onleg(n,n[None],n,lg)[0]-max(was,.012))/.02,0,1)
        H=turn(z);w=tgt-H@off
    return p*np.linalg.norm(pole),H,w
REL={s:rv(nrm(HF[s][2])*0) for s in 'LR'}
def hori(s,f,p):
    """a hand whose fingers point along f and whose palm faces p"""
    h=HF[s];return frame(f,p)@frame(h[2],h[3]).T
def ref(v,hip,yaw,C,P3):
    """a spot given on the player's own body, turned into the world"""
    if v[0]=='w':return np.array(v[1:],float)
    if v[0]=='c':return P3+C@np.array(v[1:],float)
    return np.array([hip[0],0,hip[2]])+ry(yaw)@np.array(v,float)
def dirn(v,yaw,C):
    if v[0]=='w':return np.array(v[1:],float)
    if v[0]=='c':return C@np.array(v[1:],float)
    return ry(yaw)@np.array(v,float)
def fk5(M,root):
    P=[np.asarray(root,float)]
    for i in(1,2,3):P.append(P[-1]+M[i-1]@(BH[i]-BH[i-1]))
    return P
def hands(kL,kR,t,T):
    out=[]
    for ks in(kL,kR):
        n=len(t);a=np.zeros(n,int);b=np.zeros(n,int);m=np.zeros(n);cur=NAMES.index(ks[0]);a[:]=b[:]=cur;last=0
        for i in range(1,len(ks)):
            nx=NAMES.index(ks[i])
            if nx==cur:continue
            t1=T[i];t0=max(T[i-1],t1-.14);f0=int(np.ceil(t0*FPS));f1=max(f0+1,int(round(t1*FPS)));a[f0:],b[f0:]=cur,nx;fr=np.arange(f0,n);m[f0:]=np.clip((fr-f0)/(f1-f0),0,1);last=f1;cur=nx
        out+=[a,b,m]
    return np.stack(out,1).astype(float)
def K(t,_b=None,**k):
    d=dict(D0) if _b is None else dict(_b)
    for x in k:assert x in D0,x
    d.update(k);return t,d
def spring(x,w=16.,z=.62,lead=1.):
    """x as a heavy thing would follow it: carries past a little and settles. Shifted so it still arrives on time"""
    x=np.asarray(x,float);y=np.empty_like(x);p=x[0]+0;v=np.zeros_like(p,dtype=float);n=len(x);k=int(round(lead*2*z/w*FPS));h=1/FPS/2
    for i in range(n):
        u=x[min(i+k,n-1)]
        for _ in(0,1):v=v+(w*w*(u-p)-2*z*w*v)*h;p=p+v*h
        y[i]=p
    return y
def drift_(t,f,seed):
    """slow wandering, never the same twice: about 1 high, f times a second"""
    q=np.random.RandomState(int(seed*7+f*31)%99991);n=int(t[-1]*f)+5;k=q.uniform(-1,1,n);x=t*f+1;i=x.astype(int);u=x-i;a,b,c,d=k[(i-1)%n],k[i%n],k[(i+1)%n],k[(i+2)%n];return b+.5*u*(c-a+u*(2*a-5*b+4*c-d+u*(3*(b-c)+d-a)))
def weigh(o,F,t,life,seed):
    """what makes a posed body move like a heavy one: hips go first and carry past, chest and shoulders trail, weight goes over the foot
    that's down before the other one lifts, and every landing gives a little"""
    from scipy.ndimage import gaussian_filter1d as gf
    n=len(t);o['hip']=spring(o['hip'],17,.66,1.25);o['yaw']=spring(o['yaw'],17,.64,1.3);o['roll']=spring(o['roll'],15,.6);o['pitch']=spring(o['pitch'],15,.66,1.1);o['twist']=spring(o['twist'],13.5,.60,.85);o['bend']=spring(o['bend'],13,.62,.85);o['side']=spring(o['side'],12.5,.6,.8);o['shrug']=spring(o['shrug'],12,.6,.8)
    up={}
    for s in 'LR':v=np.linalg.norm(np.gradient(F[s][0],axis=0),axis=1)*FPS;up[s]=np.clip((v-.12)/.25,0,1)
    d={s:1-up[s] for s in 'LR'};tot=d['L']+d['R'];ok=tot>.5;mid=(F['L'][0]+F['R'][0])/2;cop=np.where(ok[:,None],(F['L'][0]*d['L'][:,None]+F['R'][0]*d['R'][:,None])/np.maximum(tot,.5)[:,None],mid);sh=(cop-mid)*[1,0,1];m=np.linalg.norm(sh,axis=1)[:,None];sh=sh*np.minimum(1,.16/np.maximum(m,1e-6));sh=np.vstack([sh[min(9,n-1):],np.repeat(sh[-1:],min(9,n-1),0)])
    o['hip']=o['hip']+gf(sh,9,axis=0,mode='nearest')*.42;o['roll']=o['roll']+gf(sh[:,0],8,mode='nearest')*14
    y=np.zeros(n)
    for s in 'LR':
        for f in range(1,n):
            if up[s][f]<.5<=up[s][f-1]:
                a=max(0,f-60);z=np.linalg.norm((F[s][0][f]-F[s][0][a])*[1,0,1]);k=np.arange(n-f)/FPS;y[f:]-=min(z,.8)*.055*np.exp(-k*8)*np.sin(k*19)
    o['hip'][:,1]+=gf(y,2)
    if life:
        L=life;o['hip']=o['hip']+np.c_[drift_(t,.45,seed+1)*.0045,drift_(t,.6,seed+2)*.0016,drift_(t,.5,seed+3)*.0045]*L
        for c,f,a in(('yaw',.6,.9),('twist',.8,1.0),('bend',.7,.8),('side',.55,.8),('roll',.45,.5)):o[c]=o[c]+drift_(t,f,seed+len(c)*3+f)*a*L
PUSH=13.;EASED=[]
def easy(p,lim=None,cap=.13):
    """his weight can't start or stop faster than shoes can push. Where a path (frames,2) asks for more, the change is shared out over the time around it"""
    from scipy.ndimage import gaussian_filter1d as gf,maximum_filter1d as mf
    lim=lim or PUSH;p0=np.asarray(p,float);p=p0.copy();n=len(p);N=int(.5*FPS)
    if n<N:return p,0
    for it in range(14):
        v=gf(np.gradient(p,axis=0)*FPS,.014*FPS,axis=0);a=np.linalg.norm(np.gradient(v,axis=0)*FPS,axis=1);bad=a>lim
        if not bad.any():break
        w=gf(mf(bad.astype(float),int(.22*FPS)|1),.05*FPS)[:,None];g=(.03+.006*it)*FPS;q=np.vstack([2*p[:1]-p[N:0:-1],p,2*p[-1:]-p[-2:-N-2:-1]]);p=p+(gf(q,g,axis=0)[N:N+n]-p)*np.minimum(w,1)
        d=p-p0;l=np.linalg.norm(d,axis=1);p=p0+d*np.minimum(1,cap/np.maximum(l,1e-9))[:,None]
    return p,np.abs(p-p0).max()
def unhurry(a):
    """the same for a finished move: the hips follow the easier path, the feet stay exactly where they were"""
    if a.bat is not None:return a
    q,d=easy(a.root[:,[0,2]])
    if d<.004:return a
    EASED.append(round(float(d),3));P=a.fk()[0];r=a.root.copy();r[:,[0,2]]=q;L=.985*(np.linalg.norm(BH[BI('shinL')]-BH[BI('thighL')])+np.linalg.norm(BH[BI('footL')]-BH[BI('shinL')]));low=np.zeros(a.n)
    for s in 'LR':
        h=P[:,BI('thigh'+s)]+(r-a.root);f=P[:,BI('foot'+s)];fl=np.hypot(*(h-f)[:,[0,2]].T);L0=np.maximum(L,np.linalg.norm(P[:,BI('thigh'+s)]-f,axis=1));low=np.maximum(low,np.clip((h-f)[:,1]-np.sqrt(np.maximum(L0**2-fl**2,.01)),0,.10))
    from scipy.ndimage import gaussian_filter1d as gf,maximum_filter1d as mf
    r[:,1]-=np.maximum(gf(mf(low,int(.06*FPS)|1),.03*FPS),0);m=a.miss;o=refit(a,feet={s:P[:,BI('foot'+s)] for s in 'LR'},hips=r);o.miss=max(m,0);return o
def body(ks,t,life=1.,seed=0):
    """hips, spine: matrices for the first four bones"""
    T=[k[0] for k in ks];S=[k[1] for k in ks];o={c:pch(T,[s[c] for s in S],t)[:,0] for c in NUM};o['hip']=pch(T,[s['hip'] for s in S],t);ph=seed*1.7
    if len(ks)>1:o['hip'][:,[0,2]]=easy(o['hip'][:,[0,2]])[0]
    br=np.sin(t*2*np.pi*.27+ph)*life;sw=np.sin(t*2*np.pi*.13+ph*2)*life;o['bend']=o['bend']+br*.7;o['hip']=o['hip']+np.c_[sw*.0035,br*.0012,np.cos(t*.9+ph)*.003*life];o['side']=o['side']+sw*.4;return T,S,o,br,sw
def assist(k,off,bat):
    """if his hands can't get to where a key asks, he bends and sinks a little more, the way a person would"""
    t,d=k;d=dict(d);low=[d['h'+s][2] if d['h'+s][0]=='w' else d['h'+s][1] for s in 'LR' if not(bat and s in bat) and d['h'+s][0]!='c']
    if not low or min(low)>.55:return t,d
    for _ in range(14):
        a=keys((0,dict(d,look=(0,-.3,1))),life=0,off=off,bat=bat,tune=False)
        if a.miss<.006:break
        d['pitch']=d['pitch']+2.2;d['bend']=min(d['bend']+2.4,58);h=list(d['hip']);h[1]=max(h[1]-.012,.16);d['hip']=tuple(h)
    return t,d
SWING=.21;QUICK=[]
DROPS=[];STEPS=[];CLEAR=[]
def shuffle(ks):
    """nobody covers four feet in one step. When both feet have further to go than a step, this puts the steps in between, with the feet coming a little closer together each time"""
    num=lambda v:v is not None and not isinstance(v,str) and all(isinstance(x,(int,float,np.floating,np.integer)) for x in (v if isinstance(v,(tuple,list,np.ndarray)) else (v,)))
    o=[ks[0]]
    for (t0,a),(t1,b) in zip(ks[:-1],ks[1:]):
        fa,fb=[np.array([d['fL'],d['fR']],float) for d in(a,b)];mv=fb-fa;mid=np.linalg.norm(mv.mean(0)[[0,2]]);far=np.linalg.norm(mv[:,[0,2]],axis=1).min()
        if max(fa[:,1].max(),fb[:,1].max())<.005 and mid>.55 and far>.4 and b['lift']>=.9 and b['first']!='both' and min(a['hip'][1],b['hip'][1])>.36:
            n=min(int(np.ceil(mid/.46)),max(1,int((t1-t0)/.17)))
            for j in range(1,n):
                f=j/n;d=dict(a if f<.5 else b)
                for k in d:
                    if num(a[k]) and num(b[k]) and np.shape(a[k])==np.shape(b[k]):
                        v=np.asarray(a[k],float)*(1-f)+np.asarray(b[k],float)*f;d[k]=tuple(v) if v.ndim else float(v)
                L=np.array([d['fL'],d['fR']]);c=L.mean(0);w=np.linalg.norm((L[0]-L[1])[[0,2]]);g=min(1,.44/max(w,.01));d['fL'],d['fR']=[tuple(c+(x-c)*g) for x in L];d['first']=b['first'];d['hip']=(d['hip'][0],max(d['hip'][1],.56),d['hip'][2]);o.append((t0+(t1-t0)*f,d))
            if n>1:STEPS.append((round(t0,2),round(t1-t0,2),round(float(mid),2),n))
            elif mid>.7:STEPS.append((round(t0,2),round(t1-t0,2),round(float(mid),2),'TOO QUICK'))
        o.append((t1,b))
    return o
@guarded
def keys(*ks,life=1.,off=None,seed=0,bat=None,look=None,ball=None,smooth=0,tune=True):
    """bat: which hands hold it, 'LR', 'L' or 'R'. look: a (frames,3) path to watch, used by keys whose look is 'ball'"""
    ks=sorted(ks,key=lambda k:k[0]);ks=shuffle(ks) if tune and len(ks)>1 else ks;ks=[assist(k,off,bat) for k in ks] if tune else ks;n=int(round(ks[-1][0]*FPS))+1;t=np.arange(n)/FPS;T,S,o,br,sw=body(ks,t,life,seed);nk=len(ks);off=off or {'L':PALM['L'],'R':PALM['R']}
    F={s:feet(T,S,s,t) for s in 'LR'}
    if nk>1 and tune:weigh(o,F,t,life,seed)
    Q=np.zeros((n,24,4));RT=np.zeros((n,3));BM=[];hips=o['hip'];miss=0;mt=(0,'')
    # pass 1: trunk
    for i in range(n):
        H=eul(o['yaw'][i],o['pitch'][i],o['roll'][i]);M=[np.eye(3)]*24;M[0]=H
        for j,k in((1,.3),(2,.65),(3,1.)):M[j]=H@eul(o['twist'][i]*k,o['bend'][i]*k,o['side'][i]*k)
        BM.append(M)
    an={s:[foot(F[s][0][i],F[s][1][i],F[s][2][i],s,o['n'+s][i]) for i in range(n)] for s in 'LR'};drop=np.zeros(n)
    for i in range(n):
        for s in 'LR':
            j=hips[i]+BM[i][0]@(BH[BI('thigh'+s)]-BH[0]);a=an[s][i][0];L=sum(LEN[s])*.996;hz=np.hypot(j[0]-a[0],j[2]-a[2]);yy=np.sqrt(max(L*L-hz*hz,0));drop[i]=max(drop[i],(j[1]-(a[1]+yy))*np.clip((.045-F[s][0][i][1])/.03,0,1))   # a foot that only hovers doesn't pull him down
    from scipy.ndimage import gaussian_filter1d as gf,maximum_filter1d as mf
    drop=np.minimum(gf(mf(drop,9),4),.4);DROPS.append((float(drop.max()),float(t[int(drop.argmax())])));hips=hips-np.c_[0*drop,np.maximum(drop,0),0*drop]
    P3=np.array([fk5(BM[i],hips[i])[3] for i in range(n)]);C=np.array([BM[i][3] for i in range(n)]);yaw=o['yaw']
    def path(c):return pcv(T,np.array([[ref(s[c],hips[i],yaw[i],C[i],P3[i]) for i in range(n)] for s in S]),t)
    def dpath(c):return pcv(T,np.array([[dirn(s[c],yaw[i],C[i]) for i in range(n)] for s in S]),t)
    ii,u=seg(T,t);e=u*u*(3-2*u);tg={};po={};bt=None
    if bat:
        bp=path('bp');bdv=np.array([[nrm(dirn(s['bd'],yaw[i],C[i])) for i in range(n)] for s in S]);bd=pcv(T,bdv,t);bd/=np.linalg.norm(bd,axis=1)[:,None]
    for s in 'LR':
        if not(bat and s in bat):
            tg[s]=path('h'+s)
            if nk>1 and tune:
                q=path('h'+('R' if s=='L' else 'L'));K_=[min(n-1,int(round(x*FPS))) for x in T];free=[np.linalg.norm(tg[s][k]-q[k])>.30 for k in K_]
                for j in range(nk-1):
                    a_,b_=K_[j],K_[j+1];dv=tg[s][b_]-tg[s][a_];L_=np.linalg.norm(dv)
                    if b_-a_<6 or L_<.12 or not(free[j] and free[j+1]):continue
                    w_=ii[a_:b_]==j;m_=(tg[s][a_]+tg[s][b_])/2-(P3[a_]+P3[b_])/2;m_=m_*[1,.35,1];m_=m_-dv*(m_@dv)/L_**2;f_=np.arange(a_,b_)
                    if np.linalg.norm(m_)>.05:tg[s][f_]+=nrm(m_)*np.sin(np.pi*e[a_:b_])[:,None]**2*min(.13*L_,.075)*w_[:,None]
        po[s]=dpath('e'+s)
    Lk=[]
    for i in range(n):
        hdp=P3[i]+C[i]@np.array([0,.40,.06]);v=[]
        for k in((ii[i],) if nk==1 else (ii[i],ii[i]+1)):
            l=S[k]['look'];v.append(nrm(look[min(i,len(look)-1)]-hdp) if l=='ball' and look is not None else np.array([0,0,1.]) if l=='ball' else nrm(np.array(l[1:],float)-hdp) if l[0]=='w' else nrm(dirn(l,yaw[i],C[i])))
        w=0 if nk==1 else ss(min(1,max(u[i]*1.25,(i/FPS-T[ii[i]]+.02)/.42)));f=nrm(v[0]*(1-w)+v[-1]*w) if v[0]@v[-1]>-.8 else (v[-1] if w>.5 else v[0]);Lk.append(f)
    Lk=gf(np.array(Lk),4.4,axis=0,mode='nearest')
    HO={};EL={'lim':15. if bat else 7.}
    HT=headturns(C,Lk)
    for i in range(n):
        EI[0]=i
        M=BM[i];M[5]=HT[i];M[4]=slerp(M[3],M[5],.5)
        for s in 'LR':
            sg=1 if s=='L' else -1;j=hips[i]+M[0]@(BH[BI('thigh'+s)]-BH[0]);a,fb,tb=an[s][i];kp=[S[k]['k'+s] for k in((ii[i],) if nk==1 else (ii[i],ii[i]+1))]
            pv=[ry(F[s][1][i]+sg*4)@np.array([0,.0,1.])*.75+M[0]@np.array([sg*.12,0,1])*.4 if q is None else dirn(q,yaw[i],C[i]) for q in kp];pv=pv[0] if nk==1 else pv[0]*(1-e[i])+pv[1]*e[i]
            limb(M,j,'thigh'+s,'shin'+s,'foot'+s,a,pv,M[0]);kn=lambda:(j+M[BI('thigh'+s)]@(BH[BI('shin'+s)]-BH[BI('thigh'+s)]))[1]
            if kn()<.050 and j[1]>.06:   # a knee never goes through the ground
                lo,hi=0.,1.
                for _ in range(9):
                    m_=(lo+hi)/2;limb(M,j,'thigh'+s,'shin'+s,'foot'+s,a,nrm(np.asarray(pv,float))*(1-m_)+np.array([0,1.02,0])*m_,M[0])
                    if kn()<.050:lo=m_
                    else:hi=m_
                limb(M,j,'thigh'+s,'shin'+s,'foot'+s,a,nrm(np.asarray(pv,float))*(1-hi)+np.array([0,1.02,0])*hi,M[0])
            M[BI('foot'+s)]=fb;M[BI('toe'+s)]=tb
            if bat and s in bat:
                g=bp[i]+bd[i]*o['a'+s][i];_,mi=arm(M,P3[i],s,g,FIST[s],None,po[s][i],bd[i],EL)
            else:
                kk=(ii[i],) if nk==1 else (ii[i],ii[i]+1);oo=[]
                for k in kk:
                    q=S[k]['o'+s];oo.append(None if q is None else hori(s,dirn(q[0],yaw[i],C[i]),dirn(q[1],yaw[i],C[i])))
                if oo[0] is None or oo[-1] is None:
                    M2=list(M);arm(M2,P3[i],s,tg[s][i],off[s],None,po[s][i],None,dict(EL));fr=M2[BI('hand'+s)];oo=[fr if q is None else q for q in oo]
                    H=None if all(q is fr for q in oo) else slerpc(oo[0],oo[-1],e[i],HO,(s,ii[i]))
                else:H=oo[0] if nk==1 else slerpc(oo[0],oo[1],e[i],HO,(s,ii[i]))
                _,mi=arm(M,P3[i],s,tg[s][i],off[s],H,po[s][i],None,EL)
            if mi>miss:miss=mi;mt=(round(i/FPS,2),s)
        Q[i]=R.from_matrix(np.array(M)).as_quat();RT[i]=hips[i]
    if bat:
        q=np.zeros((n,4))
        for i in range(n):b=bd[i];z=np.array([0,1.,0]) if abs(b[1])<.95 else np.array([0,0,1.]);zz=nrm(cr(b,z));q[i]=R.from_matrix(np.stack([cr(b,zz),b,zz],1)).as_quat()
        bt=(bp-bd*.145,q)
    a=Act(Q,RT,hands([s['sL'] for s in S],[s['sR'] for s in S],t,T),bt,off);a.miss=miss;a.mt=mt;a=depop(a)
    if tune and not bat:
        from clear import clear;from iron import iron;a=clear(a);CLEAR.append((round(getattr(a,'was',0),3),round(getattr(a,'now',0),3),round(getattr(a,'gave',0),3))) if hasattr(a,'was') else 0
        from clear import belly;a=supple(iron(belly(a)))
    return a
# ---------- recorded motion ----------
BV={'hips':'Hips','spine1':'LowerBack','spine2':'Spine','chest':'Spine1','neck':'Neck','head':'Head'}
for s,n_ in(('L','Left'),('R','Right')):BV.update({'clav'+s:n_+'Shoulder','uarm'+s:n_+'Arm','farm'+s:n_+'ForeArm','twist'+s:n_+'ForeArm','hand'+s:n_+'Hand','thigh'+s:n_+'UpLeg','shin'+s:n_+'Leg','foot'+s:n_+'Foot','toe'+s:n_+'ToeBase'})
CH={'uarm':'farm','farm':'hand','twist':'hand','thigh':'shin','shin':'foot','foot':'toe'}
def arc(a,b):a=nrm(a);b=nrm(b);c=cr(a,b);s=np.linalg.norm(c);return R.identity() if s<1e-8 else R.from_rotvec(c/s*np.arctan2(s,a@b))
_bv={}
def moc(name,f0,f1,yaw=0,shape='relax',step=None):
    """CMU take `name` ('124_01'), frames f0 to f1 of 120 a second, turned so he faces +z"""
    import sys;sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../derby3d/art'))
    from bvh import load
    if name not in _bv:
        import glob;_bv[name]=load(glob.glob(CMU+'/**/%s.bvh'%name,recursive=True)[0])
    J,Gb,P=_bv[name];N=[j['n'] for j in J];Pa=np.array(P);fr=np.arange(f0,f1+1,step or 120//FPS);Y=R.from_euler('y',yaw,degrees=True);ix=N.index
    leg=sum(np.linalg.norm(Pa[ix(a),0]-Pa[ix(b),0]) for a,b in(('LeftUpLeg','LeftLeg'),('LeftLeg','LeftFoot')));sc=sum(LEN['L'])/leg;Q=np.zeros((len(fr),24,4))
    for i,b in enumerate(BN):
        j=ix(BV[b]);k=b[:-1];A=R.identity()
        if k in CH and k!='foot':c=CH[k]+b[-1];A=arc(BH[BI(c)]-BH[i] if k!='twist' else BH[BI(c)]-BH[BI('farm'+b[-1])],Pa[ix(BV[c]),0]-Pa[j,0])
        elif k=='foot':A=R.from_euler('y',(-1 if b[-1]=='L' else 1)*5.3,degrees=True)
        elif k=='hand':A=arc(BH[i]-BH[BI('farm'+b[-1])],Pa[j,0]-Pa[ix(BV['farm'+b[-1]]),0])
        Q[:,i]=(Y*Gb[j][fr]*Gb[j][0].inv()*A).as_quat()
    root=Y.apply(Pa[0][fr]*sc);n=len(fr);h=np.zeros((n,6));h[:,[0,1,3,4]]=NAMES.index(shape);a=Act(Q,root,h);settle(a);return a
def lowest(a):
    P,M=a.fk();return np.min([ (P[:,BI(b)]+M[:,BI(b)]@np.array(o))[:,1] for s in 'LR' for b,o in(('foot'+s,(0,-.0631,-.05)),('toe'+s,(0,-.026,0)),('toe'+s,(0,-.026,.07)))],0)
def settle(a,air=False):
    from scipy.ndimage import gaussian_filter1d as gf
    y=lowest(a);a.root=a.root.copy();a.root[:,1]-=np.median(np.sort(y)[:max(3,len(y)//4)]) if air else gf(y,6);a._P=None;return a
def center(a,f=0,bone='hips'):
    P,_=a.fk();a.root=a.root-P[f,BI(bone)]*[1,0,1];a._P=None;return a
@guarded
def refit(a,feet=None,bat=None,look=None,hL=None,hR=None,poleL=None,poleR=None,off=None,shape=None,hips=None,w=None,down=.58):
    """keeps the recorded body but puts feet / hands / the bat exactly where we say. feet: {'L': (n,3) ankle path or None}; bat: (grip (n,3), dir (n,3), hands); hX: (positions, turns or None, weight)"""
    P,M=a.fk();P=P.copy();n=a.n;Q=np.zeros((n,24,4));off=off or a.off;rt=a.root if hips is None else hips;miss=0;mt='';EL={'lim':16.}
    if look is not None:
        L=np.asarray(look[0] if isinstance(look,tuple) else look,float)[:n];L=L if len(L)==n else np.vstack([L,np.repeat(L[-1:],n-len(L),0)]);HT=headturns(M[:,3],L-(P[:,3]+(rt-P[:,0])+np.einsum('nij,j->ni',M[:,3],np.array([0,.40,.06]))),down)
    for i in range(n):
        EI[0]=i
        m=[x.copy() for x in M[i]];p=[rt[i]]
        for b in range(1,24):p.append(p[PAR[b]]+m[PAR[b]]@(BH[b]-BH[PAR[b]]))
        for s in 'LR':
            if feet and s in feet:
                kn=P[i,BI('shin'+s)]-(P[i,BI('thigh'+s)]+P[i,BI('foot'+s)])/2;kn=kn+m[0]@np.array([0,0,.03]);limb(m,p[BI('thigh'+s)],'thigh'+s,'shin'+s,'foot'+s,feet[s][i],kn,m[0])
            pl=(P[i,BI('farm'+s)]-(P[i,BI('uarm'+s)]+P[i,BI('hand'+s)])/2)*8+np.array([0,-.12,0]);po=poleL if s=='L' else poleR
            if po is not None:pl=po[i] if np.ndim(po)==2 else np.asarray(po,float)
            hh=hL if s=='L' else hR
            if bat and s in bat[2]:al=(bat[3] if len(bat)>3 else {'L':-.045,'R':.045})[s];al=al if np.isscalar(al) else al[i];_,mi=arm(m,p[3],s,bat[0][i]+bat[1][i]*al,FIST[s],None,pl,bat[1][i],EL);mt=(round(i/FPS,2),s) if mi>miss else mt;miss=max(miss,mi)
            elif hh is not None:
                wt=hh[2][i] if len(hh)>2 and hh[2] is not None else 1.
                if wt>0:
                    cur=p[BI('hand'+s)]+m[BI('hand'+s)]@off[s];o0=m[BI('hand'+s)];o=hh[1][i] if hh[1] is not None else None;tg=cur*(1-wt)+hh[0][i]*wt;_,mi=arm(m,p[3],s,tg,off[s],slerp(o0,o,wt) if o is not None else (None if wt>.98 else o0),pl);miss=max(miss,mi)
        if look is not None:
            lw=look[1][i] if isinstance(look,tuple) else 1.;h=HT[i];m[5]=slerp(m[5],h,lw);m[4]=slerp(m[3],m[5],.5)
        Q[i]=R.from_matrix(np.array(m)).as_quat()
    bt=None
    if bat:
        q=np.zeros((n,4))
        for i in range(n):b=bat[1][i];z=np.array([0,1.,0]) if abs(b[1])<.95 else np.array([0,0,1.]);zz=nrm(cr(b,z));q[i]=R.from_matrix(np.stack([cr(b,zz),b,zz],1)).as_quat()
        bt=(bat[0]-bat[1]*.145,q)
    o=Act(Q,np.array(rt),a.shape if shape is None else shape,bt or a.bat,off);o.miss=miss;o.mt=mt;return supple(depop(o))
def qs(a,b,u):
    """turns between two whole poses"""
    d=(a*b).sum(-1,keepdims=True);b=np.where(d<0,-b,b);u=np.asarray(u).reshape(-1,*([1]*(a.ndim-1)));o=a*(1-u)+b*u;return o/np.linalg.norm(o,axis=-1,keepdims=True)
def qst(a,b,u):
    """qs for two moves playing at once (frames,joints,4): each joint picks its way round once and sticks to it, so nothing flips mid-blend"""
    def cont(q):
        q=np.array(q,float);d=np.sign((q[1:]*q[:-1]).sum(-1));d[d==0]=1;q[1:]*=np.cumprod(d,0)[...,None];return q
    a=cont(a);b=cont(b);w=(u*(1-u)+1e-6).reshape((-1,)+(1,)*(a.ndim-2));sg=np.sign(((a*b).sum(-1)*w).sum(0));sg=np.where(sg==0,1,sg);b=b*sg[...,None]
    d=np.clip((a*b).sum(-1),-1,1);t=np.arccos(d);sn=np.sin(t);uu=np.asarray(u,float).reshape((-1,)+(1,)*(a.ndim-2));near=np.abs(sn)<1e-3
    wa=np.where(near,1-uu,np.sin((1-uu)*t)/np.where(near,1,sn));wb=np.where(near,uu,np.sin(uu*t)/np.where(near,1,sn));q=a*wa[...,None]+b*wb[...,None];l=np.linalg.norm(q,axis=-1,keepdims=True);return q/np.maximum(l,1e-9)
LIFTED=[]
def clearground(a,high=.062):
    """a foot on its way somewhere comes off the ground. Only the legs change. Slow drags (a pitcher's back toe) and slides are left alone"""
    from scipy.ndimage import gaussian_filter1d as gf,maximum_filter1d as mf
    P,M=a.fk();Q=None
    for s in 'LR':
        t=P[:,BI('toe'+s)];f=P[:,BI('foot'+s)];v=gf(np.linalg.norm(np.gradient(f[:,[0,2]],axis=0),axis=1)*FPS,.02*FPS);lo=np.percentile(t[:,1],4);e=np.clip((v-1.0)/1.6,0,1);e=e*e*(3-2*e)
        up=np.clip(high*e-np.maximum(np.minimum(t[:,1],f[:,1]-.04)-lo,0),0,high)*np.clip((P[:,0,1]-.42)/.1,0,1)
        if up.max()<.008:continue
        up=np.minimum(gf(mf(up,int(.04*FPS)|1),.022*FPS),high);LIFTED.append((s,round(float(up.max()),3),round(float((up>.01).mean()*a.n/FPS),2)))
        if Q is None:Q=a.Q.copy()
        for i in np.where(up>.0005)[0]:
            m=[x.copy() for x in M[i]];kn=P[i,BI('shin'+s)]-(P[i,BI('thigh'+s)]+f[i])/2+m[0]@np.array([0,0,.03]);limb(m,P[i,BI('thigh'+s)],'thigh'+s,'shin'+s,'foot'+s,f[i]+[0,up[i],0],kn,m[0])
            for b in('thigh','shin'):Q[i,BI(b+s)]=R.from_matrix(m[BI(b+s)]).as_quat()
    if Q is None:return a
    o=Act(Q,a.root,a.shape,a.bat,a.off);o.__dict__.update({k:v for k,v in a.__dict__.items() if k not in o.__dict__ and k[0]!='_'});o.miss=a.miss;return o
MET=[]
def stretch(a,E,end):
    """the strides near the end (or the start) of a run come out a little longer or shorter, so he's E (x,z) further along by then. Planted feet stay planted"""
    n=a.n;w=min(n,int(1.1*FPS));p=a.root[:,[0,2]];v=np.r_[0,np.linalg.norm(np.diff(p,axis=0),axis=1)];v=np.maximum(v-.35/FPS,0);m=np.zeros(n);m[(slice(n-w,n) if end else slice(0,w))]=1;v=v*m
    if v.sum()<.25:return a
    s=np.cumsum(v)/v.sum();s=s if end else 1-s;from scipy.ndimage import gaussian_filter1d as gf
    s=gf(s,.05*FPS);P=a.fk()[0];r=a.root.copy();r[:,0]+=E[0]*s;r[:,2]+=E[1]*s;ft={}
    for q in 'LR':
        f=P[:,BI('foot'+q)].copy();sp=np.r_[0,np.linalg.norm(np.diff(f[:,[0,2]],axis=0),axis=1)]*FPS;on=(f[:,1]<np.percentile(f[:,1],8)+.05)&(sp<.9);k=s.copy()
        if on.any():
            i=0;X_=[];Y_=[]
            while i<n:
                if on[i]:
                    j=i
                    while j+1<n and on[j+1]:j+=1
                    X_+=[i,j];Y_+=[s[i:j+1].mean()]*2;i=j+1
                else:i+=1
            lo,hi=(0.,1.) if end else (1.,0.)
            if X_[0]>0:X_=[0]+X_;Y_=[lo if end else s[0]]+Y_
            if X_[-1]<n-1:X_=X_+[n-1];Y_=Y_+[s[-1]]
            k=np.interp(np.arange(n),X_,Y_)
        f[:,0]+=E[0]*k;f[:,2]+=E[1]*k;ft[q]=f
    o=refit(a,feet=ft,hips=r);o.miss=a.miss;return o
def meet(o,b,k):
    """when one move ends and the next begins in different spots, the run in between makes up the difference, so nobody gets dragged across"""
    if o.bat is not None or b.bat is not None:return o,b
    E=b.root[k//2,[0,2]]-o.root[o.n-k+k//2,[0,2]];d=np.linalg.norm(E)
    if d<.06 or d>1.:return o,b
    w=int(1.1*FPS);go=lambda p:np.maximum(np.linalg.norm(np.diff(p[:,[0,2]],axis=0),axis=1)-.35/FPS,0).sum();A,B=go(o.root[-w:]),go(b.root[:w])
    if A<.25:A=0
    if B<.25:B=0
    if A+B==0:return o,b
    MET.append((round(float(d),2),round(A,1),round(B,1)));f=A/(A+B)
    if A:o=stretch(o,E*f,True)
    if B:b=stretch(b,-E*(1-f),False)
    return o,b
def supple(a,lim=80.,low=92.):
    """the wrist limit, except where keeping it would push an arm into the body or a leg"""
    from scipy.ndimage import maximum_filter1d as mx,gaussian_filter1d as gf
    w=None
    for q in range(3):
        o=supple0(a,lim,low,w)
        if o is a:return a
        if q==0:oa,ja=inside(a)
        oo,jo=inside(o);x=((oo>np.maximum(oa,.012)+.008)|(jo>np.maximum(ja*1.35,.030))).astype(float)
        if not x.any():return o
        k=1-np.clip(gf(mx(x,31),6,mode='nearest')*1.05,0,1);w=k if w is None else np.minimum(w,k)
    return supple0(a,lim,low,w)
def supple0(a,lim,low,wt=None):
    """the last word on wrists: nobody's bends past about 80 degrees (a touch more with the hand flat on the ground). The palm stays where it was and the hand eases back toward the forearm"""
    if a.bat is not None or a.n<2:return a
    from scipy.ndimage import maximum_filter1d as mx,gaussian_filter1d as gf
    P,M=a.fk();n=a.n;M=M.copy();chg=False
    for s in 'LR':
        ax=nrm(BH[BI('hand'+s)]-BH[BI('farm'+s)]);iu,jf,jt,jh=BI('uarm'+s),BI('farm'+s),BI('twist'+s),BI('hand'+s);off=np.asarray(a.off[s],float) if a.off is not None else np.zeros(3)
        palm=P[:,jh]+M[:,jh]@off;f0=M[:,jf]@ax;g0=M[:,jh]@ax;b=np.degrees(np.arccos(np.clip((f0*g0).sum(1),-1,1)));L=lim+(low-lim)*np.clip((.10-palm[:,1])/.05,0,1)
        ex=np.maximum(0,b-L)
        if ex.max()<1.5:continue
        chg=True;ex=gf(mx(ex,9),4,mode='nearest')*(1 if wt is None else wt);H0=M[:,jh].copy();T0=np.einsum('nij,nkj->nik',M[:,jt],M[:,jf])
        for i in np.where(ex>.2)[0]:
            m=list(M[i]);sh=P[i,iu];E=P[i,jf];e=ex[i];fa=f0[i]
            for q in range(4):
                x=cr(g0[i],fa);l=np.linalg.norm(x)
                if l<1e-5:break
                H=rv(x/l*np.radians(e))@H0[i];w=palm[i]-H@off;d=w-sh;v=E-sh;limb(m,sh,'uarm'+s,'farm'+s,'hand'+s,w,v*6,m[3]);fa=m[jf]@ax;now=np.degrees(np.arccos(np.clip(fa@(H@ax),-1,1)))
                if now<=L[i]+.5 or b[i]-e>L[i]+.5:break
                e+=(now-L[i])*.8
            f=m[jf];tw=twist_m(H@f.T,nrm(f@ax));y=nrm(f@ax);m[jf]=rv(y*tw*.22)@f;m[jt]=rv(y*tw*.62)@f;m[jh]=H
            M[i]=np.array(m)
    if not chg:return a
    o=Act(R.from_matrix(M.reshape(-1,3,3)).as_quat().reshape(n,24,4),a.root,a.shape,a.bat,a.off)
    for k,v in a.__dict__.items():
        if k not in o.__dict__ and k[0]!='_':setattr(o,k,v)
    return o
def join(*acts,mix=.25,lock=False):
    """one after another, easing across. Each starts where the last one left him unless it was placed by hand"""
    o=acts[0]
    for b in acts[1:]:
        k=max(1,int(mix*FPS));k=min(k,o.n-1,b.n-1);o,b=meet(o,b,k);u=ss(np.linspace(0,1,k));Q=np.vstack([o.Q[:-k],qst(o.Q[-k:],b.Q[:k],u),b.Q[k:]]);r=np.vstack([o.root[:-k],o.root[-k:]*(1-u[:,None])+b.root[:k]*u[:,None],b.root[k:]])
        h=np.vstack([o.shape[:-k],o.shape[-k:] if True else 0,b.shape[k:]]);c=o.n-k
        for j in(0,3):
            A,B=o.shape[-1,j+1] if o.shape[-1,j+2]>=.5 else o.shape[-1,j],b.shape[k,j] if b.shape[k,j+2]<.5 else b.shape[k,j+1]
            h[c:c+k,j]=A;h[c:c+k,j+1]=B;h[c:c+k,j+2]=np.linspace(0,1,k)
            if b.shape[k,j+2] not in(0.,1.):h[c:c+k,j:j+3]=o.shape[-k:,j:j+3]
        bt=None
        if o.bat is not None and b.bat is not None:bt=(np.vstack([o.bat[0][:-k],o.bat[0][-k:]*(1-u[:,None])+b.bat[0][:k]*u[:,None],b.bat[0][k:]]),np.vstack([o.bat[1][:-k],qs(o.bat[1][-k:],b.bat[1][:k],u),b.bat[1][k:]]))
        o2=Act(Q,r,h,bt,b.off);o2.miss=max(o.miss,b.miss);o=depop(o2)
    return supple(unhurry(o))
def hold(a,sec,at=-1):
    """stand in a pose, breathing"""
    n=int(sec*FPS);i=a.n-1 if at<0 else int(at*FPS);f=lambda x:np.repeat(x[i:i+1],n,0);return Act(f(a.Q),f(a.root),f(a.shape),None if a.bat is None else (f(a.bat[0]),f(a.bat[1])),a.off)
def cut(a,t0,t1):i,j=int(round(t0*FPS)),int(round(t1*FPS))+1;return Act(a.Q[i:j],a.root[i:j],a.shape[i:j],None if a.bat is None else (a.bat[0][i:j],a.bat[1][i:j]),a.off)
def sample(x,f,q=False,smooth=False):
    i=np.clip(np.floor(f).astype(int),0,len(x)-1);j=np.minimum(i+1,len(x)-1);u=(f-i)
    if q:return qs(x[i],x[j],u)
    u=u.reshape(-1,*([1]*(x.ndim-1)))
    if not smooth:return x[i]+(x[j]-x[i])*u
    a=x[np.maximum(i-1,0)];d=x[np.minimum(j+1,len(x)-1)];b,c=x[i],x[j];return b+.5*u*(c-a+u*(2*a-5*b+4*c-d+u*(3*(b-c)+d-a)))
def shp(h,f):
    i=np.clip(np.floor(f).astype(int),0,len(h)-1);j=np.minimum(i+1,len(h)-1);u=f-i;o=h[i].copy()
    for c in(0,3):same=(h[i,c]==h[j,c])&(h[i,c+1]==h[j,c+1]);o[:,c+2]=np.where(same,h[i,c+2]*(1-u)+h[j,c+2]*u,h[i,c+2])
    return o
def warp(a,ts):
    """play it at the times in ts (seconds of the move, one for each new frame)"""
    f=np.clip(np.asarray(ts)*FPS,0,a.n-1);o=Act(sample(a.Q,f,True),sample(a.root,f,smooth=True),shp(a.shape,f),None if a.bat is None else (sample(a.bat[0],f,smooth=True),sample(a.bat[1],f,True)),a.off);o.miss=a.miss;return o
SW=[BI(b[:-1]+('R' if b[-1]=='L' else 'L')) if b[-1] in 'LR' and b[:-1] in('clav','uarm','farm','twist','hand','thigh','shin','foot','toe') else i for i,b in enumerate(BN)]
def mirror(a):
    """the same move on the other side"""
    Q=a.Q[:,SW]*[1,-1,-1,1];r=a.root*[-1,1,1];h=a.shape[:,[3,4,5,0,1,2]];b=None if a.bat is None else (a.bat[0]*[-1,1,1],a.bat[1]*[1,-1,-1,1]);o=Act(Q,r,h,b,{'L':a.off['L'],'R':a.off['R']});o.miss=a.miss;return o
def loop(a,n,mix=.12):return join(*[a]*n,mix=mix)
def parallel(a,n):o=hold(a,0) if False else a;return o
