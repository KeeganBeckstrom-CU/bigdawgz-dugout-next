import io,contextlib
with contextlib.redirect_stdout(io.StringIO()):
    import outfit as O
from outfit import *;from cloth import *
def sub4(P,W_,fv,uvq,times=1):
    """Catmull-Clark on the welded cloth, with each corner's uv carried along"""
    for _ in range(times):
        X,Q=cc(np.hstack([P,W_]),[list(q) for q in fv]);n=len(fv);new=np.zeros((n*4,4,2));m=uvq.mean(1)
        for j in range(4):
            a,c,d=uvq[:,j],uvq[:,(j+1)%4],uvq[:,j-1];new[j::4]=np.stack([a,(a+c)/2,m,(a+d)/2],1)
        P,W_=X[:,:3],np.clip(X[:,3:],0,1);fv=np.array(Q);uvq=new
    return P,W_,fv,uvq
def weldless(P,W_,fv,uvq,N,mat):
    fl=fv.reshape(-1);uf=np.round(uvq.reshape(-1,2),6);u,inv=np.unique(np.c_[fl,uf],axis=0,return_inverse=True);q=inv.reshape(-1,4);i=u[:,0].astype(int)
    T_=np.vstack([q[:,[0,1,2]],q[:,[0,2,3]]]);T_=T_[(T_[:,0]!=T_[:,1])&(T_[:,1]!=T_[:,2])&(T_[:,0]!=T_[:,2])]
    return dict(P=P[i],W=W_[i]/W_[i].sum(1)[:,None],uv=u[:,1:],N=N[i],Tr=T_,mat=np.full(len(i),float(mat)))
def smo(P,fv,it,k,w):
    nb=[set() for _ in P]
    for q in fv:
        for a,b in zip(q,np.roll(q,-1)):nb[a].add(b);nb[b].add(a)
    for _ in range(it):
        A=np.array([P[list(s)].mean(0) if s else P[i] for i,s in enumerate(nb)]);P=P+(A-P)*k*w[:,None]
    return P
BELT=1.012
def suit():
    p,w,fv,fu,uv=fit('clothes/male_casualsuit06/male_casualsuit06');uq=uv[fu];top=uq[:,:,1].mean(1)>.6
    fc=p[fv].mean(1);out=[]
    # jersey: tucked in, with a little blouse over the belt
    s=top&(fc[:,1]>.985);f=fv[s];q=p.copy();y=q[:,1];core=np.abs(q[:,0])<.24
    k=np.clip((1.075-y)/.07,0,1)*core;ctr=np.array([0,0,.02]);q[:,[0,2]]=ctr[[0,2]]+(q[:,[0,2]]-ctr[[0,2]])*(1-.075*k[:,None]);b=np.exp(-((y-1.10)/.045)**2)*core;q[:,[0,2]]=ctr[[0,2]]+(q[:,[0,2]]-ctr[[0,2]])*(1+.055*b[:,None])
    u,inv=np.unique(f,return_inverse=True);P,W2,F2,U2=sub4(q[u],w[u],inv.reshape(-1,4),uq[s]);out.append(weldless(P,W2,F2,U2,qn(P,F2),1))
    # sleeve and neck edges get thickness from a turned-in hem
    s=~top;f=fv[s];u,inv=np.unique(f,return_inverse=True);P,W2,F2,U2=sub4(p[u],w[u],inv.reshape(-1,4),uq[s]);
    N=qn(P,F2);t=np.clip((P[:,1]-.12)/.9,0,1);P=P+N*(.006+.007*np.sin(np.pi*t))[:,None];P=smo(P,F2,2,.5,np.ones(len(P)));out.append(weldless(P,W2,F2,U2,qn(P,F2),2));print('pants',P.min(0),P.max(0));return out
def belt():
    pn=[m for m in SUIT if m['mat'][0]==2][0];ring=pn['P'][(np.abs(pn['P'][:,1]-(BELT-.02))<.02)];js=SUIT[0]['P'];js=js[np.abs(js[:,1]-1.03)<.02];ring=np.vstack([ring,js])
    n=72;P=[];a=np.arange(n)/n*2*np.pi;c=np.array([0,0,ring[:,2].mean()]);an=np.arctan2(ring[:,2]-c[2],ring[:,0]);rr=np.hypot(ring[:,2]-c[2],ring[:,0]);R_=np.array([rr[np.abs((an-x+np.pi)%(2*np.pi)-np.pi)<.16].max() for x in a]);R_=np.convolve(np.r_[R_[-4:],R_,R_[:4]],np.ones(9)/9,'valid')+.007
    prof=[(-.021,-.006),(-.019,0),(.019,0),(.021,-.006)];UV_=[]
    for y,o in prof:
        for i in range(n):P.append([np.cos(a[i])*(R_[i]+o),BELT+y,c[2]+np.sin(a[i])*(R_[i]+o)]);UV_.append([i/n,y*20])
    T_=[]
    for j in range(3):
        for i in range(n):p0=j*n+i;p1=j*n+(i+1)%n;T_+=[[p0,p1+n,p1],[p0,p0+n,p1+n]]
    P=np.array(P);T_=np.array(T_);w=np.zeros((len(P),len(BN)));w[:,BI('hips')]=.5;w[:,BI('spine1')]=.5
    return dict(P=P,Tr=T_,N=normals(P,T_),uv=np.array(UV_),W=w,mat=np.full(len(P),13.))
