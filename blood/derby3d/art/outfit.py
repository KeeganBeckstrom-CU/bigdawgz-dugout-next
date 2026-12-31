from char import *
from scipy.spatial import cKDTree
def sub(sel):
    Q=[F[i] for i in np.where(sel)[0]];u=np.unique(np.concatenate(Q));m={a:i for i,a in enumerate(u)}
    return u,[[m[a] for a in q] for q in Q]
def cc(P,Q):
    """Catmull-Clark on any per-vertex attributes; edges of the cloth stay where they are"""
    n=len(P);E={};fc=np.array([P[q].mean(0) for q in Q]);ef=[]
    for i,q in enumerate(Q):
        for a,b in zip(q,q[1:]+q[:1]):
            k=(min(a,b),max(a,b))
            if k not in E:E[k]=len(E);ef.append([])
            ef[E[k]].append(i)
    ek=np.array(list(E));mid=(P[ek[:,0]]+P[ek[:,1]])/2;ep=mid.copy();bd=np.array([len(x)<2 for x in ef])
    for i,x in enumerate(ef):
        if len(x)>1:ep[i]=(P[ek[i,0]]+P[ek[i,1]]+fc[x[0]]+fc[x[1]])/4
    val=np.zeros(n);Fa=np.zeros_like(P);Ra=np.zeros_like(P);nf=np.zeros(n);bs=np.zeros_like(P);bn=np.zeros(n)
    for i,q in enumerate(Q):
        for a in q:Fa[a]+=fc[i];nf[a]+=1
    np.add.at(Ra,ek[:,0],mid);np.add.at(Ra,ek[:,1],mid);np.add.at(val,ek[:,0],1);np.add.at(val,ek[:,1],1)
    np.add.at(bs,ek[bd][:,0],mid[bd]);np.add.at(bs,ek[bd][:,1],mid[bd]);np.add.at(bn,ek[bd][:,0],1);np.add.at(bn,ek[bd][:,1],1)
    v=val[:,None].clip(1);NP=(Fa/nf[:,None].clip(1)+2*Ra/v+(v-3)*P)/v
    b=bn>0;NP[b]=.5*P[b]+.5*bs[b]/bn[b][:,None]
    out=np.vstack([NP,ep,fc]);NQ=[]
    for i,q in enumerate(Q):
        L=len(q)
        for j in range(L):
            a,c,d=q[j],q[(j+1)%L],q[j-1];NQ.append([a,n+E[(min(a,c),max(a,c))],n+len(E)+i,n+E[(min(a,d),max(a,d))]])
    return out,NQ
def tris(Q):
    o=[]
    for q in Q:
        for j in range(1,len(q)-1):o.append([q[0],q[j],q[j+1]])
    return np.array(o)
def normals(P,Tr):
    N=np.zeros_like(P);c=np.cross(P[Tr[:,1]]-P[Tr[:,0]],P[Tr[:,2]]-P[Tr[:,0]])
    for k in range(3):np.add.at(N,Tr[:,k],c)
    return N/(np.linalg.norm(N,axis=1)[:,None]+1e-12)
def smooth(P,Q,it,lock=None,k=.5):
    nb=[set() for _ in P]
    for q in Q:
        for a,b in zip(q,q[1:]+q[:1]):nb[a].add(b);nb[b].add(a)
    for _ in range(it):
        A=np.array([P[list(s)].mean(0) if s else P[i] for i,s in enumerate(nb)]);N=P+(A-P)*k
        if lock is not None:N[lock]=P[lock]
        P=N
    return P
C=VV;fcv=lambda i:C[F[i]].mean(0)
FC=np.array([C[q].mean(0) for q in F]);tight=G=='helper-tights';body=G=='body'
FW=np.array([W[q].mean(0) for q in F]);dom=np.array([BN[i] for i in FW.argmax(1)])
BI=BN.index
waist=1.035;print('waist',waist,'height',C[:13380,1].max())
isarm=np.array([d[:4] in('uarm','farm','twis','hand') for d in dom])
def armt(P,s):  # 0 shoulder .. 1 elbow .. 2 wrist
    a,e,w=BHm[BI('uarm'+s)],BHm[BI('farm'+s)],BHm[BI('hand'+s)]
    t=((P-a)@(e-a))/((e-a)@(e-a));u=((P-e)@(w-e))/((w-e)@(w-e));return np.where(t<1,t,1+np.clip(u,0,2))
