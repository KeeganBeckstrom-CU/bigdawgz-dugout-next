"""Works out the kicked-up dirt and the sounds again for clips already built, without the cloth. dust.py [ids]"""
import sys,os,json,importlib
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../art');sys.path.insert(0,D);O=os.path.join(D,'../../../test/assets/drill3d/clips/')
from multiprocessing import Pool
def one(x):
    mod,i=x
    try:
        import clip,numpy as np;importlib.import_module(mod);f=O+i+'.json';j=json.load(open(f))
        d=clip.ALL[i][2]();got={}
        # the clock only: the same steps make() takes
        class Stop(Exception):pass
        def grab(men,things,floor,ts,fps=30):got['d']=dict(keep(men,things,floor,ts,fps) or {},snd=clip.noises(men,things,ts,fps));raise Stop
        keep=clip.dust;clip.dust=grab;dr=clip.drape;clip.drape=lambda *a:None
        try:clip.make(i,j['name'],**d)
        except Stop:pass
        finally:clip.dust=keep;clip.drape=dr
        for k in('puffs','act','snd'):j.pop(k,None)
        j.update({k:v for k,v in (got.get('d') or {}).items() if v});json.dump(j,open(f,'w'),separators=(',',':'));return i+' %d'%len(j.get('puffs',[]))+' '+' '.join('%s@%s/%s'%(x[1],x[0],x[2]) for x in j.get('snd',[]) if x[1]!='step')+' steps %d'%sum(x[1]=='step' for x in j.get('snd',[]))
    except Exception as e:return i+' ERR '+repr(e)[:200]
if __name__=='__main__':
    import glob,clip;J=[]
    for f in sorted(glob.glob(D+'/d_*.py')):importlib.import_module(os.path.basename(f)[:-3])
    J=[(v[2].__module__,k) for k,v in clip.ALL.items()]
    if len(sys.argv)>1:J=[x for x in J if x[1] in sys.argv[1:]]
    with Pool(int(os.environ.get('N',4))) as p:
        for r in p.imap_unordered(one,J,chunksize=2):
            if r:print(r,flush=True)
