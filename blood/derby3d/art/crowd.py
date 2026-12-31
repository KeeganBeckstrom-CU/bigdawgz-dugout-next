import sys
sys.argv=sys.argv
from mh import *;import mh
from rast import *;import json
from scipy.spatial.transform import Rotation as R
MD='assets/makehuman-data/'
sk=json.load(open(D+'rigs/default.mhskel'));wt=json.load(open(D+'rigs/default_weights.mhw'))['weights'];SB=sk['bones'];SN=list(SB)
B0,T,F,FT,G=base()
WM=np.zeros((len(B0),len(SN)))
for b,l in wt.items():
    for i,w in l:WM[i,SN.index(b)]+=w
WM/=np.maximum(WM.sum(1),1e-9)[:,None]
def nrm(v):return v/(np.linalg.norm(v)+1e-12)
HR=['short01','short02','short03','short04','afro01','bob01','ponytail01','long01','braid01','bob02']
P_=[ # sex, skin, clothes, hair, seed, hat
('male','lightskinned_male_diffuse2','male_casualsuit04','short02',1),('female','lightskinned_female_diffuse','female_casualsuit01','ponytail01',0),('male','darkskinned_male_diffuse','male_casualsuit06','short01',1),('male','lightskinned_male_diffuse','male_casualsuit02','short04',0),
('female','darkskinned_female_diffuse','female_casualsuit02','afro01',0),('male','lightskinned_male_diffuse3','male_casualsuit04','short03',0),('female','lightskinned_female_diffuse2','female_casualsuit01','long01',1),('male','darkskinned_male_diffuse','male_casualsuit04','short02',1),
('male','lightskinned_male_diffuse2','male_casualsuit05','short01',0),('female','lightskinned_female_diffuse3','female_casualsuit01','bob01',0),('male','lightskinned_male_diffuse','male_casualsuit06','short02',1),('female','darkskinned_female_diffuse','female_casualsuit01','braid01',0),
('male','lightskinned_male_diffuse3','male_casualsuit01','short04',0),('male','darkskinned_male_diffuse','male_casualsuit02','afro01',0),('female','lightskinned_female_diffuse','female_casualsuit02','bob02',0),('male','lightskinned_male_diffuse','male_casualsuit04','short01',1)]
def rig(V,up,sit,seed):
    r=np.random.RandomState(seed);jp=lambda n:V[sk['joints'][n]].mean(0);M={}
    def loc(b):
        h=jp(SB[b]['head']);a=np.eye(3)
        s=b[-1];sx=1 if s=='L' else -1
        def z(d):return R.from_euler('z',d*sx,degrees=True).as_matrix()
        def x(d):return R.from_euler('x',d,degrees=True).as_matrix()
        if up:
            if b.startswith('clavicle'):a=z(16)
            if b.startswith('upperarm01'):a=z(92+r.uniform(-14,14))@x(r.uniform(-15,10))
            if b.startswith('lowerarm01'):a=z(r.uniform(5,38))@x(-r.uniform(0,30))
            if b=='head':a=x(-10+r.uniform(-6,6))@R.from_euler('y',r.uniform(-20,20),degrees=True).as_matrix()
        else:
            if b.startswith('upperarm01'):a=z(-44)@x(-16+r.uniform(-8,8))
            if b.startswith('lowerarm01'):a=x(-58+r.uniform(-14,14))@R.from_euler('y',-62*sx,degrees=True).as_matrix()
            if b=='head':a=R.from_euler('yx',[r.uniform(-24,24),r.uniform(-6,8)],degrees=True).as_matrix()
            if b.startswith('upperleg01') and sit:a=x(-84)@R.from_euler('y',10*sx,degrees=True).as_matrix()
            if b.startswith('lowerleg01') and sit:a=x(84)
        m=np.eye(4);m[:3,:3]=a;m[:3,3]=h-a@h;return m
    def glob(b):
        if b not in M:p=SB[b]['parent'];M[b]=(glob(p) if p else np.eye(4))@loc(b)
        return M[b]
    return np.array([glob(b) for b in SN])
