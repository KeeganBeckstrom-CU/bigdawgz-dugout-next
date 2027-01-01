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

def like(a,Q):
    b=mo.Act(Q,a.root,a.shape,a.bat,a.off)
    for x,y in a.__dict__.items():
        if x not in b.__dict__ and not x.startswith('_'):setattr(b,x,y)
    b.miss,b.mt=a.miss,a.mt;return b
def toes(a,low=-.018,ball=.025,most=48.):
    """a shoe bends at the ball of the foot when the heel comes up, so the tip never goes into the ground. It bends 48 degrees at the most; past that the foot comes up instead"""
    global SOLE
    if 'SOLE' not in globals():
        k=np.load(mo.W+'/kid.npz');w=k['W'][:,:24].argmax(1);SOLE={}
        for s in 'LR':
            v=k['P'][(w==BI('toe'+s))&(k['mat']==4)]-mo.BH[BI('toe'+s)];v=v[v[:,2]>-.03];g=np.vstack([np.eye(3),-np.eye(3),[[x,y,z] for x in(-1,1) for y in(-1,1) for z in(-1,1)],[[0,y,z] for y in(-1,1) for z in(-2,-1,1,2)]]);SOLE[s]=v[np.unique((v@g.T).argmax(0))]
    def raised(a,up):
        P,M=a.fk();q=M.copy()
        for i in range(a.n):
            m=list(q[i])
            for s in up:
                if up[s][i]<1e-4:continue
                kn=P[i,BI('shin'+s)]-(P[i,BI('thigh'+s)]+P[i,BI('foot'+s)])/2+m[0]@np.array([0,0,.03]);mo.limb(m,P[i,BI('thigh'+s)],'thigh'+s,'shin'+s,'foot'+s,P[i,BI('foot'+s)]+[0,up[s][i],0],kn,m[0])
            q[i]=np.array(m)
        return like(a,R.from_matrix(q.reshape(-1,3,3)).as_quat().reshape(a.n,24,4))
    soft=lambda u,k=9:np.maximum(gf(maximum_filter1d(np.maximum(u,0),k),2.5),0)
    P,M=a.fk();Q=a.Q.copy()
    for s in 'LR':   # motion capture leaves the toes curled up even on a flat foot: start from a straight shoe (a foot lying on its edge is left alone)
        f,b=BI('foot'+s),BI('toe'+s);w=np.clip((.62-np.abs(M[:,f,1,0]))/.22,0,1);d=(R.from_matrix(M[:,b]).inv()*R.from_matrix(M[:,f])).as_rotvec();Q[:,b]=(R.from_matrix(M[:,b])*R.from_rotvec(d*w[:,None])).as_quat()
    a=like(a,Q)
    P,M=a.fk();up={}
    for s in 'LR':   # first the ball of the foot itself: as high as it is when he stands flat
        u=ball-P[:,BI('toe'+s),1]
        if (u>.006).any():up[s]=soft(u)
    if up:a=raised(a,up)
    def bend(a):
        P,M=a.fk();new=None;left={}
        for s in 'LR':
            b=BI('toe'+s);v=SOLE[s];lo=lambda m,y:(y[:,None]+np.einsum('nj,vj->nv',m[:,1],v)).min(1)
            bad=np.where(lo(M[:,b],P[:,b,1])<low)[0]
            if not len(bad):continue
            fw=np.einsum('nji,nj->ni',M[:,BI('foot'+s)],M[:,b,:,2]);ph=np.degrees(np.arctan2(fw[:,1],fw[:,2]));room=np.clip(most-ph,0,80)
            G=np.arange(0,82,2);m=M[bad,b];y=P[bad,b,1];H=np.array([lo(m@R.from_euler('x',-q,degrees=True).as_matrix(),y) for q in G]);th=np.zeros(a.n);rs=np.zeros(a.n)
            for c,f in enumerate(bad):
                h=H[:,c];i=np.where(h>=low)[0];g=G[i[0]-1]+2*(low-h[i[0]-1])/(h[i[0]]-h[i[0]-1]) if len(i) else G[h.argmax()]
                th[f]=min(g,room[f]);rs[f]=max(0,low-np.interp(th[f],G,h))
            u=soft(th,7)
            if new is None:new=a.Q.copy()
            new[:,b]=(R.from_matrix(M[:,b])*R.from_euler('x',-u[:,None],degrees=True)).as_quat()
            if rs.max()>.004:left[s]=soft(rs)
        return new,left
    new,left=bend(a)
    if left:a=raised(a,left);new,_=bend(a)
    return a if new is None else like(a,new)
