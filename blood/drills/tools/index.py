"""Lists every clip for the review page: python3 index.py  (writes test/drill-review/clips.js)"""
import json,glob,os,zlib
H=os.path.dirname(os.path.abspath(__file__));R=H+'/../../../test/';D=json.load(open(H+'/../drills.json'));N=json.load(open(H+'/../notes.json'));S=json.load(open(H+'/../thumbs.json')) if os.path.exists(H+'/../thumbs.json') else {}
ORDER=['throw','pitch','hit','field','of','catch','run','arm','ath','fun'];o=[]
# plays tied to where the bases are, or to right-handed positions: the left-handed view would teach them wrong
RIGHTY='f8 f9a f9b f11 p9 v16c v33 v37 v38 v42 v44 v58 v68 g2 o3 o5'.split()
V=json.load(open(H+'/../versions.json'))
def ver(j):
    """changes only when the move or the words do, so a repack never undoes a review"""
    h=j.get('h','')+'%x'%zlib.crc32(json.dumps(j['steps']).encode())
    if V.get(j['id'],[0])[0]!=h:V[j['id']]=[h,'%x'%(zlib.crc32(h.encode())&0xffffff)]
    return V[j['id']][1]
for f in glob.glob(R+'assets/drill3d/clips/*.json'):
    j=json.load(open(f));d=D['drills'][j['drill']];o.append(dict(id=j['id'],d=j['drill'],n=j['name'],l=j['len'],c=d['c'],v=ver(j),**({'r':1} if d['c'] in('catch','run') or j['id'] in RIGHTY else {}),**({'note':N[j['id']]} if j['id'] in N else {})))
for x in o:
    # a video that held several drills, or steps that only said "follow the video": this clip gets its own steps
    if x['id']!=x['d'] or x['id'] in ('a6','a8'):x['steps']=list(dict.fromkeys(q[2] for q in json.load(open(R+'assets/drill3d/clips/%s.json'%x['id']))['steps']))+(['5 throws, medium effort.'] if x['id']=='a6' else [])
key=lambda x:(ORDER.index(x['c']) if x['c'] in ORDER else 99,x['d'][0],int(''.join(q for q in x['d'] if q.isdigit())),x['id']);o.sort(key=key);use={x['d'] for x in o};cnt={}
for x in o:cnt[x['d']]=cnt.get(x['d'],0)+1
left=[dict(id=k,n=v['n'],v=v['v']) for k,v in D['drills'].items() if v['v'] and k not in use];none=[dict(id=k,n=v['n']) for k,v in D['drills'].items() if not v['v'] and k not in use]
open(R+'drill-review/clips.js','w').write('window.DR='+json.dumps(dict(cat={k:D['cat'][k] for k in ORDER},clips=o,drills={k:dict(n=D['drills'][k]['n'],steps=D['drills'][k]['steps'],cues=D['drills'][k]['cues'],eq=D['drills'][k]['eq'],v=D['drills'][k]['v']) for k in use},left=left,none=none),ensure_ascii=False,separators=(',',':'))+';\n')
print(len(o),'clips for',len(use),'drills; left alone',[x['id'] for x in left],'no video, no clip',[x['id'] for x in none])
json.dump(V,open(H+'/../versions.json','w'),indent=0)
