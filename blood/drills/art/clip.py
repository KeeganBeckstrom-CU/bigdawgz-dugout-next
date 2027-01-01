"""Puts a clip together: who is in it, what they hold, the shots, the words. Writes clips/<id>.bin and .json"""
from mo import *
import gzip,sys
OUT=os.environ.get('OUT') or os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../test/assets/drill3d/');G=9.81
BOXES={'cage':(-5.6,5.6,-3.7,6.2),'room':(-3.4,3.4,-2.4,4.3)}
IDQ=np.array([0,0,0,1.])
def yq(d):return R.from_euler('y',d,degrees=True).as_quat()
class Thing:
    """something that isn't a player. Its place is filled in stretch by stretch"""
    def __init__(s,kind,n,pos=None,q=None):s.kind=kind;s.n=n;s.p=np.zeros((n,3));s.q=np.tile(IDQ,(n,1));s.on=np.zeros(n);s.air=np.zeros(n,bool)
    def at(s,pos,q=None,t0=0,t1=None):a,b=int(round(t0*FPS)),s.n if t1 is None else int(round(t1*FPS))+1;s.p[a:b]=pos;s.q[a:b]=IDQ if q is None else q;s.on[a:b]=1;return s
    def held(s,t0,t1,act,side='R',off=None,q=None,pocket=False):
        a,b=int(round(t0*FPS)),min(s.n,int(round(t1*FPS))+1);o=(FBALL[side] if not pocket else POCKET if pocket is True else MPOCKET) if off is None else off;s.p[a:b]=act.hand(side,o)[a:b]
        m=act.fk()[1][a:b,BI('hand'+side)];s.q[a:b]=(R.from_matrix(m)*(R.from_quat(q) if q is not None else R.from_quat(GRIPQ[side]))).as_quat();s.on[a:b]=1;return s
    def fly(s,t0,t1,p1=None,p0=None,spin=(1,0,0),rps=8,g=G,on=1):
        """through the air from where it is at t0 to p1 at t1"""
        a,b=int(round(t0*FPS)),min(s.n-1,int(round(t1*FPS)));p0=s.p[a].copy() if p0 is None else np.asarray(p0,float);p1=s.p[b].copy() if p1 is None else np.asarray(p1,float);T=(b-a)/FPS;t=np.arange(b-a+1)/FPS;v=(p1-p0)/T;v[1]+=g*T/2
        if a>2 and s.air[a-1] and p0[1]<.14 and os.environ.get('BOUNCE'):
            u=(s.p[a]-s.p[a-1])*FPS;h=np.hypot(u[0],u[2]);open(os.environ['BOUNCE'],'a').write('%s %s %.2f in %.1f down %.1f out %.1f up %.1f keep %.2f pop %.2f turn %d\n'%(sys._getframe(1).f_code.co_name,sys._getframe(2).f_code.co_name,t0,h,-u[1],np.hypot(v[0],v[2]),v[1],np.hypot(v[0],v[2])/max(h,.1),v[1]/max(-u[1],.1),np.degrees(np.arccos(np.clip((u[0]*v[0]+u[2]*v[2])/max(h*np.hypot(v[0],v[2]),1e-6),-1,1)))))
        s.p[a:b+1]=p0+v*t[:,None];s.p[a:b+1,1]-=g*t*t/2;s.spin(a,b,spin,rps);s.on[a:b+1]=on;s.air[a:b+1]=True;return s
    def spin(s,a,b,ax,rps):
        q0=R.from_quat(s.q[a] if s.on[a] else IDQ);t=np.arange(b-a+1)/FPS;s.q[a:b+1]=(R.from_rotvec(nrm(ax)[None]*(t*rps*2*np.pi)[:,None])*q0).as_quat()
    def roll(s,t0,t1,p1,p0=None,hop=0,ease=1.0):
        """along the ground. hop: how high the little skips are"""
        a,b=int(round(t0*FPS)),min(s.n-1,int(round(t1*FPS)));p0=s.p[a].copy() if p0 is None else np.asarray(p0,float);p1=np.asarray(p1,float);u=np.linspace(0,1,b-a+1);v=1-(1-u)**ease;P=p0+(p1-p0)*v[:,None]
        if hop:P[:,1]+=np.abs(np.sin(u*np.pi*3))*hop*(1-u)
        s.p[a:b+1]=P;d=p1-p0;s.spin(a,b,np.cross([0,1,0],d),np.linalg.norm(d)/max((b-a)/FPS,.01)/(2*np.pi*.037));s.on[a:b+1]=1;s.air[a:b+1]=True;return s
    def rest(s,t0,t1=None):a=int(round(t0*FPS));b=s.n if t1 is None else int(round(t1*FPS))+1;s.p[a:b]=s.p[a];s.q[a:b]=s.q[a];s.on[a:b]=1;return s
    def swap(s,t0,t1,a,sa,b,sb,oa=None,ob=None):
        """from one hand to the other, smoothly"""
        i,j=int(round(t0*FPS)),min(s.n-1,int(round(t1*FPS)));A=a.hand(sa,(POCKET if sa=='L' else FBALL['R']) if oa is None else oa);B=b.hand(sb,FBALL[sb] if ob is None else ob);u=ss(np.linspace(0,1,j-i+1))[:,None];s.p[i:j+1]=A[i:j+1]*(1-u)+B[i:j+1]*u;s.on[i:j+1]=1;return s
    def off_(s,t0,t1=None):a=int(round(t0*FPS));b=s.n if t1 is None else int(round(t1*FPS))+1;s.on[a:b]=0;return s
    def path(s,P,q=None):s.p[:]=P;s.on[:]=1;s.q=s.q if q is None else np.asarray(q);return s
