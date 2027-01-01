"""Catcher's knee cups: slimmer, flatter front, closer to the leg. Worked out from the untouched resting shape, so it's safe to run again.
python cups.py FILE   changes the shipped kid.bin in place. Run it after knees.py"""
import sys,struct,gzip,numpy as np
b=gzip.decompress(open(sys.argv[1],'rb').read());h=struct.unpack('<4I',b[:16]);D=np.dtype([('p','<i2',4),('r','<i2',4),('n','i1',4),('uv','<i2',2),('b','u1',4),('w','u1',4)])
v=np.frombuffer(b,D,h[1],16).copy();m=v['p'][:,3];r=v['r'][:,:3]/8000.;S=((m==20)&(r[:,1]<.60))|((m==18)&(r[:,1]>.52)&(r[:,1]<.61)&(np.abs(r[:,0])<.25)&(r[:,2]>.085))
SIDE=np.where(np.isin(v['b'][S][:,0],(17,54,16)),1.,-1.)   # by leg, not by position: the two cups touch in the middle
def f(q):
    sg=SIDE;x=q[:,0]*sg;y,z=q[:,1],q[:,2];cx=np.interp(y,[.36,.46,.56],[.146,.127,.111]);u=(x-cx)/np.interp(y,[.38,.46,.53,.60],[.088,.122,.108,.092])
    w=np.interp(y,[.38,.43,.50,.535,.60],[.084,.090,.090,.088,.082]);top=np.interp(y,[.38,.42,.47,.52,.56,.60],[.128,.143,.150,.149,.145,.136])
    d=np.clip(np.interp(y,[.38,.46,.53,.60],[.126,.171,.163,.144])-z,0,.2)   # how far this point sits behind the front
    a=np.abs(u);return np.stack([sg*(cx+u*w),y,top-d*.52-.006*np.clip((a-.30)/.5,0,1)],1)   # a flat face, then beveled sides
q=r[S];i=np.where(S)[0];P=v['p'];N=v['n'];P[i,:3]=np.round(f(q)*16000)
k=i[m[i]==18];P[k,:3]=P[k[0],:3]   # the loose flap above the cup folded away: it could only float off the thigh when the knee bent
# the tongue over the laces is folded away too: with the foot turned out it stuck up like torn paper
F=(m==18)&np.isin(v['b'][:,0],(18,22));fi=np.where(F)[0];P[fi,:3]=P[fi[0],:3];v['b'][fi]=v['b'][fi[0]];v['w'][fi]=v['w'][fi[0]]
# and the stiff shoulder caps (they stood up like horns in a squat) and the strap behind the knee (it cut through the folded pants)
for F in((m==18)&(r[:,1]>1.0)&(v['uv'][:,0]>2000),(m==19)&(r[:,1]>.45)&(r[:,1]<.49)):fi=np.where(F)[0];P[fi,:3]=P[fi[0],:3];v['b'][fi]=v['b'][fi[0]];v['w'][fi]=v['w'][fi[0]]
i=np.where(S)[0];o=16+h[1]*D.itemsize;T=np.frombuffer(b,'<u4' if h[1]>65535 else '<u2',h[2],o).reshape(-1,3);T=T[S[T].all(1)];X=P[:,:3]/16000.
fn=np.cross(X[T[:,1]]-X[T[:,0]],X[T[:,2]]-X[T[:,0]]);A=np.zeros((h[1],3))
for c in range(3):np.add.at(A,T[:,c],fn)
A=A[i];A/=np.linalg.norm(A,axis=1)[:,None]+1e-12;N[i,:3]=np.round(A*np.sign(A[:,2].mean())*127)
open(sys.argv[1],'wb').write(gzip.compress(b[:16]+v.tobytes()+b[o:],9,mtime=0));print(S.sum(),'points',len(T),'triangles')
# the loose mask in the pop-up drill: same black cage as the one he wears
if len(sys.argv)>2:
    import json
    j=json.load(open(sys.argv[2]+'.json'));z=bytearray(gzip.decompress(open(sys.argv[2]+'.bin','rb').read()));a,c=j['things']['maskoff']['r'];nv=j['nv']
    u=np.unique(np.frombuffer(bytes(z),'<u2',c,nv*24+a*2));Q=np.frombuffer(z,np.uint8).reshape(-1)[:nv*24].reshape(nv,24);K=Q[u,16:24];g=(np.ptp(K[:,:3].astype(int),1)<12)&(K[:,4]!=6)
    print(np.unique(K,axis=0)[:8],g.sum());Q[u[g],16:19]=34;Q[u[g],20]=0
    open(sys.argv[2]+'.bin','wb').write(gzip.compress(bytes(z),9,mtime=0))
