from char import *;from bvh import load;from scipy.spatial.transform import Slerp
MO='assets/cmu/data/124/'
BV={'hips':'Hips','spine1':'LowerBack','spine2':'Spine','chest':'Spine1','neck':'Neck','head':'Head'}
for s,n in(('L','Left'),('R','Right')):BV.update({'clav'+s:n+'Shoulder','uarm'+s:n+'Arm','farm'+s:n+'ForeArm','twist'+s:n+'ForeArm','hand'+s:n+'Hand','thigh'+s:n+'UpLeg','shin'+s:n+'Leg','foot'+s:n+'Foot','toe'+s:n+'ToeBase'})
CH={'uarm':'farm','farm':'hand','twist':'hand','thigh':'shin','shin':'foot','foot':'toe'}
BI=BN.index
def arc(a,b):
    a=nrm(a);b=nrm(b);c=np.cross(a,b);d=a@b;s=np.linalg.norm(c)
    return R.identity() if s<1e-8 else R.from_rotvec(c/s*np.arctan2(s,d))
def retarget(f,fr,yaw):
    J,Gb,P=load('assets/cmu/data/035/'+f if f[:2]=='35' else MO+f);N=[j['n'] for j in J];Pa=np.array(P);Y=R.from_euler('y',yaw,degrees=True)
    leg=lambda k:sum(np.linalg.norm(Pa[N.index(a),0]-Pa[N.index(b),0]) for a,b in(('LeftUpLeg','LeftLeg'),('LeftLeg','LeftFoot')))
    ml=np.linalg.norm(BHm[BI('thighL')]-BHm[BI('shinL')])+np.linalg.norm(BHm[BI('shinL')]-BHm[BI('footL')]);sc=ml/leg(0)
    Q=[]
    for b in BN:
        j=N.index(BV[b]);k=b[:-1]
        A=R.identity()
        if k in CH:
            c=CH[k]+b[-1];A=arc(BHm[BI(c)]-BHm[BI(b)] if k!='twist' else BHm[BI(c)]-BHm[BI('farm'+b[-1])],Pa[N.index(BV[c]),0]-Pa[j,0])
        elif k=='hand':A=arc(BHm[BI(b)]-BHm[BI('farm'+b[-1])],Pa[j,0]-Pa[N.index(BV['farm'+b[-1]]),0])
        elif k=='toe':A=R.identity()
        D=Gb[j][fr]*Gb[j][0].inv();Q.append(Y*D*A)
    root=Y.apply(Pa[0][fr]*sc)
    return Q,root,sc,{n:Y.apply(Pa[N.index(n)][fr]*sc) for n in('LeftHand','RightHand','Hips','LeftForeArm','RightForeArm')}
def fk(Q,root):
    P=[root]
    for i in range(1,len(BN)):
        p=PAR[i];off=BHm[i]-BHm[p]
        P.append(P[p]+Q[p].apply(off))
    return P
SOLE=[(b,np.array(o)) for b in('footL','footR') for o in([0,-.076,-.06],)]+[(b,np.array(o)) for b in('toeL','toeR') for o in([0,-.03,.0],[0,-.03,.09])]
def ground(Q,root):
    P=fk(Q,root);y=np.min([ (P[BI(b)]+Q[BI(b)].apply(o))[:,1] for b,o in SOLE],0)
    k=np.ones(9)/9;y=np.convolve(np.pad(y,4,'edge'),k,'valid');root=root.copy();root[:,1]-=y;return root
def frame(x,z):  # columns: x axis, y=z cross x ... orthonormal from two directions
    x=nrm(x);z=nrm(z-x*(z@x));return np.stack([x,np.cross(z,x),z],1)
def ik(sh,tgt,l1,l2,hint):
    d=tgt-sh;D=np.linalg.norm(d);D2=min(D,(l1+l2)*.999);d=d/D;a=(l1*l1-l2*l2+D2*D2)/(2*D2);h=np.sqrt(max(l1*l1-a*a,1e-6))
    v=hint-sh;v=nrm(v-d*(v@d));return sh+d*a+v*h,sh+d*D2
def key(ks,t):
    T_=[k[0] for k in ks];from scipy.interpolate import PchipInterpolator as PC
    V_=np.array([k[1] for k in ks],float);o=PC(T_,V_,axis=0)(np.clip(t,T_[0],T_[-1]));return o/np.linalg.norm(o,axis=1)[:,None] if V_.shape[1]==3 else o
