"""Finds thighs, knees and forearms that pass through the trunk. Reads /tmp/fk (written by fk.py). python thru.py [ids]"""
import sys,glob,json,os,numpy as np
B=json.load(open(os.environ.get('WORK','/home/user/w')+'/rig.json'))['bones'];I=B.index
if '-l' in sys.argv:print(B);raise SystemExit
def seg(a,b,u):return a[:,None]*(1-u[None,:,None])+b[:,None]*u[None,:,None]
for f in sorted(glob.glob('/tmp/fk/*.npz')):
    i=os.path.basename(f)[:-4]
    if sys.argv[1:] and i not in sys.argv[1:]:continue
    d=np.load(f);k=0
    while 'P%d'%k in d:
        P=d['P%d'%k][::6];M=d['M%d'%k][::6];hip=(P[:,I('thighL')]+P[:,I('thighR')])/2;nk=P[:,I('neck')];out=[]
        side=P[:,I('uarmL')]-P[:,I('uarmR')]+P[:,I('thighL')]-P[:,I('thighR')];ax=nk-hip;L=np.linalg.norm(ax,axis=1);ax/=L[:,None];side-=ax*(side*ax).sum(1)[:,None];side/=np.linalg.norm(side,axis=1)[:,None];fr=np.cross(side,ax)
        for s in 'LR':
            for nm,a,b,u,rad in(('thigh','thigh'+s,'shin'+s,np.linspace(.45,1,8),.062),('shin','shin'+s,'foot'+s,np.linspace(0,1,8),.045),('farm','farm'+s,'hand'+s,np.linspace(.1,1.1,8),.032)):
                q=seg(P[:,I(a)],P[:,I(b)],u)-hip[:,None];h=(q*ax[:,None]).sum(2)/L[:,None];x=(q*side[:,None]).sum(2);z=(q*fr[:,None]).sum(2)
                w=(.135+rad);dp=(.095+rad);e=np.sqrt((x/w)**2+(z/dp)**2);e=np.where((h>.18)&(h<.92),e,9).min(1);j=e.argmin()
                if e[j]<.80:out.append('%s%s %.2f at %.1fs (%d%%)'%(nm,s,e[j],j/20,(e<.8).mean()*100))
        if out:print(i,k,'; '.join(out))
        k+=1
