"""After `sets.py field nograss band`: lays the newly rendered strip (fence and trees) into the full picture, fading at its edges. python band.py OLD.exr"""
import sys,numpy as np;from exr import load
W='/home/user/w/set/';a=load(sys.argv[1]).astype('f4');b=load(W+'field_band.exr').astype('f4')[...,:3];h=len(a);v=1-(np.arange(h)+.5)/h;k=np.clip((v-.459)/.006,0,1)*np.clip((.656-v)/.02,0,1);np.save(W+'field_join.npy',a[...,:3]*(1-k[:,None,None])+b*k[:,None,None]);print('ok',a.shape,b.shape)
