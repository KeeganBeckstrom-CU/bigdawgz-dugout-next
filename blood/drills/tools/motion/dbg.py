import numpy as np,json,sys
rig=json.load(open('/home/user/w/rig.json'));B=rig['bones'].index
from scipy.spatial.transform import Rotation as R
for a in sys.argv[1:]:
    id,mi,t,s=a.split(',');d=np.load('/tmp/fk/%s.npz'%id);M=d['M'+mi];P=d['P'+mi];i=int(float(t)*120)
    print('==',a)
    for k in range(i-3,i+5):
        if not 0<k<len(P):continue
        r=lambda b:int(np.degrees(R.from_matrix(M[k-1,B(b)].T@M[k,B(b)]).magnitude()))
        p=lambda b:int(1000*np.linalg.norm(P[k,B(b)]-P[k-1,B(b)]))
        print(k,'turn',{b:r(b) for b in('hips','chest','head','clav'+s,'uarm'+s,'farm'+s,'hand'+s,'thigh'+s,'shin'+s)},'move',{b:p(b) for b in('hips','farm'+s,'hand'+s,'shin'+s,'foot'+s)})
