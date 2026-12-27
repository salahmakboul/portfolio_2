import sys,os;sys.path.insert(0,os.environ['OUT']);from lib import *
A=sys.argv[sys.argv.index('--')+1:];MODE=A[0];DAY=MODE=='day'
bpy.ops.wm.open_mainfile(filepath=f'{OUT}/regent-{MODE}.blend');sc=bpy.context.scene
for o in list(sc.objects):
    if o.type in('LIGHT','CAMERA'):bpy.data.objects.remove(o)
def link(o):sc.collection.objects.link(o);return o
def pbr(name,t,scale,wet=0,tint=(1,1,1),disp=.0):
    m=bpy.data.materials.new(name);m.use_nodes=True;N=m.node_tree.nodes;L=m.node_tree.links;b=N['Principled BSDF']
    tc=N.new('ShaderNodeTexCoord');mp=N.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(scale,)*3;L.new(tc.outputs['Object'],mp.inputs[0])
    def im(k,col):
        i=N.new('ShaderNodeTexImage');i.image=bpy.data.images.load(f'{TEX}{t}_{k}_2k.jpg');i.projection='BOX';i.projection_blend=.2
        if not col:i.image.colorspace_settings.name='Non-Color'
        L.new(mp.outputs[0],i.inputs[0]);return i
    d=im('diff',1);mx=N.new('ShaderNodeMix');mx.data_type='RGBA';mx.blend_type='MULTIPLY';mx.inputs[0].default_value=1;hs=N.new('ShaderNodeHueSaturation');hs.inputs['Saturation'].default_value=.28;hs.inputs['Value'].default_value=1.25 if DAY else .8;L.new(d.outputs[0],hs.inputs['Color']);L.new(hs.outputs[0],mx.inputs[6]);mx.inputs[7].default_value=(*tint,1);L.new(mx.outputs[2],b.inputs['Base Color'])
    r=im('rough',0);mr=N.new('ShaderNodeMapRange');mr.inputs[3].default_value=.04 if wet else .35;mr.inputs[4].default_value=.5 if wet else 1;L.new(r.outputs[0],mr.inputs[0]);L.new(mr.outputs[0],b.inputs['Roughness'])
    h=im('disp',0);bp=N.new('ShaderNodeBump');bp.inputs['Strength'].default_value=.55 if wet else .9;bp.inputs['Distance'].default_value=.03;L.new(h.outputs[0],bp.inputs['Height']);L.new(bp.outputs[0],b.inputs['Normal']);return m
def imperfect(name,lo,hi,scale=22,coat=0,bump=.05):
    m=bpy.data.materials.get(name)
    if not m:return
    N=m.node_tree.nodes;L=m.node_tree.links;b=N['Principled BSDF'];tc=N.new('ShaderNodeTexCoord');n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=scale;n.inputs['Detail'].default_value=12;n.inputs['Roughness'].default_value=.7
    L.new(tc.outputs['Object'],n.inputs['Vector']);mr=N.new('ShaderNodeMapRange');mr.inputs[1].default_value=.35;mr.inputs[2].default_value=.68;mr.inputs[3].default_value=lo;mr.inputs[4].default_value=hi;L.new(n.outputs[0],mr.inputs[0]);L.new(mr.outputs[0],b.inputs['Roughness'])
    bp=N.new('ShaderNodeBump');bp.inputs['Strength'].default_value=bump;bp.inputs['Distance'].default_value=.002;L.new(n.outputs[0],bp.inputs['Height']);L.new(bp.outputs[0],b.inputs['Normal']);b.inputs['Coat Weight'].default_value=coat;b.inputs['Coat Roughness'].default_value=.06