def swing():
    fr=np.arange(196,470);Q,root,sc,H=retarget('124_07.bvh',fr,180);root=ground(Q,root)
    P=fk(Q,root);CT=340-196
    hm=(P[BI('handL')]+P[BI('handR')])/2
    # bat direction, knob to barrel, world space (x to right field, -z to the pitcher), read off slow-motion of real swings
    ks=[(196,(-.30,.90,.32)),(290,(-.30,.90,.32)),(312,(-.36,.90,.10)),(320,(-.30,.88,.34)),(326,(-.05,.52,.85)),(331,(.42,.06,.90)),(336,(.86,-.17,.47)),(340,(.975,-.21,-.02)),(344,(.80,-.17,-.58)),(349,(.10,-.02,-.99)),(354,(-.62,.16,-.76)),(360,(-.96,.27,.02)),(368,(-.62,.40,.68)),(378,(.05,.20,.98)),(392,(.36,-.12,.92)),(470,(.40,-.20,.90))]
    out={}
    for name,hy in(('mid',.86),('low',.58),('high',1.14)):
        tip=np.array([.02,hy,-.42]);sweet=.655
        dc={'low':(.90,-.42,-.02),'mid':(.975,-.21,-.02),'high':(.995,-.05,-.02)}[name];k2=[(a,(b if a!=340 else dc)) for a,b in ks]
        bd=key(k2,fr);want=tip-nrm(np.array(dc))*sweet
        if name=='mid':
            base=want-hm[CT];base[1]=0
        r2=root+base;P2=fk(Q,r2);grip=(P2[BI('handL')]+P2[BI('handR')])/2
        # blend the grip onto the contact point and give it a believable path either side
        w=np.exp(-((fr-340)/ (11.0))**2*1.0);w=np.where(fr>340,np.exp(-((fr-340)/14.)**2),w)
        grip=grip+w[:,None]*(want-grip[CT])
        # keep the hands off the body
        for i in range(len(fr)):
            c=P2[BI('chest')][i]+[0,.12,0];d=grip[i]-c;h=np.array([d[0],0,d[2]]);m=np.linalg.norm(h)
            if m<.33:grip[i]+=h/m*(.33-m)
        from scipy.ndimage import gaussian_filter1d as gf
        g2=gf(grip,1.6,axis=0);grip=g2+w[:,None]*(want-g2[CT])
        Qm=[q.as_matrix() for q in Q];Qn=[m.copy() for m in Qm];bp=np.zeros((len(fr),3));bq=np.zeros((len(fr),3,3))
        for i in range(len(fr)):
            b=bd[i];bp[i]=grip[i]-b*.10
            z=np.array([0,1,0.]) if abs(b[1])<.9 else np.array([0,0,1.]);zz=nrm(np.cross(b,z));bq[i]=np.stack([np.cross(b,zz),b,zz],1)
            for s,al in(('L',-.045),('R',.045)):
                g=GR[s];sh=P2[BI('uarm'+s)][i];el0=P2[BI('farm'+s)][i];gp=grip[i]+b*al
                fa=nrm(gp-el0)
                Bl=frame(g['axis'],g['fwd']);r=None
                for it in range(3): # hand points along the forearm as far as the bat allows
                    Wd=frame(b,fa);HR=Wd@Bl.T;wr=gp-HR@(g['grip']-BHm[BI('hand'+s)]);l1=np.linalg.norm(BHm[BI('farm'+s)]-BHm[BI('uarm'+s)]);l2=np.linalg.norm(BHm[BI('hand'+s)]-BHm[BI('farm'+s)])
                    hint=el0+np.array([0,-.10,0]);el,wr2=ik(sh,wr,l1,l2,hint);fa=nrm(wr2-el)
                U0=Qm[BI('uarm'+s)][i];u=arc(P2[BI('farm'+s)][i]-sh,el-sh).as_matrix()@U0
                f0=u;cur=f0@(BHm[BI('hand'+s)]-BHm[BI('farm'+s)]);fr_=arc(cur,wr2-el).as_matrix()@f0
                # share the hand's twist along the forearm
                ax=nrm(wr2-el);dl=R.from_matrix(HR@fr_.T).as_quat();tw=2*np.arctan2(dl[:3]@ax,dl[3]);tw=(tw+np.pi)%(2*np.pi)-np.pi
                Qn[BI('uarm'+s)][i]=u;Qn[BI('farm'+s)][i]=R.from_rotvec(ax*tw*.25).as_matrix()@fr_;Qn[BI('twist'+s)][i]=R.from_rotvec(ax*tw*.65).as_matrix()@fr_;Qn[BI('hand'+s)][i]=HR
        # head: eyes on the pitcher, then down on the ball, then up to follow it
        QQ=[R.from_matrix(m) for m in Qn]
        look=key([(196,(.05,-.02,-1)),(312,(.05,-.03,-1)),(330,(.25,-.30,-.93)),(344,(.35,-.50,-.80)),(362,(.18,-.05,-.98)),(385,(.05,.25,-.97)),(470,(.03,.28,-.96))],fr)
        hr=[]
        for i in range(len(fr)):
            f=look[i];rr=nrm(np.cross([0,1,0],f));hr.append(np.stack([rr,np.cross(f,rr),f],1))
        hd=R.from_matrix(np.array(hr));QQ[BI('head')]=hd
        ne=Slerp;nk=[]
        for i in range(len(fr)):nk.append(Slerp([0,1],R.concatenate([QQ[BI('chest')][i],hd[i]]))(.5))
        QQ[BI('neck')]=R.concatenate(nk)
        out[name]=(QQ,r2,bp,R.from_matrix(bq))
    return out,CT
