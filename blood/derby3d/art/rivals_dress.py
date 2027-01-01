"""Puts the uniforms from rivals_dress.js on the rivals' pictures, keeping each face:  python rivals_dress.py <site>/assets/arcade/rivals"""
from PIL import Image,ImageFilter
import numpy as np,glob,os,sys
R=sys.argv[1]+'/'
os.makedirs('out/dress/old',exist_ok=True);os.makedirs('out/dress/new',exist_ok=True)
ids=sorted(f.split('/')[-1][:-5] for f in glob.glob(R+'*.webp') if 'faces' not in f)
for i,k in enumerate(ids):
    keep='out/dress/old/%s.webp'%k
    if not os.path.exists(keep): open(keep,'wb').write(open(R+k+'.webp','rb').read())
    old=Image.open(keep).convert('RGBA')
    Q=[Image.open('out/dress/%s_%s.png'%(k,c)).convert('RGBA') for c in 'nwkst']
    W,H=old.size;y1=Q[0].size[1];Q=[q.crop((0,y1-H,W,y1)) for q in Q]
    N,Wt,Bk,S1,S0=[np.array(q).astype(float) for q in Q];O=np.array(old).astype(float)
    jer=np.abs(Wt[:,:,:3]-Bk[:,:,:3]).max(2)>50;top=np.where(jer.sum(1)>4)[0].min()
    sk=np.clip(np.abs(S1[:,:,:3]-S0[:,:,:3]).max(2)/70,0,1)
    yy=np.mgrid[0:H,0:W][0];m=np.where(yy>=top-1,(1-sk)*(N[:,:,3]>8),0)
    mx,mn=O[:,:,:3].max(2),O[:,:,:3].min(2);white=(mn>120)&((mx-mn)<mx*.16)
    m=np.where((yy>=top+6)&white,1,m);m=np.where((yy>=top+6)&(N[:,:,3]<8),1,m)
    M=np.array(Image.fromarray((m*255).astype('uint8')).filter(ImageFilter.GaussianBlur(.5)))/255.
    out=O*(1-M[:,:,None])+N*M[:,:,None];im=Image.fromarray(np.clip(out,0,255).astype('uint8'),'RGBA');im.save('out/dress/new/%s.png'%k)
import rivals_ids as I
F=Image.new('RGBA',(960,480),(0,0,0,0))
for k,i in enumerate(I.IDS):
    m=Image.open('out/dress/new/%s.png'%i);w,h=m.size;m.save(R+i+'.webp',quality=86,method=6)
    s=int(w*.60);x=(w-s)//2;c=m.crop((x,-int(s*.05),x+s,s-int(s*.05))).resize((160,160),Image.LANCZOS);F.paste(c,(k%6*160,k//6*160))
F.save(R+'faces.webp',quality=84,method=6)
