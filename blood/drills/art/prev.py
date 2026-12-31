import bpy,sys,numpy as np,math
from mathutils import Vector
def scene(meshes,eye,at,out,res=(500,500),lens=50,spp=24,cols=None):
    bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.samples=spp;sc.cycles.use_denoising=False;sc.render.resolution_x,sc.render.resolution_y=res
    w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.5,.55,.65,1);w.node_tree.nodes['Background'].inputs[1].default_value=.6
    for i,(P,T,c) in enumerate(meshes):
        me=bpy.data.meshes.new('m');Q=np.c_[P[:,0],-P[:,2],P[:,1]];me.from_pydata(Q.tolist(),[],T.tolist());me.shade_smooth();o=bpy.data.objects.new('o',me);sc.collection.objects.link(o)
        m=bpy.data.materials.new('x');m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=.5;me.materials.append(m)
    z=lambda v:Vector((v[0],-v[2],v[1]))
    l=bpy.data.lights.new('s','SUN');l.energy=3;l.angle=.1;lo=bpy.data.objects.new('s',l);lo.rotation_euler=(.7,.3,.4);sc.collection.objects.link(lo)
    c=bpy.data.cameras.new('c');c.lens=lens;co=bpy.data.objects.new('c',c);co.location=z(eye);co.rotation_euler=(z(at)-z(eye)).to_track_quat('-Z','Y').to_euler();sc.collection.objects.link(co);sc.camera=co;sc.render.filepath=out;bpy.ops.render.render(write_still=True)
if __name__=='__main__':
    for k in('glove','mitt'):
        z=np.load('/home/user/w/g_%s.npz'%k);R=z['R']*20;ms=[(R,z['Tr'],(.42,.18,.06))]
        for n,e in(('a',(6,14,75)),('b',(-45,30,-50))):scene(ms,e,(2,12,1),'/tmp/g_%s_%s.png'%(k,n),(420,420),45)
