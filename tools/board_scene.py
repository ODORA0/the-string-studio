"""Blender scene: a board is nailed, then strung, while the camera climbs to look straight down.
blender -b --python tools/board_scene.py -- OUTDIR FRAMES WIDTH HEIGHT [start end]
blender -b --python tools/board_scene.py -- sprites OUTDIR"""
import bpy,sys,math,random,os
from mathutils import Vector,Quaternion
argv=sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene;col=sc.collection
random.seed(4)
def srgb(h):
    v=[int(h[i:i+2],16)/255 for i in (0,2,4)];return tuple((c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4) for c in v)+(1,)
def mat(name,c,metal=0,rough=.5,bump=None):
    m=bpy.data.materials.new(name)
    try:m.use_nodes=True
    except Exception:pass
    n=m.node_tree.nodes;b=next(x for x in n if x.type=='BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value=srgb(c);b.inputs['Metallic'].default_value=metal;b.inputs['Roughness'].default_value=rough
    if bump:
        t=n.new('ShaderNodeTexNoise');t.inputs['Scale'].default_value=bump[0];t.inputs['Detail'].default_value=6
        co=n.new('ShaderNodeTexCoord');mp=n.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=bump[2]
        bu=n.new('ShaderNodeBump');bu.inputs['Strength'].default_value=bump[1];bu.inputs['Distance'].default_value=.02
        l=m.node_tree.links;l.new(co.outputs['Object'],mp.inputs[0]);l.new(mp.outputs[0],t.inputs['Vector']);l.new(t.outputs[0],bu.inputs['Height']);l.new(bu.outputs[0],b.inputs['Normal'])
    return m
def ob(name,data,m=None,loc=(0,0,0)):
    o=bpy.data.objects.new(name,data);col.objects.link(o);o.location=loc
    if m:data.materials.append(m)
    return o
def lathe(name,prof,seg=28):
    v=[];f=[]
    for r,z in prof:
        for i in range(seg):a=i/seg*math.tau;v.append((r*math.cos(a),r*math.sin(a),z))
    for j in range(len(prof)-1):
        for i in range(seg):k=(i+1)%seg;f.append((j*seg+i,j*seg+k,(j+1)*seg+k,(j+1)*seg+i))
    me=bpy.data.meshes.new(name);me.from_pydata(v,[],f)
    import bmesh
    bm=bmesh.new();bm.from_mesh(me);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-6);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(me);bm.free();me.update()
    for p in me.polygons:p.use_smooth=True
    return me
def light(name,loc,target,e,size,c=(1,1,1)):
    d=bpy.data.lights.new(name,'AREA');d.energy=e;d.size=size;d.color=c;o=ob(name,d,None,loc)
    o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
w=bpy.data.worlds.new('w');sc.world=w
try:w.use_nodes=True
except Exception:pass
bg=next(x for x in w.node_tree.nodes if x.type=='BACKGROUND')
# camera sees the page's navy; metal reflects a warm studio with a bright ceiling
nt=w.node_tree;lk=nt.links;bg.inputs[1].default_value=1
g=nt.nodes.new('ShaderNodeTexCoord');sx=nt.nodes.new('ShaderNodeSeparateXYZ');rp=nt.nodes.new('ShaderNodeValToRGB')
rp.color_ramp.elements[0].position=.35;rp.color_ramp.elements[0].color=(.03,.028,.025,1);rp.color_ramp.elements[1].position=.95;rp.color_ramp.elements[1].color=(.62,.58,.5,1)
e=rp.color_ramp.elements.new(.62);e.color=(.10,.095,.085,1)
mr=nt.nodes.new('ShaderNodeMapRange');mr.inputs[1].default_value=-1
lk.new(g.outputs['Generated'],sx.inputs[0]);lk.new(sx.outputs[2],mr.inputs[0]);lk.new(mr.outputs[0],rp.inputs[0])
lp=nt.nodes.new('ShaderNodeLightPath');b2=nt.nodes.new('ShaderNodeBackground');b2.inputs[0].default_value=srgb('143349');mx=nt.nodes.new('ShaderNodeMixShader')
ow=next(x for x in nt.nodes if x.type=='OUTPUT_WORLD');lk.new(rp.outputs[0],bg.inputs[0])
lk.new(lp.outputs['Is Camera Ray'],mx.inputs[0]);lk.new(bg.outputs[0],mx.inputs[1]);lk.new(b2.outputs[0],mx.inputs[2]);lk.new(mx.outputs[0],ow.inputs[0])
eng=[e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items]
sc.render.engine='BLENDER_EEVEE' if 'BLENDER_EEVEE' in eng else 'BLENDER_EEVEE_NEXT'
sc.view_settings.view_transform='Standard'
sc.render.image_settings.file_format='PNG'
cam=ob('cam',bpy.data.cameras.new('c'));sc.camera=cam
BR=mat('brass','D9A441',1,.24);ST=mat('steel','D5DADC',1,.22)
NAIL=[(0,0),(.011,0),(.011,.2),(.03,.203),(.034,.212),(.03,.224),(.016,.231),(0,.233)]
def needle_mesh(L=1.5,r=.022):
    # tapered shaft along +X with an eye near the tail
    me=lathe('needle',[(0,0),(r*.25,L*.03),(r*.6,L*.16),(r,L*.4),(r*1.15,L*.8),(r*1.5,L*.9),(r*1.2,L*.985),(0,L)],24)
    o=ob('needle',me,BR);return o  # the eye is cut in prepare_frames.sh at sprite size
    cut=lathe('eye',[(0,-.2),(1,-.2),(1,.2),(0,.2)],24);c=ob('eye',cut);c.scale=(r*.62,L*.045,1)
    c.location=(0,0,L*.9);c.rotation_euler=(math.pi/2,0,0)
    # orient the hole through Y, long side on Z
    c.scale=(r*.62,L*.04,1);m=o.modifiers.new('b','BOOLEAN');m.object=c;m.operation='DIFFERENCE';c.hide_render=True
    return o
