"""The 18 rivals' own looks. Each gets a face, hair, build and extras; the uniform is the one the game uses.
Run from the art folder (see README):  python rivals.py      -> out/rivals/<id>/{players.bin,bits.png,skin.png}
then  node rivals_shoot.js  photographs them in the real game and writes test/assets/arcade/rivals/."""
import json,os,sys
C,A,B='caucasian','asian','african'
e=lambda n,w:('expression/units/caucasian/'+n,w)
smile=lambda w:[e('mouth-corner-puller',w*1.7),e('eyebrows-left-inner-up',.5+.7*w),e('eyebrows-right-inner-up',.5+.7*w)]
# sex, race mix, age (0 grown up, 1 child), weight, skin picture, hair, hair colour, eyes, brow, extras, face
P={
'moose':('male',[(C,1)],.30,.55,'light2','short04',(.42,.26,.14),'brown',3,'',[('chin/chin-width-incr',.6),('nose/nose-scale-horiz-incr',.6),('head/head-square',.8)]+smile(.5)),
'rocket':('male',[(C,.6),(B,.4)],.50,-.25,'light','short02',(.10,.07,.06),'brown',5,'eyeblack',[('nose/nose-point-up',.4),('head/head-triangular',.5)]+smile(.8)),
'ace':('male',[(B,1)],.25,-.1,'dark','short01',(.05,.045,.045),'brown',6,'',[('head/head-oval',.6),('nose/nose-width2-incr',.3)]+smile(.25)),
'boomer':('male',[(B,.8),(C,.2)],.35,.40,'dark','afro01',(.09,.06,.05),'brown',9,'eyeblack',[('head/head-round',.8),('nose/nose-scale-horiz-incr',.5)]+smile(1)),
'dot':('female',[(C,.7),(A,.3)],.60,-.2,'flight2','bob02',(.16,.09,.06),'brown',2,'glasses',[('head/head-round',.5),('nose/nose-scale-vert-decr',.5)]+smile(.6)),
'spud':('male',[(C,1)],.45,.45,'light3','short02',(.72,.52,.28),'blue',8,'backcap',[('head/head-round',.7),('head/head-scale-horiz-decr',.4),('nose/nose-point-up',.8),('*/ears/$-ear-wing-incr',.4)]+smile(1)),
'wheels':('male',[(B,1)],.55,-.35,'dark','short02',(.05,.04,.04),'brown',4,'',[('head/head-oval',.8),('nose/nose-scale-vert-decr',.3)]+smile(.9)),
'slick':('male',[(C,.8),(B,.2)],.30,-.1,'light','short04',(.045,.04,.045),'brownlight',7,'bare',[('head/head-rectangular',.6),('nose/nose-hump-incr',.4),('*/cheek/$-cheek-bones-incr',.8)]+smile(.55)),
'fern':('female',[(C,1)],.45,-.1,'flight','long01',(.50,.22,.10),'green',11,'freckles',[('head/head-oval',.5),('nose/nose-point-up',.4)]+smile(.6)),
'tank':('male',[(B,.7),(C,.3)],.15,.75,'dark','short01',(.05,.04,.04),'brown',10,'eyeblack',[('head/head-square',1),('chin/chin-width-incr',1),('nose/nose-scale-horiz-incr',.8)]),
'diesel':('male',[(C,1)],.15,.25,'light3','short01',(.22,.14,.09),'grey',12,'eyeblack',[('head/head-rectangular',.9),('chin/chin-prominent-incr',.6),('chin/chin-width-incr',.6),('nose/nose-hump-incr',.5)]),
'honk':('male',[(C,1)],.45,.20,'light','short02',(.62,.24,.09),'lightblue',8,'freckles',[('head/head-round',.6),('nose/nose-scale-depth-incr',.7),('nose/nose-scale-horiz-incr',.5),('*/ears/$-ear-wing-incr',.6),('*/ears/$-ear-scale-incr',.3)]+smile(1.1)),
'birdie':('female',[(B,1)],.45,-.25,'fdark','afro01',(.07,.05,.045),'brown',1,'bare',[('head/head-oval',.6),('*/cheek/$-cheek-bones-incr',.6)]+smile(.8)),
'knux':('male',[(A,1)],.45,-.05,'light2','short02',(.04,.035,.04),'brown',4,'glasses',[('head/head-round',.4)]+smile(.35)),
'zip':('male',[(C,.5),(B,.5)],.75,-.3,'light','short03',(.08,.055,.05),'brown',2,'backcap',[('head/head-triangular',.6),('nose/nose-point-up',.6)]+smile(1.1)),
'juno':('female',[(B,.8),(C,.2)],.30,0,'fdark','braid01',(.06,.045,.04),'brown',9,'eyeblack',[('head/head-oval',.3),('chin/chin-prominent-incr',.3)]+smile(.3)),
'pickles':('female',[(A,1)],.55,-.15,'flight3','ponytail01',(.045,.035,.04),'brown',5,'',[('head/head-round',.7)]+smile(.9)),
'lefty':('male',[(C,1)],.25,.30,'light2','short04',(.80,.64,.40),'ice',10,'',[('head/head-rectangular',.5),('nose/nose-scale-vert-incr',.5),('chin/chin-cleft-incr',.8)]+smile(.6)),
}
SK={'light':'young_lightskinned_male_diffuse','light2':'young_lightskinned_male_diffuse2','light3':'young_lightskinned_male_diffuse3','dark':'young_darkskinned_male_diffuse','flight':'young_lightskinned_female_diffuse','flight2':'young_lightskinned_female_diffuse2','flight3':'young_lightskinned_female_diffuse3','fdark':'young_darkskinned_female_diffuse'}
def make(k):
    import kit as K;from kit import np,Image,merge,piece,BI,BN,VV,normals;import struct,gzip
    sx,race,age,fat,skin,hair,hc,eye,brow,ex,fc=P[k];d='out/rivals/'+k+'/';os.makedirs(d,exist_ok=True);MD=K.MD
    # hair, tucked under the cap
    m=piece('hair/%s/%s'%(hair,hair),14,(.5,1),(0,0));Q=m['P'];cp=K.cap['P'][:64*21];c=np.array([0,1.722,(cp[:,2].max()+cp[:,2].min())/2]);r=np.array([cp[:,0].max(),cp[:,1].max()-c[1],(cp[:,2].max()-cp[:,2].min())/2])
    if 'bare' not in ex:
        q=(Q-c)/r;l=np.linalg.norm(q,axis=1);fr=q[:,2]/np.maximum(l,1e-6);rim=.030-.036*np.clip(-fr,0,1)
        up=np.clip((Q[:,1]-c[1]-rim+.012)/.016,0,1);t=np.minimum(l,.89);l2=l*(1-up)+t*up;Q=c+q/np.maximum(l,1e-6)[:,None]*l2[:,None]*r;m['P']=Q;m['N']=normals(Q,m['Tr']);ce=Q[m['Tr']].mean(1);m['Tr']=m['Tr'][~((ce[:,2]>c[2]+.36*r[2])&(ce[:,1]>c[1]-.17))]  # no fringe over the eyes
        # the skull stays under the cap too
        for h_ in(K.head_,):
            q=(h_['P']-c)/r;l=np.linalg.norm(q,axis=1);up=np.clip((h_['P'][:,1]-c[1]-.022)/.012,0,1);l2=l*(1-up)+np.minimum(l,.87)*up;h_['P']=c+q/np.maximum(l,1e-6)[:,None]*l2[:,None]*r
    brows=piece('eyebrows/eyebrow%03d/eyebrow%03d'%(brow,brow),11,(.5,.5),(.5,0),.0008)
    ps=K.SUIT+[K.belt(),K.shoes,K.head_,K.arms_,K.eyes,brows,K.lash]+K.GL+[m]
    if 'bare' not in ex:
        cap=dict(K.cap,P=K.cap['P'].copy(),N=K.cap['N'].copy())
        if 'backcap' in ex:
            for a in'PN':cap[a][:,[0,2]]*=-1
            cap['P'][:,2]+=2*c[2]
            an=np.radians(-17);ro=np.array([[1,0,0],[0,np.cos(an),-np.sin(an)],[0,np.sin(an),np.cos(an)]]);cap['P']=(cap['P']-c)@ro.T*1.03+c+[0,.012,0];cap['N']=cap['N']@ro.T
        ps.append(cap)
    if 'glasses' in ex: # sports goggles
        ey=K.eyes['P'];gs=[]
        cs=[]
        for s in(1,-1):
            z=ey[ey[:,0]*s>0];o=z.mean(0);o=np.array([o[0]*1.03,o[1]-.001,z[:,2].max()+.013]);cs.append(o)
        def tube(pts,rad,close):
            pts=np.array(pts,float);n=len(pts);V_=[];T_=[];g=8
            tg=np.roll(pts,-1,0)-np.roll(pts,1,0)
            if not close:tg[0]=pts[1]-pts[0];tg[-1]=pts[-1]-pts[-2]
            tg/=np.linalg.norm(tg,axis=1)[:,None]
            for i in range(n):
                u=np.cross(tg[i],[.1,.2,1]);u/=np.linalg.norm(u);v=np.cross(tg[i],u)
                for j in range(g):a=j/g*6.2832;V_.append(pts[i]+rad*(np.cos(a)*u+np.sin(a)*v))
            for i in range(n if close else n-1):
                for j in range(g):a=i*g+j;b=i*g+(j+1)%g;c_=((i+1)%n)*g+j;d_=((i+1)%n)*g+(j+1)%g;T_+=[[a,b,d_],[a,d_,c_]]
            V_=np.array(V_);T_=np.array(T_);N_=normals(V_,T_);w=np.zeros((len(V_),len(BN)));w[:,BI('head')]=1
            gs.append(dict(P=V_,Tr=T_,N=N_,uv=np.zeros((len(V_),2)),W=w,mat=np.full(len(V_),15.)))
        for o,s in zip(cs,(1,-1)):
            tube([o+[.0245*np.sign(np.cos(a))*abs(np.cos(a))**.75,.0185*np.sign(np.sin(a))*abs(np.sin(a))**.75,-.30*max(0,s*np.cos(a))*.030] for a in np.linspace(0,6.2832,36,endpoint=False)],.0022,True)
            side=o+[s*.0245,.003,-.009];tube([side,side+[s*.012,0,-.022],[s*.082,o[1]+.004,o[2]-.085]],.0022,False)
        tube([cs[0]+[-.0235,.004,0],(cs[0]+cs[1])/2+[0,.006,.002],cs[1]+[.0235,.004,0]],.0022,False);ps+=gs
    b=merge(ps);nk=K.BHm[BI('head')];hw=b['W'][:,BI('head')]+.45*b['W'][:,BI('neck')];b['P']=b['P']+(b['P']-nk)*((.07+.17*age)*hw)[:,None]  # younger players have bigger heads for their bodies
    n0=len(b['P']);Tr=b['Tr']
    # pictures: hair where the shoes were, then eye, lash and brow; the skin, with any paint on it
    o=lambda p,s:Image.open(MD+p).convert('RGBA').resize(s,Image.LANCZOS);im=Image.new('RGBA',(2048,1024),(0,0,0,0))
    h=o('hair/%s/%s_diffuse.png'%(hair,{'afro01':'afro'}.get(hair,hair)),(1024,1024));a=np.asarray(h).astype(float)/255;L=a[...,:3].mean(2);L=L/max(np.percentile(L[a[...,3]>.5],75),.05);a[...,:3]=np.clip(L[...,None]*np.array(hc),0,1);im.paste(Image.fromarray((a*255).astype(np.uint8),'RGBA'),(0,0))
    im.paste(o('eyes/materials/%s_eye.png'%eye,(512,512)),(1024,0));im.paste(o('eyelashes/eyelashes02/eyelashes02.png',(512,512)),(1536,0));q=np.asarray(o('eyebrows/eyebrow%03d/eyebrow%03d.png'%(brow,brow),(1024,512))).copy();q[...,:3]=(np.array(hc)*.62*255).astype(np.uint8);im.paste(Image.fromarray(q,'RGBA'),(1024,512));im.save(d+'bits.png')
    sk=Image.open(MD+'skins/textures/'+SK[skin]+'.png').convert('RGB').resize((2048,2048),Image.LANCZOS)
    if 'dark' not in skin:sk=sk.point(lambda v:int(v*.90))
    if 'eyeblack' in ex or 'freckles' in ex:
        t=np.asarray(sk).astype(float)/255;H=K.head_;ey=K.eyes['P'];rs=np.random.RandomState(len(k));ex_=np.abs(ey[:,0]).mean();y0=ey[:,1].mean()
        F=np.c_[rs.uniform(-.052,.052,150),y0-.012-rs.gamma(2.2,.0085,150),rs.uniform(.0007,.0016,150),rs.uniform(.25,.6,150)]
        for tri in H['Tr']:
            p=H['P'][tri];q=H['uv'][tri]*2048
            if p[:,2].max()<.05 or p[:,1].max()<y0-.09 or p[:,1].min()>y0+.02:continue
            x0,x1=int(q[:,0].min()),int(q[:,0].max())+2;y_0,y_1=int(q[:,1].min()),int(q[:,1].max())+2;gx,gy=np.meshgrid(np.arange(x0,x1)+.5,np.arange(y_0,y_1)+.5);de=(q[1,1]-q[2,1])*(q[0,0]-q[2,0])+(q[2,0]-q[1,0])*(q[0,1]-q[2,1])
            if abs(de)<1e-9:continue
            w0=((q[1,1]-q[2,1])*(gx-q[2,0])+(q[2,0]-q[1,0])*(gy-q[2,1]))/de;w1=((q[2,1]-q[0,1])*(gx-q[2,0])+(q[0,0]-q[2,0])*(gy-q[2,1]))/de;w2=1-w0-w1;ins=(w0>-.02)&(w1>-.02)&(w2>-.02);X=w0*p[0,0]+w1*p[1,0]+w2*p[2,0];Y=w0*p[0,1]+w1*p[1,1]+w2*p[2,1]
            if 'eyeblack' in ex:
                u=(np.abs(X)-ex_-.003)/.0165;v=(Y-(y0-.0235)-.10*(np.abs(X)-ex_))/.0045;mk=np.clip((1-np.maximum(np.abs(u),np.abs(v)))*6,0,1)*.93;col=np.array([.045,.04,.045])
            else:
                mk=np.zeros_like(X)
                for f in F:
                    if p[:,0].min()-.003<f[0]<p[:,0].max()+.003 and p[:,1].min()-.003<f[1]<p[:,1].max()+.003:mk=np.maximum(mk,np.clip(1.6-np.hypot(X-f[0],Y-f[1])/f[2],0,1)*f[3])
                col=np.array([.50,.27,.16])
            g=ins&(mk>0)
            if g.any():
                yy=(2047-(gy[g]-.5)).astype(int)%2048;xx=(gx[g]-.5).astype(int)%2048;t[yy,xx]=t[yy,xx]*(1-mk[g][:,None])+col*mk[g][:,None]
        sk=Image.fromarray((t*255).astype(np.uint8))
    sk.save(d+'skin.png')
    # shading in the folds, then pack it like bake.py does, keeping the game's own motion
    V_,N,UV,M,Wt=b['P'],b['N'],b['uv'],b['mat'],b['W'];nr=lambda v:v/np.linalg.norm(v);S_=np.vstack([V_[Tr].mean(1),V_[Tr[:,0]],V_[Tr[:,1]],V_[Tr[:,2]]]);AA=np.zeros(n0);BB=np.zeros(n0);rs=np.random.RandomState(1)
    for _ in range(80):
        dd=nr(rs.randn(3));u=nr(np.cross(dd,[.3,.9,.2]));v=np.cross(dd,u);g=.011;ij=lambda X:(np.floor(X@u/g).astype(int)+200,np.floor(X@v/g).astype(int)+400);Zb=np.full((600,800),-9.);a_,b_=ij(S_);np.maximum.at(Zb,(a_,b_),S_@dd);a_,b_=ij(V_+N*.006);vis=(V_@dd)>Zb[a_,b_]-.022;w=np.clip(N@dd,0,1);AA+=w*vis;BB+=w
    AO=AA/np.maximum(BB,1e-6);AO[M==14]=.55+.45*AO[M==14]
    o4=np.argsort(-Wt,1)[:,:4];w4=np.take_along_axis(Wt,o4,1);w4=w4/w4.sum(1)[:,None];wi=np.round(w4*255).astype(int);wi[:,0]+=255-wi.sum(1)
    vb=np.zeros(n0,dtype=[('p','<i2',4),('n','i1',4),('uv','<i2',2),('b','u1',4),('w','u1',4)]);vb['p'][:,:3]=np.round(V_*8000);vb['p'][:,3]=M;vb['n'][:,:3]=np.round(N*127);vb['n'][:,3]=np.round(np.clip(AO,0,1)*127);vb['uv']=np.round(np.clip(UV,-7.9,7.9)*4096);vb['b']=o4;vb['w']=wi
    old=gzip.decompress(open(os.environ.get('GAMEBIN','../../../test/assets/arcade/derby3d/players.bin'),'rb').read());hd=list(struct.unpack('<16I',old[:64]));mo=old[364:len(old)-hd[1]*24-hd[2]*2]
    ni=len(Tr)*3;hd[1]=n0;hd[2]=ni;hd[3:7]=[0,ni,0,ni];assert n0<65536;assert hd[4]==ni
    raw=struct.pack('<16I',*hd)+K.BHm.astype('<f4').tobytes()+np.r_[K.GR['R']['grip']].astype('<f4').tobytes()+mo+vb.tobytes()+Tr.astype('<u2').tobytes();open(d+'players.bin','wb').write(gzip.compress(raw,6,mtime=0));print(k,n0,len(Tr))
if __name__=='__main__':
    if len(sys.argv)>1:make(sys.argv[1])
    else:
        import subprocess;from concurrent.futures import ThreadPoolExecutor as TP
        def go(k):
            sx,race,age,fat=P[k][:4];r=subprocess.run([sys.executable,__file__,k],env=dict(os.environ,RIVAL=json.dumps(dict(sex=sx,race=race,age=age,fat=fat,face=P[k][-1]))),capture_output=True,text=True);print(k,r.returncode,r.stdout[-60:].strip(),r.stderr[-500:])
        ks=os.environ['ONLY'].split(',') if os.environ.get('ONLY') else list(P)
        with TP(4) as ex:list(ex.map(go,ks))
