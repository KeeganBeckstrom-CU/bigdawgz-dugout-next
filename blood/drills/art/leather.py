"""The fielder's glove, made the way a real one is put together: four finger stalls and a thumb, an I-web laced between them, a deep pocket,
rolled edges, rawhide laces that run through eyelets, stitching, a wrist strap and a patch. Our own design and lettering, no real brand.
Everything is drawn flat in centimeters (x toward the thumb, y along the fingers), given thickness, then bent into shape. The flat drawing is
also where its pictures come from: how the surface leans, how deep it is, and what each spot is made of.
python leather.py   writes $WORK/glove.npz and test/assets/drill3d/pro/glove_n.webp, glove_m.webp"""
import numpy as np,os,sys,json
from scipy.ndimage import distance_transform_edt as edt,gaussian_filter as gf,map_coordinates as mc
from scipy.spatial import Delaunay,cKDTree
from PIL import Image,ImageDraw,ImageFont
W_=os.environ.get('WORK','/home/user/wp')+'/';H=os.path.dirname(os.path.abspath(__file__))+'/../../../test/assets/'
X0,X1,Y0,Y1=-12.,22.,-4.,30.;PX=30;N=int((X1-X0)*PX)        # 30 dots to the centimeter, a square sheet
xs=X0+(np.arange(N)+.5)/PX;ys=Y1-(np.arange(N)+.5)/PX;X,Y=np.meshgrid(xs,ys)
sm=lambda x,a,b:(lambda u:u*u*(3-2*u))(np.clip((x-a)/(b-a),0,1))
def spline(P,n=60):
    P=np.array(P,float);q=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]]);o=[]
    for i in range(1,len(q)-2):
        u=np.linspace(0,1,n,endpoint=False)[:,None];a,b,c,d=q[i-1:i+3];o.append(.5*(2*b+(c-a)*u+(2*a-5*b+4*c-d)*u*u+(3*b-a-3*c+d)*u**3))
    return np.vstack(o+[P[-1:]])
def near(P,r=None):
    """distance from every dot to a drawn line, how far along it is (0 to 1), and the line's width there"""
    L=spline(P);d,i=cKDTree(L).query(np.c_[X.ravel(),Y.ravel()],workers=4);s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(L,axis=0),axis=1))];d=d.reshape(N,N);a=(s[i]).reshape(N,N)
    return d,a,s[-1]
def poly(P,closed=True,sp=True):
    L=spline(list(P)+[P[0]]) if sp else np.array(P);im=Image.new('L',(N,N));ImageDraw.Draw(im).polygon([((x-X0)*PX,(Y1-y)*PX) for x,y in L],fill=255);return np.array(im)>0
# ---- the panels. Each finger: middle line, half width at the root, the middle and the tip
FING=[[(6.0,6),(7.1,13),(7.9,19.5),(7.7,24.6)],[(2.0,6),(2.6,14),(3.1,21),(3.0,26.6)],[(-2.3,6),(-2.3,14),(-2.0,21),(-1.9,26.2)],[(-6.5,5),(-7.3,12),(-7.2,18.5),(-6.6,23.9)]]
TH=[(7.0,1.0),(11.5,5.6),(15.3,11.2),(17.2,16.4),(17.4,20.6)]
def stall(P,w):
    d,a,L=near(P);u=a/L;r=np.interp(u,[0,.45,.85,1],w);return r-d,u       # inside distance (to the edge), along