def _four(s,up=.86):
    """how the ball sits in the hand: the seam runs across the tips of the first two fingers and the horseshoe opens away from the ring finger"""
    h=HF[s];a_,f,p=(nrm(np.array(h[i],float)) for i in(1,2,3));k=np.sqrt(1-up*up);u=f*up-p*k;t=f*k+p*up
    M=np.stack([-t,np.cross(u,-t),u],1) if s=='R' else np.stack([u,np.cross(-t,u),-t],1);return R.from_matrix(M).as_quat()
GRIPQ={s:_four(s) for s in 'LR'}
def _two(s,up=.55):
    """two-seam: the first two fingers lie along the seams where they run closest together"""
    h=HF[s];f,p=(nrm(np.array(h[i],float)) for i in(2,3));k=np.sqrt(1-up*up);u=f*up-p*k;t=f*k+p*up;w=np.cross(u,t);r=np.sqrt(.5)
    return R.from_matrix(np.stack([(w-t)*r,u,(w+t)*r],1)).as_quat()
TWOQ={s:_two(s) for s in 'LR'}
def bounce(b,t0,tb,t1,pb,p1=None,p0=None):b.fly(t0,tb,pb,p0);return b.fly(tb,t1,p1)
def held_bat(a,kind='bat'):
    b=Thing(kind,a.n);b.p=a.bat[0].copy();b.q=a.bat[1].copy();b.on[:]=1;return b
class Shot:
    def __init__(s,t0,t1,speed=1.,az=20,el=6,say=None,tag=None,fit=None,dist=None,at=None,fov=27,drift=4,pad=1.0,who=None,balls=False,hold=0,hold0=0,trail=None,sec=None,follow=None,room=1.0):
        s.__dict__.update(locals());del s.__dict__['s']
        if sec:s.speed=(t1-t0)/(sec-hold-hold0)
def drape(id,j,a,ts):
    """runs the cloth over the whole move and keeps the frames the clip shows"""
    if os.environ.get('POSE'):P,M=a.fk();f=np.clip(np.round(ts*FPS).astype(int),0,a.n-1);np.savez(os.environ['POSE']+'/%s_%d.npz'%(id,j),P=P[f],M=M[f])   # for stretch.py
    if os.environ.get('NOCLOTH'):return
    import fabric;P,M=a.fk();U=fabric.run(M,P);f=np.clip(ts*FPS,0,a.n-1);i=f.astype(int);k=np.minimum(i+1,a.n-1);u=(f-i)[:,None,None].astype('f4');os.makedirs(W+'/sim',exist_ok=True);np.save(W+'/sim/%s_%d.npy'%(id,j),((U[i]*(1-u)+U[k]*u)*10000).round().astype('i2'))
def pack(*x):return np.asarray(x)
def dust(men,things,floor,ts,fps=30):
    """where dirt gets kicked up: bounces, quick steps, knees and slides. [[x,z,size,when he does it]], and how the clip's clock follows the move: [[clip, move]]"""
    if floor!='dirt':return None
    from scipy.ndimage import gaussian_filter1d as gf;from mo import BI
    o=[];add=lambda p,s,t:o.append([round(float(p[0]),2),round(float(p[2]),2),round(float(s),2),round(float(t),3)])
    for q in things:
        if q.n<3 or q.kind not in('ball','tball','yball'):continue
        y=q.p[:,1];v=np.gradient(y)*FPS
        for i in range(6,q.n-6):
            if y[i]<.075 and y[i]<=y[i-1] and y[i]<y[i+1] and q.on[i]>0 and v[i-6]<-1.3:add(q.p[i],min(.07+.018*-v[i-6],.20),i/FPS)
    for m in men:
        P,_=m['a'].fk();P=P*([-1,1,1] if m.get('flip') else [1,1,1]);n=len(P);sp=np.linalg.norm(np.gradient(gf(P[:,0],6,axis=0)[:,[0,2]],axis=0),axis=1)*FPS
        for s in 'LR':
            f=P[:,BI('toe'+s)];k=P[:,BI('shin'+s)];vf=np.gradient(f[:,1])*FPS;vk=np.gradient(k[:,1])*FPS
            for i in range(8,n-2):
                if f[i,1]<.045<=f[i-1,1] and sp[i]>2.0:add(f[i],.07+.017*min(sp[i],6),i/FPS)
                if k[i,1]<.10<=k[i-1,1] and vk[max(i-5,0):i+1].min()<-.9:add(k[i],.20,i/FPS)
        last=-9
        for i in range(n):
            if P[i,0,1]<.34 and sp[i]>.45 and i-last>4:last=i;j=(i*7)%3;add(P[i,0]+(P[i,BI('chest')]-P[i,0])*(.3*j)+(P[i,0]-P[max(i-3,0),0])*2,.24+.09*min(sp[i],4),i/FPS);add((P[i,BI('footL')]+P[i,BI('footR')])/2,.14+.06*min(sp[i],4),i/FPS)
    if not o:return None
    a=[[0,round(float(ts[0]),3)]]
    for i in range(1,len(ts)-1):
        if abs((ts[i+1]-ts[i])-(ts[i]-ts[i-1]))>2e-3:a.append([round(i/fps,3),round(float(ts[i]),3)])
    a.append([round((len(ts)-1)/fps,3),round(float(ts[-1]),3)]);return dict(puffs=sorted(o,key=lambda x:x[3])[:160],act=a)
