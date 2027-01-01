"""The places drills happen, path traced once in Blender: a panorama for everything around, and flat pictures of the ground. python sets.py field|cage|room [quick]"""
import bpy,sys,math,random,numpy as np
from mathutils import Vector,Matrix
Q='quick' in sys.argv;random.seed(4);np.random.seed(4)
def fresh():
    bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.use_denoising=True;sc.cycles.denoiser='OPENIMAGEDENOISE';sc.cycles.max_bounces=6;sc.view_settings.view_transform='Standard';sc.render.threads_mode='AUTO';return sc
def mat(n,c,rough=.8,f=None,**k):
    m=bpy.data.materials.new(n);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=rough
    for a,v in k.items():b.inputs[a].default_value=v
    if f:f(m.node_tree,b)
    return m
def noisy(c1,c2,scale,rough=None,bump=0,detail=8,coord='Object',lo=.35,hi=.65,stretch=None):
    def f(t,b):
        tc=t.nodes.new('ShaderNodeTexCoord');n=t.nodes.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=scale;n.inputs['Detail'].default_value=detail;src=tc.outputs[coord]
        if stretch:mp=t.nodes.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=stretch;t.links.new(src,mp.inputs[0]);src=mp.outputs[0]
        t.links.new(src,n.inputs['Vector']);r=t.nodes.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=lo;r.color_ramp.elements[1].position=hi;r.color_ramp.elements[0].color=(*c1,1);r.color_ramp.elements[1].color=(*c2,1);fac=n.outputs[0];t.links.new(fac,r.inputs[0]);t.links.new(r.outputs[0],b.inputs['Base Color'])
        if bump:bp=t.nodes.new('ShaderNodeBump');bp.inputs['Strength'].default_value=bump;bp.inputs['Distance'].default_value=.02;t.links.new(fac,bp.inputs['Height']);t.links.new(bp.outputs[0],b.inputs['Normal'])
    return f
def mesh(n,V,F,m,smooth=False):
    me=bpy.data.meshes.new(n);me.from_pydata([tuple(v) for v in V],[],[tuple(f) for f in F]);me.materials.append(m)
    if smooth:me.shade_smooth()
    o=bpy.data.objects.new(n,me);bpy.context.scene.collection.objects.link(o);return o
def box(n,c,s,m,rot=0):
    x,y,z=[a/2 for a in s];V=[(i*x,j*y,k*z) for i in(-1,1) for j in(-1,1) for k in(-1,1)];o=mesh(n,V,[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],m);o.location=c;o.rotation_euler[2]=rot;return o
def rod(a,b,r,m,n=8):
    a=np.array(a,float);b=np.array(b,float);d=(b-a)/np.linalg.norm(b-a);u=np.cross(d,[.3,.5,.81]);u/=np.linalg.norm(u);v=np.cross(d,u);A=np.arange(n)/n*6.2832;V=[p+r*(u*math.cos(t)+v*math.sin(t)) for p in(a,b) for t in A];return mesh('rod',V,[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],m,True)
def inst(o,loc,rot=0,sc=1):
    c=bpy.data.objects.new('i',o.data);c.location=loc;c.rotation_euler[2]=rot;c.scale=(sc,)*3 if np.isscalar(sc) else sc;bpy.context.scene.collection.objects.link(c);return c
def tree(k,leaf,bark):
    r=np.random.RandomState(k);H=r.uniform(8,12);V=[];F=[];n=15000 if not Q else 9000
    bl=[(np.array([r.normal(0,1.5),r.normal(0,1.5),H*r.uniform(.42,.86)]),r.uniform(1.3,2.6)) for _ in range(16)]
    for i in range(n):
        c,s=bl[r.randint(len(bl))];d=r.normal(size=3);d/=np.linalg.norm(d);p=c+d*s*r.uniform(.55,1.03)*np.array([1,1,.8]);t=r.normal(size=3);t/=np.linalg.norm(t);b=np.cross(t,d+r.normal(size=3)*.6);b/=np.linalg.norm(b)+1e-6;w=r.uniform(.12,.24);j=len(V);V+=[p-t*w,p+b*w*.55,p+t*w,p-b*w*.55];F.append((j,j+1,j+2,j+3))
    o=mesh('leaves%d'%k,V,F,leaf);tr=rod((0,0,0),(r.normal(0,.2),r.normal(0,.2),H*.6),.19,bark);tr.parent=o
    return o
