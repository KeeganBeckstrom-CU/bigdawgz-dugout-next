"""After `sets.py field|room nograss band`: lays the newly rendered part (the trees, or the view from the window) into the full picture, fading at its edges. python band.py field|room OLD.exr"""
import sys,numpy as np;from exr import load
W='/home/user/w/set/';n=sys.argv[1];a=load(sys.argv[2]).astype('f4');b=load(W+n+'_band.exr').astype('f4')[...,:3];h,w=a.shape[:2];v=(1-(np.arange(h)+.5)/h)[:,None];u=((np.arange(w)+.5)/w)[None];C=lambda x:np.clip(x,0,1)
k=C((v-.459)/.006)*C((.656-v)/.02)*(u>=0) if n=='field' else C((v-.428)/.006)*C((.602-v)/.006)*C((u-.138)/.003)*C((.288-u)/.003)
np.save(W+n+'_join.npy',a[...,:3]*(1-k[...,None])+b*k[...,None]);print('ok',a.shape,b.shape)
