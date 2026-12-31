"""One running stride out of a motion capture recording (CMU subject 9 and friends), turned into a loop that runs on the spot."""
import sys,os;from poses import *;sys.path.append(HERE+'/../../derby3d/art');from bvh import load
BV={'hips':'Hips','spine1':'LowerBack','spine2':'Spine','chest':'Spine1','neck':'Neck','head':'Head'}
for s,n in(('L','Left'),('R','Right')):BV.update({'clav'+s:n+'Shoulder','uarm'+s:n+'Arm','farm'+s:n+'ForeArm','twist'+s:n+'ForeArm','hand'+s:n+'Hand','thigh'+s:n+'UpLeg','shin'+s:n+'Leg','foot'+s:n+'Foot','toe'+s:n+'ToeBase'})
CH={'uarm':'farm','farm':'hand','twist':'hand','thigh':'shin','shin':'foot','foot':'toe'}
def arc(a,b):
    a=nrm(a);b=nrm(b);c=np.cross(a,b);d=a@b;s=np.linalg.norm(c);return R.identity() if s<1e-8 else R.from_rotvec(c/s*np.arctan2(s,d))
def stride(path,out=20):
    J,G,P=load(path);N=[j['n'] for j in J];Pa=np.array(P);n0=len(Pa[0]);ix=lambda b:N.index(BV[b])
    v=Pa[0][-1]-Pa[0][1];Y=R.from_euler('y',-np.arctan2(v[0],v[2]));leg=lambda k:sum(np.linalg.norm(Pa[N.index(a),0]-Pa[N.index(b),0]) for a,b in(('LeftUpLeg','LeftLeg'),('LeftLeg','LeftFoot')))
    sc=(np.linalg.norm(BHm[16]-BHm[17])+np.linalg.norm(BHm[17]-BHm[18]))/leg(0);Q=[]
    for b in BN:
        j=ix(b);k=b[:-1];A=R.identity()
        if k in CH:c=CH[k]+b[-1];A=arc(BHm[BI(c)]-BHm[BI(b)] if k!='twist' else BHm[BI(c)]-BHm[BI('farm'+b[-1])],Pa[ix(c),0]-Pa[j,0])
        elif k=='hand':A=arc(BHm[BI(b)]-BHm[BI('farm'+b[-1])],Pa[j,0]-Pa[ix('farm'+b[-1]),0])
        Q.append((Y*(G[j]*G[j][0].inv())*A).as_quat())
    Q=np.stack(Q,1);root=Y.apply(Pa[0]*sc)
    best=(9e9,)                                   # the two frames most alike, one full stride apart
    d=lambda a,b:np.sum(1-np.abs((Q[a]*Q[b]).sum(-1)))
    for a in range(5,n0-60):
        for L in range(60,min(110,n0-a-3)):
            e=d(a,a+L)+d(a+2,a+L+2)
            if e<best[0]:best=(e,a,L)
    e,a,L=best;speed=np.linalg.norm((root[a+L]-root[a])[[0,2]])/(L/120);res=[]
    for i in range(out):
        t=i/out*L;f=int(t);u=t-f;w=t/L;p=lambda k:Q[a+k]*(1-u)+Q[a+k+1]*u*np.sign((Q[a+k]*Q[a+k+1]).sum(-1))[:,None]
        q=p(f);y=root[a+f,1]
        if w>.8:                                  # ease the end into the start
            z=(w-.8)/.2*.5;r=Q[max(a+f-L,1)];q=q*(1-z)+r*z*np.sign((q*r).sum(-1))[:,None]
        q/=np.linalg.norm(q,axis=-1)[:,None];res.append((q,np.array([0,y,0])))
    low=min(min(fk(R.from_quat(q).as_matrix(),r)[k][1]-(.03 if k in(19,23) else .076) for k in(18,19,22,23)) for q,r in res)
    for q,r in res:r[1]-=low
    print(os.path.basename(path),'match',round(e,3),'stride',L,'frames, speed',round(speed,2),'m/s');return res,speed,L/120
if __name__=='__main__':
    I=[]
    for f in sys.argv[1:-1]:
        c,_,_=stride(f)
        for i in range(0,20,2):I.append(shot(*c[i],'batter',eye=(-4,1,0),at=(0,.85,0),w=190,h=230,tall=2.1))
    sheet(I,10,sys.argv[-1])