def netted(things):
    """a ball that reaches a hitting net gives with it, drops, and rolls to a stop instead of passing through or vanishing. Marks when it got there"""
    for w in [q for q in things if q.kind=='net']:
        r=R.from_quat(w.q[0]);
        for b in things:
            if b.n<9 or not any(k in b.kind for k in('ball','tennis','wiffle')):continue
            l=r.inv().apply(b.p-w.p[0]);u=l[:,0]/2.13+.5;v=l[:,1]/2.13;back=-.25*np.sin(np.pi*np.clip(u,0,1))*np.sin(np.pi*np.clip(v,0,1))
            c=np.where((l[:-1,2]>back[:-1])&(l[1:,2]<=back[1:]+.01)&(b.on[:-1]>0)&(u[1:]>.03)&(u[1:]<.97)&(v[1:]>0)&(v[1:]<.97))[0]
            if not len(c):continue
            i=int(c[0]);s0=l[i]-l[i-1];n=b.n-i;t=np.arange(n)/FPS;o=np.zeros((n,3));give=min(.30,np.linalg.norm(s0)*FPS*.014)
            o[:,2]=l[i,2]-give*np.sin(np.pi*np.clip(t/.34,0,1))*np.exp(-2*t)+.10*np.clip((t-.2)/.8,0,1)**.5;o[:,0]=l[i,0]+s0[0]*FPS*.02*(1-np.exp(-t/.05))
            y=l[i,1]+.02*np.sin(np.pi*np.clip(t/.2,0,1))-.5*6.5*np.maximum(t-.10,0)**2;g=np.where(y<.037)[0]
            if len(g):k=g[0];tt=t[k:]-t[k];y[k:]=.037+np.maximum(0,.09*np.abs(np.sin(tt*16))*np.exp(-tt*7));o[k:,2]+=.30*(1-np.exp(-tt/.5))
            o[:,1]=y;b.p[i:]=r.apply(o)+w.p[0];b.q[i:]=b.q[i];b.on[i:]=1;b.air[i:]=False;b.net=(i,float(np.linalg.norm(s0)*FPS))
def noises(men,things,ts,fps=30):
    """what you'd hear, and when: bat on ball, ball in leather, bounces, feet. [[clip time, what, how loud 0 to 1, how slowed down]]"""
    from mo import BI
    E=[];add=lambda t,k,v:E.append((float(t),k,float(np.clip(v,0,1))));HN=[]
    for m in men:
        P,M=m['a'].fk();fl=np.array([-1,1,1] if m.get('flip') else [1,1,1])
        for s in 'LR':h=m['a'].hand(s,PALM[s])*fl;HN.append((h,m.get('hand','none' if 'hand' in m else 'glove') in('glove','mitt') and s=='L'))
        n=len(P)
        for s in 'LR':
            f=(P[:,BI('foot'+s)]*fl);y=f[:,1];v=np.gradient(y)*FPS;last=-99;lo=np.percentile(y,5)
            for i in range(10,n-3):
                if y[i]<lo+.022<=y[i-1] and v[max(0,i-7):i+1].min()<-.35 and i-last>10:last=i;add(i/FPS,'step',.22+.16*min(-v[max(0,i-7):i+1].min(),3.5))
    bats=[q for q in things if (q.kind.endswith('bat') or q.kind in('pipe','stick')) and q.n>2]
    tip=lambda b,d:b.p+R.from_quat(b.q).apply([0,d,0])
    for b in bats:
        v=np.linalg.norm(np.gradient(tip(b,.70),axis=0),axis=1)*FPS;i=1
        while i<len(v)-1:
            if v[i]>9 and v[i]==v[max(0,i-24):i+25].max():add(max(0,i/FPS-.07),'whoosh',(v[i]-6)/22);i+=24
            i+=1
    for q in things:
        if q.n<9 or not any(k in q.kind for k in('ball','tennis','sock','wiffle')):continue
        if getattr(q,'net',None):add(q.net[0]/FPS,'net',.2+q.net[1]/30)
        soft='sock' in q.kind;p=q.p;n=q.n;last=-99;ac=np.zeros((n,3));ac[1:-1]=np.diff(p,2,axis=0)*FPS*FPS;vv=np.linalg.norm(np.gradient(p,axis=0),axis=1)*FPS
        air=q.air|((np.abs(ac[:,0])<1.5)&(np.abs(ac[:,2])<1.5)&(ac[:,1]>-12.5)&(ac[:,1]<1)&(vv>1.0))   # nobody's holding it: it moves the way a loose ball does
        for i in range(4,n-4):
            if (getattr(q,'net',None) and i>q.net[0]-5) or i-last<7 or q.on[i]<=0 or q.on[i-4]<=0 or q.on[i+4]<=0:continue
            v1=(p[i-1]-p[i-4])/3*FPS;v2=(p[i+4]-p[i+1])/3*FPS;dv=v2-v1;d=np.linalg.norm(dv);sp1,sp2=np.linalg.norm(v1),np.linalg.norm(v2)
            if d<1.1 or d>70 or not(air[i-2] or air[min(i+2,n-1)]):continue
            # the sharpest spot nearby
            g=[np.linalg.norm((p[j+1]-p[j])-(p[j]-p[j-1])) for j in range(i,min(i+5,n-1))];j=i+int(np.argmax(g));nb=9.
            for b in bats:
                if j<b.n:a_=b.p[j];c_=tip(b,.80)[j] if False else a_+R.from_quat(b.q[j]).apply([0,.80,0]);u=np.clip(((p[j]-a_)@(c_-a_))/.64,0,1);nb=min(nb,np.linalg.norm(p[j]-a_-(c_-a_)*u))
            hd=min(((np.linalg.norm(h[min(j+2,len(h)-1)]-p[min(j+2,n-1)]),gl) for h,gl in HN),default=(9,False))
            k=None
            if nb<.20 and d>2.5:k=('crack',.25+d/38)
            elif p[j,1]<.085 and v1[1]<-.7:k=('bounce',.15+-v1[1]/9)
            elif hd[0]<.24 and sp1>1.2 and sp2<sp1*.75 and air[i-2]:k=('pop' if hd[1] else 'slap',.15+sp1/17)
            elif d>3 and sp1>2.5 and hd[0]>.3 and air[i-2] and air[max(i-4,0)]:k=('wall',.15+d/26)
            if k:add(j/FPS,'slap' if soft and k[0]!='bounce' else k[0],k[1]*(.45 if soft else 1));last=j
    o=[]
    for i in range(1,len(ts)):
        a,b=ts[i-1],ts[i]
        if not 0<b-a<.2:continue
        sl=(b-a)*fps
        for t,k,v in E:
            if a<t<=b and not(k=='step' and sl<.45):o.append([round(i/fps,2),k,round(v,2),round(min(sl,1),2)])
    o.sort();r=[]
    for x in o:
        if not any(y[1]==x[1] and x[0]-y[0]<.05 for y in r[-4:]):r.append(x)
    return r[:150] or None
