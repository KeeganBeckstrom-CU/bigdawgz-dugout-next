"""Turns Blender's pictures of the places into what the page loads: webp pictures and set.json (light from every side, the sun)."""
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from exr import *;from PIL import Image,ImageFilter;import json
W=os.environ.get('WORK','/home/user/w');OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../test/assets/drill3d/');S={};TURF=2.3
KN=np.array([.282095]+[.488603]*3+[1.092548]*2+[.315392]+[1.092548]+[.546274]);AK=np.array([1]+[2/3]*3+[.25]*5)
def basis(x,y,z):return np.stack([1+0*x,y,z,x,x*y,y*z,3*z*z-1,x*z,x*x-y*y],-1)
def dirs(h,w):
    u=(np.arange(w)+.5)/w;v=(np.arange(h)+.5)/h;a=(u-.5)*2*np.pi;e=(.5-v)*np.pi;A,E=np.meshgrid(a,e);return np.stack([np.sin(A)*np.cos(E),np.sin(E),-np.cos(A)*np.cos(E)],-1),np.cos(E)*(2*np.pi/w)*(np.pi/h)
def save(a,n,span,q=84,size=None):
    im=Image.fromarray((np.clip(a/span,0,1)**(1/2.2)*255+.5).astype('u1'));
    if size:im=im.resize(size,Image.LANCZOS)
    if n=='pano_cage':   # Blender's leftover colour speckle in the dark wall: smooth the colour, keep the detail, and compress it less
        y,cb,cr=im.convert('YCbCr').split();f=ImageFilter.GaussianBlur(5);g=np.array(im).astype(float);m=Image.fromarray(((g.max(2)-g.min(2)<38)*255).astype('u1')).filter(ImageFilter.GaussianBlur(3));im=Image.merge('YCbCr',(y,Image.composite(cb.filter(f),cb,m),Image.composite(cr.filter(f),cr,m))).convert('RGB');q=93
    if n=='pano_room':q=95   # plain walls show every block of a strong compression
    im.save(OUT+n+'.webp',quality=q,method=6);print(n,os.path.getsize(OUT+n+'.webp'))
def go(k,span,sun,sunC,top=None,**o):
    j=W+'/set/%s_join.npy'%k;a=(np.load(j) if os.path.exists(j) else load(W+'/set/%s.exr'%k)).astype(float);h,w=a.shape[:2];D,dw=dirs(h,w)
    if k=='cage':a*=1+(TURF-1)*(np.clip((a[...,1]/(np.maximum(a[...,0],a[...,2])+1e-5)-1.12)/.12,0,1)*(D[...,1]<0))[...,None]     # the turf came out of Blender too dark to read
    L=np.minimum(a,60);sd=np.array(sun,float);sd/=np.linalg.norm(sd)
    if top:   # indoors the lamps overhead act as one soft lamp for the shadows; take its share out of the rest
        m=(D@sd)>top[0];E=(L*(m*dw*(D@sd))[...,None]).sum((0,1))/np.pi;sunC=E*top[1];L=np.where(m[...,None],L*(1-top[1]),L)
    B=basis(*np.moveaxis(D,-1,0));c=np.einsum('hwb,hwc,hw->bc',B,L,dw)*(KN*KN*AK)[:,None];c=c*(1-o.get('grey',0))+c.mean(1)[:,None]*o.get('grey',0);o.pop('grey',0);S[k]=dict(id=k,sun=sd.round(4).tolist(),sunC=np.round(sunC,4).tolist(),sh=c.ravel().round(4).tolist(),span=span,**{'from':[0,1.35,0],**o});print(k,'sunC',np.round(sunC,3),'up',(basis(0.,1.,0.)@c).round(3),'down',(basis(0.,-1.,0.)@c).round(3));save(a,'pano_'+k,span,78,(4096,2048) if w>=4999 else None)
e,b=np.radians(43),np.radians(-128);sun=(np.cos(e)*np.cos(b),np.sin(e),-np.cos(e)*np.sin(b))
do=sys.argv[1:] or ['field','cage','room']
old=json.load(open(OUT+'set.json')) if os.path.exists(OUT+'set.json') else {};S.update(old)
if 'field' in do:go('field',1.4,sun,(2.9/np.pi,2.9*.93/np.pi,2.9*.82/np.pi),floor='grass',tile=8,rim=11,blur=.6,amb=.55,soft=2.2,grey=.45,exp=1.32,inside=0,box=[-6,6,-4,6]);save(load(W+'/set/grass.exr'),'floor_grass',1.4,78);save(load(W+'/set/dirt.exr')*1.25,'floor_dirt',1.4,78)
if 'cage' in do:go('cage',2.2,(.22,1,.30),None,(.55,.62),floor='turf',tile=8,rim=7,blur=0,amb=.75,soft=9,exp=1.7,inside=1,box=[-6,6,-4,6.5],high=4.2);save(load(W+'/set/turf.exr')*TURF,'floor_turf',2.2,78)
if 'room' in do:go('room',1.6,(-.55,.80,.35),None,(.35,.60),floor='wood',tile=5,rim=6,blur=0,amb=.75,soft=9,exp=1.25,inside=1,box=[-3.6,3.6,-2.6,4.5],high=2.7);save(load(W+'/set/wood.exr'),'floor_wood',1.6,84)
json.dump(S,open(OUT+'set.json','w'))
