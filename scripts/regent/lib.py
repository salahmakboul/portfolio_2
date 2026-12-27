import bpy,bmesh,math,os,numpy as np
from mathutils import Vector,Matrix
from mathutils.bvhtree import BVHTree
OUT=os.environ['OUT'];TEX=OUT+'/tex/'
def sm(a,b,x): t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def blur(a,sy,sx,wrap=False):
    def g(a,s,ax,mode):
        if s<=0:return a
        r=int(s*3)+1;k=np.exp(-.5*(np.arange(-r,r+1)/s)**2);k/=k.sum()
        p=[(0,0),(0,0)];p[ax]=(r,r);b=np.pad(a,p,mode=mode);return np.apply_along_axis(lambda v:np.convolve(v,k,'valid'),ax,b)
    return g(g(a,sy,0,'edge'),sx,1,'wrap' if wrap else 'edge')
def grid(name,P,wrap=False,mask=None):
    h,w=P.shape[:2];me=bpy.data.meshes.new(name);f=[]
    I=np.arange(h*w).reshape(h,w);J=np.roll(I,-1,1) if wrap else I[:,1:];A=I if wrap else I[:,:-1]
    q=np.stack([A[:-1],J[:-1] if wrap else I[:-1,1:],J[1:] if wrap else I[1:,1:],A[1:]],-1).reshape(-1,4)
    if mask is not None:
        m=mask if wrap else mask[:,:-1];q=q[m[:-1].reshape(-1)]
    me.from_pydata(P.reshape(-1,3).tolist(),[],q.tolist());me.validate()
    uv=me.uv_layers.new(name='UVMap');L=np.zeros(len(me.loops),int);me.loops.foreach_get('vertex_index',L)
    U=np.stack([(L%w)/(w-1),1-(L//w)/(h-1)],1).astype('f4');uv.data.foreach_set('uv',U.ravel())
    o=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(o)
    bm=bmesh.new();bm.from_mesh(me);bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS');bm.to_mesh(me);bm.free()
    for p in me.polygons:p.use_smooth=True
    return o
def mat(name,col,rough,metal,nor=None,ns=1,scale=1,rt=None,sheen=0,emit=None):
    m=bpy.data.materials.get(name)
    if m:return m
    m=bpy.data.materials.new(name);m.use_nodes=True;N=m.node_tree.nodes;L=m.node_tree.links;b=N['Principled BSDF']
    b.inputs['Base Color'].default_value=(*col,1);b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal;b.inputs['Sheen Weight'].default_value=sheen
    if emit:b.inputs['Emission Color'].default_value=(*emit,1);b.inputs['Emission Strength'].default_value=4
    if nor:
        t=N.new('ShaderNodeTexCoord');mp=N.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(scale,)*3;L.new(t.outputs['Object'],mp.inputs[0])
        i=N.new('ShaderNodeTexImage');i.image=bpy.data.images.load(TEX+nor);i.image.colorspace_settings.name='Non-Color';i.projection='BOX';i.projection_blend=.3;L.new(mp.outputs[0],i.inputs[0])
        bp=N.new('ShaderNodeBump');bp.inputs['Strength'].default_value=ns;bp.inputs['Distance'].default_value=.001;L.new(i.outputs[0],bp.inputs['Height']);L.new(bp.outputs[0],b.inputs['Normal'])
        if rt:
            j=N.new('ShaderNodeTexImage');j.image=bpy.data.images.load(TEX+rt);j.image.colorspace_settings.name='Non-Color';j.projection='BOX';L.new(mp.outputs[0],j.inputs[0]);r=N.new('ShaderNodeMapRange');r.inputs[3].default_value=rough-.12;r.inputs[4].default_value=rough+.2;L.new(j.outputs[0],r.inputs[0]);L.new(r.outputs[0],b.inputs['Roughness'])
    return m
STEEL=lambda:mat('steel',(.42,.44,.44),.3,1,'metal_plate_rough_1k.jpg',.25,6,'metal_plate_rough_1k.jpg')
DARK=lambda:mat('dark',(.05,.055,.055),.45,.9)
GOLD=lambda:mat('gold',(.62,.40,.13),.32,1)
CLOTH=lambda:mat('cloth',(.018,.085,.04),.85,0,'poly_wool_herringbone_nor_gl_1k.jpg',.5,9,sheen=.3)
TUNIC=lambda:mat('tunic',(.022,.1,.05),.8,0,'poly_wool_herringbone_nor_gl_1k.jpg',.5,14,sheen=.2)
LEATHER=lambda:mat('leather',(.05,.03,.018),.55,0)
SKIN=lambda:mat('skin',(.10,.065,.05),.6,0)
EYE=lambda:mat('eye',(.55,.55,.5),.15,0)
IRIS=lambda:mat('iris',(.02,.5,.2),.2,0,emit=(.05,1,.4))
def setm(o,m):o.data.materials.clear();o.data.materials.append(m);return o
def ball(name,p,r,m,s=(1,1,1),seg=12):
    bm=bmesh.new();bmesh.ops.create_uvsphere(bm,u_segments=seg,v_segments=max(6,seg*2//3),radius=r);me=bpy.data.meshes.new(name);bm.to_mesh(me);bm.free()
    for q in me.polygons:q.use_smooth=True
    o=bpy.data.objects.new(name,me);o.location=p;o.scale=s;bpy.context.scene.collection.objects.link(o);return setm(o,m)
def solid(o,t,off=-1):
    m=o.modifiers.new('s','SOLIDIFY');m.thickness=t;m.offset=off;return o
def dec(o,r):
    m=o.modifiers.new('d','DECIMATE');m.ratio=r;return o
def studio(night=True):
    w=bpy.data.worlds.new('w');bpy.context.scene.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.03,.045,.045,1) if night else (.5,.5,.47,1)
    for loc,sz,e,c in [((-2.2,-2.6,3),1.6,110,(1,.97,.9)),((2.4,1.4,2.4),1.2,150,(.25,1,.55) if night else (1,1,1)),((2.2,-2.4,1.2),1.5,22,(.7,1,.85)),((-1.8,2,2.6),1,70,(.4,1,.7) if night else (1,1,1))]:
        l=bpy.data.lights.new('a','AREA');l.size=sz;l.energy=e;l.color=c;o=bpy.data.objects.new('a',l);o.location=loc;o.rotation_euler=(Vector((0,0,1.35))-Vector(loc)).to_track_quat('-Z','Y').to_euler();bpy.context.scene.collection.objects.link(o)
def shot(f,a,h,dist,lens=85,look=None,res=(640,800),samples=28):
    sc=bpy.context.scene;c=bpy.data.cameras.new('c');c.lens=lens;o=bpy.data.objects.new('c',c);sc.collection.objects.link(o);t=Vector(look or (0,0,h));o.location=(math.sin(a)*dist,-math.cos(a)*dist,h);o.rotation_euler=(t-o.location).to_track_quat('-Z','Y').to_euler();sc.camera=o
    sc.render.engine='CYCLES';sc.cycles.device='CPU';sc.cycles.samples=samples;sc.cycles.use_denoising=True;sc.render.resolution_x,sc.render.resolution_y=res;sc.view_settings.view_transform='AgX';sc.render.image_settings.file_format='PNG';sc.render.filepath=OUT+'/'+f;bpy.ops.render.render(write_still=True)