side=np.where(FC[:,0]>0,'L','R');AT=np.where(side=='L',armt(FC,'L'),armt(FC,'R'))
knee=BHm[BI('shinL')][1];ank=BHm[BI('footL')][1]
parts=[]  # P,N,UV,Mat,W,Tri
def add(P,Tr,mat,w,uv=None,N=None,shade=None):
    w=w/np.maximum(w.sum(1),1e-9)[:,None]
    parts.append(dict(P=P,Tr=Tr,mat=np.full(len(P),mat) if np.isscalar(mat) else mat,W=w,uv=np.zeros((len(P),2)) if uv is None else uv,N=normals(P,Tr) if N is None else N))
def cloth(sel,subdiv,off,mat,uv,sm=0,fold=None,hem=True):
    u,Q=sub(sel);P0=C[u];X=np.hstack([P0,W[u]])
    kt=cKDTree(P0);par=np.arange(len(P0))
    for a,b in kt.query_pairs(2e-4):par[max(a,b)]=min(par[max(a,b)],min(a,b))
    Q=[[int(par[a]) for a in q] for q in Q];Q=[q for q in Q if len(set(q))==len(q)]
    cnt={(a,b) for q in Q for a,b in zip(q,q[1:]+q[:1])};nx={a:b for a,b in cnt if (b,a) not in cnt}
    for _ in range(30): # even out the hem line
        o=X.copy();pv={b:a for a,b in nx.items()}
        for a,b in nx.items():
            if a in pv:X[a]=.5*o[a]+.25*(o[b]+o[pv[a]])
    for _ in range(subdiv):X,Q=cc(X,Q)
    P,w=X[:,:3],X[:,3:];w=np.clip(w,0,1)
    Tr=tris(Q)
    if sm:P=smooth(P,Q,sm)
    N=normals(P,Tr);P=P+N*off(P)[:,None]
    P=smooth(P,Q,1)
    if fold is not None:N=normals(P,Tr);P=P+N*fold(P,N)[:,None]
    N=normals(P,Tr);
    if hem: # fold the edge inward so cloth looks thick
        cnt={}
        for q in Q:
            for a,b in zip(q,q[1:]+q[:1]):cnt[(a,b)]=1
        be=[(a,b) for a,b in cnt if (b,a) not in cnt];bv=sorted({a for e in be for a in e});m={a:len(P)+i for i,a in enumerate(bv)}
        P=np.vstack([P,P[bv]-N[bv]*.014]);w=np.vstack([w,w[bv]]);N=np.vstack([N,-N[bv]*.2+N[bv]]);Tr=np.vstack([Tr]+[[[b,a,m[a]],[b,m[a],m[b]]] for a,b in be])
        N=N/(np.linalg.norm(N,axis=1)[:,None]+1e-9)
    add(P,Tr,mat,w,uv(P,N),N)
def jerseyuv(P,N): # front half of the atlas is the chest, back half the back; sleeves get v<0
    u=.25+P[:,0]/1.0;v=(P[:,1]-.85)/.75
    return np.c_[np.where(N[:,2]<0,.75-P[:,0]/1.0,u),v]
rng=np.random.RandomState(4)
def noise(P,f,seed):
    r=np.random.RandomState(seed);o=0
    for i in range(5):d=r.randn(3);d/=np.linalg.norm(d);o=o+np.sin(P@d*f*(1+.35*i)+r.rand()*6.28)/(1+.4*i)
    return o/3
def jfold(P,N):
    arm=np.clip((np.abs(P[:,0])-.2)/.1,0,1);low=np.clip((1.3-P[:,1])/.25,0,1)
    d=np.sin(P[:,1]*62+noise(P,9,1)*3.2+np.abs(P[:,0])*14)*.0042*low+noise(P,24,2)*.0032
    # diagonal pulls from the armpits
    return d+np.sin((P[:,1]*30+np.abs(P[:,0])*55)+noise(P,8,5)*2)*.0035*(1-low)
def joff(P):
    a=np.clip((np.abs(P[:,0])-.24)/.2,0,1);low=np.clip((1.28-P[:,1])/.25,0,1);return .012+.02*a+.016*low
def ptoff(P):
    t=np.clip((P[:,1]-knee)/(waist-knee),0,1);cuff=np.clip((P[:,1]-(knee-.17))/.09,0,1);return (.012+.022*np.sin(np.pi*np.clip(t*1.1,0,1)))*cuff+.006+.016*np.exp(-((P[:,1]-(knee-.06))/.06)**2)
def pfold(P,N):
    k=np.exp(-((P[:,1]-knee)/.13)**2);cr=np.exp(-((P[:,1]-.9)/.09)**2)
    return np.sin(P[:,1]*85+noise(P,12,7)*3)*.004*k+np.sin(P[:,1]*48+np.abs(P[:,0])*50+noise(P,9,8)*2)*.0036*cr+noise(P,17,9)*.0035
