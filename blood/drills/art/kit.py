"""Copies the player and the props into the site"""
from clip import *;import shutil
from shapes import TAB
json.dump(dict(joints=[round(float(x),5) for x in BH.ravel()],shapes=[round(float(x),4) for x in TAB.ravel()],parts=rig['parts']),open(OUT+'kid.json','w'),separators=(',',':'))
for f in('kid.bin','props.bin'):open(OUT+f,'wb').write(gzip.compress(open(W+'/'+f,'rb').read(),9));print(f,os.path.getsize(OUT+f))
shutil.copy(W+'/props.json',OUT+'props.json')
