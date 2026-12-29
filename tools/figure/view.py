import bpy,numpy as np,math
from mathutils import Vector
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.device='CPU'; s.cycles.samples=20; s.cycles.use_denoising=True; s.render.threads_mode='FIXED'; s.render.threads=4
    w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.75,.8,.88,1); w.node_tree.nodes['Background'].inputs[1].default_value=.7
    for p,e,z in (((3,3,4),140,1.5),((-3,2.5,2.5),50,2)):
        l=bpy.data.lights.new('l','AREA'); l.energy=e; l.size=z; o=bpy.data.objects.new('l',l); o.location=p; s.collection.objects.link(o); o.rotation_euler=(Vector((0,0,1.4))-Vector(p)).to_track_quat('-Z','Y').to_euler()
    s.view_settings.view_transform='Standard'; return s
def mat(name,col=(.8,.6,.5),rough=.55,img=None,alpha=False):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=rough
    if img:
        t=m.node_tree.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(img,check_existing=True); m.node_tree.links.new(t.outputs[0],b.inputs['Base Color'])
        if alpha: m.node_tree.links.new(t.outputs[1],b.inputs['Alpha'])
    return m
def mesh(name,P,F,mt=None,uv=None,fuv=None,smooth=True):
    me=bpy.data.meshes.new(name); me.from_pydata([tuple(p) for p in np.asarray(P,float)],[],[tuple(int(i) for i in f) for f in F]); 
    if uv is not None:
        l=me.uv_layers.new(name='uv'); a=np.asarray(uv)[np.concatenate([np.asarray(f) for f in fuv])]; l.data.foreach_set('uv',a.astype(np.float32).ravel())
    if smooth: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    me.update(); o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o)
    if mt: me.materials.append(mt)
    return o
def shot(path,at,frm,lens=50,res=(500,600),samples=None):
    s=bpy.context.scene; c=bpy.data.cameras.new('c'); c.lens=lens; c.sensor_width=36; c.sensor_fit='VERTICAL'; c.sensor_height=36; o=bpy.data.objects.new('c',c); s.collection.objects.link(o); o.location=frm; o.rotation_euler=(Vector(at)-Vector(frm)).to_track_quat('-Z','Y').to_euler(); s.camera=o; s.render.resolution_x,s.render.resolution_y=res
    if samples: s.cycles.samples=samples
    s.render.filepath=path; bpy.ops.render.render(write_still=True); return o