def grow(k,leaf,bark,kind='broad'):
    """a tree that branches: limbs fork from the trunk, twigs from the limbs, and small leaves sit along the twigs, so light gets in between them"""
    r=np.random.RandomState(40+k);H=r.uniform(8.5,12.5)*(1.12 if kind=='pine' else 1);U=lambda v:v/(np.linalg.norm(v)+1e-9);limbs=[];tips=[]
    if kind=='pine':
        limbs.append((np.array([0,0,0.]),np.array([r.normal(0,.15),r.normal(0,.15),H]),.17,.03))
        for i in range(120):
            u=r.uniform(.13,.985);a=i*2.4+r.normal(0,.3);L=(1-u)**.8*H*.30*r.uniform(.7,1.12)+.15;b=np.array([0,0,u*H]);e=b+np.array([math.cos(a)*L,math.sin(a)*L,-.24*L+.10*L*r.normal()]);limbs.append((b,e,.03,.008));tips+=[(b+(e-b)*t,U(e-b),.10+.20*L*(1-t*.6)) for t in np.linspace(.25,1,max(3,int(L*6)))]
    else:
        top_=H*r.uniform(.50,.62);lean=r.normal(0,.25,2);trunk=np.array([*lean,top_]);limbs.append((np.array([0,0,0.]),trunk,.23,.13));wide=r.uniform(.85,1.2)
        for i in range(r.randint(9,13)):
            b=trunk*r.uniform(.42,1);a=i*2.4+r.normal(0,.35);up=r.uniform(.35,1.5)+(1.2 if b[2]>.9*top_ else 0);d=U(np.array([math.cos(a)*wide,math.sin(a)*wide,up]));L=H*r.uniform(.28,.42);m=b+d*L*.5;e=m+U(d+np.array([0,0,.25])+r.normal(0,.22,3))*L*.5;limbs+=[(b,m,.085,.055),(m,e,.055,.025)]
            for j in range(11):
                t=r.uniform(.30,1);q=b+(m-b)*t*2 if t<.5 else m+(e-m)*(t-.5)*2;d2=U(d*.7+r.normal(0,.75,3)+np.array([0,0,.12]));l2=L*r.uniform(.22,.42);e2=q+d2*l2;limbs.append((q,e2,.022,.008))
                for n in range(7):
                    q2=q+(e2-q)*r.uniform(.35,1);d3=U(d2+r.normal(0,.8,3)-np.array([0,0,.15]));tips+=[(q2+d3*l2*.55*t,d3,.15+.05*r.rand()) for t in(.3,.65,1)]
    n=(70000 if kind=='pine' else 62000)//(4 if Q else 1);P=np.array([t[0] for t in tips]);Dr=np.array([t[1] for t in tips]);S=np.array([t[2] for t in tips]);i=r.randint(0,len(P),n);off=r.normal(size=(n,3))*S[i,None]*(np.array([1,1,.35]) if kind=='pine' else 1.0);c=P[i]+off
    norm=lambda v:v/(np.linalg.norm(v,axis=1)[:,None]+1e-9)
    if kind=='pine':t=norm(Dr[i]+r.normal(0,.55,(n,3)));w=r.uniform(.07,.13,n)[:,None];ar=.16
    else:t=norm(r.normal(size=(n,3))+np.array([0,0,-.5]));w=r.uniform(.055,.10,n)[:,None];ar=.62
    b=norm(np.cross(t,np.array([0,0,1.])+r.normal(0,.7,(n,3))));V=np.stack([c-t*w,c+b*w*ar,c+t*w,c-b*w*ar],1).reshape(-1,3)
    me=bpy.data.meshes.new('leaves%d'%k);me.vertices.add(n*4);me.vertices.foreach_set('co',V.ravel());me.loops.add(n*4);me.polygons.add(n);me.loops.foreach_set('vertex_index',np.arange(n*4,dtype='i4'));me.polygons.foreach_set('loop_start',np.arange(n,dtype='i4')*4);me.update();me.materials.append(leaf);o=bpy.data.objects.new('leaves%d'%k,me);bpy.context.scene.collection.objects.link(o)
    V=[];F=[]
    for a,b,r0,r1 in limbs:
        d=U(b-a);u=U(np.cross(d,[.3,.5,.81]));v=np.cross(d,u);j=len(V);V+=[q+rr*(u*math.cos(t)+v*math.sin(t)) for q,rr in((a,r0),(b,r1)) for t in np.arange(6)/6*6.2832];F+=[(j+i,j+(i+1)%6,j+6+(i+1)%6,j+6+i) for i in range(6)]
    w=mesh('wood%d'%k,V,F,bark,True);w.parent=o;return o