def person(k,up):
    sex,skin,cl,hair,cap=P_[k];V=B0.copy();r=np.random.RandomState(k+3)
    race='african' if 'dark' in skin else ('asian' if k in(3,9) else 'caucasian');target(V,race+'-'+sex+'-young',1)
    target(V,'universal-%s-young-averagemuscle-%sweight'%(sex,['average','average','max','average'][k%4]),1)
    M=rig(V,up,not up,k*7+up);
    def sk_(P,w):o=np.einsum('vb,bij,vj->vi',w,M[:,:3,:3],P)+w@M[:,:3,3];return o
    ms=[]
    def fitp(rel):
        z=np.load(MD+rel+'.npz');sc=np.ones(3);R_=[];dele=[];st=0
        for l in open(MD+rel+'.mhclo'):
            t=l.split()
            if not t or t[0][0]=='#':continue
            if t[0] in('x_scale','y_scale','z_scale'):a='xyz'.index(t[0][0]);sc[a]=abs(V[int(t[1]),a]-V[int(t[2]),a])/float(t[3])
            elif t[0]=='verts':st=1
            elif t[0]=='delete_verts':st=2
            elif st==1 and t[0].isdigit():R_.append(list(map(float,t[:9])) if len(t)>=9 else [float(t[0])]*3+[1,0,0,0,0,0])
            elif st==2:
                i=0
                while i<len(t):
                    if i+2<len(t) and t[i+1]=='-':dele+=range(int(t[i]),int(t[i+2])+1);i+=3
                    elif t[i].isdigit():dele.append(int(t[i]));i+=1
                    else:break
        R_=np.array(R_);ix=R_[:,:3].astype(int);w=R_[:,3:6];P=(V[ix]*w[:,:,None]).sum(1)+R_[:,6:9]*sc;WW=(WM[ix]*np.clip(w,0,None)[:,:,None]).sum(1);WW/=WW.sum(1)[:,None]+1e-9
        return sk_(P,WW),z['fvert'].astype(int),z['fuvs'].astype(int),z['texco'],set(dele)
    def add(P,fv,fu,uv,t,**kw):
        N=np.zeros_like(P)
        for a,b,c in((0,1,2),(0,2,3)):
            f=np.cross(P[fv[:,b]]-P[fv[:,a]],P[fv[:,c]]-P[fv[:,a]])
            for q in(a,b,c):np.add.at(N,fv[:,q],f)
        N/=np.linalg.norm(N,axis=1)[:,None]+1e-12;u,inv=np.unique(np.c_[fv.reshape(-1),fu.reshape(-1)],axis=0,return_inverse=True);q=inv.reshape(-1,4)
        ms.append(dict(P=P[u[:,0]]*.1,N=N[u[:,0]],uv=uv[u[:,1]],Tr=np.vstack([q[:,[0,1,2]],q[:,[0,2,3]]]),tex=t,**kw))
    def tx(p,s=512):return tex(MD+p,s)
    P,fv,fu,uv,de=fitp('clothes/%s/%s'%(cl,cl));t=tx('clothes/%s/%s_diffuse.png'%(cl,cl))
    if cl=='male_casualsuit06':t=t.copy();t[:210,:,:3]=.84  # plain shirt
    if cl=='male_casualsuit04' or 'female_casualsuit0' in cl or cl=='male_casualsuit02':
        t=t.copy();yy,xx=np.mgrid[0:512,0:512];pz=(yy<205)|((xx>330)&(yy<330)&(t[...,2]>t[...,0]+.04));edge=np.zeros(t.shape[:2],bool);edge[8:20]=0;t[pz,:3]=.72
    import os
    n=MD+'clothes/%s/%s_normal.png'%(cl,cl);add(P,fv,fu,uv,t,nm=tex(n,1024) if os.path.exists(n) else None)
    sel=[i for i in range(len(F)) if G[i]=='body' and not(set(F[i])<=de)];fq=np.array([F[i] if len(F[i])==4 else F[i]+[F[i][0]] for i in sel]);uq=np.array([FT[i] if len(FT[i])==4 else FT[i]+[FT[i][0]] for i in sel]);bp=sk_(V,WM);add(bp,fq,uq,T,tx('skins/textures/young_'+skin+'.png',1024))
    P,fv,fu,uv,_=fitp('eyes/low-poly/low-poly');add(P,fv,fu,uv,tx('eyes/materials/brown_eye.png',256))
    P,fv,fu,uv,_=fitp('hair/%s/%s'%(hair,hair));add(P,fv,fu,uv,tx('hair/%s/%s_diffuse.png'%(hair,{'afro01':'afro'}.get(hair,hair)),1024),cut=.35)
    if cap: # a cap: half a ball with a bill, fixed to the head
        h=P;c=(h.max(0)+h.min(0))/2;c[1]=h[:,1].max()-1.02;rx=np.ptp(h[:,0])/2+.06;rz=1.12;Q=[];n=24
        for j in range(9):
            for i in range(n):a=i/n*6.2832;e=j/8*1.5708;Q.append(c+[rx*np.cos(e)*np.sin(a),1.12*np.sin(e),rz*np.cos(e)*np.cos(a)])
        q=[[j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i] for j in range(8) for i in range(n)];b0=len(Q)
        for d in(0,1):
            for i in range(9):a=(i/8*2-1)*1.0;Q.append(c+[rx*np.sin(a),.02-.22*d-.06*abs(a),rz*np.cos(a)+d*.75*(1-abs(a)**3*.8)])
        q+=[[b0+i,b0+i+1,b0+10+i,b0+9+i] for i in range(8)];q=np.array(q);Q=np.array(Q);add(Q,q,q,np.zeros((len(Q),2)),np.array([[[.60,.60,.60,1]]],np.float32));ms[-1]['cap']=1
    return ms,bp
