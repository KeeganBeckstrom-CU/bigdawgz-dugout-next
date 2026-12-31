import numpy as np,sys
from scipy.spatial.transform import Rotation as R
def load(p):
    L=open(p,errors='ignore').read().split('\n');J=[];st=[];i=0;par=-1
    while not L[i].startswith('MOTION'):
        t=L[i].split()
        if t and t[0] in('ROOT','JOINT'): J.append(dict(n=t[1],p=st[-1] if st else -1,o=None,c=[]));cur=len(J)-1
        elif t and t[0]=='End': cur=-9
        elif t and t[0]=='{': st.append(cur)
        elif t and t[0]=='}': st.pop()
        elif t and t[0]=='OFFSET' and st[-1]>=0: J[st[-1]]['o']=np.array(list(map(float,t[1:4])))
        elif t and t[0]=='OFFSET': J[st[-2]]['end']=np.array(list(map(float,t[1:4])))
        elif t and t[0]=='CHANNELS': J[st[-1]]['c']=t[2:]
        i+=1
    D=np.array([list(map(float,l.split())) for l in L[i+3:] if l.strip()])
    F=len(D);G=[];P=[];k=0
    for j in J:
        o=np.tile(j['o'],(F,1));n=len(j['c']);d=D[:,k:k+n];k+=n
        if n==6:o=d[:,:3];d=d[:,3:]
        ax=''.join(c[0] for c in j['c'][-3:]);r=R.from_euler(ax,d,degrees=True)
        if j['p']<0:G.append(r);P.append(o)
        else:G.append(G[j['p']]*r);P.append(P[j['p']]+G[j['p']].apply(o))
    return J,G,P
if __name__=='__main__':
    for f in sys.argv[1:]:
        J,G,P=load(f);N=[j['n'] for j in J];print(f,N)
        Pa=np.array(P);rh=Pa[N.index('RightHand')];lh=Pa[N.index('LeftHand')];h=Pa[N.index('Hips')]
        v=np.linalg.norm(np.diff(rh,axis=0),axis=1)*120;vl=np.linalg.norm(np.diff(lh,axis=0),axis=1)*120
        print('gap',np.round(np.linalg.norm(rh-lh,axis=1)[::60],1));print('vR',v.argmax(),v.max(),'vL',vl.argmax(),vl.max());print(np.round(v[::30]).astype(int));print('hips',np.round(h[::120],1).tolist(),'head',np.round(Pa[N.index('Head')][5],1))
