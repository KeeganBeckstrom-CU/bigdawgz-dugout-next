# Lists anything that jumps (faster than 45 m/s for a frame) while a camera is on it. jump.py MODULE...
import sys,importlib,numpy as np
sys.path.insert(0,'/home/user/bigdawgz-dugout-next/blood/drills/art')
import clip
n=0
M=sys.argv[1:]
for m in M: importlib.import_module(m)
for id,v in sorted(clip.ALL.items()):
    f=v[2]
    if f.__module__ not in M: continue
    try:d=f()
    except Exception as e:print(id,'ERR',e);continue
    for j,B in enumerate(d.get('things',[])):
        if B.n<3:continue
        s=np.linalg.norm(np.diff(B.p,axis=0),axis=1)*clip.FPS;on=(B.on[1:]>0)&(B.on[:-1]>0);k=np.where(on&(s>45))[0]
        k=[i for i in k if any(S.t0<=i/clip.FPS and (i+1)/clip.FPS<=S.t1 for S in d['shots'])]
        if len(k):print(id,B.kind,j,'t=%.2f'%(k[0]/clip.FPS),'%.0f m/s'%s[k[0]],B.p[k[0]].round(2),B.p[k[0]+1].round(2),len(k),flush=True)
print(M,'ok')