def operator(s,men,things,x,fps,n,tn,plain):
    """a wide outdoor shot, filmed by someone who pans and zooms with the play instead of one camera that has to fit everything from start to end.
    Swings toward the line between the players when that brings them closer. Gives (az, middle, distance) for every picture, or None when the plain camera is just as good"""
    from scipy.ndimage import gaussian_filter1d as g1,maximum_filter1d as mx,minimum_filter1d as mn
    m=max(8,int(len(x)/fps*8));ci=np.linspace(0,len(x)-1,m);fr=np.clip((x[ci.round().astype(int)]*FPS).astype(int),0,n-1);Q=[];H=[]
    for i,q in enumerate(men):
        if s.who is not None and i not in s.who:continue
        J=q['a'].fk()[0][np.minimum(fr,q['a'].n-1)]*([-1,1,1] if q.get('flip') else [1,1,1]);Q+=[J,J[:,5:6]+[0,.24,0]];H.append(J[:,0])
        if q['a'].bat is not None and s.fit!='body':b=q['a'].bat;Q.append(((b[0][fr]+R.from_quat(b[1][fr]).apply([0,1.06 if any(k.kind=='stick' for k in things) else .72,0]))*([-1,1,1] if q.get('flip') else [1,1,1]))[:,None])
    own=isinstance(s.fit,list);balls=s.balls or own   # a frame set by hand: keep the ball in it too, unless it's way up in the air
    if balls:
        for q in things:
            if q.n>2 and (balls is True or q.kind in balls) and (s.balls or 'ball' in q.kind):p=q.p[fr].astype(float).copy();p[~(q.on[fr]>0)|(own&(p[:,1]>2.3))]=np.nan;Q.append(p[:,None])
    Q=np.concatenate(Q,1);miss=np.isnan(Q[...,0]);H=np.stack(H,1);el=np.radians(s.el);w=int(1.3*8)|1;sg=.55*8
    near=1.45/2/np.tan(np.radians(s.fov)/2)/.66   # no closer than this, so he has room around him
    def film(az,still=False):
        hid=0.
        a=np.radians(az);d=np.array([np.sin(a)*np.cos(el),np.sin(el),np.cos(a)*np.cos(el)]);rt=nrm(np.cross([0,1,0],d));up=np.cross(d,rt);X,Y,Z=Q@rt,Q@up,Q@d;hi=lambda v:np.where(miss,-1e3,v).max(1);lo=lambda v:np.where(miss,1e3,v).min(1)
        if still:f=lambda v:np.full(m,v.max());g=lambda v:np.full(m,v.min())
        else:f=lambda v:g1(mx(v,w,mode='nearest'),sg,mode='nearest');g=lambda v:g1(mn(v,w,mode='nearest'),sg,mode='nearest')
        x1,x0,y1,y0=f(hi(X)),g(lo(X)),f(hi(Y)),g(lo(Y));z=(f(hi(Z))+g(lo(Z)))/2;cx,cy=(x0+x1)/2,(y0+y1)/2
        for _ in range(4):
            e=np.where(miss,0,np.maximum(np.abs(X-cx[:,None]),np.abs(Y-cy[:,None]))/tn+Z-z[:,None]).max(1);D=np.maximum(f(e),near);k=D[:,None]-(Z-z[:,None]);xs,ys=(X-cx[:,None])/k,(Y-cy[:,None])/k;cx=cx+f(hi(xs)+lo(xs))/2*D*.9 if still else cx+g1((hi(xs)+lo(xs))/2*D,sg,mode='nearest')*.9;cy=cy+g1((hi(ys)+lo(ys))/2*D,sg,mode='nearest')*.9
        e=np.where(miss,0,np.maximum(np.abs(X-cx[:,None]),np.abs(Y-cy[:,None]))/tn+Z-z[:,None]).max(1);D=np.maximum(D,0)+max(0,(e-D).max())
        mid=cx[:,None]*rt+cy[:,None]*up+z[:,None]*d;big=(1/(D[:,None]-(H-mid[:,None])@d)).mean(0);big=.6*big[0]+.4*big.mean();sep=1.
        if H.shape[1]>1:u=np.sort(((H-mid[:,None])@rt)/(D[:,None]-(H-mid[:,None])@d)/tn,1);sep=np.percentile(np.diff(u,axis=1).min(1),20)
        if H.shape[1]>1 and (s.who is None or 0 in s.who):   # how much of the shot someone stands between the camera and the one doing the drill
            k=D[:,None]-(H-mid[:,None])@d;u=(H-mid[:,None])@rt/k;hid=((k[:,1:]<k[:,:1]-.35)&(np.abs(u[:,1:]-u[:,:1])<.27/k[:,1:]+.17/k[:,:1])).any(1).mean()
        return big,sep,mid,D,hid
    unit=1.45/2/np.tan(np.radians(s.fov)/2);b0=film(s.az,True)
    if own:md,D0_=plain;a=np.radians(s.az);b0=((1/(D0_-(H-md)@np.array([np.sin(a)*np.cos(el),np.sin(el),np.cos(a)*np.cos(el)]))).mean(0),b0[1])
    if own:b0=(.6*b0[0][0]+.4*b0[0].mean(),b0[1])
    if b0[0]*unit>.50:return None
    best=None
    lim=60 if s.tag=='Full speed' else 20   # a slow teaching shot keeps the side it was meant to be seen from
    for da in range(-lim,lim+1,10):
        q=film(s.az+da);v=q[0]*(1-abs(da)*.0032)*(1 if q[1]>.26 else .55+q[1])*max(1-3*q[4],.1)
        if best is None or v>best[0]:best=(v,s.az+da,q)
    if best[2][0]<b0[0]*1.10:return None
    v,az,(big,sep,mid,D,_)=best;print('   filmed by hand: %s shot %.1f, players %.2f -> %.2f of the picture, %+d degrees'%(s.tag,s.t0,b0[0]*unit,big*unit,az-s.az),flush=True);i=np.arange(len(x));return np.radians(az),np.stack([np.interp(i,ci,mid[:,c]) for c in range(3)],1),np.interp(i,ci,D)