cloth(tight&(FC[:,1]>waist-.05)&(~isarm|(AT<.80))&(FC[:,1]<1.535),2,joff,1,jerseyuv,6,jfold)
cloth(tight&(FC[:,1]<waist+.02)&(FC[:,1]>knee-.16)&~isarm,2,ptoff,2,lambda P,N:np.c_[np.arctan2(P[:,2]-.0,np.abs(P[:,0])-.11)/6.283+.5,P[:,1]],7,pfold)
cloth(tight&(FC[:,1]<knee-.1)&(FC[:,1]>ank-.03),1,lambda P:np.full(len(P),.004),3,lambda P,N:np.c_[P[:,0],P[:,1]],1,None,False)
# shoes
u,Q=sub(tight&(FC[:,1]<ank+.03)&~isarm);X=np.hstack([C[u],W[u]]);X,Q=cc(X,Q);P,w=X[:,:3],np.clip(X[:,3:],0,1);Tr=tris(Q);P=smooth(P,Q,3);N=normals(P,Tr);P=P+N*.013;low=P[:,1]<.028;P[low,1]=.004+.3*(P[low,1]-P[:,1].min());N=normals(P,Tr)
add(P,Tr,np.where(P[:,1]<.020,9,4),w,np.c_[P[:,2],P[:,1]],N)
# skin: head + neck, forearms; gloves: hands
mouth=C[:13380]
hd=body&((dom=='head')|(dom=='neck')|((FC[:,1]>1.46)&~isarm))
def bodypart(sel,mat,off=0,sm=0,lod=False):
    u,Q=sub(sel);P=C[u];Tr=tris(Q);
    if sm:P=smooth(P,Q,sm)
    N=normals(P,Tr);P=P+N*off;add(P,Tr,mat(P) if callable(mat) else mat,W[u],P[:,:2].copy(),normals(P,Tr))
bodypart(hd,0);bodypart(body&isarm&(AT>.62)&(AT<1.93),0)
HANDS=len(parts);bodypart(body&isarm&(AT>=1.80)&(FC[:,0]>0),5,.0035,1);bodypart(body&isarm&(AT>=1.80)&(FC[:,0]<0),5,.0035,1)
bodypart((G=='helper-l-eye')|(G=='helper-r-eye'),8)
hv=C[np.unique(np.concatenate([F[i] for i in np.where(hd&(FC[:,1]>1.62))[0]]))];HC=np.array([0,1.735,.0]);
sk_=hv[(hv[:,1]>1.70)];print('skull',sk_.min(0),sk_.max(0))
# ---- headwear: shell around the skull
def shell(kind):
    c=np.array([0,1.722,(sk_[:,2].min()+sk_[:,2].max())/2]);r=np.array([sk_[:,0].max()+.016,sk_[:,1].max()-c[1]+.018,(sk_[:,2].max()-sk_[:,2].min())/2+.014])
    if kind=='cap':r-=[.006,.004,.004]
    na,ne=64,20;P=[];M=[]
    for j in range(ne+1):
        for i in range(na):
            a=i/na*2*np.pi;fr=np.cos(a);sd=abs(np.sin(a))   # a=0 is the face
            if kind=='helmet':
                y0=.028;  # brow
                ear=np.exp(-((abs((a+np.pi)%(2*np.pi)-np.pi)-1.62)/.40)**4)
                back=np.clip(-fr,0,1);bot=y0-.125*ear-.075*back*(1-ear)
            else:bot=.030-.040*np.clip(-fr,0,1)
            e0=np.arcsin(np.clip(bot/r[1],-1,1));e=e0+(np.pi/2-e0)*(j/ne)**.9
            k=np.cos(e) if e>0 else 1-.10*(e/1.0)**2
            P.append(c+r*[k*np.sin(a),np.sin(e),k*np.cos(a)])
    Tr=[]
    for j in range(ne):
        for i in range(na):a=j*na+i;b=j*na+(i+1)%na;Tr+=[[a,b,b+na],[a,b+na,a+na]]
    P=np.array(P);Tr=np.array(Tr);N=normals(P,Tr);n=len(P);rim=np.arange(na)
    # rolled rim and inside
    P2=P[rim]-N[rim]*.012;P=np.vstack([P,P2]);N=np.vstack([N,N[rim]]);Tr=np.vstack([Tr]+[[[b,a,n+a],[b,n+a,n+b]] for a,b in zip(rim,np.roll(rim,-1))])
    # bill
    L=.082 if kind=='cap' else .066;nb,nd=24,6;base=len(P);B=[];
    for top in(0,1):
        for d in range(nd+1):
            for i in range(nb+1):
                a=(i/nb*2-1)*1.02;t=d/nd;p=c+r*[np.sin(a)*1.0,0,np.cos(a)];out=L*(1-abs(a/1.02)**2.6)**.7*t
                y=(.034 if kind=='helmet' else .036)-.016*np.sin(abs(a))**2-out*.22-(.012*(a/1.0)**2)*t
                B.append([p[0]*(1-.02*t),c[1]+y-(0 if top else .005),p[2]+out])
    B=np.array(B);TB=[];s=(nd+1)*(nb+1)
    for top in(0,1):
        for d in range(nd):
            for i in range(nb):
                a=top*s+d*(nb+1)+i;q=[[a,a+nb+1,a+nb+2],[a,a+nb+2,a+1]];TB+=q if top else [x[::-1] for x in q]
    for i in range(nb):a=nd*(nb+1)+i;TB+=[[a,a+1,a+1+s],[a,a+1+s,a+s]]
    TB=np.array(TB);NB=normals(B,TB);P=np.vstack([P,B]);N=np.vstack([N,NB]);Tr=np.vstack([Tr,TB+base])
    w=np.zeros((len(P),len(BN)));w[:,BI('head')]=1
    uv=np.c_[np.arctan2(P[:,0]-c[0],P[:,2]-c[2])/6.283+.5,(P[:,1]-c[1])/r[1]]
    mat=np.full(len(P),6 if kind=='helmet' else 7);mat[base:]=6 if kind=='helmet' else 7;uv[base:,1]=-9
    return dict(P=P,Tr=Tr,mat=mat,W=w,uv=uv,N=N)