imperfect('shell',.1,.42,18,.6);imperfect('seam',.16,.5,60,0,.12)
def fabric(name,col,crease=1.0,sheen=.5):
    m=bpy.data.materials.get(name)
    if not m:return
    N=m.node_tree.nodes;L=m.node_tree.links
    for n in list(N):
        if n.type not in('BSDF_PRINCIPLED','OUTPUT_MATERIAL'):N.remove(n)
    b=N['Principled BSDF'];tc=N.new('ShaderNodeTexCoord')
    def noise(sc,xyz,det=8):
        mp=N.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=xyz;L.new(tc.outputs['Object'],mp.inputs[0]);n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=sc;n.inputs['Detail'].default_value=det;L.new(mp.outputs[0],n.inputs['Vector']);return n
    wide=noise(5,(1,1,.35),4);fine=noise(24,(1,1,.55),6);fuzz=noise(420,(1,1,1),2)
    mp=N.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(16,16,16);L.new(tc.outputs['Object'],mp.inputs[0]);w=N.new('ShaderNodeTexImage');w.image=bpy.data.images.load(TEX+'poly_wool_herringbone_nor_gl_1k.jpg');w.image.colorspace_settings.name='Non-Color';w.projection='BOX';w.projection_blend=.3;L.new(mp.outputs[0],w.inputs[0])
    prev=None
    for src,st,d in((wide,crease*.8,.03),(fine,crease*.55,.010),(w,.7,.0012),(fuzz,.35,.0008)):
        bp=N.new('ShaderNodeBump');bp.inputs['Strength'].default_value=min(1,st);bp.inputs['Distance'].default_value=d;L.new(src.outputs[0],bp.inputs['Height'])
        if prev:L.new(prev.outputs[0],bp.inputs['Normal'])
        prev=bp
    L.new(prev.outputs[0],b.inputs['Normal']);cr=N.new('ShaderNodeMix');cr.data_type='RGBA';cr.inputs[6].default_value=(*[c*.55 for c in col],1);cr.inputs[7].default_value=(*[min(1,c*1.35) for c in col],1);L.new(fine.outputs[0],cr.inputs[0]);L.new(cr.outputs[2],b.inputs['Base Color'])
    b.inputs['Roughness'].default_value=.92;b.inputs['Metallic'].default_value=0;b.inputs['Specular IOR Level'].default_value=.2;b.inputs['Sheen Weight'].default_value=sheen;b.inputs['Sheen Roughness'].default_value=.45
fabric('cloak',(.60,.55,.45) if DAY else (.016,.014,.018));fabric('robe',(.42,.36,.27) if DAY else (.02,.016,.018));fabric('lining',(.42,.20,.075) if DAY else (.20,.05,.018),.5,.8)
tex=bpy.data.textures.new('folds','CLOUDS');tex.noise_scale=.16;tex.noise_depth=3
for x in sc.objects:
    if x.name.split('.')[0] in('cloak','mantle','robe'):
        q=x.modifiers.new('sub','SUBSURF');q.levels=q.render_levels=1;d=x.modifiers.new('fold','DISPLACE');d.texture=tex;d.strength=.03;d.mid_level=.5;d.texture_coords='GLOBAL'
        for mm in('fold','sub'):
            while x.modifiers.find(mm)>0:
                with bpy.context.temp_override(object=x):bpy.ops.object.modifier_move_up(modifier=mm)
if DAY:
    b=bpy.data.materials['shell'].node_tree.nodes['Principled BSDF'];b.inputs['Subsurface Weight'].default_value=.25;b.inputs['Subsurface Radius'].default_value=(.01,.008,.006)
wall=pbr('wall','castle_wall_slates',.33,tint=(1,.98,.94) if DAY else (.42,.5,.48));floor=pbr('floor','castle_wall_slates',.5,1,(1,.98,.95) if DAY else (.35,.4,.4))
def box(p,s,m,bev=.03):
    bpy.ops.mesh.primitive_cube_add(size=1,location=p);o=bpy.context.object;o.scale=s;bpy.ops.object.transform_apply(location=False,scale=True);b=o.modifiers.new('b','BEVEL');b.width=bev;b.segments=3;return setm(o,m)