def caged(B,z=6.30):
    """a batting cage has a net behind it: a ball that gets there gives a little with the net, then drops and settles"""
    f=np.where((B.on>.5)&(B.p[:,2]>z))[0]
    if not len(f):return
    a=f[0];e=a
    while e<B.n and B.on[e]>.5:e+=1
    w=np.where(B.on[e:]>.5)[0];e=e+w[0] if len(w) else B.n          # it stays on the floor until the next time this ball is needed
    v=(B.p[a]-B.p[a-1])*FPS;p0=B.p[a].copy();t=np.arange(e-a)/FPS;h=.037;tf=np.sqrt(2*max(p0[1]-h,0)/9.8);d=min(.16,.010*np.linalg.norm(v))
    B.p[a:e,0]=p0[0]+v[0]*.03*(1-np.exp(-t/.05));B.p[a:e,1]=np.maximum(p0[1]-4.9*t*t,h);B.p[a:e,2]=p0[2]+d*np.sin(np.pi*np.clip(t/.22,0,1))-np.where(t>tf,.22*(1-np.exp(-(t-tf)*3)),0)-.05*np.clip(t/.3,0,1)
    B.q[a:e]=B.q[a];B.on[a:e]=1;B.air[a:e]=True
def make(id,name,men,shots,things=(),set='field',floor=None,dirt=(),chalk=(),lines=(),marks=(),trails=(),fps=30,wide=None,drill=None,note=None,extra=None):
    """men: [dict(a=Act, hand='glove', hat='cap', no=7, skin=0)]"""
    if set=='cage' and not any(q.kind=='net' for q in things):
        for q in things:
            if q.kind=='ball' and q.n>1:caged(q)
    men=[dict(m) for m in men];n=max(m['a'].n for m in men);ts=[];steps=[];t=0;cam=[];TR=[]
    for m in men:
        if m['a'].n<n:m['a']=join(m['a'],hold(m['a'],(n-m['a'].n)/FPS+.05),mix=.03)
        from iron import iron,toes,knees,KNEEL;m['a']=toes(clearground(iron(m['a'],hands=m['a'].bat is not None)));kn=KNEEL.get(id)
        if kn and m is men[kn[0]]:m['a']=knees(m['a'],kn[1],'shins' in(m.get('gear') or ()))
    netted(things)
    # every clip runs 15 to 20 seconds: the slow-motion parts give or take the difference
    tot=sum((s.t1-s.t0)/s.speed+s.hold+s.hold0 for s in shots);sl=[s for s in shots if s.speed<.8] or shots;st=sum((s.t1-s.t0)/s.speed for s in sl);want=min(max(tot,15.4),19.6)
    if abs(want-tot)>.01:
        for s in sl:s.speed/=max(.4,(st+want-tot)/st)
    # a full-speed shot over the partner's shoulder leaves the one doing the drill tiny: when another shot already shows them both with him up close, this one stays on him
    def ahead(s):
        if len(men)!=2 or s.tag!='Full speed' or s.who is not None or s.fit is not None or s.at is not None or s.follow is not None:return None
        a=np.radians(s.az);return float(np.median((np.median(men[1]['a'].root,0)-np.median(men[0]['a'].root,0))@np.array([np.sin(a),0,np.cos(a)])))
    hd=[ahead(s) for s in shots]
    for s,h in zip(shots,hd):
        if h is not None and h>1.2 and any(k is not None and k<-.3 for k in hd):s.who=[0];s.balls=False;s.el=min(s.el,8)
    for j,s in enumerate(shots):
        dur=(s.t1-s.t0)/s.speed;k=max(2,int(round(dur*fps)));x=np.concatenate([np.full(int(s.hold0*fps),s.t0),np.linspace(s.t0,s.t1,k,endpoint=False),np.full(int(s.hold*fps),s.t1-1e-3)]);f0=len(ts);ts+=x.tolist();k=len(x)
        P=[];fr=np.unique(np.clip((np.linspace(s.t0,s.t1,24)*FPS).astype(int),0,n-1))
        for i,m in enumerate(men):
            if s.who is not None and i not in s.who:continue
            J=m['a'].fk()[0][np.minimum(fr,m['a'].n-1)]*([-1,1,1] if m.get('flip') else [1,1,1])
            if s.fit!='ends':P.append(J.reshape(-1,3));P.append(J[:,5]+[0,.24,0])
            if s.fit!='ends' and np.median(J[:,0,1])<.62:   # lying or low: count the real top of the head and the fingertips
                u=lambda i,j:(J[:,i]-J[:,j])/np.maximum(np.linalg.norm(J[:,i]-J[:,j],axis=1),1e-6)[:,None]
                P.append(J[:,5]+u(5,4)*.26);P+=[J[:,BI('hand'+k)]+u(BI('hand'+k),BI('farm'+k))*.17 for k in 'LR']
            if m['a'].bat is not None and s.fit!='body':bt=m['a'].bat;P.append((bt[0][fr]+R.from_quat(bt[1][fr]).apply([0,1.06 if any(k.kind=='stick' for k in things) else .72,0]))*([-1,1,1] if m.get('flip') else [1,1,1]))
        if s.balls:
            for q in things:
                if q.n>2 and (s.balls is True or q.kind in s.balls):o=q.on[fr]>0;P.append(q.p[fr][o])
        P=np.vstack(P) if P else np.zeros((1,3));P=P if s.fit is None or isinstance(s.fit,str) else np.array(s.fit,float)
        if not(s.fit is None or isinstance(s.fit,str)) and len(P)==2:P=np.array([[x,y,z] for x in P[:,0] for y in P[:,1] for z in P[:,2]])   # two corners stand for the whole box between them
        def aim(z_):
            mid=(P.min(0)+P.max(0))/2;mid=mid if s.at is None else np.array([mid[i] if v is None else v for i,v in enumerate(s.at)],float);az,el=np.radians(z_),np.radians(s.el);d=np.array([np.sin(az)*np.cos(el),np.sin(el),np.cos(az)*np.cos(el)]);r=nrm(np.cross([0,1,0],d));up=np.cross(d,r);tn=np.tan(np.radians(s.fov)/2)*.86/s.pad
            for _ in range(3 if s.at is None else 1):
                q=P-mid;X,Y,Z=q@r,q@up,q@d;D=np.max(np.maximum(np.abs(X),np.abs(Y))/tn+Z);D=s.dist or max(D,1.0)
                if s.at is None:xs=X/(D-Z);ys=Y/(D-Z);mid=mid+r*(xs.max()+xs.min())/2*D+up*(ys.max()+ys.min())/2*D
            return mid,az,el,d,r,up,tn,D
        mid,az,el,d,r,up,tn,D=aim(s.az)
        # nobody stands between the camera and the one being filmed, or so close to it that he fills the picture
        if len(men)>1 and s.follow is None:
            B_=[(i,m['a'].fk()[0][np.minimum(np.linspace(s.t0,s.t1,24)*FPS,m['a'].n-1).astype(int)][:,[0,3,5]]*([-1,1,1] if m.get('flip') else [1,1,1])) for i,m in enumerate(men)];me=(s.who or [0])[0]
            def inway(q):
                e=q[0]+q[3]*q[7];W=B_[me][1][:,1];k=0
                for i,b in B_:
                    if i==me or s.who is not None and i in s.who:continue
                    for j in range(3):x=b[:,j]-e;v=W-e;L=np.linalg.norm(v,axis=1);u=(x*v).sum(1)/L;o=np.linalg.norm(x-v/L[:,None]*u[:,None],axis=1);k+=int(((u>-.3)&(u<L-.7)&(o<(.34 if s.balls else .46)+.0*u)).sum()+(np.linalg.norm(x,axis=1)<(.9 if s.balls else 1.3)).sum())
                return k
            k0=inway((mid,az,el,d,r,up,tn,D))
            if k0>3:
                C_=[(inway(aim(s.az+z)),abs(z),z) for z in(0,10,-10,20,-20,30,-30,40,-40,50,-50)];kb=min(c[0] for c in C_);z=min((c for c in C_ if c[0]<=kb+1),key=lambda c:c[1])[2]
                print('   someone in the way at %s: %d -> %d, camera turned %d'%(s.t0,k0,kb,z),flush=True);s.az+=z;mid,az,el,d,r,up,tn,D=aim(s.az)
        fov=s.fov;box=BOXES.get(set)
        if box:   # the camera stays in the room; a shorter lens makes up for it
            lim=min([((box[0] if d[0]<0 else box[1])-mid[0])/d[0] if abs(d[0])>.01 else 99,((box[2] if d[2]<0 else box[3])-mid[2])/d[2] if abs(d[2])>.01 else 99])*.97
            if D>lim>.8:fov=np.degrees(2*np.arctan(np.tan(np.radians(fov)/2)*D/lim));D=lim
        go_=None
        if s.follow is not None:   # the camera travels with him
            fo=s.follow if isinstance(s.follow,tuple) else (0,0,0);m=men[(s.who or [0])[0]];from_=m['a'].root*([-1,1,1] if m.get('flip') else [1,1,1]);from scipy.ndimage import gaussian_filter1d as g1;c=g1(from_,22,axis=0,mode='nearest')*[1,0,1];c=sample(c,np.clip(x*FPS,0,n-1));fov=s.fov;h=1.62;D=s.dist or h/2/tn*1.12*s.room;go_=c+np.array([fo[0],.74+fo[1],fo[2]])
        op=operator(s,men,things,x,fps,n,tn,(mid,D)) if not box and s.at is None and s.dist is None and s.follow is None and (s.fit is None or s.fit=='body' or isinstance(s.fit,list) and s.tag in(None,'Full speed') and s.speed>.7) else None
        if op:az,go_,D_=op
        for i in range(k):
            a=az+np.radians(s.drift)*(i/max(k-1,1)-.5);D=D_[i] if op else D;dd=np.array([np.sin(a)*np.cos(el),np.sin(el),np.cos(a)*np.cos(el)]);mid=mid if go_ is None else go_[i];e=mid+dd*D;e[1]=max(e[1],.18);e=e if not box or go_ is None else np.array([np.clip(e[0],box[0]+.1,box[1]-.1),e[1],np.clip(e[2],box[2]+.1,box[3]-.1)]);fv=fov
            if box and go_ is not None:   # the wall stopped the camera: widen the lens as it gets closer
                w_=np.linalg.norm(e-mid);fv=np.degrees(2*np.arctan(np.tan(np.radians(fov)/2)*max(1,D/max(w_,.5))))
            cam.append([*(e*1000),*(mid*1000),np.radians(fv)*10000])
        a,b=f0/fps,len(ts)/fps
        if s.say or s.tag:
            if steps and s.say==steps[-1][2] and s.tag==steps[-1][3] :steps[-1][1]=b
            else:steps.append([round(a,2),round(b,2),s.say or '',s.tag or ''])
        if s.trail:
            for tr in(s.trail if isinstance(s.trail,list) else [s.trail]):
                fn=tr['p'];x0,x1=tr['t'];g=np.arange(0,(x1-x0)/s.speed*30+1);q=sample(fn,(x0+g*s.speed/30)*FPS,smooth=True);TR.append(dict(t=round(a+s.hold0+(x0-s.t0)/s.speed,3),d=q.round(3).tolist(),w=tr.get('w',.03),n=tr.get('n',16),**({'col':tr['col']} if 'col' in tr else {})))
        t=b
    ts=np.array(ts);DS=dust(men,things,floor,ts,fps) or {};DS['snd']=noises(men,things,ts,fps)   # before anything is written: tools/dust.py stops here
    F=len(ts);nums=[F,fps,len(men),len(things)]+[0]*12;out=[np.array(nums)]
    def track(c):
        c=np.round(c).astype(int);assert np.abs(c).max()<32768,np.abs(c).max(0);d=np.vstack([c[:1],np.diff(c,axis=0)]);d=(d+32768)%65536-32768;return d.T.ravel()
    for m in men:
        w=warp(m['a'],ts);Q=w.Q/np.linalg.norm(w.Q,axis=-1,keepdims=True)
        for i in range(1,F):f=(Q[i]*Q[i-1]).sum(-1)<0;Q[i][f]*=-1
        sh=w.shape.copy();sh[:,[2,5]]*=1000
        out+=[np.array([0,int(m.get('size',1)*1000)]+[0]*6),track(np.hstack([w.root*2000,Q.reshape(F,96)*32000,sh]))];drape(id,men.index(m),m['a'],ts)
    for q in things:
        f=np.clip(ts*FPS,0,q.n-1) if q.n>1 else np.zeros(F);p=sample(q.p,f);qq=sample(q.q,f,True);on=q.on[np.round(f).astype(int)]
        for i in range(1,F):
            if qq[i]@qq[i-1]<0:qq[i]*=-1
        out+=[np.zeros(8,int),track(np.hstack([p*1000,qq*32000,on[:,None]*1000]))]
    out.append(track(np.array(cam)));RAW=W+'/raw/';os.makedirs(RAW,exist_ok=True);np.savez(RAW+id+'.npz',parts=np.array([len(o) for o in out]),raw=np.concatenate(out).astype('<i2'),F=F,men=len(men));raw=np.concatenate(out).astype('<i2').tobytes();z=gzip.compress(raw,9);os.makedirs(OUT+'clips',exist_ok=True);open(OUT+'clips/%s.bin'%id,'wb').write(z)
    mi=[{k:v for k,v in m.items() if k!='a'} for m in men];span=np.ptp(np.vstack([m['a'].root*([-1,1,1] if m.get('flip') else [1,1,1]) for m in men]),0);wide=wide or float(max(2.2,span[0],span[2])/2+1.5)
    info=dict(id=id,name=name,drill=drill or id,set=set,floor=floor,len=round(F/fps-1/fps,3),men=mi,things=[q.kind for q in things],steps=steps,dirt=[list(x) for x in dirt],chalk=[list(x) for x in chalk],lines=list(lines),marks=list(marks),trails=TR+list(trails),wide=round(wide,2),note=note)
    if span[0]>1.5 or span[2]>1.5:c=np.vstack([m['a'].root*([-1,1,1] if m.get('flip') else [1,1,1]) for m in men]);c=(c.min(0)+c.max(0))/2;info['mid']=[round(c[0],2),.7,round(c[2],2)]
    import zlib;info['h']='%x'%(zlib.crc32(np.concatenate(out).astype('<i2').tobytes())&0xffffffff)
    info.update(DS);info.update(extra or {});json.dump({k:v for k,v in info.items() if k in('things','men','steps') or v not in(None,[],())},open(OUT+'clips/%s.json'%id,'w'),separators=(',',':'))
    msg='%s %.1fs %dKB'%(id,F/fps,len(z)//1024)+(' MISS '+' '.join('%.2f@%s'%(m['a'].miss,m['a'].mt) for m in men) if max(m['a'].miss for m in men)>.03 else '')
    if not 14.5<=F/fps<=20.6:msg+=' LENGTH'
    low=min(m['a'].fk()[0][:,:,1].min() for m in men);msg+=' UNDER %.2f'%low if low<.012 else '';print(msg,flush=True);return info
def spot(bone,off=(0,0,0),man=0):
    """a point on a player, for lines: bands, ropes"""
    i=BI(bone);p=BH[i]+np.asarray(off,float);return [man*100+i,*[round(float(x),4) for x in p]]
def on_thing(i,x,y,z):return [-1-i,x,y,z]
def hp(s,man=0,off=None):return spot('hand'+s,FIST[s] if off is None else off,man)

ALL={}
def clip(id,name,drill=None):
    def f(fn):ALL[id]=(name,drill or id,fn);return fn
    return f
def build(ids):
    from concurrent.futures import ProcessPoolExecutor as PE
    ids=[i for i in ALL if (i in ids if ids else ALL[i][2].__module__=='__main__')]
    if len(ids)<2:[one(i) for i in ids];return
    import multiprocessing as mp
    with PE(4,mp_context=mp.get_context('fork')) as ex:list(ex.map(one,ids))
def recut(shots,things):
    """when a ball goes straight from the glove back to the thrower for the next rep, cut to another angle there so nobody sees it blink across"""
    from copy import copy
    J=[]
    for B in things:
        if B.n<3:continue
        d=np.linalg.norm(np.diff(B.p,axis=0),axis=1);J+=[i for i in np.where((B.on[1:]>0)&(B.on[:-1]>0)&(d>1.0))[0]]
    o=[]
    for s in shots:
        t=[i for i in sorted(set(J)) if s.t0*FPS+30<i<s.t1*FPS-30]
        if not t or s.hold or s.hold0 or s.trail:o.append(s);continue
        for k,(a,b) in enumerate(zip([s.t0]+[(i+1)/FPS for i in t],[i/FPS for i in t]+[s.t1])):
            c=copy(s);c.t0,c.t1=a,b;c.az=s.az+(-26 if k%2 else 0);o.append(c)
    return o
def one(i):
    n,d,fn=ALL[i]
    try:k=fn();men=k.pop('men');make(i,n,men,recut(k.pop('shots'),k.get('things',[])),drill=d,**k)
    except Exception as e:
        import traceback;print(i,'FAILED',traceback.format_exc()[-330:],flush=True)