def piece(rel,mat,sc=(1,1),of=(0,0),grow=0):
    p,w,fv,fu,uv=fit(rel);N=qn(p,fv);p=p+N*grow;return weldless(p,w,fv,uv[fu]*sc+of,N,mat)
def skinpart(sel,mat,grow=0,tw=None):
    fq,uq=basemesh(sel);u,inv=np.unique(fq,return_inverse=True);P,w=VV[u].copy(),W[u].copy();f=inv.reshape(-1,4);N=qn(VV,np.array([F[i] if len(F[i])==4 else F[i]+[F[i][0]] for i in np.where(G=='body')[0]]))[u]
    if tw is not None:P=P+N*tw(P)[:,None];N=qn(P,f)
    return weldless(P+N*grow,w,f,T[uq],N,mat)
def soften(p,w):
    for s_ in 'LR':
        j=BHm[BI('uarm'+s_)];d=np.linalg.norm(p-j,axis=1);k=np.clip(1-d/.19,0,1)**.7*.55;a,b,c=BI('uarm'+s_),BI('clav'+s_),BI('chest');t=w[:,a]+w[:,b]+w[:,c];x=(p[:,0]-j[0])*(1 if s_=='L' else -1);f=1/(1+np.exp(-(x-.01)/.035));tgt=np.zeros_like(w);tgt[:,a]=t*f;tgt[:,b]=t*(1-f)*.55;tgt[:,c]=t*(1-f)*.45
        q=w.copy();q[:,[a,b,c]]=0;w=w*(1-k[:,None])+(q+tgt)*k[:,None]
    return w
SUIT=suit()
for m in SUIT:m['W']=soften(m['P'],m['W'])
arm=body&isarm;hd2=body&((dom=='head')|(dom=='neck')|((FC[:,1]>1.44)&(np.abs(FC[:,0])<.17)))
def hidden(sel): # inside of the mouth etc. never shows
    return sel
head_=skinpart(hd2,0);arms_=skinpart(arm&(AT>.30)&(AT<1.93),0)
GL=[skinpart(arm&(AT>=1.78)&(FC[:,0]>0),5,.0032),skinpart(arm&(AT>=1.78)&(FC[:,0]<0),5,.0032)]
BARE=[skinpart(arm&(AT>=1.93)&(FC[:,0]>0),0),skinpart(arm&(AT>=1.93)&(FC[:,0]<0),0)]
def guardw(P):
    t=armt(P,'L');return .004+.011*np.clip(1-np.abs(t-1.02)/.42,0,1)**.5
guard=skinpart(arm&(AT>.70)&(AT<1.34)&(FC[:,0]>0),12,0,guardw)
# shoes, eye and brow share one small picture: shoes left half, eye and brow on the right
shoes=piece('clothes/shoes06/shoes06',4,(.5,1),(0,0));eyes=piece('eyes/low-poly/low-poly',8,(.25,.5),(.5,.5));brows=piece('eyebrows/eyebrow010/eyebrow010',11,(.5,.5),(.5,0),.0008);lash=piece('eyelashes/eyelashes02/eyelashes02',11,(.25,.5),(.75,.5),0)
hv2=VV[np.unique(np.concatenate([F[i] for i in np.where(hd2)[0]]))];up=hv2[hv2[:,1]>1.765];half=np.abs(up[:,0]).max();print('half skull',half,'ear',np.abs(hv2[(hv2[:,1]>1.66)&(hv2[:,1]<1.72)][:,0]).max(),'z',up[:,2].min(),up[:,2].max())
O.sk_=np.array([[.079,1.70,up[:,2].min()],[-.079,VV[:13380,1].max(),up[:,2].max()]])
hel=O.shell('helmet');cap=O.shell('cap')
def snug(m,ear):  # pull the flaps in around the ears, tip the brim a little
    P=m['P'];low=np.clip((1.80-P[:,1])/.10,0,1)*np.clip((np.abs(P[:,0])-.055)/.02,0,1);tgt=np.sign(P[:,0])*ear;P[:,0]+= (tgt-P[:,0])*low;m['N']=normals(P,m['Tr']);return m
hel=snug(hel,.098);cap['P'][:,[0,2]]=(cap['P'][:,[0,2]]-[0,.054])*[1.02,1.06]+[0,.054];cap['P'][:,1]=(cap['P'][:,1]-1.722)*1.04+1.724
for m in(hel,cap):m['mat']=m['mat'].astype(float)
base_=SUIT+[belt(),shoes,head_,arms_,eyes,brows,lash]
batter=merge(base_+GL+[guard,hel]);pitcher=merge(base_+[mitt(),BARE[1],cap])
print('tris',len(batter['Tr']),len(pitcher['Tr']),'verts',len(batter['P']))