def mitt(): # pitcher's glove on the left hand: a leather shell round the curled fingers
    g=GR['L'];c=g['grip']+g['fwd']*.045+g['palm']*.012;P=[];n,m=28,16
    for j in range(m+1):
        for i in range(n):
            a=i/n*2*np.pi;e=j/m*np.pi;x,y,z=np.sin(e)*np.cos(a),np.cos(e),np.sin(e)*np.sin(a);flat=.05 if z<0 else .05-.045*np.exp(-(x*x+y*y)*3)
            bump=1+.05*np.cos(np.arctan2(x,y)*9)*(y>0)
            P.append(c+g['axis']*x*.125*bump+g['fwd']*y*.15*bump+g['palm']*z*flat*1.3)
    Tr=[]
    for j in range(m):
        for i in range(n):a=j*n+i;b=j*n+(i+1)%n;Tr+=[[a,b,b+n],[a,b+n,a+n]]
    P=np.array(P);Tr=np.array(Tr);N=normals(P,Tr)
    if ((P-c)*N).sum()<0:Tr=Tr[:,::-1];N=-N
    w=np.zeros((len(P),len(BN)));w[:,BI('handL')]=1
    return dict(P=P,Tr=Tr,mat=np.full(len(P),10),W=w,uv=P[:,:2].copy(),N=N)
def merge(ps):
    o={k:np.concatenate([p[k] for p in ps]) for k in('P','N','uv','mat','W')};b=0;t=[]
    for p in ps:t.append(p['Tr']+b);b+=len(p['P'])
    o['Tr']=np.concatenate(t);return o
hands=parts[HANDS:HANDS+2]
bare=[dict(h,mat=np.zeros(len(h['P']))) for h in hands]
batter=merge(parts+[shell('helmet')])
pitcher=merge(parts[:HANDS]+[mitt(),bare[1]]+parts[HANDS+2:]+[shell('cap')])
COL={0:(196,146,112),1:(245,243,238),2:(238,238,240),3:(92,6,140),4:(30,26,38),5:(240,190,60),6:(92,6,140),7:(92,6,140),8:(250,250,250),9:(240,240,240),10:(130,70,30)}
def cols(m):return np.array([COL[int(x)] for x in m['mat'][m['Tr'][:,0]]])
if __name__=='__main__':
    from view import raster;from PIL import Image
    print('batter',len(batter['P']),len(batter['Tr']),'pitcher',len(pitcher['P']),len(pitcher['Tr']));ims=[]
    for m,e,a,f in[(batter,(1.6,1.6,4.2),(0,.93,0),27),(batter,(-2.5,1.5,-3.6),(0,.93,0),27),(batter,(.5,1.8,1.1),(0,1.68,0),24),(batter,(1.4,1.2,.6),(.62,1.1,.05),20),(pitcher,(-2,1.5,4),(0,.93,0),27),(pitcher,(.8,1.8,.9),(0,1.68,0),24)]:
        ims.append(raster(m['P'],m['Tr'],cols(m),e,a,fov=f,W=340,H=600))
    im=Image.new('RGB',(340*6,600));[im.paste(x,(340*i,0)) for i,x in enumerate(ims)];im.save('outfit.png')