def pitch():
    fr=np.arange(236,520);Q,root,sc,H=retarget('124_01.bvh',fr,0);root=ground(Q,root)
    P=fk(Q,root);REL=438-236;h=P[BI('handR')][REL];off=np.array([-h[0]-.0,0,-h[2]]);root=root+off
    return Q,root,REL
def walk():
    fr=np.arange(4,356,2);Q,root,sc,H=retarget('35_01.bvh',fr,180);root=ground(Q,root)
    base=root[-1].copy();base[1]=0;root=root-base;hi=BI('handR');P=fk(Q,root);g=GR['R'];bp=[];bq=[];Qh=[]
    for i in range(len(fr)):
        ax=Q[hi][i].apply(g['axis']);gp=P[hi][i]+Q[hi][i].apply(g['grip']-BHm[hi]);d=nrm(np.array([root[min(i+1,len(fr)-1)]-root[max(i-1,0)]]).mean(0)*[1,0,1]);want=nrm(d*.86+np.array([0,-.50,0])+np.array([-d[2],0,d[0]])*.12)
        if ax@want<0:ax=-ax
        r=arc(ax,want);Qh.append(r*Q[hi][i]);gp=P[hi][i]+Qh[-1].apply(g['grip']-BHm[hi])
        b=want;z=np.array([0,1,0.]);zz=nrm(np.cross(b,z));bp.append(gp-b*.62*0-b*.14);bq.append(np.stack([np.cross(b,zz),b,zz],1))
    Q[hi]=R.concatenate(Qh);return Q,root,np.array(bp),R.from_matrix(np.array(bq))
def pose(m,Qf,rootf,Pf=None):
    PP=[rootf]
    for i in range(1,len(BN)):PP.append(PP[PAR[i]]+Qf[PAR[i]]@(BHm[i]-BHm[PAR[i]]))
    o=np.zeros_like(m['P'])
    for i in range(len(BN)):
        w=m['W'][:,i];k=w>0
        o[k]+=w[k,None]*((m['P'][k]-BHm[i])@Qf[i].T+PP[i])
    return o
def batmesh():
    pr=[(0,.0),(0,.024),(.012,.025),(.022,.0145),(.10,.0125),(.28,.013),(.42,.019),(.55,.028),(.64,.0325),(.80,.0335),(.835,.031),(.845,.02),(.846,0)]
    n=14;P=np.array([[r*np.cos(a),y,r*np.sin(a)] for y,r in pr for a in np.arange(n)/n*2*np.pi]);T=[]
    for j in range(len(pr)-1):
        for i in range(n):a=j*n+i;b=j*n+(i+1)%n;T+=[[a,b+n,b],[a,a+n,b+n]]
    return P,np.array(T)
if __name__=='__main__':
    import outfit as O;from view import raster;from PIL import Image
    from concurrent.futures import ProcessPoolExecutor as PE
    sw,CT=swing();BP,BT=batmesh();jobs=[]
    QQ,rt,bp,bq=sw['mid'];Mq=[q.as_matrix() for q in QQ];m=O.batter;C=O.cols(m)
    keep=slice(None)
    for f in(20,116,126,134,140,144,148,156,170,200):
        p=pose(m,[q[f] for q in Mq],rt[f]);b=BP@bq[f].as_matrix().T+bp[f];jobs.append((np.vstack([p,b]),np.vstack([m['Tr'],BT+len(p)]),np.vstack([C,np.tile([210,160,90],(len(BT),1))]),(.25,1.5,4.2),(-.35,.95,0)))
    Q,rt,REL=pitch();Mq=[q.as_matrix() for q in Q];m=O.pitcher;C=O.cols(m)
    for f in(10,60,110,140,170,190,202,212,230,270):jobs.append((pose(m,[q[f] for q in Mq],rt[f]),m['Tr'],C,(-1.4,1.5,4.6),(0,.95,0)))
    with PE(8) as ex:ims=list(ex.map(raster,*zip(*jobs),[32]*len(jobs),[200]*len(jobs),[330]*len(jobs)))
    im=Image.new('RGB',(2000,660));[im.paste(x,(200*(i%10),330*(i//10))) for i,x in enumerate(ims)];im.save('anim.png')
