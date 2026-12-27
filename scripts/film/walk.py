# One long shot: through the doors, up the hall to the Regent, then a seamless loop where the camera comes to rest.
FPS=24;WALK=11*FPS;LOOP=8*FPS;TAU=2*math.pi;dz=DZ
bpy.context.view_layer.update()
e=bpy.data.objects.new('neck',None);link(e);e.location=(0,-.02,1.46+dz);bpy.context.view_layer.update()
for x in list(sc.objects):
    if x.type not in('MESH','CURVE'):continue
    bb=[x.matrix_world@Vector(v) for v in x.bound_box]
    if min(v.z for v in bb)>1.405+dz and max(abs(v.x) for v in bb)<.135 and max(v.y for v in bb)<.15 and min(v.y for v in bb)>-.24 and max(v.z for v in bb)<1.95+dz and x.name.split('.')[0]!='gem' and not(max(v.z for v in bb)<1.43+dz):
        x.parent=e;x.matrix_parent_inverse=e.matrix_world.inverted()
spin=[(x,x.rotation_euler.copy(),len(x.data.polygons)) for x in sc.objects if x.name.split('.')[0]=='gear'];fires=[(l,l.energy) for l in bpy.data.lights if l.type=='POINT'];gl_=bpy.data.materials['glow'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'];g0_=gl_.default_value;haze=bpy.data.materials['haze'].node_tree.nodes['Principled Volume'].inputs['Density'];h0_=haze.default_value
REST=(Vector((1.02,-5.0,.92)),Vector((-.86,.2,1.12)));START=(Vector((0,-11.6,.35)),Vector((0,.5,1.35)))
def pose(i):
    """i < WALK: the walk in. After that: the loop. The loop's sway fades in, so both parts meet without a jump."""
    f=TAU*(i-WALK)/LOOP;s_=math.sin;t=min(i/(WALK-1),1);t=t*t*t*(t*(6*t-15)+10);u=sm(.35,1,np.float64(t));k=sm(.6,1,np.float64(t))
    p=START[0].lerp(REST[0],t);p.x=REST[0].x*u;p.z+=.45*math.sin(pi*t);q=START[1].lerp(REST[1],u)
    p+=Vector((.12*s_(f),.10*(math.cos(f)-1),.03*s_(f)))*k;aim(p,q);c.lens=33+13*t;c.dof.aperture_fstop=8+(3.2-8)*k
    e.rotation_euler=(math.radians(1.2)*s_(f+.6)*k,0,math.radians(4)*s_(f)*k+math.radians(5)*u)
    for j,(x,r0,n) in enumerate(spin):x.rotation_euler=(r0.x,r0.y+(1 if j%2 else -1)*TAU/(n//8)*(i-WALK)/LOOP*2,r0.z)
    for j,(l,e0) in enumerate(fires):l.energy=e0*(1+.12*s_(9*f+j*2)+.08*s_(15*f+j))
    haze.default_value=h0_*(1-.72*sm(.3,1,np.float64(t)))
    gl_.default_value=g0_*(1+.3*s_(4*f))
sc.render.resolution_x,sc.render.resolution_y=1600,900;sc.render.use_persistent_data=True
def snap(p):
    sc.render.filepath=p;s=time.time();bpy.ops.render.render(write_still=True);print('SHOT',MODE,os.path.basename(p),round(time.time()-s,1),'s',flush=True)
DST=OUT+'/../film/'+MODE;os.makedirs(DST,exist_ok=True)
if A[2]=='test':
    sc.render.resolution_percentage=int(A[4])
    for i in map(int,A[3].split(',')):pose(i);snap(f'{DST}/test-{i:03d}.png')
else:
    # Every second frame of the walk, every sixth of the slow loop; encode.sh fills in the rest.
    for i in [*range(0,WALK,2),WALK-1,*range(WALK,WALK+LOOP,6)]:
        p=f'{DST}/{i:03d}.png'
        if not os.path.exists(p):pose(i);snap(p)