if argv[0]=='sprites':
    out=argv[1];sc.render.film_transparent=True;sc.render.image_settings.color_mode='RGBA'
    light('k',(-2,-3,4),(0,0,0),260,2);light('r',(3,2,3),(0,0,0),180,1.2,(1,.93,.8));bg.inputs[1].default_value=1.7
    n=needle_mesh();n.rotation_euler=(0,-math.pi/2,0);n.location=(.75,0,0)   # tip points right
    n.rotation_euler=(math.pi/2*0,-math.pi/2,0)
    cam.data.type='ORTHO';cam.data.ortho_scale=1.56;cam.location=(0,-5,0);cam.rotation_euler=(math.pi/2,0,0)
    sc.render.resolution_x,sc.render.resolution_y=1040,72;sc.render.filepath=out+'/needle.png';bpy.ops.render.render(write_still=True)
    n.hide_render=True
    for nm,m in (('nail',BR),('nail-steel',ST)):
        o=ob(nm,lathe(nm,NAIL),m);cam.data.ortho_scale=.2;cam.location=(0,-2.2,4);t=Vector((0,-.012,.17))
        cam.rotation_euler=(t-cam.location).to_track_quat('-Z','Y').to_euler()
        sc.render.resolution_x=sc.render.resolution_y=240;sc.render.filepath=f'{out}/{nm}.png';bpy.ops.render.render(write_still=True);o.hide_render=True
    sys.exit()
