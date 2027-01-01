import sys,os,json,importlib,numpy as np
D='/home/user/bigdawgz-dugout-next/blood/drills/art';sys.path.insert(0,D)
from multiprocessing import Pool
def one(x):
    mod,i=x
    try:
        import clip;importlib.import_module(mod);d=clip.ALL[i][2]();o={};import mo;x=max(mo.DROPS or [(0,0)]);o['drop']=np.array(x);mo.DROPS.clear();print(i,mo.STEPS,flush=True) if mo.STEPS else 0;mo.STEPS.clear();print(i,mo.CLEAR,flush=True) if getattr(mo,'CLEAR',0) else 0;mo.CLEAR.clear()
        for k,m in enumerate(d['men']):
            P,M=m['a'].fk();o['P%d'%k]=P.astype('f4');o['M%d'%k]=M.astype('f4')
        o['shots']=np.array([[s.t0,s.t1] for s in d['shots']]);o['who']=np.array([str(s.who) for s in d['shots']]);np.savez('/tmp/fk/%s.npz'%i,**o);return i
    except Exception as e:return i+' ERR '+repr(e)[:100]
if __name__=='__main__':
    J=[(m,i) for m,i in json.load(open('/tmp/mods.json')) if not os.path.exists('/tmp/fk/%s.npz'%i)]
    if len(sys.argv)>1:J=[(m,i) for m,i in json.load(open('/tmp/mods.json')) if i in sys.argv[1:]]
    with Pool(4) as p:
        for r in p.imap_unordered(one,J,chunksize=2):
            if 'ERR' in r:print(r,flush=True)
    print('DONE')
