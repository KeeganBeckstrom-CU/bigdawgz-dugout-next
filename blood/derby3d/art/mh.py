import numpy as np,json
D='assets/mh/makehuman/data/'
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
def target(V,name,w):
    for l in open(D+'targets/macrodetails/'+name+'.target'):
        if l[0]=='#' or not l.strip():continue
        t=l.split();V[int(t[0])]+=w*np.array(list(map(float,t[1:4])))