ST=[stall(p,w) for p,w in zip(FING,([2.5,2.35,2.2,1.9],[2.35,2.3,2.2,1.95],[2.35,2.3,2.2,1.95],[2.5,2.4,2.15,1.85]))];TT=stall(TH,[3.2,3.0,2.5,2.0])
palm=poly([(-8.7,9),(-8.9,4),(-8.0,-.6),(-4.5,-2.0),(0,-2.2),(5,-2.0),(8.6,-.2),(10.6,2.6),(11.5,6),(9.8,8.6),(8.6,11),(5,13),(-4,12.5)])
def sdf(m):return (edt(m)-edt(~m))/PX
dp=sdf(palm);fi=np.stack([s[0] for s in ST]);own=fi.argmax(0);df=fi.max(0);srt=np.sort(fi,0);gap=(srt[-1]-srt[-2])/2        # gap: how far from the line where two fingers meet
# fingers stand apart a little above the web, and touch lower down
slit=.07*sm(Y,17,22)+.03;dfs=np.where(Y>12.5,np.minimum(df,gap-slit*sm(Y,12.5,16)),df)
dt=TT[0];body=np.maximum(np.maximum(dfs,dp),dt)
# ---- the I-web: a post down the middle, a bar across the top and one at the bottom, four windows
wl=np.interp(Y,[8,13,19.5,24.5],[8.4,8.9,9.8,9.5]);wr=np.interp(Y,[6,11.2,16.4,20.6,24],[10.5,13.0,14.9,15.6,15.6]);web=(X>wl)&(X<wr)&(Y>9.0)&(Y<23.9-.13*np.maximum(X-9,0))
mid=(wl+wr)/2;uw=(X-wl)/np.maximum(wr-wl,.3);top_=23.9-.13*np.maximum(X-9,0)
cord=np.maximum.reduce([.17-np.abs(Y-y-.05*np.cos((X-mid)*1.2)) for y in(15.7,18.0,20.2)]);bar=np.maximum.reduce([1.05-np.abs(X-mid)-.25*np.exp(-((Y-17.9)/2.2)**2),2.3-(top_-Y),14.6-Y,cord]);corded=(cord>np.maximum.reduce([1.05-np.abs(X-mid)-.25*np.exp(-((Y-17.9)/2.2)**2),2.3-(top_-Y),14.6-Y]));dw=np.minimum(sdf(web),bar);dw=np.where(web,dw,-9)
inside=np.maximum(body,dw);mask=inside>0
# wrist opening at the back is only painted; the hand goes in from below
# ---- where everything is, 0 to 1 masks
reg=np.zeros((N,N),int)     # 1 palm leather, 2 second leather, 3 lace, 4 binding, 5 dark hole, 6 patch, 7 thread
A4=lambda d,w:np.clip((w-d)*PX+.5,0,1)
class Side:
    def __init__(s):s.h=np.zeros((N,N));s.tone=np.zeros((N,N));s.m=np.zeros((N,N),int);s.dark=np.ones((N,N))
def leather(seed,f=1.):
    r=np.random.RandomState(seed);g=lambda q:(lambda z:z/z.std())(gf(r.randn(N,N),q,mode='wrap'));return g(40)*.050*f+g(14)*.016*f,g(2.2)*.0045+g(1.1)*.0022
F,Bk=Side(),Side()
def edge(d,r):u=np.clip(d/r,0,1);return np.sqrt(np.maximum(1-(1-u)**2,0))
# ---------- front (the catching side)
wv,gr=leather(3);F.h+=.62*edge(inside,.85)+wv+gr
seam=np.where((Y>6)&(df>0),np.exp(-(gap/.13)**2),0)*sm(Y,8,13)*(dt<df);F.h-=.30*seam;F.h-=.12*np.exp(-(gap/.45)**2)*(df>0)*sm(Y,7,14)
F.h+=.10*sm(np.minimum(dfs,1.4),0,1.4)*sm(Y,13,17)*(dw<0)      # padded stalls
tj=np.minimum(np.abs(dt-np.maximum(dp,df)),3);                       # where the thumb meets the palm: a fold, not a cut
F.h-=.16*np.exp(-(tj/.35)**2)*(Y<9)*(Y>1)*(dt>.1)*(dp>.1)*sm(X,6.5,8.5)
# the two breaks a worn glove closes along, and small creases around them
def crease(P,dep,w):
    global F
    d,a,L=near(P);e=np.sin(np.pi*np.clip(a/L,0,1))**.6;F.h-=dep*e*np.exp(-(d/w)**2);F.h+=dep*.4*e*np.exp(-((d-w*2)/w)**2)
