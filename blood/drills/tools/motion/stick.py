import sys,json,numpy as np
from PIL import Image,ImageDraw
rig=json.load(open('/home/user/w/rig.json'));PAR=rig['par'][:24];BN=rig['bones'][:24]
A=[a.split(':') for a in sys.argv[2:]];N=max(int(a[3]) for a in A);W,H=130,150;im=Image.new('RGB',(N*W,len(A)*2*H),'white');D=ImageDraw.Draw(im)
for r,a in enumerate(A):
    d=np.load('/tmp/fk/%s.npz'%a[0]);P=d['P'+(a[4] if len(a)>4 else '0')]
    for c,t in enumerate(np.linspace(float(a[1]),float(a[2]),int(a[3]))):
        p=P[min(len(P)-1,int(t*120))]
        for v,h in enumerate((2,0)):
            f=lambda q:(c*W+W/2+(q[h]-p[0,h])*75,(r*2+v+1)*H-8-q[1]*75)
            D.line([(c*W,(r*2+v+1)*H-8),((c+1)*W,(r*2+v+1)*H-8)],fill='#ccc')
            for i in range(1,24):D.line([f(p[PAR[i]]),f(p[i])],fill='red' if BN[i].endswith('R') else 'blue' if BN[i].endswith('L') else 'black',width=3)
            D.text((c*W+3,(r*2+v)*H+2),'%s %.2f %s'%(a[0],t,'zx'[v]),fill='black')
im.save(sys.argv[1])