# the kneeling drills: which man, and which knees are down
KNEEL={i:(0,'LR') for i in 'c2 c5 f2 f12a f12b v46 v61 v66 v10 a1c a1d x5b'.split()}|{'r4':(1,'LR'),'t2':(0,'L'),'v4':(0,'R'),'v3':(0,'R'),'v2':(0,'R'),'v62':(0,'R'),'v63':(0,'R'),'h6':(1,'R')}
def knees(a,sides,gear=False):
    """a kneeling player rests on the knee. The body comes down until the knee touches; the feet and hands stay where they were"""
    k=np.load(mo.W+'/kid.npz');P0=k['P'];W=k['W'][:,:24];P,M=a.fk();P=P.copy();M=M.copy();root=a.root.copy();V={}
    for s in 'LR':
        b=BI('shin'+s);v=np.where((k['mat']==2)&(np.linalg.norm(P0-mo.BH[b],axis=1)<.14))[0][::3];bs=[BI('thigh'+s),b];w=W[v][:,bs];V[s]=(P0[v],bs,w/np.maximum(w.sum(1,keepdims=True),1e-6))
    def gap(P,M,s):
        p,bs,w=V[s][:3];return sum(w[:,j]*(P[:,b,None,1]+np.einsum('fj,vj->fv',M[:,b,1],p-mo.BH[b])) for j,b in enumerate(bs)).min(1)-(.022 if gear else -.004)
    P0_=P.copy();M0=M.copy();tot=np.zeros(a.n)
    for it in range(4):
        D=[];Wt=[]
        for s in sides:
            g=gap(P,M,s)
            if it==0:V[s]+=(gf(np.clip((.17-gf(g,6))/.06,0,1),8),)
            if it==0:V[s]+=(g*(1-V[s][3]),)   # while he is still on the way down only part of the gap closes
            D.append(g-V[s][4]);Wt.append(V[s][3])
        D=np.array(D);Wt=np.array(Wt);d=(D*Wt).sum(0)/np.maximum(Wt.sum(0),1e-6)*(Wt.max(0)>.01);tot=np.clip(tot+gf(d,5),0,.12)
        for i in range(a.n):
            if tot[i]<1e-4 and it==0:continue
            dn=np.array([0,-tot[i],0]);m=list(M0[i])
            for s in 'LR':
                for u,l,e in(('thigh','shin','foot'),('uarm','farm','hand')):
                    A,B,C=(P0_[i,BI(x+s)] for x in(u,l,e));f=m[0] if u=='thigh' else m[BI('chest')]
                    if u=='thigh' and s in sides:   # the thigh keeps its angle; the shin settles back until the foot is at its old height
                        B2=B+dn;h=C-B;h[1]=0;r=np.linalg.norm(C-B);C2=B2+h/max(np.linalg.norm(h),1e-6)*np.sqrt(max(r*r-(C[1]-B2[1])**2,1e-6));C2[1]=C[1]
                        if np.linalg.norm(h)>.1:C=C2;m0=B2-(A+dn+C)/2;mo.limb(m,A+dn,u+s,l+s,e+s,C,m0+f@np.array([0,0,1e-4]),f);continue
                    pole=B-(A+C)/2+f@np.array([0,0,.02 if u=='thigh' else -.02]);mo.limb(m,A+dn,u+s,l+s,e+s,C,pole,f)
            M[i]=np.array(m)
        root=a.root.copy();root[:,1]-=tot;q=like(a,R.from_matrix(M.reshape(-1,3,3)).as_quat().reshape(a.n,24,4));q.root=root;P,M=q.fk();M=M.copy()
    print('   knees down: %.0f mm at most, %.0f mm left'%(1000*tot.max(),1000*np.median((D*Wt).sum(0)[Wt.max(0)>.9]/np.maximum(Wt.sum(0)[Wt.max(0)>.9],1)) if (Wt.max(0)>.9).any() else -1),'hands moved %.0f mm'%(1000*max(np.linalg.norm(P[:,BI('hand'+s)]-P0_[:,BI('hand'+s)],axis=1).max() for s in 'LR')),flush=True)
    if getattr(q,'free',0):from clear import belly;q=belly(q,pad=.03,front=True,arms=q.free)   # his empty hand: lowering him can press it back into the shirt
    return q
