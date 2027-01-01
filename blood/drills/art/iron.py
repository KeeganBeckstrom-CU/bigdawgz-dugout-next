"""Last look at a finished move: an arm or leg that snaps over for a frame or two (and is calm on both sides) is a fault of the posing, not a move.
The hand or foot keeps its path (or its place on the bat); the elbow or knee is carried smoothly across."""
import numpy as np
from scipy.spatial.transform import Rotation as R
from scipy.ndimage import gaussian_filter1d as gf,binary_dilation as bd,maximum_filter1d
import mo
BH,BI,FPS=mo.BH,mo.BI,mo.FPS
T_=lambda M:np.swapaxes(M,-1,-2)
def turn(M):v=np.zeros(len(M));v[1:]=np.degrees(R.from_matrix(T_(M[:-1])@M[1:]).magnitude());return v
def acc(p):v=np.zeros(len(p));v[1:-1]=np.linalg.norm(np.diff(p,2,axis=0),axis=1)*FPS**2;return v
def spikes(v,lo,k=2.3,w=5):
    """frames well above everything w frames to either side"""
    n=len(v);p=np.pad(v,w+2,mode='edge');a=np.array([p[i:i+n] for i in range(3)]).max(0);b=np.array([p[i+2*w+2:i+2*w+2+n] for i in range(3)]).max(0);return (v>lo)&(v>k*np.maximum(a,b))
def jitter(p):
    d=np.diff(p,axis=0);s=np.zeros(len(p));s[1:-1]=-(d[1:]*d[:-1]).sum(1);return gf((s>1.5e-5).astype(float),3)>.45
def herm(p,i,j):
    """p between frames i and j, leaving and arriving at the speed it had"""
    h=j-i;u=np.linspace(0,1,h+1)[:,None];m0=(p[i]-p[max(0,i-2)])/max(1,i-max(0,i-2))*h;e=min(len(p)-1,j+2);m1=(p[e]-p[j])/max(1,e-j)*h
    L=np.linalg.norm(p[j]-p[i])+.02;m0,m1=(m*min(1,2.5*L/max(np.linalg.norm(m),1e-9)) for m in(m0,m1))
    return (2*u**3-3*u**2+1)*p[i]+(u**3-2*u**2+u)*m0+(-2*u**3+3*u**2)*p[j]+(u**3-u**2)*m1
def spans(bad,grow):
    o=[];n=len(bad);i=0
    while i<n:
        if not bad[i]:i+=1;continue
        j=i;k=i
        while k<n and k-j<9:
            if bad[k]:j=k
            k+=1
        g=grow(i,j);a,b=max(0,i-g),min(n-1,j+g)
        if o and a<=o[-1][1]:o[-1]=(o[-1][0],b)
        else:o.append((a,b))
        i=j+1
    return o
def unlock(a,note=None):
    """a leg that snaps straight and then bends again as the foot comes off the ground makes the knee twitch: sink the hips a little there, so the knee never locks"""
    P,M=a.fk();n=a.n;L=.7487;dy=np.zeros(n);yes=np.zeros(n,bool)
    for s in 'LR':
        h,f=P[:,BI('thigh'+s)],P[:,BI('foot'+s)];r=np.linalg.norm(f-h,axis=1);bad=(acc(P[:,BI('shin'+s)])>700)&(maximum_filter1d(r,13)>.965*L)
        bad=bd(bad,iterations=10);yes|=bad;d=h-f;flat=(d[:,[0,2]]**2).sum(1);need=d[:,1]-np.sqrt(np.maximum((.962*L)**2-flat,1e-4));dy=np.maximum(dy,np.where(bad,np.clip(need,0,.045),0))
    if dy.max()<.002:return a
    dy=gf(maximum_filter1d(dy,11),5);Q=a.Q.copy();root=a.root-np.c_[0*dy,dy,0*dy];M=M.copy()
    for i in np.where(dy>1e-5)[0]:
        for s in 'LR':
            u,k,f=BI('thigh'+s),BI('shin'+s),BI('foot'+s);S=P[i,u]-[0,dy[i],0];w=P[i,k]-(P[i,u]+P[i,f])/2;C=M[i,0];m=[None]*24;m0=[None]*24
            mo.limb(m0,P[i,u],'thigh'+s,'shin'+s,'foot'+s,P[i,f],w+C@[0,0,.004],C);mo.limb(m,S,'thigh'+s,'shin'+s,'foot'+s,P[i,f],w+C@[0,0,.004],C)
            Q[i,u]=R.from_matrix(m[u]@m0[u].T@M[i,u]).as_quat();Q[i,k]=R.from_matrix(m[k]@m0[k].T@M[i,k]).as_quat()
    if note is not None:note.append(('hips down',round(float(dy.max()*100),1)))
    b=mo.Act(Q,root,a.shape,a.bat,a.off)
    for x,y in a.__dict__.items():
        if x not in b.__dict__ and not x.startswith('_'):setattr(b,x,y)
    b.miss,b.mt=a.miss,a.mt;return b
