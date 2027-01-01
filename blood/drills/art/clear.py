"""Arms go around the legs, never through them. Given a posed move, swings each elbow (and opens the knee a little) to the nearest
way that's clear, and moves the hand itself only when nothing else will do."""
import numpy as np
from scipy.spatial.transform import Rotation as R
from scipy.ndimage import gaussian_filter1d as gf,maximum_filter1d as mf
import mo
BH,BI,FPS=mo.BH,mo.BI,mo.FPS
RA=dict(uarm=.042,farm=.034);RL=dict(thigh=.068,shin=.052);U=np.linspace(0,1,9)
n1=lambda v:v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
def near(a,b,c,d):
    """closest distance of two bones (...,3), by the exact segment formula. Also how far along the first one, and the way out"""
    u=b-a;v=d-c;w=a-c;A=(u*u).sum(-1);B=(u*v).sum(-1);C=(v*v).sum(-1);D=(u*w).sum(-1);E=(v*w).sum(-1);den=np.maximum(A*C-B*B,1e-9)
    s=np.clip((B*E-C*D)/den,0,1);t=np.clip((B*s+E)/np.maximum(C,1e-9),0,1);s=np.clip((B*t-D)/np.maximum(A,1e-9),0,1);x=w+u*s[...,None]-v*t[...,None];return np.linalg.norm(x,axis=-1),s,x
def circ(S,W,E,ang):
    """the joint swung round the line from S to W. ang (k,) radians -> (n,k,3)"""
    ax=n1(W-S);r=E-S;p=ax*(r*ax).sum(-1,keepdims=True);q=r-p;z=np.cross(ax,q);return S[:,None]+p[:,None]+q[:,None]*np.cos(ang)[None,:,None]+z[:,None]*np.sin(ang)[None,:,None]
