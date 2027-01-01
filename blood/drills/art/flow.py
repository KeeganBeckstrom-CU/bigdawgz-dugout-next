"""Takes the stop-and-go out of a keyed move. Key poses make every joint start and stop together. Real people don't: the hips go first, the
chest follows, then the arms, the forearm and last the hand, and nothing starts or stops dead. Feet stay exactly where they were, and so do the
hands at the moments in `touch` (a catch, a ball on the ground)."""
from mo import *
from scipy.ndimage import gaussian_filter1d as gf
LAG={'hips':-.040,'spine1':-.022,'spine2':-.010,'chest':.0,'neck':.015,'head':.0,'clavL':.010,'clavR':.010,'uarmL':.020,'uarmR':.020,'farmL':.038,'farmR':.038,'twistL':.045,'twistR':.045,'handL':.055,'handR':.055}
SOFT={'hips':.060,'spine1':.060,'spine2':.060,'chest':.055,'neck':.045,'head':.045}
def cont(q):
    q=q.copy();d=np.sign((q[1:]*q[:-1]).sum(-1));d[d==0]=1;q[1:]*=np.cumprod(d)[:,None];return q
def flow(a,touch=(),amount=1.,hold_=.13):
    if a.bat is not None or a.n<60:return a
    P,M=a.fk();P=P.copy();M=M.copy();n=a.n;t=np.arange(n)/FPS;L=np.einsum('nbji,nbjk->nbik',M[:,PAR],M);L[:,0]=M[:,0];N=np.zeros_like(L)
    for b in range(24):
        q=cont(R.from_matrix(L[:,b]).as_quat());nm=BN[b]
        if nm[:-1] in('thigh','shin','foot','toe'):N[:,b]=L[:,b];continue
        l=LAG.get(nm,0)*amount*FPS;e=ss(np.clip(np.minimum(t,t[-1]-t)/.25,0,1));q=sample(q,np.clip(np.arange(n)-l*e,0,n-1));q=gf(q,SOFT.get(nm,.050)*amount*FPS,axis=0,mode='nearest');N[:,b]=R.from_quat(q/np.linalg.norm(q,axis=1)[:,None]).as_matrix()
    for b in range(1,24):N[:,b]=np.einsum('nij,njk->nik',N[:,PAR[b]],N[:,b])
    root=gf(sample(a.root,np.clip(np.arange(n)+.030*amount*FPS*ss(np.clip(np.minimum(t,t[-1]-t)/.25,0,1)),0,n-1)),.050*amount*FPS,axis=0,mode='nearest')
    o=Act(R.from_matrix(N.reshape(-1,3,3)).as_quat().reshape(n,24,4),root,a.shape,None,a.off);fo={}
    w=np.zeros(n)
    for c in touch:w=np.maximum(w,np.exp(-.5*((t-c)/hold_)**2))
    w=np.where(w>.02,w,0);kw={}
    if w.any():
        for s in 'LR':kw['h'+s]=(a.hand(s,a.off[s]),M[:,BI('hand'+s)],w)
    o=refit(o,feet={s:P[:,BI('foot'+s)] for s in 'LR'},off=a.off,**kw)
    # the feet keep their own turns too
    Q=o.Q.copy()
    for s in 'LR':
        for b in('foot','toe'):Q[:,BI(b+s)]=a.Q[:,BI(b+s)]
    z=Act(Q,o.root,a.shape,None,a.off);z.miss=a.miss;z.mt=a.mt;return z
TOUCH=[]
def flowing(mod):
    """every keyed move this module makes comes out flowing. Hands are held true at the times in TOUCH"""
    k0=getattr(mod.keys,'__wrapped_keys__',None) or mod.keys
    def keys_(*k,**kw):return flow(k0(*k,**kw),tuple(TOUCH)) if kw.get('bat') is None else k0(*k,**kw)
    keys_.__wrapped_keys__=k0;mod.keys=keys_
