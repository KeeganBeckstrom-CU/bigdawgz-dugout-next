import numpy as np,json,glob
B=json.load(open('/home/user/w/rig.json'))['bones'].index;r=[]
for f in glob.glob('/tmp/fk/*.npz'):
    d=np.load(f)
    for k in d.files:
        if k[0]!='P':continue
        P=d[k];s=np.linalg.norm((P[:,B('footL')]-P[:,B('footR')])[:,[0,2]],axis=1);bad=(P[:,0,1]<.42)&(s>.95)|(s>1.1)
        if bad.any():i=int(np.argmax(s*bad));r.append((round(float(s[i]),2),f[8:-4],k,round(i/120,2),'hip %.2f'%P[i,0,1],'%.1fs'%(bad.sum()/120)))
r.sort(reverse=True);print(len(r));[print(*x) for x in r]
