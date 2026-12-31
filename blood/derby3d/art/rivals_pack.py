"""Puts the cut-outs from rivals_shoot.js where the games look for them:  python rivals_pack.py <site>/assets/arcade/rivals"""
import sys,os;from PIL import Image
import rivals_ids as I;o=sys.argv[1];os.makedirs(o,exist_ok=True);F=Image.new('RGBA',(6*160,3*160),(0,0,0,0))
for k,i in enumerate(I.IDS):
    m=Image.open('out/shots/%s.png'%i).convert('RGBA');a=m.split()[3];w,h=m.size
    m.save('%s/%s.webp'%(o,i),quality=86,method=6)
    s=int(w*.60);x=(w-s)//2;c=m.crop((x,-int(s*.05),x+s,s-int(s*.05))).resize((160,160),Image.LANCZOS);F.paste(c,(k%6*160,k//6*160))
F.save(o+'/faces.webp',quality=84,method=6);print({f:os.path.getsize(o+'/'+f)//1024 for f in sorted(os.listdir(o))})