for P,dep,w in(([(8.8,1.2),(7.6,5.0),(7.0,9.0),(7.3,12.5)],.10,.28),([(-7.6,3.2),(-4.4,5.4),(-.6,7.2),(3.0,8.2)],.085,.25),([(-7.9,7.0),(-5.6,8.0),(-3.0,9.4)],.05,.18),([(5.9,2.4),(4.8,5.8),(4.9,8.6)],.05,.18),([(9.8,4.2),(9.4,7.0),(9.5,9.8)],.06,.2),([(-1.5,2.2),(.8,4.0),(3.6,5.2)],.04,.16)):crease(P,dep,w)
r=np.random.RandomState(5)
for _ in range(46):
    c=np.array([r.uniform(-7.5,9),r.uniform(0,12)]);t=r.uniform(-.5,1.3);l=r.uniform(.5,1.5);q=np.array([np.cos(t),np.sin(t)])*l;crease([c-q,c+[r.uniform(-.2,.2),r.uniform(-.2,.2)],c+q],r.uniform(.012,.030),r.uniform(.06,.12))
F.m[:]=1;F.m[(dw>body)&(dw>0)]=2;F.m[(dw>body)&(dw>0)&corded]=3
# wear: darker in the pocket, lighter on the edges
pk=np.exp(-(((X-5.2)/5.5)**2+((Y-11.5)/6.)**2));F.dark*=1-.24*pk;F.tone+=.10*np.exp(-(np.clip(inside,0,9)/.5)**2)
def thread(S,d,a,off=0,pitch=.34,w=.045,where=1.):
    """a row of stitches: short dashes that sink a little into the leather"""
    on=(np.abs(((a/pitch)%1)-.5)<.33)*A4(np.abs(d-off),w)*where;S.h-=.045*np.exp(-((d-off)/.12)**2)*where;S.h+=.05*on;S.m[on>.5]=7
def lace(S,P,w=.19,high=.17,twist=True):
    """flat rawhide: rounded edges, lies on top, casts a dark line on both sides"""
    d,a,L=near(P);e=np.clip(1-(d/w)**2,0,1)**.5;on=d<w;S.dark*=1-.50*np.exp(-(np.maximum(d-w,0)/.16)**2)*(~on);S.h=np.where(on,np.maximum(S.h,gf(S.h,6))+high*e+.012*np.sin(a*9+d*6),S.h-.05*np.exp(-(np.maximum(d-w,0)/.12)**2));S.m[on]=3
def eye(S,x,y,r_=.17):d=np.hypot(X-x,Y-y);S.h-=.22*np.exp(-(d/r_)**4);S.dark*=1-.75*np.exp(-(d/(r_*1.1))**4)
def dashes(S,P,step=1.5,fill=.62,w=.19,high=.16,slant=0):
    """a lace that goes in and out of the leather along a line"""
    L=spline(P);s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(L,axis=0),axis=1))];n=max(1,int(round(s[-1]/step)))
    at=lambda q:np.array([np.interp(q,s,L[:,0]),np.interp(q,s,L[:,1])])
    for i in range(n):
        a,b=at((i+.5-fill/2)*s[-1]/n),at((i+.5+fill/2)*s[-1]/n);t=b-a;nn=np.array([-t[1],t[0]])/max(np.linalg.norm(t),1e-6);a,b=a-nn*slant,b+nn*slant;eye(S,*(a-t*.10));eye(S,*(b+t*.10));lace(S,[a,(a+b)/2,b],w,high)