def blades(area,n,m,h=(.028,.05),w=.0022,seed=1,mask=None):
    r=np.random.RandomState(seed);x=r.uniform(-area/2,area/2,n);y=r.uniform(-area/2,area/2,n)
    if mask is not None:k=mask(x,y);x,y=x[k],y[k];n=len(x)
    a=r.uniform(0,6.283,n);H=r.uniform(*h,n);ln=r.uniform(.2,.9,n)*H;la=r.uniform(0,6.283,n);dx,dy=np.cos(a)*w,np.sin(a)*w;V=np.zeros((n*5,3));V[0::5]=np.c_[x-dx,y-dy,0*x];V[1::5]=np.c_[x+dx,y+dy,0*x];mx,my=x+np.cos(la)*ln*.35,y+np.sin(la)*ln*.35;V[2::5]=np.c_[mx-dx*.8,my-dy*.8,H*.6];V[3::5]=np.c_[mx+dx*.8,my+dy*.8,H*.6];V[4::5]=np.c_[x+np.cos(la)*ln,y+np.sin(la)*ln,H*.95]
    me=bpy.data.meshes.new('g');b=np.arange(n)*5;me.vertices.add(n*5);me.vertices.foreach_set('co',V.ravel());fq=np.stack([b,b+1,b+3,b+2],1);ft=np.stack([b+2,b+3,b+4],1);me.loops.add(n*7);me.polygons.add(n*2);me.loops.foreach_set('vertex_index',np.concatenate([fq.ravel(),ft.ravel()]).astype('i4'));me.polygons.foreach_set('loop_start',np.concatenate([np.arange(n)*4,n*4+np.arange(n)*3]).astype('i4'));me.update();me.validate();me.materials.append(m);o=bpy.data.objects.new('g',me);bpy.context.scene.collection.objects.link(o);return o
def grassmat(n,c1,c2):
    def f(t,b):
        g=t.nodes.new('ShaderNodeNewGeometry');s=t.nodes.new('ShaderNodeTexNoise');s.inputs['Scale'].default_value=1.4;t.links.new(g.outputs['Position'],s.inputs['Vector']);r=t.nodes.new('ShaderNodeValToRGB');r.color_ramp.elements[0].color=(*c1,1);r.color_ramp.elements[1].color=(*c2,1);r.color_ramp.elements[0].position=.3;r.color_ramp.elements[1].position=.7;mx=t.nodes.new('ShaderNodeMath');mx.operation='MULTIPLY_ADD';mx.inputs[1].default_value=.5;t.links.new(g.outputs['Random Per Island'],mx.inputs[0]);h=t.nodes.new('ShaderNodeMath');h.operation='MULTIPLY';h.inputs[1].default_value=.5;t.links.new(s.outputs[0],h.inputs[0]);t.links.new(h.outputs[0],mx.inputs[2]);t.links.new(mx.outputs[0],r.inputs[0]);t.links.new(r.outputs[0],b.inputs['Base Color'])
    return mat(n,c1,.55,f,**{'Transmission Weight':0.0,'Subsurface Weight':0.0})
def pano(sc,out,h=1.35,spp=40,w=5120,exr=True):
    c=bpy.data.cameras.new('p');c.type='PANO';c.panorama_type='EQUIRECTANGULAR';o=bpy.data.objects.new('p',c);o.location=(0,0,h);o.rotation_euler=(math.pi/2,0,0);sc.collection.objects.link(o);sc.camera=o;w=w//4 if Q else w;sc.render.resolution_x=w;sc.render.resolution_y=w//2;sc.cycles.samples=spp;sc.render.image_settings.file_format='OPEN_EXR';sc.render.image_settings.color_depth='16';sc.render.filepath=out
    if 'band' in sys.argv:r=sc.render;r.use_border=True;r.use_crop_to_border=False;r.border_min_x,r.border_max_x,r.border_min_y,r.border_max_y=(.136,.290,.425,.605) if 'room' in sys.argv else (0,1,.455,.66);sc.cycles.use_auto_tile=False;r.filepath=out.replace('.exr','_band.exr')   # only from the far grass to the treetops; join with band.py
    bpy.ops.render.render(write_still=True)
def top(sc,out,size=8,spp=24,px=1536):
    c=bpy.data.cameras.new('t');c.type='ORTHO';c.ortho_scale=size;o=bpy.data.objects.new('t',c);o.location=(0,0,2.3);sc.collection.objects.link(o);sc.camera=o;px=px//4 if Q else px;sc.render.resolution_x=sc.render.resolution_y=px;sc.cycles.samples=16 if Q else spp;sc.render.image_settings.file_format='OPEN_EXR';sc.render.image_settings.color_depth='16';sc.render.filepath=out;bpy.ops.render.render(write_still=True)
SUN=(math.radians(43),math.radians(-128))   # height, bearing in Blender's x-y
def sunny(sc,strength=1):
    w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;t=w.node_tree;bg=t.nodes['Background'];s=t.nodes.new('ShaderNodeTexSky')
    for a,v in(('sun_disc',False),('sun_elevation',SUN[0]),('sun_rotation',math.pi/2-SUN[1]),('air_density',1.0),('aerosol_density',.7),('dust_density',.7)):
        try:setattr(s,a,v)
        except Exception as e:print('sky',a,e)
    t.links.new(s.outputs[0],bg.inputs[0]);bg.inputs[1].default_value=.055*strength
    l=bpy.data.lights.new('sun','SUN');l.energy=2.9*strength;l.angle=.02;l.color=(1,.93,.82);o=bpy.data.objects.new('sun',l);d=Vector((math.cos(SUN[0])*math.cos(SUN[1]),math.cos(SUN[0])*math.sin(SUN[1]),math.sin(SUN[0])));o.rotation_euler=d.to_track_quat('Z','Y').to_euler();sc.collection.objects.link(o)