def iron(a,note=None,hands=True):
    n=a.n
    if n<40:return a
    if hands and a.bat is None:a=unlock(a,note)
    for _ in range(3):
        P,M=a.fk();P=P.copy();M=M.copy();hit=0
        for s in 'LR':
            for up,mid,end,base in(('uarm','farm','hand',3),('thigh','shin','foot',0)):
                U,D,E=BI(up+s),BI(mid+s),BI(end+s);arm=up=='uarm';C=M[:,base];u_=T_(C)@M[:,U];bad=spikes(turn(u_),12)|spikes(acc(P[:,D]),700)|(acc(P[:,D])>(1120 if arm else 850))
                hb=jitter(P[:,E])|(spikes(acc(P[:,E]),900)|(acc(P[:,E])>1120) if arm else False)
                if not hands:hb=jitter(P[:,E])
                if arm:hr=spikes(turn(T_(C)@M[:,E]),24)
                bad=bad|hb|(hr if arm else False)
                if not bad.any():continue
                tu=turn(u_);S=P[:,U];W=P[:,E].copy();bat=a.bat if arm and a.bat is not None else None
                if bat is not None:
                    bR=R.from_quat(bat[1]);wb=bR.inv().apply(W-bat[0]);on=np.linalg.norm(wb,axis=1)
                for i,j in spans(bad,lambda i,j:int(np.clip(5+tu[i:j+1].sum()/20,6,16))):
                    i=max(i,1);j=min(j,n-2)
                    if j-i<4:continue
                    hit+=1;k=np.arange(i,j+1);long=j-i>40
                    if hb[i:j+1].any():
                        q=wb if bat is not None and np.median(on[k])<.45 else T_(C)@(W-S)[:,:,None];q=q.reshape(n,3);g=herm(q,i,j) if not long else None
                        if long:e=np.clip(np.minimum(k-i,j-k)/8,0,1)[:,None];g=q[k]*(1-e)+gf(q,4,axis=0)[k]*e
                        W[k]=bat[0][k]+bR[k].apply(g) if q is not None and bat is not None and np.median(on[k])<.45 else S[k]+np.einsum('nij,nj->ni',C[k],g)
                    # which way the elbow points, measured in the chest's own frame, carried from one calm side to the other
                    def way(f):
                        d=mo.nrm(W[f]-S[f]);v=P[f,D]-S[f];v=v-d*(v@d);return C[f].T@mo.nrm(v)
                    v0,v1=way(i),way(j);ua=np.linspace(0,1,len(k));ue=ua*ua*(3-2*ua)
                    if long:
                        vs=np.array([way(f) for f in k]);ps=gf(vs,5,axis=0);e=np.clip(np.minimum(k-i,j-k)/8,0,1)[:,None];ps=vs*(1-e)+ps*e
                    else:
                        ds=np.array([C[f].T@mo.nrm(W[f]-S[f]) for f in k]);ps=[v0]   # carried along with the limb as it swings, so it can never fold onto it
                        for q in range(1,len(k)):x=mo.arc(ds[q-1],ds[q]).apply(ps[-1]);x=x-ds[q]*(x@ds[q]);ps.append(mo.nrm(x))
                        x=ps[-1];g_=np.arctan2(np.cross(x,v1)@ds[-1],x@v1);ps=np.array([R.from_rotvec(ds[q]*g_*ue[q]).apply(ps[q]) for q in range(len(k))])
                    def solve(f,v):
                        m=[None]*24;mo.limb(m,S[f],up+s,mid+s,end+s,W[f],C[f]@v,C[f]);return m[U],m[D]
                    off=[]
                    for f in(i,j):mu,md=solve(f,way(f));off.append((mu.T@M[f,U],md.T@M[f,D]))
                    tw=[M[f,D].T@M[f,BI('twist'+s)] for f in(i,j)] if arm else None;he=[C[f].T@M[f,E] for f in(i,j)]
                    for q,f in enumerate(k):
                        mu,md=solve(f,ps[q]);x=ue[q];M[f,U]=mu@mo.slerp(off[0][0],off[1][0],x);M[f,D]=md@mo.slerp(off[0][1],off[1][1],x)
                        if arm:
                            if hr[i:j+1].any() and not long:M[f,E]=C[f]@mo.slerp(he[0],he[1],x)
                            M[f,BI('twist'+s)]=M[f,D]@mo.slerp(tw[0],tw[1],x)
                    if note is not None:note.append((round(i/FPS,2),round(j/FPS,2),mid+s,'hand' if hb[i:j+1].any() else ''))
        if not hit:break
        b=mo.Act(R.from_matrix(M.reshape(-1,3,3)).as_quat().reshape(n,24,4),a.root,a.shape,a.bat,a.off)
        for x,y in a.__dict__.items():
            if x not in b.__dict__ and not x.startswith('_'):setattr(b,x,y)
        b.miss,b.mt=a.miss,a.mt;a=b
    return a