ang=lambda P,f:np.array([np.interp(f,np.linspace(0,1,len(spline(P))),spline(P)[:,k]) for k in(0,1)])
# the palm pad is stitched down with a long rawhide lace that runs from the little finger, under the heel, up to the thumb
dashes(F,[(-7.9,10.6),(-8.0,5.5),(-7.1,1.0)],1.75);dashes(F,[(-6.2,-.75),(-2.4,-1.15),(1.8,-1.15),(5.4,-.85)],1.55,.60,slant=.12);dashes(F,[(8.1,.9),(10.3,3.5),(12.4,6.6)],1.7)
# finger tips tied together: one lace across the tops
for i in range(3):
    a,b=np.array(FING[i+1][3]),np.array(FING[i][3]);a=a+[0,-1.55];b=b+[0,-1.55];c=(a+b)/2;q=(b-a)/np.linalg.norm(b-a);yy=np.array([-q[1],q[0]])
    for o in(0,-1.25):
        p0,p1=c-q*1.12+yy*o,c+q*1.12+yy*o;eye(F,*p0);eye(F,*p1);lace(F,[p0,c+yy*o,p1],.17,.15)
dashes(F,[(-8.0,21.6),(-7.95,18.6)],1.4);
# the web is laced to the first finger and to the thumb
for y in np.linspace(11.2,22.0,7):
    x=np.interp(y,ys[::-1],wl[::-1,0]);
    eye(F,x-.75,y-.15);eye(F,x+.62,y+.2);lace(F,[(x-.75,y-.15),(x,y+.08),(x+.62,y+.2)],.18,.16)
for y in np.linspace(10.6,20.6,7):
    x=np.interp(y,ys[::-1],wr[::-1,0]);eye(F,x+.85,y-.3);eye(F,x-.60,y+.15);lace(F,[(x+.85,y-.3),(x,y),(x-.60,y+.15)],.18,.16)
dashes(F,[(10.4,22.7),(12.4,22.45),(14.6,22.1)],1.25,.6);
thread(F,np.where((dw>body)&(dw>0)&~corded&(np.abs(X-mid)<1.3)&(Y>14),dw,9),Y,.28,.34,.036)
# stitched edges
ins=np.clip(inside,0,9);thread(F,ins,np.arctan2(Y-10,X-4)*14,.42,.34,.040,((Y<4)|(Y>19)|(X<-6))*(dw<0)*1.)
d1,a1,_=near([(-7.2,9.8),(-6.9,4.5),(-5.2,1.2),(0,.5),(5.2,1.0),(7.3,3.6),(6.9,8)]);thread(F,d1,a1,.0,.30,.038,.9)
th_d=TT[0];thread(F,np.where(dt>0,dt,9),TT[1]*25,.75,.34,.038,(Y>8)*(dw<0)*(df<0)*1.)
# ---------- back
wv,gr=leather(8);hand=poly([(-8.2,8.2),(-8.3,3.5),(-7.2,-.4),(0,-1.4),(7.2,-.4),(9.0,3),(8.8,6.4),(5,9.2),(-3,9.4)]);dh=sdf(hand)
fin=np.where(Y>6.5,1.,0)*(df>0);Bk.h+=.9*edge(inside,1.05)+wv+gr;Bk.h+=.55*edge(np.where(dfs>0,dfs,0),1.9)*sm(Y,7,11)*(dt<df);Bk.h+=.6*edge(np.clip(dt,0,9),2.4)*(dt>df)*(dw<dt);Bk.h-=.50*np.exp(-(gap/.20)**2)*(df>0)*sm(Y,8,12)*(dt<df)
Bk.m[:]=2;Bk.m[(dw>body)&(dw>0)]=1;Bk.m[(dw>body)&(dw>0)&corded]=3;Bk.m[dt>np.maximum(df,0)]=1;Bk.m[hand&(Y<7.5)&(dt<2.2)]=1
# welting: a thin raised cord down both sides of every finger, in the darker leather
for k in range(4):
    for e in(.62,):
        d=np.where((own==k)&(Y>8.5)&(dt<df)&(dw<df),np.abs(dfs-e),9);w=.16;on=d<w;Bk.h+=np.where(on,.13*np.sqrt(np.clip(1-(d/w)**2,0,1)),0);Bk.h-=.05*np.exp(-((d-w)/.1)**2)*(d<1);Bk.m[on]=1
