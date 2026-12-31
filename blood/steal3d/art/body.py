"""The players' bodies, read back from the derby's packed file, so poses can be made without the original downloads."""
import gzip,struct,os,numpy as np
from scipy.spatial.transform import Rotation as R
HERE=os.path.dirname(os.path.abspath(__file__));SITE=os.path.join(HERE,'../../../test/assets/arcade/')
raw=gzip.decompress(open(SITE+'derby3d/players.bin','rb').read());H=struct.unpack('<16I',raw[:64]);NV,NI=H[1],H[2];F,K,CT,REL,NW=H[8],H[9],H[10],H[11],H[12]
BN=['hips','spine1','spine2','chest','neck','head','clavL','uarmL','farmL','twistL','handL','clavR','uarmR','farmR','twistR','handR','thighL','shinL','footL','toeL','thighR','shinR','footR','toeR']
PAR=[-1,0,1,2,3,4,3,6,7,8,8,3,11,12,13,13,0,16,17,18,0,20,21,22];BI=BN.index
p=64
def take(t,n):
    global p
    a=np.frombuffer(raw,t,n,p);p+=a.nbytes;return a
BHm=take('<f4',72).reshape(24,3).astype(float);GRIP=take('<f4',3).astype(float)
take('<f4',3*F*6);PP=take('<f4',K*3).reshape(K,3).astype(float);take('<i2',3*F*100);PQ=take('<i2',K*96).reshape(K,24,4)/32000.
take('<f4',NW*6);take('<i2',NW*100)
v=take(np.dtype([('p','<i2',4),('n','i1',4),('uv','<i2',2),('b','u1',4),('w','u1',4)]),NV);T=take('<u2',NI).reshape(-1,3).astype(int)
VP=v['p'][:,:3]/8000.;VM=v['p'][:,3];VB=v['b'].astype(int);VW=v['w']/255.;TB=T[H[3]//3:(H[3]+H[4])//3];TP=T[H[5]//3:(H[5]+H[6])//3]
def fk(M,root):
    P=[np.asarray(root,float)]
    for i in range(1,24):P.append(P[PAR[i]]+M[PAR[i]]@(BHm[i]-BHm[PAR[i]]))
    return np.array(P)
def skin(q,root):
    M=R.from_quat(q).as_matrix();P=fk(M,root);o=np.zeros_like(VP)
    for k in range(4):b=VB[:,k];o+=VW[:,k,None]*(np.einsum('nij,nj->ni',M[b],VP-BHm[b])+P[b])
    return o
COL={0:(214,170,140),1:(230,230,225),2:(200,200,205),4:(40,40,60),5:(230,180,40),6:(110,20,160),7:(110,20,160),13:(30,30,30),12:(30,30,30),10:(140,80,40),8:(240,240,240),11:(40,20,10)}
def shot(q,root,who='pitcher',eye=(4,1.5,0),at=(0,.9,0),w=260,h=360,tall=2.3,extra=None):
    """A quick flat picture of one pose, for checking."""
    X=skin(q,root);Tr=TP if who=='pitcher' else TB;eye=np.array(eye,float);at=np.array(at,float);f=at-eye;f/=np.linalg.norm(f);r=np.cross(f,[0,1,0]);r/=np.linalg.norm(r);u=np.cross(r,f)
    s=h/tall;S=np.stack([(X-at)@r*s+w/2,h/2-(X-at)@u*s,(X-at)@f],1)
    A=S[Tr];n=np.cross(X[Tr[:,1]]-X[Tr[:,0]],X[Tr[:,2]]-X[Tr[:,0]]);n/=np.linalg.norm(n,axis=1)[:,None]+1e-9;l=np.abs(n@np.array([.35,.7,.3])/.84)*.55+.45
    c=np.array([COL.get(int(m),(150,150,150)) for m in VM[Tr[:,0]]])*l[:,None];Z=np.full((h,w),9.);I=np.full((h,w,3),70.)
    for g in np.linspace(0,1,5):   # dense samples across each small triangle
        for k in np.linspace(0,1-g,max(1,int(5*(1-g))+1)):
            P=A[:,0]*(1-g-k)+A[:,1]*g+A[:,2]*k;x=P[:,0].astype(int);y=P[:,1].astype(int);o=(x>=0)&(x<w)&(y>=0)&(y<h);x,y,z,cc=x[o],y[o],P[o,2],c[o];j=np.argsort(-z);x,y,z,cc=x[j],y[j],z[j],cc[j];b=z<Z[y,x];Z[y[b],x[b]]=z[b];I[y[b],x[b]]=cc[b]
    return I.clip(0,255).astype(np.uint8)
def sheet(ims,cols,path):
    from PIL import Image
    h,w=ims[0].shape[:2];S=Image.new('RGB',(w*cols,h*((len(ims)+cols-1)//cols)))
    for i,m in enumerate(ims):S.paste(Image.fromarray(m),(w*(i%cols),h*(i//cols)))
    S.save(path)
