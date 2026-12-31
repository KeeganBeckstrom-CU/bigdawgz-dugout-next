"""MakeHuman base body with age and build mixed in, plus its rig, without any of MakeHuman's own code."""
import numpy as np,json
D='/home/user/as/mh/makehuman/data/';Z=np.load('/home/user/as/mhw/makehuman/data/targets.npz')
def base():
    V=[];T=[];F=[];FT=[];G=[];g=None
    for l in open(D+'3dobjs/base.obj'):
        t=l.split()
        if not t:continue
        if t[0]=='v':V.append(list(map(float,t[1:4])))
        elif t[0]=='vt':T.append(list(map(float,t[1:3])))
        elif t[0]=='g':g=t[1]
        elif t[0]=='f':
            a=[x.split('/') for x in t[1:]];F.append([int(x[0])-1 for x in a]);FT.append([int(x[1])-1 for x in a]);G.append(g)
    return np.array(V),np.array(T),F,FT,np.array(G)
def tg(V,n,w):
    i=Z['targets/%s.index'%n];v=Z['targets/%s.vector'%n].astype(float);V[i]+=w*v*.001
def mac(V,n,w):tg(V,'macrodetails/'+n,w)
RIG=json.load(open(D+'rigs/default.mhskel'));WT=json.load(open(D+'rigs/default_weights.mhw'))['weights']