def clear(a,gear=False,push=.11):
    if a.bat is not None:return a
    P,M=a.fk();n=a.n;st=4;ix=np.arange(0,n,st);ix=np.append(ix,n-1) if ix[-1]!=n-1 else ix;G=lambda b:P[:,BI(b)];g=.02 if gear else 0.
    def bad(P_):
        m=np.zeros(n)
        for s in 'LR':
            for q in 'LR':
                for x,x2 in(('uarm','farm'),('farm','hand')):
                    for y,y2 in(('thigh','shin'),('shin','foot')):
                        d,_,_=near(P_[:,BI(x+s)],P_[:,BI(x2+s)],P_[:,BI(y+q)],P_[:,BI(y2+q)]);m=np.maximum(m,(RA[x]+RL[y]+g)-d)
        return m
    if bad(P).max()<.022:return a
    M=M.copy();root=a.root;ph=np.radians(np.arange(-150,151,12.));ps0=np.radians([0,8,16,24,32]);chg=False
    newP={}
    for s in 'LR':
        sg=1 if s=='L' else -1;o='R' if s=='L' else 'L'
        S,E,W=G('uarm'+s)[ix],G('farm'+s)[ix],G('hand'+s)[ix];H,Kn,F=G('thigh'+s)[ix],G('shin'+s)[ix],G('foot'+s)[ix];oK=G('shin'+o)[ix] if s=='L' else newP.get('kL',G('shinL'))[ix];oH,oF=G('thigh'+o)[ix],G('foot'+o)[ix]
        Es=circ(S,W,E,ph)
        # which way round opens this knee away from the other leg
        t=circ(H,F,Kn,np.radians([6.,-6.]));lat=M[ix,0][:,:,0]*sg;w=((t[:,0]-t[:,1])*lat).sum(1);dr=np.where(np.median(w)>=0,1,-1);Ks=circ(H,F,Kn,ps0*dr)
        m=len(ix);c=np.zeros((m,len(ph),len(ps0)))
        for x,a0,b0 in(('uarm',S[:,None,None],Es[:,:,None]),('farm',Es[:,:,None],(W-(W-E)*.06)[:,None,None])):
            for y,c0,d0 in(('thigh',H[:,None,None],Ks[:,None]),('shin',Ks[:,None],F[:,None,None])):
                d,_,_=near(*np.broadcast_arrays(a0,b0,c0,d0));c+=np.maximum(0,RA[x]+RL[y]+g-d)**2*9e3
            for y,c0,d0 in(('thigh',oH,oK),('shin',oK,oF)):
                d,_,_=near(*np.broadcast_arrays(a0,b0,c0[:,None,None],d0[:,None,None]));c+=np.maximum(0,RA[x]+RL[y]+g-d)**2*9e3
        # elbows stay out of the body, and don't swing up over the shoulder
        h0,ch=P[ix,0],P[ix,3];d,_,_=near(Es,Es+1e-5,*np.broadcast_arrays(h0[:,None],ch[:,None],Es)[:2]);c+=(np.maximum(0,.15-d)**2*6e3)[:,:,None]
        C=M[ix,3];el=np.einsum('nji,nkj->nki',C,Es-S[:,None]);c+=(np.maximum(0,el[:,:,1]-.03)**2*3e2+np.maximum(0,-sg*el[:,:,0]-.06)**2*9e2)[:,:,None]
        c+=(.55*(ph/1.5)**2)[None,:,None]+(.8*(ps0/.5)**2)[None,None]
        N=len(ph)*len(ps0);c=c.reshape(m,N);pi=np.repeat(ph,len(ps0));pj=np.tile(ps0,len(ph));tr=((pi[:,None]-pi)**2*3.2+(pj[:,None]-pj)**2*12);f=c[0].copy();bk=np.zeros((m,N),int)
        for i in range(1,m):q=f[:,None]+tr;bk[i]=q.argmin(0);f=q.min(0)+c[i]
        k=int(f.argmin());pth=[k]
        for i in range(m-1,0,-1):k=bk[i,k];pth.append(k)
        pth=np.array(pth[::-1]);A=gf(np.interp(np.arange(n),ix,pi[pth]),7,mode='nearest');B=gf(np.interp(np.arange(n),ix,pj[pth]),9,mode='nearest')*dr
        S,E,W=G('uarm'+s),G('farm'+s),G('hand'+s);H,Kn,F=G('thigh'+s),G('shin'+s),G('foot'+s)
        def sw(S,W,E,A):ax=n1(W-S);r=R.from_rotvec(ax*A[:,None]);return S+r.apply(E-S)
        K2=sw(H,F,Kn,B);newP['k'+s]=K2;E2=sw(S,W,E,A);W2=W.copy();oK=newP.get('k'+o,G('shin'+o));oH,oF=G('thigh'+o),G('foot'+o);L1=np.linalg.norm(BH[BI('farm'+s)]-BH[BI('uarm'+s)]);L2=np.linalg.norm(BH[BI('hand'+s)]-BH[BI('farm'+s)])
        def elbow(W_,E_):
            d=W_-S;D=np.linalg.norm(d,axis=1);D=np.clip(D,.15,(L1+L2)*.9985);d=n1(d);W_=S+d*D[:,None];k=(L1*L1-L2*L2+D*D)/(2*D);h=np.sqrt(np.maximum(L1*L1-k*k,1e-6));v=E_-S;v=n1(v-d*(v*d).sum(1)[:,None]);return W_,S+d*k[:,None]+v*h[:,None]
        # the hand itself gives way last
        for it in range(5):
            dw=np.zeros((n,3));mx=np.zeros(n)
            for x,a0,b0 in(('farm',E2,W2),('uarm',S,E2)):
                for y,c0,d0 in(('thigh',H,K2),('shin',K2,F),('thigh',oH,oK),('shin',oK,oF)):
                    d,u,v=near(a0,b0,c0,d0);e=np.maximum(0,(RA[x]+RL[y]+g)*.8-d);w=e>mx;dir_=n1(v+1e-7);dw[w]=(dir_*(e/np.maximum(u if x=='farm' else u*.5,.45))[:,None])[w];mx=np.maximum(mx,e)
            if mx.max()<.004:break
            W2=W2+gf(dw,5,axis=0,mode='nearest')*1.25
        tot=W2-W;l=np.linalg.norm(tot,axis=1);W2=W+tot*np.minimum(1,push/np.maximum(l,1e-6))[:,None];W2,E2=elbow(W2,E2)
        ch_=(np.abs(A)>1e-3)|(np.abs(B)>1e-3)|(l>1e-4);loc=BH[BI('hand'+s)]-BH[BI('farm'+s)]
        for i in np.nonzero(ch_)[0]:
            Mi=list(M[i]);mo.limb(Mi,S[i],'uarm'+s,'farm'+s,'hand'+s,W2[i],E2[i]-S[i],None);f=Mi[BI('farm'+s)];H_=M[i,BI('hand'+s)];ax=mo.nrm(f@loc);tw=mo.twist_of(R.from_matrix(H_@f.T),ax)
            M[i,BI('uarm'+s)]=Mi[BI('uarm'+s)];M[i,BI('farm'+s)]=R.from_rotvec(ax*tw*.22).as_matrix()@f;M[i,BI('twist'+s)]=R.from_rotvec(ax*tw*.62).as_matrix()@f
            if abs(B[i])>1e-3:mo.limb(Mi,H[i],'thigh'+s,'shin'+s,'foot'+s,F[i],K2[i]-H[i],None);M[i,BI('thigh'+s)]=Mi[BI('thigh'+s)];M[i,BI('shin'+s)]=Mi[BI('shin'+s)]
    b=mo.Act(R.from_matrix(M.reshape(-1,3,3)).as_quat().reshape(n,24,4),root,a.shape,a.bat,a.off);b.miss=a.miss;b.mt=a.mt;b.was=bad(P).max();b.now=bad(b.fk()[0]).max();b.gave=float(np.linalg.norm(b.fk()[0][:,[BI('handL'),BI('handR')]]-P[:,[BI('handL'),BI('handR')]],axis=2).max());return b