bg.inputs[1].default_value=.5
OUT,F,W,Hh=argv[0],int(argv[1]),int(argv[2]),int(argv[3]);a0,a1=(int(argv[4]),int(argv[5])) if len(argv)>5 else (0,F-1)
os.makedirs(OUT,exist_ok=True)
# table + board
bpy.ops.mesh.primitive_plane_add(size=40,location=(0,0,-.16));bpy.context.object.data.materials.append(mat('table','143349',0,.85))
bpy.ops.mesh.primitive_cube_add(size=1,location=(0,0,-.08));bd=bpy.context.object;bd.scale=(3.9,3.9,.16)
bpy.ops.object.transform_apply(scale=True,location=False);bv=bd.modifiers.new('b','BEVEL');bv.width=.018;bv.segments=3
bd.data.materials.append(mat('board','15181C',0,.58,(5,.25,(1.2,14,1))))
light('key',(-3.5,2.5,5),(0,0,0),300,1.6,(1,.96,.9));light('rim',(4,4.5,2.4),(0,0,0),120,2.5,(.72,.9,1));light('fill',(1,-5,4),(0,0,0),110,4)
N=96;R=1.55
P=[Vector((R*math.cos(-i/N*math.tau+math.pi/2),R*math.sin(-i/N*math.tau+math.pi/2),0)) for i in range(N)]
nm=lathe('n',NAIL);nm.materials.append(ST);nails=[ob(f'n{i}',nm,None,P[i]) for i in range(N)]
layers=[('0B4FC4',42,.055),('1C93F0',35,.085),('38B4FA',30,.115),('5FC8FF',23,.145)]
curves=[]
for ci,(c,k,z) in enumerate(layers):
    m=mat('t'+c,c,0,.55);pb=next(x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED');pb.inputs['Emission Color'].default_value=srgb(c);pb.inputs['Emission Strength'].default_value=.38;cu=bpy.data.curves.new('t','CURVE');cu.dimensions='3D';cu.bevel_depth=.0052;cu.bevel_resolution=2
    pts=[];i=0;g=math.gcd(N,k)
    # chord out, step one nail along, chord back: how these rings are really strung
    for s in range(N):
        a=s if s%2==0 else (s+k)%N;b=(s+k)%N if s%2==0 else s
        for q in (a,b):
            pts.append(P[q]*1.008+Vector((0,0,z+.026*(s/N)+random.uniform(-.003,.003))))
    sp=cu.splines.new('POLY');sp.points.add(len(pts)-1)
    for p,v in zip(sp.points,pts):p.co=(*v,1)
    cu.bevel_factor_mapping_end='SPLINE';o=ob('thread',cu,m)
    L=[0]
    for q in range(1,len(pts)):L.append(L[-1]+(pts[q]-pts[q-1]).length)
    curves.append((o,pts,L))
nd=needle_mesh(.95,.017)
def tip(ci,t):
    o,pts,L=curves[ci];d=t*L[-1]
    for q in range(1,len(pts)):
        if L[q]>=d:
            s=pts[q]-pts[q-1];return pts[q-1]+s*((d-L[q-1])/max(1e-6,s.length)),s.normalized()
    return pts[-1],(pts[-1]-pts[-2]).normalized()
def sm(x):x=max(0,min(1,x));return x*x*(3-2*x)
def mix(a,b,t):return a+(b-a)*t
cam.data.dof.use_dof=True
portrait=Hh>=W
for f in range(a0,a1+1):
    t=f/(F-1)
    # nails 0.04-0.40, thread 0.40-0.93
    for i,o in enumerate(nails):
        s=(t-(.03+.33*i/N))/.04;e=1 if s>=1 else max(0,s)
        o.hide_render=s<=0;o.location=P[i]+Vector((0,0,(1-e**.6)*1.1))
        # three hammer blows
        if s>0 and s<1.6:o.location.z+=max(0,.09*(1.6-s)*abs(math.sin(s*7)))
    # thread speeds up: slow enough to follow at first, then the pattern fills
    th=max(0,min(1,(t-.38)/.55));th=th**2.1;tot=th*len(curves);act=None
    for ci,(o,pts,L) in enumerate(curves):
        v=max(0,min(1,tot-ci));o.data.bevel_factor_end=v;o.hide_render=v<=0
        if 0<v<1:act=(ci,v)
    nd.hide_render=act is None or t>.8
    if act:
        p,d=tip(*act);nd.rotation_mode='QUATERNION';d=(d+Vector((0,0,.1))).normalized()
        nd.rotation_quaternion=(-d).to_track_quat('Z','Y');nd.location=p+d*.93+Vector((0,0,.05))
        # mesh runs tip(0) -> tail(L) along +Z, so tail sits on the thread end
    c=sm(t/.95);ang=mix(-2.15,-math.pi/2,c);el=mix(.36,math.pi/2-.0005,sm(max(0,t-.1)/.84));dist=mix(3.0,9.2 if not portrait else 9.2,c)
    tgt=Vector((0,.95,.05)).lerp(Vector((0,0,0)),sm(t/.75))
    if t<.4:tgt.x=mix(-.25,0,sm(t/.4))
    cam.location=tgt+Vector((math.cos(ang)*math.cos(el),math.sin(ang)*math.cos(el),math.sin(el)))*dist
    fw=(tgt-cam.location).normalized();up=Vector((0,0,1)).lerp(Vector((0,1,0)),sm((el-.6)/.9))
    rt=fw.cross(up).normalized();u=rt.cross(fw)
    from mathutils import Matrix
    cam.rotation_euler=Matrix((rt,u,-fw)).transposed().to_euler()
    cam.data.sensor_fit='VERTICAL';cam.data.angle=2*math.atan(2.25/9.2) if t>.95 else mix(math.radians(38),2*math.atan(2.25/9.2),c)
    cam.data.dof.focus_distance=dist;cam.data.dof.aperture_fstop=mix(.35,8,sm(t/.6))
    sc.render.resolution_x,sc.render.resolution_y=W,Hh
    try:sc.eevee.taa_render_samples=32
    except Exception:pass
    sc.render.filepath=f'{OUT}/f{f:03d}.png';bpy.ops.render.render(write_still=True)