bpy.ops.mesh.primitive_plane_add(size=30);setm(bpy.context.object,floor)
bpy.ops.mesh.primitive_cylinder_add(radius=.95,depth=.12,vertices=128,location=(0,0,-.03));dais=setm(bpy.context.object,wall);q=dais.modifiers.new('b','BEVEL');q.width=.02;q.segments=3
for x in bpy.data.objects:
    if x.type in('MESH','CURVE') and x.name in sc.objects and x.name not in('Plane',dais.name):x.location.z+=.03
# the gate: deep arch made of single stones
R=2.15;cz=2.15
for i in range(19):
    a=math.pi*i/18;o=box((math.cos(a)*(R+.28),3.0,cz+math.sin(a)*(R+.28)),(.62,1.3,.385),wall,.035);o.rotation_euler=(0,-a,0)
for s in(-1,1):
    for k in range(5):box((s*(R+.28),3.0,.215+k*.43),(.62+.03*(k%2),1.3,.415),wall,.035)
    for k in range(3):box((s*(3.9+k*1.5),2.9-.55*k,3.2),(1.35,1.5,6.6),wall,.05)
box((0,3.4,6.6),(12,1.0,2.9),wall,.05)
# the machine behind him
iron=mat('iron',(.035,.04,.04),.42,.95);brass=mat('brass',(.42,.25,.08),.34,1);imperfect('iron',.25,.7,14,0,.35);imperfect('brass',.2,.6,20,0,.2)
em=mat('emerald',(.02,.6,.3),.3,0,emit=(.03,1,.36) if not DAY else (.02,.6,.3));em.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=1.2 if DAY else 4
def gear(c,r,n,d,m,hole=.72,rot=0):
    bm=bmesh.new();N_=n*8;outer=[];inner=[]
    for i in range(N_):
        a=2*math.pi*i/N_+rot;k=i%8;rr=r*(1.085 if k in(2,3,4) else 1.0);outer.append(bm.verts.new((math.cos(a)*rr,0,math.sin(a)*rr)));inner.append(bm.verts.new((math.cos(a)*r*hole,0,math.sin(a)*r*hole)))
    for i in range(N_):j=(i+1)%N_;bm.faces.new((outer[i],outer[j],inner[j],inner[i]))
    me=bpy.data.meshes.new('gear');bm.to_mesh(me);bm.free();o=link(bpy.data.objects.new('gear',me));o.location=c;solid(o,d,0);b=o.modifiers.new('b','BEVEL');b.width=.012;b.segments=3;b.limit_method='ANGLE';return setm(o,m)
def torus(c,r,t,m):
    bpy.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=t,location=c,rotation=(math.pi/2,0,0),major_segments=160,minor_segments=14);return setm(bpy.context.object,m)
C=(0,3.05,2.0);G=[gear(C,1.85,28,.2,brass,.84),gear((0,3.12,2.0),1.42,20,.16,iron,.78,.1),gear((0,3.0,2.0),.62,12,.2,brass,.55),gear((-1.75,3.3,3.55),.7,14,.16,iron,.6,.1),gear((1.8,3.3,3.5),.62,12,.16,brass,.6)]
torus((0,2.98,2.0),1.5,.018,em);torus((0,2.98,2.0),1.03,.012,em);torus((0,3.0,2.0),1.22,.05,iron)
for i in range(8):
    a=i*math.pi/4;o=box((math.cos(a)*.82,3.1,2.0+math.sin(a)*.82),(.62,.09,.09),iron,.012);o.rotation_euler=(0,-a,0);G.append(o)
for i in range(24):
    a=i*math.pi/12;ball('bolt',(math.cos(a)*1.22,2.94,2.0+math.sin(a)*1.22),.022,brass,seg=14)
bpy.ops.mesh.primitive_plane_add(size=9,location=(0,3.75,2.6),rotation=(math.pi/2,0,0));setm(bpy.context.object,iron)
for s in(-1,1):
    for k in range(3):box((s*2.72,2.28,1.1+k*1.2),(.045,.03,.7),em,.01)
