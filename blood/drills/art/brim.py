"""The cap's brim and the batting helmet's visor, built again: it grows out of the crown's rim, dips gently at the sides and comes back to the crown at both corners.
python brim.py KID.BIN KID.JSON   changes the shipped kid.bin in place (same number of points). Safe to run again; run it after cups.py."""
import sys,struct,gzip,json,numpy as np
b=gzip.decompress(open(sys.argv[1],'rb').read());h=struct.unpack('<4I',b[:16]);D=np.dtype([('p','<i2',4),('r','<i2',4),('n','i1',4),('uv','<i2',2),('b','u1',4),('w','u1',4)])
v=np.frombuffer(b,D,h[1],16).copy();o=16+h[1]*D.itemsize;T=np.frombuffer(b,'<u2',h[2],o).copy();parts=json.load(open(sys.argv[2]))['parts']
def brim(part,deg,zmin,ymin,ymax,y0,drop,tip,slope,arch,thick):
    s,c=parts[part];t=T[s:s+c].reshape(-1,3)
    A=v['p'][:,:3]/16000.;q=np.unique(t);bill=q[v['uv'][q][:,1]<-20480];cr=q[v['uv'][q][:,1]>=-20480];first=bill.min();assert len(bill)<=350 and bill.max()-first<350
    row=np.where((t>=first).all(1)&(t<first+350).all(1))[0];assert len(row)==624
    p,r=A[cr],v['r'][cr][:,:3]/8000.;M=np.linalg.lstsq(np.c_[p,np.ones(len(p))],r,rcond=None)[0]      # body size to grown-up size, which the stitching is drawn in
    C,R=25,6;sg=np.linspace(-1,1,C);th=np.radians(deg)*sg
    rim=p[(p[:,2]>zmin)&(p[:,1]<ymax)&(p[:,1]>ymin)];a=np.arctan2(rim[:,0],rim[:,2]-.03);rad=np.hypot(rim[:,0],rim[:,2]-.03)
    rr=np.array([rad[np.abs(a-x)<.09].max() for x in th]);rr=np.polyval(np.polyfit(th**2,rr,3),th**2)-.0035      # just inside the rim
    I=np.stack([rr*np.sin(th),y0-drop*sg**2,.03+rr*np.cos(th)],1);f=sg*np.pi/2
    zc=I[0,2];xo=np.abs(I[0,0])*np.sin(f)*(1+.20*np.sin(2*np.abs(f))**1.5);zo=zc+(tip-zc)*np.abs(np.cos(f))**.80
    B=np.linspace(0,1,R)**.92;top=np.zeros((R,C,3))
    for i,k in enumerate(B):
        x=I[:,0]*(1-k)+xo*k;z=I[:,2]*(1-k)+zo*k;d=np.hypot(x-I[:,0],z-I[:,2]);g=np.clip(d/.035,0,1);g=g*g*(3-2*g)
        y=I[:,1]-slope*d-.55*d**2-g*arch*(np.abs(x)/.075)**2;top[i]=np.stack([x,y,z],1)
    bot=top-[0,thick,0];bot[0]=top[0]-[0,thick*.6,0]
    V=np.vstack([top.reshape(-1,3),bot.reshape(-1,3),top[-1],bot[-1]]);tri=[]
    g=lambda i,j,k:k*R*C+i*C+j
    for i in range(R-1):
        for j in range(C-1):tri+=[(g(i,j,0),g(i+1,j,0),g(i+1,j+1,0)),(g(i,j,0),g(i+1,j+1,0),g(i,j+1,0)),(g(i,j,1),g(i+1,j+1,1),g(i+1,j,1)),(g(i,j,1),g(i,j+1,1),g(i+1,j+1,1))]
    e=2*R*C
    for j in range(C-1):tri+=[(e+j,e+C+j,e+C+j+1),(e+j,e+C+j+1,e+j+1)]
    tri=np.array(tri);fn=np.cross(V[tri[:,1]]-V[tri[:,0]],V[tri[:,2]]-V[tri[:,0]]);N=np.zeros_like(V)
    for k in range(3):np.add.at(N,tri[:,k],fn)
    N/=np.linalg.norm(N,axis=1)[:,None]+1e-12
    X=A[t];ok=~np.isin(np.arange(len(t)),row);w=(np.cross(X[:,1]-X[:,0],X[:,2]-X[:,0])*v['n'][t][:,:,:3].mean(1)).sum(1)[ok];sgn=np.sign(np.median(np.sign(w)))      # which way round the crown's triangles go
    if N[:R*C,1].mean()<0:N=-N;tri=tri if sgn<0 else tri[:,::-1]
    elif sgn<0:tri=tri[:,::-1]
    i=np.arange(first,first+350);v['p'][i,:3]=np.round(V*16000);v['r'][i,:3]=np.round(np.c_[V,np.ones(350)]@M*8000);v['n'][i,:3]=np.round(N*127)
    ub=np.r_[np.repeat(B,C),np.repeat(B,C),np.ones(2*C)];v['uv'][i,0]=np.round(ub*4096);v['uv'][i,1]=-32358
    v['n'][i,3]=127;n4=np.zeros((624,3),int);n4[:len(tri)]=tri;t[row]=n4+first;T[s:s+c]=t.ravel()
    print(part,len(tri),'triangles')
brim('cap',57,.02,1.3,1.4765,1.4725,.0025,.2370,.155,.0135,.0026)
brim('helmet',50,.055,1.452,1.478,1.4755,.0065,.2155,.10,.0075,.0042)
open(sys.argv[1],'wb').write(gzip.compress(b[:16]+v.tobytes()+T.tobytes()+b[o+2*h[2]:],9,mtime=0))
