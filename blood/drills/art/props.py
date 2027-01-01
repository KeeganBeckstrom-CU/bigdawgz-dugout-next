"""Everything that isn't a player: balls, bats, tees, cones, walls. Writes props.bin and props.json.
A corner is 24 bytes: place (3 floats), facing (4 signed bytes), color + how rough (4 bytes), what it's made of (4 bytes)."""
import numpy as np,json,struct,os
W=os.environ.get('WORK','/home/user/w');V=[];T=[];IX={};S0=dict(v=0,t=0)
KIND=dict(plain=0,ball=1,bat=2,tennis=3,block=4,net=5,team=6,gold=7,cloth=8,metal=9,wood=10)
def add(P,N,Tr,col,rough=.7,kind='plain'):
    P=np.asarray(P,float);n=len(P);col=np.asarray(col,float);c=np.zeros((n,4),'u1');c[:,:3]=np.round(np.clip(col,0,1)**.5*255);c[:,3]=int(rough*255);o=np.zeros(n,dtype=[('p','<f4',3),('n','i1',4),('c','u1',4),('x','u1',4)]);o['p']=P;o['n'][:,:3]=np.round(np.asarray(N)*127);o['c']=c;o['x'][:,0]=KIND[kind];b=sum(len(v) for v in V);V.append(o);T.append(np.asarray(Tr,int)+b)
def done(name,**k):
    n=sum(len(t) for t in T);IX[name]=dict(r=[S0['t']*3,(n-S0['t'])*3],**k);S0['t']=n
def lathe(pr,n=20,at=(0,0,0),axis='y',**k):
    """spin a profile [(radius, height)] into a solid"""
    pr=np.array(pr,float);A=np.arange(n+1)/n*2*np.pi;P=[];N=[];d=np.gradient(pr,axis=0) if len(pr)>2 else np.repeat((pr[1:]-pr[:1]),2,0)
    for (r,y),(dr,dy) in zip(pr,d):
        m=np.hypot(dr,dy)+1e-9
        for a in A:P.append((r*np.cos(a),y,r*np.sin(a)));N.append((dy/m*np.cos(a),-dr/m,dy/m*np.sin(a)))
    F=[];m=n+1
    for j in range(len(pr)-1):
        for i in range(n):a=j*m+i;F+=[(a,a+m,a+1),(a+1,a+m,a+m+1)]
    P=np.array(P);N=np.array(N)
    if axis=='z':P=P[:,[0,2,1]]*[1,-1,1];N=N[:,[0,2,1]]*[1,-1,1]
    if axis=='x':P=P[:,[1,0,2]]*[1,-1,1];N=N[:,[1,0,2]]*[1,-1,1]
    add(P+np.array(at),N,F,**k)
def hard(pr):
    """keep the corners of a profile crisp"""
    o=[]
    for i,p in enumerate(pr):
        o.append(p)
        if 0<i<len(pr)-1:
            a,b,c=np.array(pr[i-1],float),np.array(p,float),np.array(pr[i+1],float);o[-1:]=[tuple(b+(a-b)*min(.12,.002/max(np.linalg.norm(a-b),1e-6))),tuple(b+(c-b)*min(.12,.002/max(np.linalg.norm(c-b),1e-6)))]
    return o
