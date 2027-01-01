"""Catcher's knee cups and their straps get a joint of their own (54 left, 55 right), halfway between thigh and shin. stage.js works it out (kneecaps).
python knees.py FILE   changes the shipped kid.bin in place. Run it after touch.py"""
import sys,struct,gzip,numpy as np
b=gzip.decompress(open(sys.argv[1],'rb').read());h=struct.unpack('<4I',b[:16]);D=np.dtype([('p','<i2',4),('r','<i2',4),('n','i1',4),('uv','<i2',2),('b','u1',4),('w','u1',4)])
v=np.frombuffer(b,D,h[1],16).copy();m=v['p'][:,3];y=v['p'][:,1]/16000.;s=((m==20)&(y<.60))|((m==19)&(y>.45)&(y<.49))
left=np.isin(v['b'][s,0],(17,54));k=np.clip((y[s]-.395)/.075,0,1);k=np.round(255*np.where(m[s]==20,k*k*(3-2*k),1)).astype(int)  # the lower rim stays with the shin, so no gap opens in a squat
v['b'][s]=0;v['w'][s]=0;v['b'][s,0]=np.where(left,54,55);v['w'][s,0]=k;v['b'][s,1]=np.where(left,17,21);v['w'][s,1]=255-k
open(sys.argv[1],'wb').write(gzip.compress(b[:16]+v.tobytes()+b[16+h[1]*D.itemsize:],9,mtime=0));print(s.sum(),'points')