GR=((.060,.130,.020),(.170,.290,.050));DIRT=((.20,.105,.058),(.33,.19,.11))
def leafmat(n,c):
    m=mat(n,c,.55,noisy(tuple(np.array(c)*.65),tuple(np.array(c)*1.4),.9));t=m.node_tree;b=t.nodes['Principled BSDF'];out=t.nodes['Material Output'];tr=t.nodes.new('ShaderNodeBsdfTranslucent');tr.inputs[0].default_value=(c[0]*2.1,c[1]*2.0,c[2]*1.2,1);mx=t.nodes.new('ShaderNodeMixShader');mx.inputs[0].default_value=.45;t.links.new(b.outputs[0],mx.inputs[1]);t.links.new(tr.outputs[0],mx.inputs[2]);t.links.new(mx.outputs[0],out.inputs[0]);return m
def clouds(sc):
    """soft fair-weather clouds mixed into the sky"""
    t=sc.world.node_tree;bg=t.nodes['Background'];src=bg.inputs[0].links[0].from_socket;tc=t.nodes.new('ShaderNodeTexCoord');sp=t.nodes.new('ShaderNodeSeparateXYZ');t.links.new(tc.outputs['Generated'],sp.inputs[0])
    def M(op,a,b=None,c=None):
        n=t.nodes.new('ShaderNodeMath');n.operation=op
        for i,v in enumerate((a,b,c)):
            if v is None:continue
            if hasattr(v,'node'):t.links.new(v,n.inputs[i])
            else:n.inputs[i].default_value=v
        return n.outputs[0]
    z=M('ADD',M('MAXIMUM',sp.outputs[2],0),.16);cb=t.nodes.new('ShaderNodeCombineXYZ');t.links.new(M('DIVIDE',sp.outputs[0],z),cb.inputs[0]);t.links.new(M('DIVIDE',sp.outputs[1],z),cb.inputs[1]);n=t.nodes.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=.85;n.inputs['Detail'].default_value=9;n.inputs['Roughness'].default_value=.56;n.inputs['Distortion'].default_value=.25;t.links.new(cb.outputs[0],n.inputs['Vector'])
    k=M('MULTIPLY',M('SMOOTH_MIN',M('MAXIMUM',M('MULTIPLY',M('SUBTRACT',n.outputs[0],.50),6.5),0),1,.35),.80);mx=t.nodes.new('ShaderNodeMix');mx.data_type='RGBA';t.links.new(k,mx.inputs[0]);t.links.new(src,mx.inputs[6]);mx.inputs[7].default_value=(13.5,13.2,12.9,1);t.links.new(mx.outputs[2],bg.inputs[0])
