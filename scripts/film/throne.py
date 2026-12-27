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

# ---- the throne room: he sits, the machine turns above him
DZ=-.40;pi=math.pi
bpy.context.view_layer.update()
for x in list(sc.objects):
    if x.type not in('MESH','CURVE'):continue
    bb=[x.matrix_world@Vector(v) for v in x.bound_box];n=x.name.split('.')[0]
    if n in('cloak','robe') or min(v.z for v in bb)<.93 or max(v.y for v in bb)<-.3:bpy.data.objects.remove(x)
    else:x.location.z+=DZ
bpy.ops.mesh.primitive_plane_add(size=40);setm(bpy.context.object,floor)
bpy.data.objects[bpy.context.object.name].location.z=-.62
CK=bpy.data.materials['cloak'];LN=bpy.data.materials['lining'];RB=bpy.data.materials['robe'];VEL=mat('velvet',(.055,.10,.075) if DAY else (.012,.045,.03),.9,0,sheen=1);SE=bpy.data.materials['seam'];SH=bpy.data.materials['shell']
def tube(pts,r,m):
    c=bpy.data.curves.new('t','CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=3;p=c.splines.new('POLY');p.points.add(len(pts)-1)
    for i,q in enumerate(pts):p.points[i].co=(*q,1)
    o=link(bpy.data.objects.new('t',c));o.data.materials.append(m);return o
def ease(a,b,x):return sm(a,b,np.asarray(x,float))
# robe over the lap: waist, thighs, knees, then straight down to the step
H_,W_=150,260;v=np.linspace(0,1,H_);u=np.linspace(-1,1,W_);U_,V_=np.meshgrid(u,v)
ky=np.interp(v,[0,.12,.45,.56,1],[-.08,-.15,-.50,-.60,-.68]);kz=np.interp(v,[0,.12,.45,.56,1],[.66,.61,.60,.52,.0]);ky=blur(ky[:,None],5,0)[:,0];kz=blur(kz[:,None],5,0)[:,0]
wd=np.interp(v,[0,.12,.5,1],[.17,.22,.31,.40]);knee=np.exp(-((np.abs(U_)-.52)/.30)**2);rng=np.random.default_rng(4)
low=ease(.45,.9,V_);sag=(1-knee)*.075*ease(.08,.4,V_)
fold=(np.sin(U_*17+.7*np.sin(U_*5))+.5*np.sin(U_*31+V_*3))*.016*(.25+low*1.5)
side=np.abs(U_)**5
X_=U_*wd[:,None];Y_=ky[:,None]+sag*.8*low+side*.30-fold*low;Z_=kz[:,None]-sag*(1-low)-side*.16*(1-low)+fold*(1-low)*.6
g=setm(grid('lap',np.stack([X_,Y_,np.maximum(Z_,.004)],-1)),RB);solid(g,.006,0);tube(np.stack([X_,Y_,np.maximum(Z_,.004)],-1)[-1].tolist(),.006,SE)
# sleeves and hands on the arms of the throne
src=bpy.data.libraries
with bpy.data.libraries.load(OUT+'/base.blend') as(a_,b_):b_.objects=['GEO-body_male_realistic']
bd=b_.objects[0];bd.parent=None;bd.matrix_world=Matrix.Identity(4);link(bd);bd.modifiers[0].levels=bd.modifiers[0].render_levels=2;bpy.context.view_layer.update()
bm0=bpy.data.meshes.new_from_object(bd.evaluated_get(bpy.context.evaluated_depsgraph_get()));bpy.data.objects.remove(bd)
for s in(-1,1):
    pts=[Vector(p) for p in((s*.235,.0,.945),(s*.335,-.03,.83),(s*.385,-.06,.715),(s*.385,-.20,.700),(s*.375,-.355,.700))]
    dense=[]
    for k in range(4):
        for q in range(12):dense.append(pts[k].lerp(pts[k+1],q/12))
    dense.append(pts[4]);A_=np.array([tuple(p) for p in dense]);A_=blur(A_,4,0);n=len(A_);ring=40;R_=np.interp(np.linspace(0,1,n),[0,.35,.6,1],[.085,.085,.075,.105]);PP=np.zeros((n,ring,3))
    for k in range(n):
        d=Vector(A_[min(k+1,n-1)]-A_[max(k-1,0)]).normalized();e1=d.cross(Vector((0,0,1)) if abs(d.z)<.8 else Vector((0,1,0))).normalized();e2=d.cross(e1)
        for q in range(ring):
            a=2*pi*q/ring;rr=R_[k]*(1+.07*math.sin(k*.9+2*math.sin(a))+.05*math.sin(a*5+k*.2));drop=max(0,(k/n-.55))*.16
            p=Vector(A_[k])+e1*math.cos(a)*rr+e2*math.sin(a)*rr*.85;z=p.z-(drop if p.z<A_[k][2] else 0);PP[k,q]=(p.x,p.y,z)
    g=setm(grid('sleeve',PP,wrap=True),CK);g.data.materials.append(LN);solid(g,.006,0);tube(np.vstack([PP[-1],PP[-1][:1]]).tolist(),.0055,SE)
    bm=bmesh.new();bm.from_mesh(bm0);bmesh.ops.delete(bm,geom=[x for x in bm.verts if not(x.co.x*s>.33 and x.co.z<.90)],context='VERTS')
    wr=Vector((s*.355,-.02,.86));M=Matrix.Translation((s*.375,-.325,.682))@Matrix.Rotation(math.radians(-8),4,'X')@Matrix.Rotation(-s*pi/2,4,'Y')@Matrix.Rotation(math.radians(-80),4,'X')@Matrix.Rotation(s*.22,4,'Y')@Matrix.Translation(-wr);bm.transform(M)
    me=bpy.data.meshes.new('hand');bm.to_mesh(me);bm.free();[setattr(p,'use_smooth',True) for p in me.polygons];setm(link(bpy.data.objects.new('hand',me)),SH)
# the throne
for s in(-1,1):
    box((s*.39,-.13,.60),(.17,.72,.07),iron,.018);box((s*.39,-.13,.27),(.12,.60,.60),iron,.02);box((s*.39,-.50,.60),(.19,.05,.10),brass,.015);torus((s*.39,-.53,.60),.055,.012,brass)
    for k,(h,x) in enumerate(((2.35,.40),(2.05,.56),(1.70,.72))):
        box((s*x,.36+.05*k,h/2),(.10,.13,h),iron,.02)
        bpy.ops.mesh.primitive_cone_add(vertices=4,radius1=.065,radius2=.004,depth=.42,location=(s*x,.36+.05*k,h+.21));setm(bpy.context.object,brass);torus((s*x,.33+.05*k,h+.14),.05,.010,brass)
box((0,-.08,.44),(.72,.76,.12),iron,.02);box((0,.38,1.0),(.76,.10,2.0),iron,.02);box((0,.315,.98),(.58,.03,1.5),VEL,.02)
bpy.ops.mesh.primitive_cone_add(vertices=4,radius1=.08,radius2=.004,depth=.8,location=(0,.38,2.75));setm(bpy.context.object,brass)
fabric('velvet',(.055,.12,.085) if DAY else (.010,.05,.032),.5,1)
for sx in(-1,1):box((sx*.30,.30,.98),(.028,.05,1.56),brass,.008)
for z in(.21,1.75):box((0,.30,z),(.62,.05,.028),brass,.008)
for a in range(3):
    for b_ in range(6):ball('stud',((a-1)*.17+(.085 if b_%2 else 0)-.04,.298,.42+b_*.235),.011,brass,(1,.6,1),12)
# steps
for k in range(4):box((0,-.25-.0*k,-.075-k*.155),(2.6+k*.75,2.7+k*.75,.15),wall,.02)
box((0,-2.6,-.606),(1.25,7,.02),VEL,.006)
for k in range(4):box((0,-1.6-.375*k/1.0,-.0-k*.155+.004),(1.25,.02,.02),VEL,.004)
box((0,-1.05,.006),(1.25,1.1,.012),VEL,.004)
# the great clock behind the throne
def clockface(y):
    gear((0,y,2.35),1.75,36,.16,brass,.88);torus((0,y-.1,2.35),1.40,.016,em);torus((0,y-.05,2.35),1.28,.04,iron);gear((0,y+.05,2.35),.95,20,.12,iron,.76,.1)
    for i in range(12):
        a=i*pi/6;o=box((math.sin(a)*1.13,y-.06,2.35+math.cos(a)*1.13),(.035,.05,.20 if i%3 else .30),brass,.008);o.rotation_euler=(0,a,0)
clockface(1.75)
box((0,2.35,3),(14,.5,8),wall,.02)
# columns, ribs, windows and fires
for s in(-1,1):
    for k in range(4):
        y=1.2-k*2.1;x=s*2.75
        for j,(r,h,z) in enumerate(((.42,.35,-.45),(.30,5.2,2.3),(.42,.3,4.9))):
            bpy.ops.mesh.primitive_cylinder_add(vertices=12 if j==1 else 8,radius=r,depth=h,location=(x,y,z));q=setm(bpy.context.object,wall);bb=q.modifiers.new('b','BEVEL');bb.width=.03;bb.segments=2
        for i in range(9):
            a=pi/2*i/8;o=box((x-s*(1-math.cos(a))*2.75,y,5.0+math.sin(a)*1.7),(.34,.4,.62),wall,.03);o.rotation_euler=(0,s*(-(pi/2-a)*-1+pi/2)*-1,0)
    for k in range(3):
        y=.15-k*2.1;box((s*4.25,y,2.6),(.06,.62,3.4),em,.02)
        for q in(-.2,.0,.2):box((s*4.18,y+q,2.6),(.05,.03,3.5),iron,.004)
        for z in(1.6,2.6,3.6):box((s*4.18,y,z),(.05,.7,.03),iron,.004)
    box((s*4.6,-3,3),(.5,14,8),wall,.02)
    fire=mat('fire',(1,.45,.1),.5,0,emit=(1,.36,.06));fire.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=14
    x,y=s*1.28,-.35
    bpy.ops.mesh.primitive_cylinder_add(vertices=24,radius=.05,depth=1.35,location=(x,y,.05));setm(bpy.context.object,iron)
    bpy.ops.mesh.primitive_cone_add(vertices=32,radius1=.09,radius2=.25,depth=.24,location=(x,y,.80));setm(bpy.context.object,iron);torus((x,y,.92),.25,.018,brass).rotation_euler=(0,0,0)
    for i in range(16):
        a=rng.uniform(0,6.28);r=rng.uniform(0,.17);ball('coal',(x+math.cos(a)*r,y+math.sin(a)*r,.93),.045,fire,(1,1,.8),10)
    l=bpy.data.lights.new('fire','POINT');l.energy=55 if not DAY else 18;l.color=(1,.50,.20);l.shadow_soft_size=.16;o=link(bpy.data.objects.new('fire',l));o.location=(x,y,1.15)

w=bpy.data.worlds.new('f');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.8,.86,.9,1) if DAY else (.012,.03,.032,1);w.node_tree.nodes['Background'].inputs[1].default_value=.55 if DAY else .5
def area(p,t,size,e,c):
    l=bpy.data.lights.new('a','AREA');l.size=size;l.energy=e;l.color=c;o=link(bpy.data.objects.new('a',l));o.location=p;o.rotation_euler=(Vector(t)-Vector(p)).to_track_quat('-Z','Y').to_euler();return o
