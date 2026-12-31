from mh import *;from scipy.spatial.transform import Rotation as R
V,T,F,FT,G=base()
target(V,'caucasian-male-young',.5);target(V,'african-male-young',.5)
target(V,'universal-male-young-maxmuscle-averageweight',.55);target(V,'universal-male-young-averagemuscle-averageweight',.45)
import os
RV=json.loads(os.environ.get('RIVAL','null'))   # one of the rivals: their own head on the same uniform (see rivals.py)
if RV:
    Z=np.load('assets/makehuman-data/targets.npz')
    def face(V,n,w):
        i=Z['targets/%s.index'%n];v=Z['targets/%s.vector'%n].astype(float);V[i]+=w*v*.001
    b_=json.load(open(D+'rigs/default.mhskel'));w_=json.load(open(D+'rigs/default_weights.mhw'))['weights'];hw=np.zeros(len(V));tot=np.zeros(len(V))
    def under(b):
        while b:
            if b=='head':return 1
            if b[:4]=='neck':return {'1':.0,'2':.35,'3':.75}[b[5]]
            b=b_['bones'][b]['parent']
        return 0
    for b,l in w_.items():
        k=under(b)
        for i,w in l:hw[i]+=k*w;tot[i]+=w
    hw/=np.maximum(tot,1e-9)
    if RV['fat']:target(V,'universal-male-young-averagemuscle-%sweight'%('max' if RV['fat']>0 else 'min'),abs(RV['fat']));target(V,'universal-male-young-averagemuscle-averageweight',-abs(RV['fat']))
    H=base()[0];sx=RV['sex'];a=RV['age']
    for r_,w in RV['race']:target(H,r_+'-'+sx+'-young',w*(1-a));target(H,r_+'-'+sx+'-child',w*a)
    f_=max(-1,min(1,RV['fat']*1.2));m_='averagemuscle-'
    for ag,k in(('young',1-a),('child',a)):
        target(H,'universal-%s-%s-averagemuscle-averageweight'%(sx,ag),k*(1-abs(f_)))
        if f_:target(H,'universal-%s-%s-averagemuscle-%sweight'%(sx,ag,'max' if f_>0 else 'min'),k*abs(f_))
    for n,w in RV['face']:
        if n[:2]=='*/':
            for s_ in'lr':face(H,n[2:].replace('$',s_),w)
        else:face(H,n,w)
    nk=lambda V:V[b_['joints'][b_['bones']['head']['head']]].mean(0)
    n0,n1=nk(V),nk(H);t0=V[:13380,1].max()-n0[1];t1=H[:13380,1].max()-n1[1];H=(H-n1)*(t0/t1)+n0
    V=V*(1-hw[:,None])+H*hw[:,None]
sk=json.load(open(D+'rigs/default.mhskel'));wt=json.load(open(D+'rigs/default_weights.mhw'))['weights'];SB=sk['bones']
jp=lambda n:V[sk['joints'][n]].mean(0)
head={b:jp(SB[b]['head']) for b in SB};tail={b:jp(SB[b]['tail']) for b in SB}
def nrm(v):return v/(np.linalg.norm(v)+1e-12)
# ---- curl the fingers into a grip, using the full rig, before the skeleton is simplified
VW=np.zeros((len(V),len(SB)));SN=list(SB)
for b,l in wt.items():
    for i,w in l:VW[i,SN.index(b)]+=w
VW/=np.maximum(VW.sum(1),1e-9)[:,None]
def chain(b):
    o=[b]
    while SB[b]['parent']:b=SB[b]['parent'];o.append(b)
    return o[::-1]
