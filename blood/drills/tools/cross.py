import sys;sys.argv=['x'];exec(open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/touch.py').read().split("def one(i)")[0])
def go(i):
    R=men(open(D+i+'.bin','rb').read());o=[]
    for x,r in enumerate(R):
        A,M=r[0],r[1]
        for n,a,b,f,lim in(('arms','handL','handR','chest',-.14),('legs','footL','footR','hips',-.07)):
            d=np.einsum('ni,ni->n',A[:,ix(a)]-A[:,ix(b)],M[:,ix(f),:,0]);q=d<lim
            if q.sum()/fpsof[0]>.5:o.append((i,x,n,'%.1fs'%(q.sum()/fpsof[0]),'from %.1f'%(np.nonzero(q)[0][0]/fpsof[0]),round(d.min(),2)))
    return o
if __name__=='__main__':
    with Pool(4) as p:
        for r in p.imap(go,sorted(x[:-5] for x in os.listdir(D) if x.endswith('.json') and x!='index.json'),8):
            for q in r:print(*q)
