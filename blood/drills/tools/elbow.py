import sys;sys.argv=['x'];exec(open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/touch.py').read().split("def one(i)")[0])
def go(i):
    R=men(open(D+i+'.bin','rb').read());mi=json.load(open(D+i+'.json'))['men'];o=[]
    for x,r in enumerate(R):
        A,M=r[0],r[1];c=A[:,ix('head')]+np.einsum('nij,j->ni',M[:,ix('head')],[0,.09,.01])
        for s in 'LR':
            S,E,H=(A[:,ix(b+s)] for b in('uarm','farm','hand'))
            k=.115-seg(E,H,c,c+1e-4);j=k.argmax()
            if k[j]>.0:o.append((i,x,'forearm in head '+s,round(k[j],3),round(j/fpsof[0],1),int((k>0).sum())))
            f=np.einsum('ni,ni->n',H-S,M[:,ix('chest'),:,2]);q=(E[:,1]>H[:,1]+.02)&(H[:,1]>S[:,1]+.03)&(f>.15);
            if q.sum()>4:o.append((i,x,'elbow high '+s,int(q.sum()),round(np.nonzero(q)[0][0]/fpsof[0],1),round(np.nonzero(q)[0][-1]/fpsof[0],1)))
    return o
if __name__=='__main__':
    with Pool(4) as p:
        for r in p.imap(go,sorted(x[:-5] for x in os.listdir(D) if x.endswith('.json') and x!='index.json'),8):
            for q in r:print(*q)