d=np.where((dt>df)&(dt>dw)&(Y>6),np.abs(dt-.7),9);on=d<.16;Bk.h+=np.where(on,.13*np.sqrt(np.clip(1-(d/.16)**2,0,1)),0);Bk.m[on]=2
for k in range(4):thread(Bk,np.where((own==k)&(Y>9)&(dt<df)&(dw<df),dfs,9),ST[k][1]*19+ (X>np.interp(Y,[p[1] for p in FING[k]],[p[0] for p in FING[k]]))*.17,1.0,.34,.038)
# the opening over the knuckles of the first finger, and the strap with its patch
op=poly([(-6.4,6.9),(-2,7.9),(3.4,7.9),(7.4,6.4),(7.0,4.2),(3,4.5),(-2,4.6),(-6.2,4.0)]);do=sdf(op);Bk.m[do>0]=5;Bk.dark*=np.where(do>0,.20,1-.45*np.exp(-(np.clip(-do,0,9)/.35)**2));Bk.h-=.9*sm(do,-.05,.5);Bk.h+=.14*np.exp(-((do+.30)/.20)**2);thread(Bk,-do,np.arctan2(Y-6,X)*9,.62,.32,.038,(dh>.2)*1.)
st=np.minimum(2.05-np.abs(Y-1.35-.012*(X)**2*.6),sdf(hand)+.5);Bk.h+=.30*edge(np.clip(st,0,9),.35)*(st>0);Bk.m[st>0]=2;Bk.dark*=1-.35*np.exp(-(np.clip(-st,0,9)/.22)**2)*(st<0);thread(Bk,np.where(st>0,st,9),X,.28,.32,.038)
pd=np.minimum(1.35-np.abs(Y-1.5),3.3-np.abs(X-.2));pd=np.where((np.abs(Y-1.5)>.9)&(np.abs(X-.2)>2.85),.45-np.hypot(np.abs(Y-1.5)-.9,np.abs(X-.2)-2.85),pd);Bk.h+=.10*edge(np.clip(pd,0,9),.15)*(pd>0);Bk.m[pd>0]=6
for a_,b_ in(((9.6,1.6),(10.8,3.6)),((-8.0,2.2),(-8.3,5.0))):dashes(Bk,[a_,tuple((np.array(a_)+b_)/2),b_],1.3)
for i in range(3):
    a,b=np.array(FING[i+1][3]),np.array(FING[i][3]);a=a+[0,-1.55];b=b+[0,-1.55];c=(a+b)/2;q=(b-a)/np.linalg.norm(b-a)
    lace(Bk,[c-q*1.05,c,c+q*1.05],.18,.5)
for y in np.linspace(12,22,6):
    x=np.interp(y,ys[::-1],wl[::-1,0]);lace(Bk,[(x-.8,y),(x,y+.1),(x+.6,y+.25)],.18,.3)
for y in np.linspace(11,20.4,6):
    x=np.interp(y,ys[::-1],wr[::-1,0]);lace(Bk,[(x+.85,y-.3),(x,y),(x-.6,y+.1)],.18,.3)
# lettering pressed into the palm, and on the patch
FD=H+'fonts/';fonts=[os.path.join(a,f) for a,_,c in os.walk(FD) for f in c];yt='/tmp/yt.ttf'
def words(t,x,y,size,font,rot=0):
    im=Image.new('L',(N,N));d=ImageDraw.Draw(im);f=ImageFont.truetype(font,int(size*PX));w=d.textbbox((0,0),t,font=f);l=Image.new('L',(w[2]-w[0]+20,w[3]-w[1]+20));ImageDraw.Draw(l).text((10-w[0],10-w[1]),t,font=f,fill=255);l=l.rotate(rot,expand=True,resample=3);im.paste(l,(int((x-X0)*PX-l.width/2),int((Y1-y)*PX-l.height/2)));return np.array(im)/255.