# light
w=bpy.data.worlds.new('f');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.75,.82,.88,1) if DAY else (.012,.03,.032,1);w.node_tree.nodes['Background'].inputs[1].default_value=.75 if DAY else .6
def area(p,t,size,e,c):
    l=bpy.data.lights.new('a','AREA');l.size=size;l.energy=e;l.color=c;o=link(bpy.data.objects.new('a',l));o.location=p;o.rotation_euler=(Vector(t)-Vector(p)).to_track_quat('-Z','Y').to_euler();return o
if DAY:
    l=bpy.data.lights.new('sun','SUN');l.energy=4.2;l.angle=.02;l.color=(1,.9,.76);o=link(bpy.data.objects.new('sun',l));o.rotation_euler=(math.radians(52),0,math.radians(-38));area((2.6,-2.6,1.6),(0,0,1.3),2.2,40,(.85,.93,1))
else:
    area((-1.9,-2.3,2.7),(0,0,1.45),.8,85,(1,.93,.82));area((1.5,1.5,2.7),(0,0,1.4),.6,75,(.2,1,.55));area((-1.7,1.6,2.3),(0,0,1.3),.5,45,(.45,.9,.8));area((0,3.55,2.6),(0,0,1.6),1.6,16,(.1,1,.45));area((2.4,-1.2,3.2),(0,2.9,2),1.2,45,(1,.72,.42))
# camera: a real lens, close and low
c=bpy.data.cameras.new('c');c.lens=58;c.sensor_width=36;co=link(bpy.data.objects.new('c',c));sc.camera=co;c.dof.use_dof=True;c.dof.aperture_fstop=2.2
def aim(p,t):
    co.location=p;co.rotation_euler=(Vector(t)-Vector(p)).to_track_quat('-Z','Y').to_euler();c.dof.focus_distance=(Vector((0,-.13,1.56))-Vector(p)).length
sc.render.engine='CYCLES';cy=sc.cycles;cy.device='CPU';cy.samples=int(A[1]);cy.use_adaptive_sampling=True;cy.adaptive_threshold=.05;cy.use_denoising=True;cy.max_bounces=6;cy.sample_clamp_indirect=4;cy.caustics_reflective=cy.caustics_refractive=False
sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast';sc.view_settings.exposure=0 if DAY else .35
sc.render.resolution_x,sc.render.resolution_y=960,540;sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG'
import time
sc.view_layers[0].use_pass_mist=True;sc.world.mist_settings.start=3.2;sc.world.mist_settings.depth=9;sc.world.mist_settings.falloff='LINEAR'
sc.use_nodes=True;T=sc.node_tree;T.nodes.clear();rl=T.nodes.new('CompositorNodeRLayers');mx=T.nodes.new('CompositorNodeMixRGB');mx.inputs[2].default_value=(.80,.75,.66,1) if DAY else (.012,.055,.04,1);k=T.nodes.new('CompositorNodeMath');k.operation='MULTIPLY';k.inputs[1].default_value=.42 if DAY else .55
gl=T.nodes.new('CompositorNodeGlare');gl.glare_type='BLOOM' if 'BLOOM' in [e.identifier for e in gl.bl_rna.properties['glare_type'].enum_items] else 'FOG_GLOW'
out=T.nodes.new('CompositorNodeComposite');T.links.new(rl.outputs['Mist'],k.inputs[0]);T.links.new(k.outputs[0],mx.inputs[0]);T.links.new(rl.outputs['Image'],mx.inputs[1]);T.links.new(mx.outputs[0],gl.inputs[0]);T.links.new(gl.outputs[0],out.inputs[0])
if 'Strength' in gl.inputs:gl.inputs['Strength'].default_value=.12 if DAY else .3
exec(open(OUT+'/../film/loop.py').read())