GR={}
def curl(side,ang,thumb):
    s=side;k=[head['finger%d-1.%s'%(i,s)] for i in(2,3,4,5)];wr=head['wrist.'+s]
    fwd=nrm(np.mean(k,0)-wr);acr=nrm(k[0]-k[3]);acr=nrm(acr-fwd*(acr@fwd));pn=np.cross(acr,fwd)   # palm normal, either way
    th=head['finger1-3.'+s]-wr
    if pn@nrm(th-fwd*(th@fwd)-acr*(th@acr))<0:pn=-pn
    M={}
    def rot(ax,a,c):m=np.eye(4);r=R.from_rotvec(ax*a).as_matrix();m[:3,:3]=r;m[:3,3]=c-r@c;return m
    for i in range(1,6):
        acc=np.eye(4)
        for j in(1,2,3):
            b='finger%d-%d.%s'%(i,j,s);d=nrm(tail[b]-head[b])
            if i==1: ax=nrm(np.cross(d,nrm(pn*1.0-acr*.25)));a=np.radians(thumb[j-1])
            else: ax=nrm(np.cross(d,pn));a=np.radians(ang[j-1])
            acc=acc@rot(ax,a,head[b]);M[b]=acc.copy()
    idx=np.where(sum(VW[:,SN.index(b)] for b in M)>0)[0]
    P=np.c_[V[idx],np.ones(len(idx))];out=np.zeros((len(idx),3));rest=1-sum(VW[idx,SN.index(b)] for b in M)
    out+=rest[:,None]*V[idx]
    for b,m in M.items():out+=VW[idx,SN.index(b)][:,None]*(P@m.T)[:,:3]
    V[idx]=out
    mids=[(M['finger%d-2.%s'%(i,s)]@np.r_[tail['finger%d-2.%s'%(i,s)],1])[:3] for i in(2,3,4,5)]
    kn=np.mean(k,0);c=(np.mean(mids,0)+kn)/2
    GR[s]=dict(axis=acr,fwd=fwd,palm=pn,grip=c)
curl('L',(62,88,50),(20,30,30));curl('R',(62,88,50),(20,30,30))
# ---- simplified skeleton
BN=['hips','spine1','spine2','chest','neck','head','clavL','uarmL','farmL','twistL','handL','clavR','uarmR','farmR','twistR','handR','thighL','shinL','footL','toeL','thighR','shinR','footR','toeR']
PAR=[-1,0,1,2,3,4,3,6,7,8,8,3,11,12,13,13,0,16,17,18,0,20,21,22]
def sided(s):
    return {'clav'+s:['clavicle.'+s,'shoulder01.'+s],'uarm'+s:['upperarm01.'+s,'upperarm02.'+s],'farm'+s:['lowerarm01.'+s],'twist'+s:['lowerarm02.'+s],'hand'+s:['wrist.'+s],'thigh'+s:['upperleg01.'+s,'upperleg02.'+s],'shin'+s:['lowerleg01.'+s,'lowerleg02.'+s],'foot'+s:['foot.'+s]}
MP={'hips':['root','spine05','pelvis.L','pelvis.R'],'spine1':['spine04'],'spine2':['spine03'],'chest':['spine02','spine01'],'neck':['neck01','neck02','neck03'],'head':['head']};MP.update(sided('L'));MP.update(sided('R'))
O2N={o:n for n,l in MP.items() for o in l}
def owner(b):
    if b.startswith('toe'):return 'toe'+b[-1]
    while b not in O2N:b=SB[b]['parent']
    return O2N[b]
W=np.zeros((len(V),len(BN)))
for i,b in enumerate(SN):W[:,BN.index(owner(b))]+=VW[:,i]
BH=np.zeros((len(BN),3))
for i,n in enumerate(BN):
    if n.startswith('toe'):BH[i]=np.mean([head[b] for b in SN if b.startswith('toe') and b.endswith('-1.'+n[-1])],0)
    elif n=='hips':BH[i]=(head['upperleg01.L']+head['upperleg01.R'])/2+[0,.3,0]
    else:BH[i]=head[MP[n][0]]
S=.1*1.02;Y0=V[:13380,1].min()   # decimetres -> metres
VV=(V-[0,Y0,0])*S;BHm=(BH-[0,Y0,0])*S
for s in GR:GR[s]['grip']=(GR[s]['grip']-[0,Y0,0])*S
if __name__=='__main__':
    print({n:BHm[i].round(3).tolist() for i,n in enumerate(BN)});print(VV[:13380].max(0));print((W.sum(1)<.5).sum(),GR)
    for b in ['spine05','spine04','spine03','spine02','spine01','neck01','clavicle.L','shoulder01.L','lowerarm02.L','wrist.L','upperleg01.L']:print(b,SB[b]['parent'])