if os.path.exists(yt):
    w=words('Basepaths',-.2,4.1,1.75,yt,4);F.h-=.075*gf(w,1.2);F.dark*=1-.50*w
    w=words('Basepaths',.2,1.5,1.35,yt)[:,::-1] if 0 else words('Basepaths',.2,1.5,1.45,yt);w=w[:,::-1];k=int(round((.2-X0)*PX*2-N));w=np.roll(w,k,1);Bk.h+=.05*gf(w,.8);Bk.tone+=w*9          # seen from behind, left and right change places
# ---------- pictures
def maps(S,flip):
    h=gf(S.h,.7);gy,gx=np.gradient(h*PX);nx,ny=-gx,gy;l=np.sqrt(nx*nx+ny*ny+1);cav=np.clip(1-np.clip(gf(h,9)-h,0,.3)*2.2,.25,1)*np.clip(1-np.clip(gf(h,30)-h,0,.4)*.9,.45,1);return nx/l,ny/l,np.clip(S.dark*cav,0,1),S.m,S.tone
LAB={1:0,2:64,3:128,4:0,5:0,6:192,7:160}
def out(S):
    nx,ny,ao,m,t=maps(S,0);bad=~mask;i=edt(bad,return_distances=False,return_indices=True);q=lambda a:a[i[0],i[1]]
    lab=np.select([m==2,m==3,m==6,m==7],[85,170,255,170],0);lab=np.where((m==6)&(t>4),0,lab);n_=np.stack([nx*.5+.5,ny*.5+.5,ao],2)*255;return np.stack([q(n_[...,k]) for k in range(3)],2).round().astype('u1'),np.stack([q(1.*((m==1)|(m==5))),q(1.*(m==2)),q(1.*((m==3)|(m==7))+1.*((m==6)&(t>4))),],2),q(1.*(m==6))