if DAY:
    area((-2.2,-3.2,4.2),(0,0,1),1.2,420,(1,.92,.8));area((2.6,-2.6,2),(0,0,1),2,60,(.85,.93,1));area((0,1.2,4.6),(0,.4,1),1,120,(1,.95,.85));area((0,-1,4.6),(0,1.8,2),3,200,(1,.96,.9))
else:
    area((-1.5,-2.6,3.0),(0,0,1.15),.7,95,(1,.93,.84));area((1.3,.9,2.9),(0,0,1.0),.5,55,(.25,1,.6));area((-1.4,.9,2.7),(0,0,1.0),.5,45,(.4,1,.75));area((0,-.6,4.6),(0,1.8,2.2),1.5,70,(1,.75,.48))
# camera: a real lens, close and low
c=bpy.data.cameras.new('c');c.lens=46;c.sensor_width=36;co=link(bpy.data.objects.new('c',c));sc.camera=co;c.dof.use_dof=True;c.dof.aperture_fstop=2.2
def aim(p,t):
    co.location=p;co.rotation_euler=(Vector(t)-Vector(p)).to_track_quat('-Z','Y').to_euler();c.dof.focus_distance=(Vector((0,-.13,1.16))-Vector(p)).length
sc.render.engine='CYCLES';cy=sc.cycles;cy.device='CPU';cy.samples=int(A[1]);cy.use_adaptive_sampling=True;cy.adaptive_threshold=.05;cy.use_denoising=True;cy.max_bounces=6;cy.sample_clamp_indirect=4;cy.caustics_reflective=cy.caustics_refractive=False
sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast';sc.view_settings.exposure=0 if DAY else .35
sc.render.resolution_x,sc.render.resolution_y=960,540;sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG'
import time
sc.view_layers[0].use_pass_mist=True;sc.world.mist_settings.start=5;sc.world.mist_settings.depth=11;sc.world.mist_settings.falloff='LINEAR'
sc.use_nodes=True;T=sc.node_tree;T.nodes.clear();rl=T.nodes.new('CompositorNodeRLayers');mx=T.nodes.new('CompositorNodeMixRGB');mx.inputs[2].default_value=(.80,.75,.66,1) if DAY else (.010,.040,.030,1);k=T.nodes.new('CompositorNodeMath');k.operation='MULTIPLY';k.inputs[1].default_value=.42 if DAY else .55
gl=T.nodes.new('CompositorNodeGlare');gl.glare_type='BLOOM' if 'BLOOM' in [e.identifier for e in gl.bl_rna.properties['glare_type'].enum_items] else 'FOG_GLOW'
out=T.nodes.new('CompositorNodeComposite');T.links.new(rl.outputs['Mist'],k.inputs[0]);T.links.new(k.outputs[0],mx.inputs[0]);T.links.new(rl.outputs['Image'],mx.inputs[1]);T.links.new(mx.outputs[0],gl.inputs[0]);T.links.new(gl.outputs[0],out.inputs[0])
if 'Strength' in gl.inputs:gl.inputs['Strength'].default_value=.12 if DAY else .3
exec(open(OUT+'/../film/loop.py').read())