def box(c,s,rot=0,bev=.004,**k):
    s=np.array(s,float)/2;P=[];N=[];F=[];cr,sr=np.cos(rot),np.sin(rot);Rm=np.array([[cr,0,sr],[0,1,0],[-sr,0,cr]]);b=min(bev,s.min()*.5)
    for ax in range(3):
        for sg in(-1,1):
            u,v=[a for a in range(3) if a!=ax];j=len(P)
            for i,(a,d) in enumerate(((-1,-1),(1,-1),(1,1),(-1,1))):
                q=np.zeros(3);q[ax]=sg*s[ax];q[u]=a*(s[u]-b);q[v]=d*(s[v]-b);e=np.zeros(3);e[ax]=sg;e[u]=a*.25;e[v]=d*.25;P.append(Rm@q+c);N.append(Rm@(e/np.linalg.norm(e)))
            F+=[(j,j+1,j+2),(j,j+2,j+3)]
    # rounded edges between the faces
    from itertools import product
    Pn=np.array(P);
    corners={}
    for i in range(24):corners.setdefault(tuple(np.sign(np.round((Rm.T@(Pn[i]-c)),6)).astype(int)),[]).append(i)
    for ks,ids in corners.items():F.append(tuple(ids))
    ky=list(corners)
    for a in ky:
        for b_ in ky:
            if a<b_ and sum(x!=y for x,y in zip(a,b_))==1:
                ax=[x!=y for x,y in zip(a,b_)].index(True);fa=[i for i in corners[a] if i//8!=ax];fb=[i for i in corners[b_] if i//8!=ax];fa.sort();fb.sort();F+=[(fa[0],fa[1],fb[0]),(fa[1],fb[1],fb[0])]
    add(P,N,F,**k)
def tube(pts,r,n=8,**k):
    pts=np.array(pts,float);P=[];N=[];F=[];m=len(pts);d=np.gradient(pts,axis=0)
    for p,t in zip(pts,d):
        t=t/np.linalg.norm(t);u=np.cross(t,[.31,.52,.79]);u/=np.linalg.norm(u);v=np.cross(t,u)
        for a in np.arange(n)/n*2*np.pi:q=np.cos(a)*u+np.sin(a)*v;P.append(p+q*r);N.append(q)
    for i in range(m-1):
        for j in range(n):a=i*n+j;b=i*n+(j+1)%n;F+=[(a,b,a+n),(b,b+n,a+n)]
    add(P,N,F,**k)
def sphere(r,c=(0,0,0),n=24,**k):lathe([(r*np.sin(a),-r*np.cos(a)) for a in np.linspace(0,np.pi,n//2+1)],n,c,**k)
WH=(.78,.77,.74);BK=(.03,.03,.033);GY=(.35,.36,.38);OR=(.85,.23,.03);YE=(.85,.60,.04)
sphere(.0366,col=WH,kind='ball',n=32);done('ball')
sphere(.032,col=(.62,.8,.07),kind='tennis',n=28);done('tennis')
sphere(.036,col=(.85,.85,.85),rough=.4,n=24);done('wiffle')
def sockball():
    # a pair of socks rolled up: a soft lumpy ball with the cuff folded over it
    def blob(r,f,n,m,**k):
        P=[];F=[]
        for i in range(m+1):
            a=np.pi*i/m
            for j in range(n+1):b=2*np.pi*j/n;d=np.array([np.sin(a)*np.cos(b),-np.cos(a),np.sin(a)*np.sin(b)]);P.append(d*f(d))
        for i in range(m):
            for j in range(n):a=i*(n+1)+j;F+=[(a,a+n+1,a+1),(a+1,a+n+1,a+n+2)]
        P=np.array(P);N=np.zeros_like(P);F=np.array(F);q=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]])
        for c in range(3):np.add.at(N,F[:,c],q)
        N[::n+1]+=N[n::n+1];N[n::n+1]=N[::n+1];N*=np.sign((N*P).sum());N/=np.linalg.norm(N,axis=1)[:,None]+1e-12;add(P,N,F,**k)
    def f(d):
        c=d@np.array([.50,.62,.60]);roll=.0020*np.sin(9*d[0]+4*d[1])*np.sin(7*d[2]-3*d[1]);lip=.0052/(1+np.exp(-(c-.10)*42));groove=-.0036*np.exp(-((c-.06)/.045)**2);slit=-.0060*np.exp(-((d@np.array([.72,-.10,-.69]))/.07)**2)/(1+np.exp(-(c-.25)*16));return .0425+roll+lip+groove+slit
    blob(.045,f,44,30,col=(.56,.56,.58),rough=.95,kind='cloth')
sockball();done('sock')
sphere(.075,col=(.10,.10,.11),rough=.7,n=28);done('medball')
B_=[(0,.0),(.024,.0008),(.025,.012),(.0145,.022),(.0122,.10),(.0128,.26),(.018,.39),(.0265,.51),(.031,.59),(.0322,.74),(.030,.765),(.02,.775),(0,.776)]
from scipy.interpolate import PchipInterpolator as PC
def bat(L,col):
    k=L/.776;y=np.array([b[1] for b in B_])*k;r=np.array([b[0] for b in B_]);yy=np.unique(np.r_[y,np.linspace(y[3],y[-3],26)]);lathe(list(zip(np.interp(yy,y,r) if False else PC(y,r)(yy).clip(0),yy)),22,col=col,rough=.3,kind='bat')
bat(.762,(.6,.35,.15));done('bat',len=.762)
bat(.62,(.6,.35,.15));done('shortbat',len=.62)
lathe(hard([(0,0),(.0125,0),(.0125,1.07),(0,1.07)]),14,col=(.60,.42,.22),rough=.5,kind='wood');done('stick',len=1.07)
lathe(hard([(0,0),(.0125,0),(.0125,1.2),(0,1.2)]),14,(0,0,0),'x',col=(.80,.80,.80),rough=.35);done('pipe')
def tee(h):
    lathe(hard([(0,0),(.13,0),(.13,.018),(.03,.032),(.024,.05),(.024,.12)]),28,col=BK,rough=.55);lathe([(.012,.05),(.012,h-.10)],12,col=GY,rough=.35,kind='metal');lathe([(.016,h-.16),(.016,h-.055),(.020,h-.045),(.022,h-.02),(.027,h-.004),(.024,h),(.018,h-.012)],16,col=BK,rough=.75)
for n,h in(('tee_low',.45),('tee_mid',.66),('tee_high',.84)):tee(h);done(n,top=h+.026)
lathe(hard([(.16,0),(.16,.012),(.105,.014),(.025,.29),(.012,.30),(0,.30)]),24,col=OR,rough=.55);lathe([(.0745,.135),(.0535,.21)],24,col=(.85,.85,.85),rough=.5);done('cone')
lathe([(.095,0),(.096,.006),(.045,.05),(.035,.05),(.080,.004)],24,col=YE,rough=.55);done('disc')
lathe(hard([(.0,.004),(.125,.004),(.125,0),(.130,.0),(.150,.36),(.156,.36),(.156,.375),(.146,.375),(.122,.012),(0,.012)]),32,col=(.80,.80,.79),rough=.4);tube([(.150*np.cos(a),.33-.10*np.sin(a)*0-.0,.0) if False else (.155*np.cos(a),.34+.0-.13*np.sin(a),.155*.35*np.sin(a)+.09*np.sin(a)) for a in np.linspace(0,np.pi,14)],.003,6,col=GY,rough=.3,kind='metal');done('bucket')
def slab(poly,h,**k):
    poly=np.array(poly,float);n=len(poly);c=poly.mean(0);P=[(c[0],h,c[1])];N=[(0,1,0)];F=[]
    for p in poly:q=c+(p-c)*.985;P.append((q[0],h,q[1]));N.append((0,1,0))
    for i in range(n):F.append((0,1+(i+1)%n,1+i))
    for i in range(n):
        a,b=poly[i],poly[(i+1)%n];e=b-a;nn=np.array([e[1],-e[0]]);nn/=np.linalg.norm(nn);
        if nn@(a+b-2*c)<0:nn=-nn
        j=len(P);qa,qb=c+(a-c)*.985,c+(b-c)*.985;P+=[(a[0],0,a[1]),(b[0],0,b[1]),(b[0],h-.006,b[1]),(a[0],h-.006,a[1]),(qb[0],h,qb[1]),(qa[0],h,qa[1])];N+=[(nn[0],0,nn[1])]*4+[(nn[0]*.5,.86,nn[1]*.5)]*2;F+=[(j,j+1,j+2),(j,j+2,j+3),(j+3,j+2,j+4),(j+3,j+4,j+5)]
    add(P,N,F,**k)
slab([(-.19,-.19),(.19,-.19),(.19,.19),(-.19,.19)],.06,col=(.82,.82,.80),rough=.75,kind='cloth');done('base')
slab([(-.216,.216),(.216,.216),(.216,0),(0,-.216),(-.216,0)],.012,col=(.85,.85,.84),rough=.6);done('plate',flat=1)
box((0,.018,0),(.61,.036,.152),col=(.82,.82,.80),rough=.7);done('rubber')
box((0,1.35,-.10),(5.2,2.7,.2),col=(.52,.50,.47),rough=.9,kind='block',bev=.01);box((0,2.73,-.10),(5.3,.08,.26),col=(.42,.41,.39),rough=.9);done('wall')
box((0,1.35,-.06),(4.4,2.7,.12),col=(.66,.65,.62),rough=.9,bev=.003);box((0,.05,.004),(4.4,.10,.02),col=(.82,.82,.80),rough=.5);done('homewall')
def frame_net(w,h,sag=.12):
    for a,b in(((-w/2,.0,0),(-w/2,h,0)),((w/2,0,0),(w/2,h,0)),((-w/2,h,0),(w/2,h,0)),((-w/2,.03,0),(w/2,.03,0))):tube([a,b],.018,10,col=(.75,.40,.04) if 0 else BK,rough=.4,kind='metal')
    for x in(-w/2,w/2):tube([(x,.02,-.45),(x,.02,.35)],.018,10,col=BK,rough=.4,kind='metal')
    n=16;P=[];N=[];F=[]
    for i in range(n+1):
        for j in range(n+1):u,v=i/n,j/n;P.append((w*(u-.5),h*v,-sag*np.sin(np.pi*u)*np.sin(np.pi*v)));N.append((0,0,1))
    for i in range(n):
        for j in range(n):a=i*(n+1)+j;F+=[(a,a+n+1,a+1),(a+1,a+n+1,a+n+2)]
    add(P,N,F,col=BK,rough=.9,kind='net')
frame_net(2.13,2.13,.25);done('net')
def lscreen():
    for a,b in(((-.9,0,0),(-.9,1.1,0)),((-.9,1.1,0),(0,1.1,0)),((0,1.1,0),(0,2.0,0)),((0,2.0,0),(.9,2.0,0)),((.9,2.0,0),(.9,0,0)),((-.9,.03,0),(.9,.03,0))):tube([a,b],.022,10,col=(.05,.05,.055),rough=.6)
    for x in(-.9,.9):tube([(x,.02,-.45),(x,.02,.45)],.022,10,col=BK,rough=.5)
    for x0,x1,h in((-.9,0,1.1),(0,.9,2.0)):add([(x0,0,0),(x1,0,0),(x1,h,0),(x0,h,0)],[(0,0,1)]*4,[(0,1,2),(0,2,3)],col=BK,rough=.9,kind='net')
lscreen();done('lscreen')
# target taped on the wall, and a three-by-three board
def tape(x0,y0,x1,y1,w=.045,c=(.80,.62,.05)):
    for a in((( x0+x1)/2,y0,x1-x0+w,w),((x0+x1)/2,y1,x1-x0+w,w),(x0,(y0+y1)/2,w,y1-y0),(x1,(y0+y1)/2,w,y1-y0)):box((a[0],a[1],.004),(a[2],a[3],.004),bev=.0005,col=c,rough=.6)
tape(-.24,-.24,.24,.24);done('square')
for i in(-1,0,1):
    for j in(-1,0,1):tape(i*.36-.18,j*.36-.18,i*.36+.18,j*.36+.18,.03,(.85,.85,.85))
done('grid9')
tape(-.216,-.30,.216,.30,.04);done('zone')
lathe(hard([(0,.0),(.137,.0),(.137,.004),(.125,.026),(.05,.032),(0,.032)]),30,col=(.75,.08,.05),rough=.4);done('frisbee')
box((0,.16,0),(1.0,.32,.34),bev=.012,col=(.45,.29,.15),rough=.6,kind='wood');done('step')
box((0,.225,0),(.42,.035,.42),bev=.008,col=(.40,.26,.14),rough=.55,kind='wood');[box((x,.105,z),(.035,.21,.035),col=(.32,.2,.1),rough=.55,kind='wood') for x in(-.18,.18) for z in(-.18,.18)];done('stool')
box((0,.43,0),(.42,.035,.42),bev=.01,col=(.45,.30,.17),rough=.5,kind='wood');[box((x,.21,z),(.035,.42,.035),col=(.38,.25,.13),rough=.5,kind='wood') for x in(-.18,.18) for z in(-.18,.18)];[box((x,.68,-.19),(.035,.5,.03),col=(.38,.25,.13),rough=.5,kind='wood') for x in(-.18,0,.18)];box((0,.90,-.19),(.42,.09,.03),bev=.008,col=(.45,.30,.17),rough=.5,kind='wood');done('chair')
box((0,.006,0),(.66,.012,1.8),bev=.003,col=(.10,.07,.22),rough=.95,kind='cloth');done('mat')
box((0,.03,0),(.45,.06,.40),bev=.02,col=(.12,.13,.16),rough=.95,kind='cloth');done('pad')
lathe(hard([(0,-.22),(.075,-.22),(.075,.22),(0,.22)]),24,(0,.075,0),'x',col=(.05,.05,.06),rough=.85);done('roller')
def ladder(n=8,w=.45,l=.42):
    for x in(-w/2,w/2):box((x,.003,n*l/2),(.03,.006,n*l),bev=.001,col=YE,rough=.7)
    for i in range(n+1):box((0,.003,i*l),(w,.006,.03),bev=.001,col=YE,rough=.7)
ladder();done('ladder',flat=1)
box((0,.0025,0),(1,.005,.045),bev=.001,col=(.85,.85,.83),rough=.8);done('tapeline',flat=1)
box((0,.14,0),(.16,.28,.004),bev=.001,col=(.80,.80,.82),rough=.95,kind='cloth');done('flag')
box((0,0,0),(.75,1.8,.02),bev=.004,col=(.20,.13,.08),rough=.5,kind='wood');done('mirrorframe')
box((0,.60,0),(.06,1.2,.06),col=GY,rough=.4,kind='metal');lathe(hard([(0,0),(.2,0),(.2,.02),(0,.02)]),24,col=GY,rough=.4,kind='metal');tube([(-.03,1.0,.04),(-.02,1.0,.07),(.02,1.0,.07),(.03,1.0,.04)],.012,6,col=YE,rough=.4);done('post',top=1.2)
box((0,.0,0),(.028,.12,.028),bev=.01,col=BK,rough=.6);done('handle')
box((0,.0045,0),(1.2,.009,1.6),bev=.002,col=(.50,.36,.21),rough=.95,kind='cloth');done('cardboard')
for a,b_ in(((0,2.12,0),(3.4,.05,.05)),((0,.06,0),(3.4,.05,.05)),((-1.7,1.09,0),(.05,2.1,.05)),((1.7,1.09,0),(.05,2.1,.05))):box(a,b_,col=(.55,.40,.12),rough=.35,kind='metal')
done('mirror')
def mound():
    lathe([(0,.14),(.35,.14),(.7,.125),(1.2,.075),(1.8,.02),(2.1,.0)],40,col=(.42,.26,.16),rough=.95,kind='cloth')
mound();box((0,.155,0),(.61,.03,.152),col=(.82,.82,.80),rough=.7);done('mound')
def towel():
    n,m=9,14;P=[];N=[];F=[]
    for j in range(m+1):
        v=j/m;w=.018+.075*min(1,v*2.2)**.7
        for i in range(n+1):
            u=i/n*2-1;P.append((u*w,-.40*v+.02,.012*np.sin(u*7)*(1-v*.5)));N.append((-.5*np.cos(u*7),0,1))
    for j in range(m):
        for i in range(n):a=j*(n+1)+i;F+=[(a,a+n+1,a+1),(a+1,a+n+1,a+n+2)]
    P=np.array(P);N=np.array(N);F=np.array(F);add(P,N,F,col=(.80,.80,.82),rough=.95,kind='cloth');add(P-[0,0,.004],-N,F[:,::-1],col=(.80,.80,.82),rough=.95,kind='cloth')
towel();done('towel')
# a cap off his head, upside down with the end of the brim at 0,0,0 and the crown out in front (+z)
kd_=np.load(W+'/kid.npz');rg=json.load(open(W+'/rig.json'))['parts']['cap'];
# from the shipped player file, so it has the finished brim (run brim.py first)
import gzip;zb=gzip.decompress(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../test/assets/drill3d/kid.bin'),'rb').read());zh=struct.unpack('<4I',zb[:16]);zv=np.frombuffer(zb,np.dtype([('p','<i2',4),('r','<i2',4),('n','i1',4),('uv','<i2',2),('b','u1',4),('w','u1',4)]),zh[1],16);tt=np.frombuffer(zb,'<u2',zh[2],16+zh[1]*32)[rg[0]:rg[0]+rg[1]];uu,iv=np.unique(tt,return_inverse=True);P=zv['p'][uu][:,:3]/16000.;N=zv['n'][uu][:,:3]/127.;tt=iv.reshape(-1,3);tt=tt[np.ptp(P[tt],axis=1).max(1)>1e-5];br=P[P[:,2].argmax()];P=(P-[0,br[1],br[2]-.02])*[-1,-1,1];N=N*[-1,-1,1];P[:,2]*=-1;P[:,0]*=-1;N[:,2]*=-1;N[:,0]*=-1;tt=tt[:,::-1];add(P,N,tt,col=(1,1,1),rough=.9,kind='team');add(P-N*.0015,-N,tt[:,::-1],col=(1,1,1),rough=.95,kind='team');done('capoff')
# the catcher's mask on its own, with 0,0,0 where his head turns
rg=json.load(open(W+'/rig.json'));hb=np.array(rg['head'][rg['bones'].index('head')]);rg=rg['parts']['mask'];tt=kd_['T'][rg[0]//3:(rg[0]+rg[1])//3]
for m_,k_ in((20,dict(col=(1,1,1),rough=.45,kind='team')),(19,dict(col=(.05,.05,.055),rough=.4,kind='metal'))):
    q=tt[kd_['mat'][tt[:,0]].round()==m_]
    if len(q):uu,iv=np.unique(q,return_inverse=True);iv=iv.reshape(-1,3);P=kd_['P'][uu]-hb;N=kd_['N'][uu]*1.0;add(P,N,iv,**k_);add(P-N*.0015,-N,iv[:,::-1],**k_)
done('maskoff')
# a jump rope in full swing: hands at 0,0,0 plus and minus .43 to the sides, the loop hangs to -y
a_=np.linspace(0,np.pi,41);tube([(-.44*np.cos(a)*(1+.10*np.sin(a)),-.90*np.sin(a)**.62,0) for a in a_],.0042,6,col=(.72,.50,.03),rough=.5)
for x in(-.43,.43):box((x,.005,0),(.026,.13,.026),bev=.01,col=BK,rough=.6)
done('jumprope')
lathe(hard([(0,0),(.014,.0),(.014,.004),(.0125,.02),(.0125,.24),(.0155,.30),(.0165,.80),(.012,.81),(0,.812)]),18,col=(.85,.62,.03),rough=.45);done('wbat',len=.81)
v=np.concatenate(V);t=np.concatenate(T);assert len(v)<65536,len(v);open(W+'/props.bin','wb').write(v.tobytes()+t.astype('<u2').tobytes());json.dump(dict(nv=len(v),nt=int(t.size),things=IX),open(W+'/props.json','w'));print(len(v),len(t),len(IX))