a,la,pa=out(F);b,lb,pb=out(Bk);nm=np.hstack([a,b])
# what it's made of: red second leather, green lace and thread, blue the patch
mm=np.hstack([np.stack([l[...,1],l[...,2],p],2) for l,p in((la,pa),(lb,pb))])*255
if __name__=='__main__':
    O=H+'drill3d/pro/';sz=(2048,1024);Image.fromarray(nm).resize(sz,3).save(O+'glove_n.webp',quality=92,method=6);Image.fromarray(mm.astype('u1')).resize(sz,3).save(O+'glove_m.webp',quality=86,method=6);print('pictures',os.path.getsize(O+'glove_n.webp')//1024,os.path.getsize(O+'glove_m.webp')//1024,'KB')
    # ---------- the shape
    def bend(x,y):
        """how far the middle of the leather comes forward: a deep pocket under the web, fingers and thumb curling over it"""
        dx,dy=x-7.5,y-12.0;z=-1.9+np.where(dy>0,.030*dy**2,.0155*dy**2)+np.where(dx<0,.0125*dx**2,.056*dx**2);z=z-.0006*np.maximum(dy,0)**3;return z+.25*np.sin(np.clip((y-14)/12,0,1)*3.14)*np.cos((x+2)*1.38)*.0
    from skimage.measure import find_contours,approximate_polygon
    pts=[];cont=[]
    g=gf(np.where(mask,np.minimum(inside,.5),np.maximum(-sdf(~mask)*0-.3,-.3)).astype(float),1.5)
    for c in find_contours(np.pad(mask.astype(float),1),.5):
        if len(c)<60:continue
        c=c-1;s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(c,axis=0),axis=1))];n=max(8,int(s[-1]/PX/.34));q=np.linspace(0,s[-1],n,endpoint=False);cc=np.stack([gf(c[:-1,k],4,mode='wrap') for k in(0,1)],1);cc=np.vstack([cc,cc[:1]]);p=np.stack([np.interp(q,s,cc[:,k]) for k in(0,1)],1);cont.append(np.c_[X0+(p[:,1]+.5)/PX,Y1-(p[:,0]+.5)/PX])
    rim=np.vstack(cont);S=.42;gx,gy=np.meshgrid(np.arange(X0,X1,S),np.arange(Y0,Y1,S*.866));gx[1::2]+=S/2;G=np.c_[gx.ravel(),gy.ravel()];at=lambda f,p:mc(f,[(Y1-p[:,1])*PX-.5,(p[:,0]-X0)*PX-.5],order=1,mode='nearest')
    ins_=at(np.where(mask,edt(mask)/PX,-1.),G);G=G[ins_>.20]
    ring=[]      # a second row just inside the edge, where it rolls over
    for c in cont:
        t=np.roll(c,-1,0)-np.roll(c,1,0);nn=np.c_[-t[:,1],t[:,0]]/np.linalg.norm(t,axis=1)[:,None]
        for sg in(1,-1):
            q=c+nn*.16*sg;k=at(edt(mask)/PX,q)
            if np.median(k)>.05:ring.append(q[k>.05])
    R_=np.vstack(ring);G=G[cKDTree(R_).query(G)[0]>.20];P=np.vstack([rim,R_,G]);nr=len(rim);t=Delaunay(P).simplices;ce=P[t].mean(1);t=t[at(mask.astype(float),ce)>.5];q_=P[t[:,1]]-P[t[:,0]];w_=P[t[:,2]]-P[t[:,0]];ar=q_[:,0]*w_[:,1]-q_[:,1]*w_[:,0];t=t[np.abs(ar)>1e-4];ar=ar[np.abs(ar)>1e-4];t[ar<0]=t[ar<0][:,[0,2,1]]
    used=np.unique(t);mp=-np.ones(len(P),int);mp[used]=np.arange(len(used));P=P[used];t=mp[t];isr=used<nr
    def thick(S_,p):return at(gf(S_.h,5),p)
    z0=bend(P[:,0],P[:,1]);tf=np.where(isr,0,thick(F,P));tb=np.where(isr,0,thick(Bk,P))
    # his hand is inside: the back stands out over it, and the thumb's back is round
    hb=at(gf(1.*hand,25),P);tb=tb+np.where(isr,0,1.35*hb*sm(P[:,1],9.5,5)+.5*hb)
    # push along the bent sheet's own direction, so the curled parts keep their thickness
    e=.05;gx_=(bend(P[:,0]+e,P[:,1])-bend(P[:,0]-e,P[:,1]))/(2*e);gy_=(bend(P[:,0],P[:,1]+e)-bend(P[:,0],P[:,1]-e))/(2*e);nn=np.c_[-gx_,-gy_,np.ones(len(P))];nn/=np.linalg.norm(nn,axis=1)[:,None];M=np.c_[P,z0]
    # bending must not stretch the fingers: shorten how far the curled ends reach sideways
    f3,b3=M+nn*tf[:,None],M-nn*(tb+.02)[:,None];n=len(P);V=np.vstack([f3,b3]);TR=np.vstack([t,t[:,[0,2,1]]+n])
    uvf=np.c_[(P[:,0]-X0)/(X1-X0)*.5,(Y1-P[:,1])/(Y1-Y0)];UV=np.vstack([uvf,uvf+[.5,0]])
    # rim points are one and the same on both sides for shading
    fn=np.cross(V[TR[:,1]]-V[TR[:,0]],V[TR[:,2]]-V[TR[:,0]]);NN=np.zeros_like(V)
    for k in range(3):np.add.at(NN,TR[:,k],fn)
    i=np.where(isr)[0];s_=NN[i]+NN[i+n];NN[i]=s_;NN[i+n]=s_;NN/=np.linalg.norm(NN,axis=1)[:,None]+1e-9
    # loose lace ends: knots at the thumb, the little finger and the web, the way a real glove has them
    def tube(L,r0,r1=None,m=6):
        L=np.array(L,float);d=np.gradient(L,axis=0);d/=np.linalg.norm(d,axis=1)[:,None];u=np.cross(d,[.3,.2,.9]);u/=np.linalg.norm(u,axis=1)[:,None];v=np.cross(d,u);a=np.arange(m)/m*2*np.pi;r=np.linspace(r0,r1 or r0,len(L));Q=L[:,None]+(u[:,None]*np.cos(a)[None,:,None]+v[:,None]*np.sin(a)[None,:,None]*.55)*r[:,None,None];Nn=u[:,None]*np.cos(a)[None,:,None]*.6+v[:,None]*np.sin(a)[None,:,None];Nn/=np.linalg.norm(Nn,axis=2)[:,:,None]
        k=len(L);T_=[(i*m+j,i*m+(j+1)%m,(i+1)*m+j) for i in range(k-1) for j in range(m)]+[(i*m+(j+1)%m,(i+1)*m+(j+1)%m,(i+1)*m+j) for i in range(k-1) for j in range(m)];return Q.reshape(-1,3),Nn.reshape(-1,3),np.array(T_)
    def curl(p,q,sag,wob,n=12,seed=0):u=np.linspace(0,1,n)[:,None];p,q=np.array(p,float),np.array(q,float);r=np.random.RandomState(seed);w=r.uniform(-1,1,3)*wob;return p*(1-u)+q*u+np.array([0,-1,0])*sag*np.sin(np.pi*u*.9)+w*np.sin(u*6.0+seed)
    zz=lambda x,y:float(bend(np.array([x]),np.array([y]))[0]);ends=[]
    for (x,y),q,sg,wb,sd in(((-8.7,2.6),(-3.0,-2.2,-1.5),.3,.35,1),((-8.7,3.4),(-3.6,-.2,-2.2),.5,.35,2),((17.9,19.0),(3.0,1.5,1.0),-.2,.3,3),((17.9,18.2),(3.3,-.6,.4),.3,.3,4),((9.9,1.1),(2.3,-2.3,-1.3),.2,.3,5),((10.4,1.7),(2.9,-1.3,-1.9),.3,.3,6),((12.4,23.6),(.9,2.6,.5),-.1,.25,7),((11.7,23.7),(-.5,2.7,1.2),-.1,.25,8)):
        z=zz(x,y)-.3;p=np.array([x,y,z]);ends.append(tube(curl(p,p+q,sg,wb,seed=sd),.17,.13));ends.append(tube([p+[-.28,-.1,-.05],p+[0,.06,.15],p+[.28,.1,-.05]],.26))
    c=len(V);Ps=[V];Ns=[NN];Ts=[TR];Us=[UV];ao=[np.ones(len(V))]
    for a_,b_,t_ in ends:Ps.append(a_);Ns.append(b_);Ts.append(t_+c);Us.append(np.full((len(a_),2),-1.));ao.append(np.full(len(a_),.95));c+=len(a_)
    V,NN,TR,UV,ao=np.vstack(Ps),np.vstack(Ns),np.vstack(Ts),np.vstack(Us),np.concatenate(ao)
    # onto his hand
    rig=json.load(open(W_+'rig.json'));hf=[np.array(x) for x in rig['hand']['L']];wr,a,fw,pn=hf;B_=np.stack([a,fw,pn]);size=.0100;off=wr+fw*.012-pn*.002;BN=rig['bones'];W=np.zeros((len(V),len(BN)));u,vv=V[:,0],V[:,1]
    side=sm(u,7.2,13.2);fin=sm(vv,7,14)*(1-side);W[:,BN.index('f11L')]=side;W[:,BN.index('f31L')]=fin;W[:,BN.index('handL')]=1-W.sum(1)
    if np.linalg.det(B_)<0:TR=TR[:,[0,2,1]]
    np.savez(W_+'glove.npz',P=off+(V*size)@B_,N=NN@B_,uv=UV,W=W,T=TR,ao=ao,R=V/20.);print('glove',len(V),'points',len(TR),'triangles')
