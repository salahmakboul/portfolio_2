
# One seamless loop: every movement returns to where it began.
SC='throne' if 'DZ' in globals() else 'gate';N_=32;TAU=2*math.pi;dz=globals().get('DZ',0)+(.03 if SC=='gate' else 0)
bpy.context.view_layer.update()
e=bpy.data.objects.new('neck',None);link(e);e.location=(0,-.02,1.46+dz);bpy.context.view_layer.update()
for x in list(sc.objects):
    if x.type not in('MESH','CURVE'):continue
    bb=[x.matrix_world@Vector(v) for v in x.bound_box]
    if min(v.z for v in bb)>1.405+dz and max(abs(v.x) for v in bb)<.135 and max(v.y for v in bb)<.15 and min(v.y for v in bb)>-.24 and max(v.z for v in bb)<1.95+dz and x.name.split('.')[0]!='gem' and not(max(v.z for v in bb)<1.43+dz):
        x.parent=e;x.matrix_parent_inverse=e.matrix_world.inverted()
print('HEAD',len(e.children))
spin=[(x,x.rotation_euler.copy(),len(x.data.polygons)) for x in sc.objects if x.name.split('.')[0]=='gear'];fires=[(l,l.energy) for l in bpy.data.lights if l.type=='POINT'];glow=bpy.data.materials['glow'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'];g0_=glow.default_value
P0,T0=(((.70,-3.55,1.0),(-.62,.2,1.02)) if SC=='throne' else ((.75,-3.7,1.2),(-.5,.2,1.36)))
def pose(i):
    f=TAU*i/N_;s_=math.sin
    aim((P0[0]+.13*s_(f),P0[1]+.10*math.cos(f),P0[2]+.035*s_(f+1)),T0)
    e.rotation_euler=(math.radians(1.2)*s_(f+.6),0,math.radians(4)*s_(f)+math.radians(5))
    for k,(x,r0,n) in enumerate(spin):
        t=n//8;x.rotation_euler=(r0.x,r0.y+(1 if k%2 else -1)*TAU/t*i/N_,r0.z)
    for k,(l,e0) in enumerate(fires):l.energy=e0*(1+.12*s_(3*f+k*2)+.08*s_(5*f+k))
    glow.default_value=g0_*(1+.3*s_(2*f));sc.frame_set(i+1)
sc.render.resolution_x,sc.render.resolution_y=1280,720;cy.seed=7;sc.render.use_persistent_data=True
def snap(p):
    sc.render.filepath=p;s=time.time();bpy.ops.render.render(write_still=True);print('SHOT',SC,MODE,os.path.basename(p),round(time.time()-s),'s',flush=True)
if A[2]=='still':pose(0);snap(f'{OUT}/../film/still-{SC}-{MODE}.png')
else:
    d=f'{OUT}/../film/{SC}-{MODE}';os.makedirs(d,exist_ok=True)
    for i in range(N_):
        p=f'{d}/{i:03d}.png'
        if not os.path.exists(p):pose(i);snap(p)
