"""Works out the kicked-up dirt again for clips already built, without the cloth. dust.py [ids]"""
import sys,os,json,importlib
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../art');sys.path.insert(0,D);O=os.path.join(D,'../../../test/assets/drill3d/clips/')
from multiprocessing import Pool
def one(x):
    mod,i=x
    try:
        import clip,numpy as np;importlib.import_module(mod);f=O+i+'.json';j=json.load(open(f))
        if j.get('floor')!='dirt':return
        d=clip.ALL[i][2]();got={}
        # the clock only: the same steps make() takes
        class Stop(Exception):pass
        def grab(men,things,floor,ts,fps=30):got['d']=keep(men,things,floor,ts,fps);raise Stop
        keep=clip.dust;clip.dust=grab;dr=clip.drape;clip.drape=lambda *a:None
        try:clip.make(i,j['name'],**d)
        except Stop:pass
        finally:clip.dust=keep;clip.drape=dr
        for k in('puffs','act'):j.pop(k,None)
        j.update(got.get('d') or {});json.dump(j,open(f,'w'),separators=(',',':'));return i+' %d'%len(j.get('puffs',[]))
    except Exception as e:return i+' ERR '+repr(e)[:200]
if __name__=='__main__':
    import re,glob;J=[(os.path.basename(f)[:-3],m) for f in sorted(glob.glob(D+'/d_*.py')) for m in re.findall(r"clip\('(\w+)'",open(f).read())]
    if len(sys.argv)>1:J=[x for x in J if x[1] in sys.argv[1:]]
    with Pool(int(os.environ.get('N',4))) as p:
        for r in p.imap_unordered(one,J,chunksize=2):
            if r:print(r,flush=True)
