import sys,os;sys.path.insert(0,os.environ['OUT']);from lib import *
DAY=sys.argv[-1]=='day'
AX=(0,-.018)
SHELL=lambda:mat('shell',(.80,.77,.70) if DAY else (.012,.012,.016),.2,0)
SEAM=lambda:mat('seam',(.85,.55,.18),.25,1)
GLOW=lambda:mat('glow',(1,.5,.12),.3,0,emit=(1,.42,.08))
def build(body):
    bvh=BVHTree.FromObject(body,bpy.context.evaluated_depsgraph_get());W,H=400,380
    th=np.radians(np.linspace(-92,92,W));z=np.linspace(1.665,1.425,H);T,Z=np.meshgrid(th,z);R=np.zeros((H,W))
    for j in range(0,H,5):
        for i in range(0,W,5):
            d=Vector((math.sin(th[i]),-math.cos(th[i]),0));h=bvh.ray_cast(Vector((*AX,z[j]))+d*.4,-d)
            R[j:j+5,i:i+5]=(h[0].xy-Vector(AX)).length if h[0] else .08
    near=blur(R,5,5);far=blur(R,24,24);X=np.sin(T)*far;A=np.abs(X)
    # calm mouthless face: one long ridge from brow to chin, smooth hollow cheeks
    R=far+.012+.009*np.exp(-((Z-1.475)/.03)**2-(A/.035)**2);R+=.013*np.exp(-(A/.011)**1.5)*sm(1.462,1.50,Z)*sm(1.60,1.56,Z)
    R+=.006*np.exp(-((Z-(1.572+.35*A))/.010)**2)*sm(.08,.05,A)
    R-=.007*np.exp(-((Z-1.497)/.024)**2-((A-.043)/.018)**2)
    R+=.007*np.exp(-((Z-1.447)/.016)**2-(A/.02)**2)
    # long narrow eye slits, rising outward
    ex=(A-.036)/.026;zc=1.553+.22*(A-.036);eye=(1-ex**2)*.0052-np.abs(Z-zc)
    R+=.002*np.exp(-((eye+.002)/.0016)**2)
    # golden repairs
    rng=np.random.default_rng(11);D=np.full(R.shape,9.)
    def crack(x,y,a,n,depth=0):
        for k in range(n):
            nx=x+math.cos(a)*.011;ny=y+math.sin(a)*.011;vx,vy=nx-x,ny-y
            t=np.clip(((X-x)*vx+(Z-y)*vy)/(vx*vx+vy*vy),0,1);np.minimum(D,np.hypot(X-x-t*vx,Z-y-t*vy),out=D)
            if depth<2 and rng.random()<.3:crack(nx,ny,a+rng.choice([-1,1])*.9,max(2,n//2),depth+1)
            x,y=nx,ny;a+=rng.normal(0,.38)
    crack(.018,1.655,-1.9,9);crack(-.055,1.575,-1.5,9);crack(.066,1.53,-2.4,6)
    gold=D<.0011;R+=.0012*np.exp(-(D/.0013)**2)
    P=np.stack([AX[0]+np.sin(T)*R,AX[1]-np.cos(T)*R,Z],-1)
    edge=np.abs(np.degrees(T))<88-52*sm(1.515,1.43,Z);keep=(eye<0)&edge
    m=grid('mask',P,mask=keep);m.data.materials.append(SHELL());m.data.materials.append(SEAM())
    G=gold.ravel();co=P.reshape(-1,3);from mathutils.kdtree import KDTree
    kd=KDTree(int(G.sum()));[kd.insert(co[i],i) for i in np.where(G)[0]];kd.balance()
    for p in m.data.polygons:
        if kd.find(p.center)[2]<.0010:p.material_index=1
    solid(m,.003);out=[m]
    B=P.copy();B[...,0]*=.9;B[...,1]=AX[1]+(B[...,1]-AX[1])*.9
    out.append(setm(grid('eyes',B,mask=(eye>-.004)),GLOW()))
    # crown of clock hands round a thin ring
    bpy.ops.mesh.primitive_torus_add(major_radius=.108,minor_radius=.0045,location=(0,-.022,1.632),major_segments=80,minor_segments=10)
    c=setm(bpy.context.object,SEAM());c.scale=(.88,1.04,1);out.append(c)
    for k in range(13):
        a=(k-6)*.27;l=.15 if k==6 else (.10 if k%2==0 else .062);x,y=math.sin(a)*.095,-.022-math.cos(a)*.112
        bpy.ops.mesh.primitive_cone_add(vertices=4,radius1=.0085,radius2=.0008,depth=l,location=(x,y,1.632+l/2));o=setm(bpy.context.object,SEAM());o.scale.y=.4;o.rotation_euler=(0,0,a);out.append(o)
        bpy.ops.mesh.primitive_torus_add(major_radius=.0085,minor_radius=.002,location=(x,y,1.632+l*.55),rotation=(math.pi/2,0,a),major_segments=20,minor_segments=6);out.append(setm(bpy.context.object,SEAM()))
    return out
bpy.ops.wm.open_mainfile(filepath=OUT+'/base.blend');src=bpy.data.objects['GEO-body_male_realistic']
sc=bpy.data.scenes.new('D');bpy.context.window.scene=sc;b=src.copy();b.data=src.data.copy();b.parent=None;b.matrix_world=Matrix.Identity(4);sc.collection.objects.link(b)
b.modifiers[0].levels=b.modifiers[0].render_levels=2;setm(b,mat('under',(.015,.013,.013),.8,0));bpy.context.view_layer.update()
o=build(b)
CL=lambda:mat('cloak',(.74,.69,.58) if DAY else (.012,.011,.014),.8,0,'poly_wool_herringbone_nor_gl_1k.jpg',.5,9,sheen=.25)
LIN=lambda:mat('lining',(.62,.36,.16) if DAY else (.30,.105,.035),.5,.25)
ROBE=lambda:mat('robe',(.60,.54,.43) if DAY else (.022,.019,.022),.75,0,'poly_wool_herringbone_nor_gl_1k.jpg',.5,14)
def lerpk(v,ks):
    k=np.array(ks);return [np.interp(v,k[::-1,0],k[::-1,i]) for i in range(1,k.shape[1])]
def drape(name,phi0,phi1,ks,n,amp,W=300,H=90,seed=0,yc=-.0,m=None,dag=0):
    ph=np.linspace(phi0,phi1,W);v=np.linspace(0,1,H);F,V=np.meshgrid(ph,v);z=ks[0][0]+(ks[-1][0]-ks[0][0])*V
    rx,ry=lerpk(z,ks);rng=np.random.default_rng(seed);q=rng.uniform(0,6.28,4)
    w=np.sin(F*n+q[0]+.5*np.sin(F*3+q[1]))+.45*np.sin(F*n*1.9+q[2]+V*1.2);w=np.sign(w)*np.abs(w)**.8
    a=amp*V**.8;rx=rx+a*w;ry=ry+a*w
    if dag:z=z-dag*V**6*np.abs(np.sin(F*7))
    P=np.stack([np.sin(F)*rx,yc-np.cos(F)*ry,z],-1);g=setm(grid(name,P),m);return g,P
def trim(P,row,r=.0045):
    c=bpy.data.curves.new('trim','CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=2;p=c.splines.new('POLY');Q=P[row] if row is not None else P;p.points.add(len(Q)-1)
    for i,q in enumerate(Q):p.points[i].co=(*q,1)
    t=bpy.data.objects.new('trim',c);sc.collection.objects.link(t);t.data.materials.append(SEAM());o.append(t)
# head: only the skull behind the mask stays, as a dark cap
bm=bmesh.new();e=b.evaluated_get(bpy.context.evaluated_depsgraph_get());me=bpy.data.meshes.new_from_object(e);bm.from_mesh(me)
bmesh.ops.delete(bm,geom=[x for x in bm.verts if x.co.z<1.34 or abs(x.co.x)>.115 or (x.co.y<-.045 and 1.44<x.co.z<1.645)],context='VERTS')
bm.normal_update()
for x in bm.verts:
    if x.co.z>1.44:x.co+=x.normal*.007
cap=bpy.data.meshes.new('cap');bm.to_mesh(cap);cp=bpy.data.objects.new('cap',cap);sc.collection.objects.link(cp);setm(cp,mat('under',(.015,.013,.013),.8,0))
for p in cap.polygons:p.use_smooth=True
dec(cp,.2);o.append(cp);NH=len(o);bpy.data.objects.remove(b)
pi=math.pi
# long robe, closed
g,P=drape('robe',-pi,pi,[(1.43,.075,.08),(1.38,.17,.115),(1.2,.18,.135),(1.0,.155,.125),(.6,.215,.2),(.02,.30,.29)],13,.022,seed=2,m=ROBE());o.append(g);trim(P,-1,.006)
# breastplate with a gold spine and ribs
F,V=np.meshgrid(np.linspace(-1.35,1.35,160),np.linspace(1.40,1.02,120));rx,ry=lerpk(V,[(1.40,.15,.125),(1.27,.20,.165),(1.12,.175,.15),(1.02,.165,.14)])
R=1+.05*np.exp(-(F/.16)**2);
for i in range(4):R=R+.035*np.exp(-((V-(1.10+.055*i-.05*np.abs(F)))/.007)**2)
B=np.stack([np.sin(F)*rx*R,-np.cos(F)*ry*R,V],-1);k=(V>1.03+.05*np.abs(F))&(V<1.385+.012*np.abs(F));g=setm(grid('plate',B,mask=k),SHELL());solid(g,.004);o.append(g)
for i in range(4):
    f=np.linspace(-1.25,1.25,50);v=1.10+.055*i-.05*np.abs(f);x,y=lerpk(v,[(1.40,.15,.125),(1.27,.20,.165),(1.12,.175,.15),(1.02,.165,.14)]);trim(np.stack([np.sin(f)*x*1.045,-np.cos(f)*y*(1.045+.05*np.exp(-(f/.16)**2)),v],-1),None,.0028)
# cloak, open at the front, copper inside
g,P=drape('cloak',.42,2*pi-.42,[(1.44,.10,.10),(1.395,.225,.15),(1.33,.275,.185),(1.1,.31,.23),(.6,.40,.34),(.01,.56,.52)],15,.035,W=460,H=120,seed=5,m=LIN());g.data.materials.append(CL());solid(g,.006).modifiers['s'].material_offset=1;o.append(g);trim(P[:,0],None,.006);trim(P[:,-1],None,.006);trim(P,-1,.006)
# shoulder mantle, cut in points
g,P=drape('mantle',.5,2*pi-.5,[(1.452,.105,.108),(1.41,.235,.165),(1.35,.292,.205),(1.17,.335,.255)],14,.010,W=420,H=60,seed=8,m=CL(),dag=.06);solid(g,.006);o.append(g);trim(P,-1,.0045);trim(P[:,0],None,.0045);trim(P[:,-1],None,.0045)
# tall split collar
F,V=np.meshgrid(np.linspace(.62,2*pi-.62,200),np.linspace(0,1,40));h=.20*(.45+.55*np.sin((F-.62)/(2*pi-1.24)*pi)**.6);rr=.105+.075*V**1.4
C=np.stack([np.sin(F)*rr*1.12,.01-np.cos(F)*rr,1.435+h*V],-1)[::-1];g=setm(grid('collar',C),LIN());g.data.materials.append(CL());solid(g,.006).modifiers['s'].material_offset=1;o.append(g);trim(C,0,.0045)
# clasp and floating clock
def ring(p,R,r,m=None):
    bpy.ops.mesh.primitive_torus_add(major_radius=R,minor_radius=r,location=p,rotation=(pi/2,0,0),major_segments=64,minor_segments=8);o.append(setm(bpy.context.object,m or SEAM()))
ring((0,-.185,1.375),.034,.006);o.append(ball('gem',(0,-.185,1.375),.022,GLOW(),(1,.5,1),20))
NC=len(o);c0=Vector((0,-.44,1.03));ring(c0,.105,.007);ring(c0,.078,.0025);o.append(ball('core',c0,.017,GLOW(),(1,.6,1),20))
for i in range(12):
    a=i*pi/6;bpy.ops.mesh.primitive_cube_add(size=1,location=c0+Vector((math.sin(a)*.092,0,math.cos(a)*.092)),rotation=(0,a,0));q=bpy.context.object;q.scale=(.005,.005,.018 if i%3==0 else .010);o.append(setm(q,SEAM()))
for a,l in((-.9,.05),(.75,.074)):
    bpy.ops.mesh.primitive_cone_add(vertices=4,radius1=.006,radius2=.001,depth=l,location=c0+Vector((math.sin(a)*l/2,0,math.cos(a)*l/2)),rotation=(0,a,0));o.append(setm(bpy.context.object,SEAM()))
print('T',sum(len(x.data.polygons) for x in o if x.type=='MESH'));studio(not DAY)
for l in bpy.data.lights:
    if not DAY and l.color[1]>l.color[0]:l.color=(1,.62,.32)
n='day' if DAY else 'night';print('OBJS',len(o));bpy.ops.wm.save_as_mainfile(filepath=f'{OUT}/regent-{n}.blend',copy=True)

if DAY:
    shot('r-day-2.png',.3,1.0,4.6,look=(0,0,.95),res=(440,600),samples=16)
else:
    shot('r-night-2.png',.3,1.0,4.6,look=(0,0,.95),res=(440,600),samples=16)
    import json,struct
    dg=bpy.context.evaluated_depsgraph_get();parts={}
    for i,x in enumerate(o):
        part='head' if i<NH else ('clock' if i>=NC else 'body')
        k=len(x.data.polygons) if x.type=='MESH' else 0
        lim={'mask':80000,'cloak':60000,'mantle':26000,'robe':24000,'plate':20000,'collar':12000,'eyes':600}.get(x.name.split('.')[0],1e9 if x.type=='MESH' else 0)
        dg.update();ev=x.evaluated_get(dg);me=bpy.data.meshes.new_from_object(ev,depsgraph=dg);me.transform(x.matrix_world)
        t=sum(len(p.vertices)-2 for p in me.polygons)
        if x.type!='MESH':lim=min(2200,t)
        if t>lim:
            q=bpy.data.objects.new('q',me);sc.collection.objects.link(q);dec(q,lim/t);dg.update();me=bpy.data.meshes.new_from_object(q.evaluated_get(dg),depsgraph=dg);bpy.data.objects.remove(q)
        me.calc_loop_triangles();mats=[m.name for m in me.materials] or [x.data.materials[0].name]
        N=me.corner_normals;hard=x.type=='MESH' and not (len(me.polygons) and me.polygons[0].use_smooth)
        for tri in me.loop_triangles:
            d=parts.setdefault((part,mats[min(tri.material_index,len(mats)-1)]),({},[],[]))
            for li,vi in zip(tri.loops,tri.vertices):
                n_=N[li].vector;key=(i,vi,round(n_[0],1),round(n_[1],1),round(n_[2],1))
                if key not in d[0]:d[0][key]=len(d[1]);d[1].append((*me.vertices[vi].co,*n_))
                d[2].append(d[0][key])
    head=[];blob=b''
    for (p,m),(_,v,ix) in parts.items():
        a=np.array(v,'f4');P=a[:,[0,2,1]]*[1,1,-1];Nn=a[:,[3,5,4]]*[1,1,-1]
        q=np.zeros((len(a),4),'<i2');q[:,:3]=np.round(P*15000);nb=np.zeros((len(a),4),'i1');nb[:,:3]=np.clip(np.round(Nn*127),-127,127)
        big=len(a)>65535;ib=np.array(ix,'<u4' if big else '<u2').tobytes();ib+=b'\0'*(-len(ib)%4)
        head.append(dict(part=p,mat=m,verts=len(a),index=len(ix),big=big));blob+=q.tobytes()+nb.tobytes()+ib
    j=json.dumps(head,separators=(',',':')).encode();j+=b' '*(-len(j)%4)
    open(OUT+'/regent.bin','wb').write(struct.pack('<I',len(j))+j+blob);print('BIN',len(blob),sum(h['index'] for h in head)//3,[(h['part'],h['mat'],h['index']//3) for h in head])