CW,CH=112,196
def cell(a):
    k,up=a;ms,bp=person(k,up);hip=bp[:,1].min()
    foot=min(m['P'][:,1].min() for m in ms);top=max(m['P'][:,1].max() for m in ms)
    # seen from in front and a little below, like from the field
    H_=2.30;lo=foot if up else top-1.45;cy=lo+H_/2 if up else top-1.45+.72;hh=H_ if up else 1.52
    im,idm=render(ms,(0,cy-.35,14.),(0,cy,0),np.degrees(2*np.arctan(hh/2/14.)),CW*3,CH*3 if up else int(CH*3),L=((.5,.8,.5),(-.6,.7,.4)),amb=.36)
    # what may be recoloured: grey cloth and caps
    n=1;m=np.zeros(idm.shape)
    rgb=im[...,:3];gray=(np.ptp(rgb,axis=2)<.03);cl=P_[k][2]
    if cl!='male_casualsuit05' and cl!='male_casualsuit01':m[(idm==1)&gray&(rgb.mean(2)>.12)]=1
    if P_[k][4]:m[idm==len(ms)]=.5
    return k,up,im,m
if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor as PE
    A=Image.new('RGBA',(CW*16,CH*2),(0,0,0,0));Mk=Image.new('L',(CW*16,CH*2),0)
    with PE(4) as ex:
        for k,up,im,m in ex.map(cell,[(k,u) for k in range(16) for u in(0,1)]):
            i=im.copy();i[...,:3]*=i[...,3:];i=np.asarray(Image.fromarray((i*255).astype(np.uint8),'RGBA').resize((CW,CH),Image.BOX)).astype(float);a=i[...,3:]/255;i[...,:3]=np.where(a>0,i[...,:3]/np.maximum(a,.01),0)
            A.paste(Image.fromarray(np.clip(i,0,255).astype(np.uint8),'RGBA'),(k*CW,up*CH));Mk.paste(Image.fromarray((m*255).astype(np.uint8)).resize((CW,CH),Image.BOX),(k*CW,up*CH))
    # picture on top, recolour mask below, in one file
    O_=Image.new('RGBA',(CW*16,CH*4),(0,0,0,255));O_.paste(A,(0,0));O_.paste(Image.merge('RGBA',[Mk,Mk,Mk,Image.new('L',Mk.size,255)]),(0,CH*2));O_.save('out/fans.png');O_.save('out/fans.webp',quality=86)
    p=Image.new('RGB',(CW*16,CH*2),(40,44,60));p.paste(A,(0,0),A);p.save('crowd.png')