def field():
    sc=fresh();sunny(sc);clouds(sc);soil=mat('soil',(.05,.06,.02),.9,noisy((.085,.150,.028),(.125,.205,.042),.12));gm=grassmat('grass',*GR)
    mesh('ground',[(-300,-300,0),(300,-300,0),(300,300,0),(-300,300,0)],[(0,1,2,3)],soil)
    blades(22,2900000 if not Q else 200000,gm,mask=lambda x,y:np.random.RandomState(5).uniform(0,1,len(x))<np.clip((10.8-np.hypot(x,y))/5.5,0,1)**.8)
    far=mat('mown',(.05,.09,.02),.9,noisy((.045,.082,.018),(.075,.125,.028),.35));
    # outfield fence, chain link with a yellow cap, and a warning track
    pole=mat('pole',(.25,.26,.27),.45,**{'Metallic':.8});cap=mat('cap',(.75,.48,.03),.5)
    def alpha(t,b):
        u=t.nodes.new('ShaderNodeUVMap')
    link=mat('link',(.03,.05,.04),.6)
    Rf=34;N=60;tr=mat('track',DIRT[0],.9,noisy(DIRT[0],DIRT[1],2.5))
    V=[];F=[]
    for i in range(N+1):
        a=i/N*2*math.pi;V+=[(Rf*math.cos(a),Rf*math.sin(a),.012),((Rf-3.2)*math.cos(a),(Rf-3.2)*math.sin(a),.012)]
    mesh('track',V,[(2*i,2*i+2,2*i+3,2*i+1) for i in range(N)],tr)
    V=[];F=[]
    for i in range(N):
        a,b=i/N*2*math.pi,(i+1)/N*2*math.pi;p=np.array([Rf*math.cos(a),Rf*math.sin(a)]);q=np.array([Rf*math.cos(b),Rf*math.sin(b)]);rod((*p,0),(*p,1.55),.03,pole);rod((*p,1.52),(*q,1.52),.055,cap)
        L=np.linalg.norm(q-p);k=int(L/.11)
        for j in range(-14,k):
            for s in(0,1):
                x0,x1=j*.11,j*.11+1.45;z0,z1=(0.05,1.5) if s==0 else (1.5,.05)
                if x1<0 or x0>L:continue
                if x0<0:z0+=(z1-z0)*(-x0)/(x1-x0);x0=0
                if x1>L:z1=z0+(z1-z0)*(L-x0)/(x1-x0);x1=L
                e=p+(q-p)*x0/L;f=p+(q-p)*x1/L;n=len(V);w=.0045;V+=[(*e,z0-w),(*f,z1-w),(*f,z1+w),(*e,z0+w)];F.append((n,n+1,n+2,n+3))
    mesh('link',V,F,link)
    leafs=[leafmat('leaf%d'%i,c) for i,c in enumerate(((.085,.165,.030),(.120,.190,.032),(.065,.145,.036),(.105,.160,.040),(.030,.070,.034)))];bark=mat('bark',(.10,.075,.055),.9)
    T=[grow(i,leafs[i%4],bark) for i in range(7)]+[grow(i,leafs[4],bark,'pine') for i in(7,8)];random.seed(11)
    for o in T:o.location=(0,0,-60)
    hl=mat('hill',(.10,.15,.09),1);V=[];F=[]
    for i in range(181):a=i/180*6.2832;V+=[(230*math.cos(a),230*math.sin(a),-1),(260*math.cos(a),260*math.sin(a),13+5*math.sin(a*3+1)+3*math.sin(a*7)+1.5*math.sin(a*17))]
    mesh('hills',V,[(2*i,2*i+2,2*i+3,2*i+1) for i in range(180)],hl,True)
    for i in range(230):   # a hedge behind the fence
        a=i/230*6.2832+random.uniform(-.01,.01);d=random.uniform(37.5,40);inst(T[i%7],(d*math.cos(a),d*math.sin(a),-1.45*1.0),random.uniform(0,6.28),(.42,.42,.30))
    for i in range(250):   # woods with gaps and a mix of heights, thicker behind than in front
        a=random.uniform(0,6.283);d=random.choice([random.uniform(41,50),random.uniform(48,62),random.uniform(58,84)])
        if d<56 and math.sin(a*5+1.3)+.6*math.sin(a*11)>.75:continue
        o=T[7+i%2] if random.random()<.16 else T[i%7];s=random.uniform(.62,1.30);c=inst(o,(d*math.cos(a),d*math.sin(a),-.1),random.uniform(0,6.28),(s*random.uniform(.88,1.15),s*random.uniform(.88,1.15),s))
        for ch in o.children:
            k=inst(ch,(0,0,0));k.parent=c
    # light poles, a dugout, small bleachers
    steel=mat('steel',(.32,.33,.35),.5,**{'Metallic':.7});lamp=mat('lamp',(.8,.8,.78),.3)
    for a in(.5,2.2,3.7,5.3):
        x,y=38*math.cos(a),38*math.sin(a);rod((x,y,0),(x,y,15),.16,steel)
        for i in range(6):b=box('l',(x+(i%3-1)*.8*math.sin(a),y-(i%3-1)*.8*math.cos(a),14.2+(i//3)*.7),(.5,.5,.5),lamp,a)
    con=mat('block',(.42,.41,.39),.9,noisy((.38,.37,.35),(.48,.47,.45),3));roof=mat('roof',(.10,.03,.22),.5)
    for sgn in(-1,1):
        cx,cy=sgn*25,-14;an=math.atan2(-cy,-cx);
        for o in(box('d',(cx,cy,1.1),(.2,9,2.2),con,an),box('r',(cx-.9*math.cos(an)*-1,cy+.9*math.sin(an),2.35),(3,9.6,.14),roof,an)):pass
        bench=box('b',(cx+.7*math.cos(an),cy+.7*math.sin(an),.45),(.4,7,.06),mat('wood',(.35,.22,.12),.7),an)
    # clouds are drawn by the page's sky; the picture keeps a clean gradient
    pano(sc,'/home/user/w/set/field%s.exr'%('_q' if Q else ''),spp=12 if Q else 72)
    if 'nograss' not in sys.argv:top(sc,'/home/user/w/set/grass.exr',8)
def dirt():
    sc=fresh();sunny(sc);n=520 if Q else 1500;g=np.linspace(-4.2,4.2,n);X,Y=np.meshgrid(g,g);from scipy.ndimage import gaussian_filter as gf
    r=np.random.RandomState(2);Zz=gf(r.normal(size=(n,n)),1.0)*.0022+gf(r.normal(size=(n,n)),4)*.010+gf(r.normal(size=(n,n)),18)*.055
    rake=np.sin((X*1.0+gf(r.normal(size=(n,n)),60)*9)*110)*.0011;Zz+=rake
    pb=r.rand(n,n)>.9985;Zz+=gf(pb.astype(float),1.3)*.05
    me=bpy.data.meshes.new('d');me.vertices.add(n*n);me.vertices.foreach_set('co',np.c_[X.ravel(),Y.ravel(),Zz.ravel()].ravel());i=(np.arange(n-1)[:,None]*n+np.arange(n-1)).ravel();q=np.stack([i,i+1,i+n+1,i+n],1);me.loops.add(q.size);me.polygons.add(len(q));me.loops.foreach_set('vertex_index',q.ravel().astype('i4'));me.polygons.foreach_set('loop_start',(np.arange(len(q))*4).astype('i4'));me.update();me.materials.append(mat('dirt',DIRT[0],.95,noisy(DIRT[0],DIRT[1],5,detail=12)));me.shade_smooth();o=bpy.data.objects.new('d',me);sc.collection.objects.link(o)
    top(sc,'/home/user/w/set/dirt.exr',8,32)
def lampmat(e,c=(1,.96,.9)):
    m=bpy.data.materials.new('e');m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Emission Color'].default_value=(*c,1);b.inputs['Emission Strength'].default_value=e;return m
def shell(X,Y,Hh,mats):
    """room inside x -X..X, y Y0..Y1; mats: floor, ceiling, back(+y), front, left, right"""
    a,b=Y;V=[(-X,a,0),(X,a,0),(X,b,0),(-X,b,0),(-X,a,Hh),(X,a,Hh),(X,b,Hh),(-X,b,Hh)]
    for n,f,m in(('fl',(0,1,2,3),0),('ce',(7,6,5,4),1),('ba',(3,2,6,7),2),('fr',(1,0,4,5),3),('le',(0,3,7,4),4),('ri',(2,1,5,6),5)):mesh(n,V,[f],mats[m])
def dark(sc,v=.02):
    w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[1].default_value=v
def blocks(c1,c2,mortar,bw=.40,bh=.20,bump=.35,sz=.012):
    def f(t,b):
        g=t.nodes.new('ShaderNodeNewGeometry');sp=t.nodes.new('ShaderNodeSeparateXYZ');t.links.new(g.outputs['Position'],sp.inputs[0]);ad=t.nodes.new('ShaderNodeMath');ad.operation='ADD';t.links.new(sp.outputs[0],ad.inputs[0]);t.links.new(sp.outputs[1],ad.inputs[1]);cb=t.nodes.new('ShaderNodeCombineXYZ');t.links.new(ad.outputs[0],cb.inputs[0]);t.links.new(sp.outputs[2],cb.inputs[1])
        k=t.nodes.new('ShaderNodeTexBrick');k.inputs['Scale'].default_value=1;k.inputs['Brick Width'].default_value=bw;k.inputs['Row Height'].default_value=bh;k.inputs['Mortar Size'].default_value=sz*.5;k.inputs['Mortar Smooth'].default_value=.3;k.inputs['Color1'].default_value=(*c1,1);k.inputs['Color2'].default_value=(*c2,1);k.inputs['Mortar'].default_value=(*mortar,1);t.links.new(cb.outputs[0],k.inputs['Vector']);t.links.new(k.outputs['Color'],b.inputs['Base Color'])
        n=t.nodes.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=60;t.links.new(g.outputs['Position'],n.inputs['Vector']);m=t.nodes.new('ShaderNodeMath');m.operation='MULTIPLY_ADD';m.inputs[1].default_value=-1;t.links.new(k.outputs['Fac'],m.inputs[0]);nm=t.nodes.new('ShaderNodeMath');nm.operation='MULTIPLY';nm.inputs[1].default_value=.35;t.links.new(n.outputs[0],nm.inputs[0]);t.links.new(nm.outputs[0],m.inputs[2]);bp=t.nodes.new('ShaderNodeBump');bp.inputs['Strength'].default_value=bump;bp.inputs['Distance'].default_value=.01;t.links.new(m.outputs[0],bp.inputs['Height']);t.links.new(bp.outputs[0],b.inputs['Normal'])
    return f
def cage():
    """an indoor hitting and fielding room: turf, painted block walls, nets, long lights. x -6..6, y -5..4 (Blender y is into the wall behind the player)"""
    sc=fresh();dark(sc);turf=grassmat('turf',(.040,.135,.045),(.085,.225,.075));under=mat('under',(.02,.05,.018),.95)
    wall=mat('wall',(.62,.62,.60),.6,blocks((.60,.60,.585),(.65,.65,.635),(.50,.50,.49)));ce=mat('ce',(.12,.12,.13),.9);low=mat('low',(.055,.065,.085),.55)
    shell(6,(-6.5,4),4.2,[under,ce,wall,wall,wall,wall])
    blades(13,1400000 if not Q else 200000,turf,h=(.012,.020),w=.0016)
    for a in((0,3.985,.55,12,.03),(0,-6.485,.55,12,.03)):box('w',(a[0],a[1],a[2]),(a[3],a[4],1.1),low)
    for x in(-5.985,5.985):box('w',(x,-1.25,.55),(.03,10.5,1.1),low)
    gold=mat('gold',(.8,.50,.05),.5)
    box('s',(0,3.97,1.13),(12,.03,.06),gold);box('s',(0,-6.47,1.13),(12,.03,.06),gold)
    for x in(-5.97,5.97):box('s',(x,-1.25,1.13),(.03,10.5,.06),gold)
    L=lampmat(17)
    for x in(-3.6,0,3.6):
        for y in(-4.2,-1.2,1.8):box('L',(x,y,3.95),(.24,2.1,.05),L);box('h',(x,y,4.0),(.34,2.2,.06),mat('hh',(.4,.4,.42),.4))
    steel=mat('steel',(.3,.3,.32),.35,**{'Metallic':.9})
    for y in(-4.5,-1.5,1.5):rod((-6,y,4.08),(6,y,4.08),.06,steel)
    # a net curtain along each side
    net=mat('net',(.015,.015,.017),.8)
    for x in(-5.2,5.2):
        V=[];F=[];r=.0035
        for i in range(0,190):
            y=-6.4+i*.055
            for z0,z1 in((0.02,3.7),):
                n=len(V);dx=.05*math.sin(y*2.1);V+=[(x+dx,y-r,z0),(x+dx,y+r,z0),(x+dx,y+r,z1),(x+dx,y-r,z1)];F.append((n,n+1,n+2,n+3))
        for j in range(68):
            z=.02+j*.055
            for i in range(0,95):
                y=-6.4+i*.11;n=len(V);a,b=.05*math.sin(y*2.1),.05*math.sin((y+.11)*2.1);V+=[(x+a,y,z-r),(x+b,y+.11,z-r),(x+b,y+.11,z+r),(x+a,y,z+r)];F.append((n,n+1,n+2,n+3))
        mesh('net',V,F,net);rod((x,-6.4,3.7),(x,4,3.7),.02,steel)
    pano(sc,'/home/user/w/set/cage.exr',spp=48);top(sc,'/home/user/w/set/turf.exr',8)
def planks(t,b):
    g=t.nodes.new('ShaderNodeNewGeometry');k=t.nodes.new('ShaderNodeTexBrick');k.inputs['Scale'].default_value=1;k.inputs['Brick Width'].default_value=1.3;k.inputs['Row Height'].default_value=.125;k.inputs['Mortar Size'].default_value=.0012;k.inputs['Color1'].default_value=(.40,.235,.125,1);k.inputs['Color2'].default_value=(.52,.325,.185,1);k.inputs['Mortar'].default_value=(.10,.055,.03,1);t.links.new(g.outputs['Position'],k.inputs['Vector'])
    mp=t.nodes.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(1.2,22,1);t.links.new(g.outputs['Position'],mp.inputs[0]);n=t.nodes.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=2.2;n.inputs['Detail'].default_value=9;n.inputs['Distortion'].default_value=.7;t.links.new(mp.outputs[0],n.inputs['Vector']);mx=t.nodes.new('ShaderNodeMix');mx.data_type='RGBA';mx.blend_type='MULTIPLY';mx.inputs[0].default_value=.65;r=t.nodes.new('ShaderNodeValToRGB');r.color_ramp.elements[0].color=(.55,.5,.45,1);r.color_ramp.elements[1].color=(1.1,1.08,1.05,1);r.color_ramp.elements[0].position=.35;r.color_ramp.elements[1].position=.62;t.links.new(n.outputs[0],r.inputs[0]);t.links.new(k.outputs[0],mx.inputs[6]);t.links.new(r.outputs[0],mx.inputs[7]);t.links.new(mx.outputs[2],b.inputs['Base Color'])
def room():
    """home: a bright spare room with a wood floor, a window, and nothing in the way. x -3.6..3.6, y -4.5..2.6"""
    sc=fresh();sunny(sc,1.0);wood=mat('wood',(.45,.28,.15),.38,planks);wl=mat('wl',(.70,.69,.66),.85,noisy((.69,.68,.65),(.72,.71,.68),30,bump=.03));ce=mat('ce',(.8,.8,.79),.9);tr=mat('trim',(.85,.85,.84),.4)
    X,a,b,H=3.6,-4.5,2.6,2.7;V=[(-X,a,0),(X,a,0),(X,b,0),(-X,b,0),(-X,a,H),(X,a,H),(X,b,H),(-X,b,H)]
    for n,f,m in(('fl',(0,1,2,3),wood),('ce',(7,6,5,4),ce),('ba',(3,2,6,7),wl),('fr',(1,0,4,5),wl),('ri',(2,1,5,6),wl)):mesh(n,V,[f],m)
    # left wall with a wide window
    y0,y1,z0,z1=-2.6,.6,.75,2.25
    for c,s in(((-X-.06,(a+y0)/2,H/2),(.12,y0-a,H)),((-X-.06,(b+y1)/2,H/2),(.12,b-y1,H)),((-X-.06,(y0+y1)/2,z0/2),(.12,y1-y0,z0)),((-X-.06,(y0+y1)/2,(z1+H)/2),(.12,y1-y0,H-z1))):box('lw',c,s,wl)
    for c,s in(((-X,(y0+y1)/2,z0-.03),(.16,y1-y0+.16,.06)),((-X,(y0+y1)/2,z1+.04),(.05,y1-y0+.16,.09)),((-X,y0-.04,1.49),(.05,.09,1.51)),((-X,y1+.04,1.49),(.05,.09,1.51)),((-X,(y0+y1)/2,1.5),(.05,.06,1.5)),((-X,(y0+y1)/2,1.5),(.04,y1-y0,.04))):box('wf',c,s,tr)
    for c,s in(((0,b-.01,.06),(7.2,.025,.12)),((0,a+.01,.06),(7.2,.025,.12)),((X-.01,-.95,.06),(.025,7.1,.12)),((-X+.01,-.95,.06),(.025,7.1,.12))):box('bb',c,s,tr)
    lp=lampmat(1.6);
    for x in(-1.7,1.7):
        for y in(-2.8,.6):box('L',(x,y,H-.01),(1.3,.9,.02),lp)
    # the back yard: mown grass, a board fence, shrubs in front of it and the neighbors' trees behind
    gl=mat('yard',(.20,.31,.08),.9,noisy((.10,.185,.035),(.17,.27,.055),1.3));mesh('yd',[(-90,-90,-.5),(-4,-90,-.5),(-4,90,-.5),(-90,90,-.5)],[(0,1,2,3)],gl)
    lf=[leafmat('lf%d'%i,c) for i,c in enumerate(((.13,.24,.045),(.17,.27,.05),(.10,.21,.05)))];bk=mat('bk',(.12,.09,.065),.9);T=[grow(i,lf[i%3],bk) for i in range(5)];bd=[mat('bd%d'%i,c,.85) for i,c in enumerate(((.34,.24,.15),(.30,.21,.135),(.38,.27,.17)))]
    for o in T:o.location=(0,0,-60)
    for i in range(330):box('pl',(-24+random.uniform(-.01,.01),-26+i*.155,.42),(.025,.145,1.84+random.uniform(-.015,.015)),bd[random.randrange(3)])
    for i in range(38):o=T[i%5];s=random.uniform(.10,.15);inst(o,(-23.1+random.uniform(-.3,.4),-25+i*1.35+random.uniform(-.5,.5),-.5-3.6*s),random.uniform(0,6.28),(s*1.5,s*1.5,s*1.1))
    for i in range(34):
        o=T[i%5];s=random.uniform(.6,1.0);c=inst(o,(random.uniform(-62,-28),random.uniform(-46,42),-.6),random.uniform(0,6.28),s)
        for ch in o.children:k=inst(ch,(0,0,0));k.parent=c
    o=T[1];c=inst(o,(-15.5,-6.4,-.55),1.0,.62)   # one shade tree of their own
    for ch in o.children:k=inst(ch,(0,0,0));k.parent=c
    # light coming through the window, helped along
    l=bpy.data.lights.new('wn','AREA');l.energy=95;l.size=3.2;l.size_y=1.5;l.shape='RECTANGLE';l.color=(.93,.97,1);o=bpy.data.objects.new('wn',l);o.location=(-X-.3,-1,1.5);o.rotation_euler=(math.radians(90),0,math.radians(-90));sc.collection.objects.link(o)
    # a low shelf with a few things on it, a door, a rug-free floor
    sh=mat('sh',(.55,.40,.25),.5);box('s1',(2.2,b-.17,.45),(1.5,.32,.04),sh);box('s2',(2.2,b-.17,.87),(1.5,.32,.04),sh);box('s3',(1.44,b-.17,.44),(.04,.32,.88),sh);box('s4',(2.96,b-.17,.44),(.04,.32,.88),sh);box('s5',(2.2,b-.17,.04),(1.5,.32,.04),sh)
    for i in range(9):h=random.uniform(.2,.3);box('bk',(1.56+i*.052,b-.19,.89+h/2),(.04,.2,h),mat('b%d'%i,random.choice([(.25,.04,.05),(.05,.10,.25),(.35,.25,.06),(.07,.18,.12),(.12,.04,.26),(.4,.38,.34)]),.6))
    bm=mat('ball',(.8,.78,.74),.5)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.12,location=(2.65,b-.18,1.01),segments=32,ring_count=16);bpy.context.object.data.materials.append(mat('bb',(.5,.2,.06),.6));bpy.ops.object.shade_smooth()
    dr=mat('door',(.78,.78,.77),.45);box('dr',(-2.35,b-.012,1.03),(.86,.04,2.06),dr);box('d1',(-2.35,b-.035,1.5),(.6,.02,.8),tr);box('d2',(-2.35,b-.035,.5),(.6,.02,.65),tr);box('kn',(-2.02,b-.06,1.0),(.05,.06,.05),mat('k',(.6,.5,.3),.3,**{'Metallic':1.0}))
    pano(sc,'/home/user/w/set/room%s.exr'%('_q' if Q else ''),spp=56 if 'band' not in sys.argv else 160)
    if 'nograss' not in sys.argv:top(sc,'/home/user/w/set/wood.exr',5,40)
for k in sys.argv[1:]:
    if k in globals() and k!='quick':globals()[k]()
