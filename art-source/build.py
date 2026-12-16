import bpy as b, json, math
from pathlib import Path
from mathutils import Vector
from math import sin,cos,pi
root=Path.cwd()
def fresh():
 b.ops.wm.read_factory_settings(use_empty=True)
 b.context.scene.unit_settings.system='METRIC'
 b.context.preferences.filepaths.save_version=0
def mat(name,rgb,metal=0,rough=.5):
 m=b.data.materials.new(name);m.use_nodes=True
 n=m.node_tree.nodes.get('Principled BSDF')
 n.inputs['Base Color'].default_value=(*rgb,1)
 n.inputs['Metallic'].default_value=metal;n.inputs['Roughness'].default_value=rough
 return m
def mesh(name,v,f,m):
 g=b.data.meshes.new(name);g.from_pydata(v,[],f);g.update()
 o=b.data.objects.new(name,g);b.context.collection.objects.link(o)
 if m:g.materials.append(m)
 return o
def cube(name,loc,d,m,r=0):
 b.ops.mesh.primitive_cube_add(size=1,location=loc)
 o=b.context.object;o.name=name;o.dimensions=d;b.ops.object.transform_apply(location=False,rotation=False,scale=True)
 if r:
  md=o.modifiers.new('radius','BEVEL');md.width=r;md.segments=3
  o.modifiers.new('smooth','WEIGHTED_NORMAL')
 o.data.materials.append(m);return o
def tube(a,c,r,m):
 d=Vector(c)-Vector(a)
 b.ops.mesh.primitive_cylinder_add(vertices=12,radius=r,depth=d.length,location=Vector(a)+d/2)
 o=b.context.object;o.rotation_euler=d.to_track_quat('Z','Y').to_euler();o.data.materials.append(m)
def join(objs,name):
 b.ops.object.select_all(action='DESELECT')
 for o in objs:o.select_set(True)
 b.context.view_layer.objects.active=objs[0];b.ops.object.convert(target='MESH');b.ops.object.join()
 o=b.context.object;o.name=name
 b.context.scene.cursor.location=(0,0,0);b.ops.object.origin_set(type='ORIGIN_CURSOR')
 return o
def glb(path):
 b.ops.export_scene.gltf(filepath=str(root/'public/assets'/path),export_format='GLB',export_apply=True,export_cameras=False,export_lights=False)
def save(folder,id):
 p=root/'art-source'/folder/id/'blender';p.mkdir(exist_ok=True)
 b.ops.wm.save_as_mainfile(filepath=str(p/(id+'.blend')))
fresh()
b.ops.import_scene.gltf(filepath=str(root/'art-source/vehicles/vehicle-01/body.glb'))
params=json.loads((root/'src/game/vehicles/vehicle-01.json').read_text())
body=b.data.objects['tour'];wheel=b.data.objects['wheel']
body.name='chassis'
if wheel.children:
 empty=wheel
 wheel=join(list(empty.children),'wheel-geometry')
 b.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
 b.data.objects.remove(empty,do_unlink=True)
for m in b.data.materials:
 if m.name.startswith('paint'):
  p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(.38,.009,.028,1);p.inputs['Metallic'].default_value=.35
for j in [-1,1]:
 for k in [-1,1]:
  o=wheel.copy();b.context.collection.objects.link(o);o.name=('front' if k==1 else 'rear')+('L' if j<0 else 'R')
  o.location=(j*params['track']/2,(params['wheelbase'] if k==1 else 0)-params['rearZ'],params['radius'])
b.data.objects.remove(wheel,do_unlink=True)
old=set(b.context.scene.objects)
vinyl=mat('navy-fabric',(.012,.017,.035),0,.92);pipe=mat('tube',(.015,.018,.023),.55,.31);chrome=mat('chrome',(.7,.73,.8),.86,.16)
lamp=mat('lamp',(.93,.89,.77),.18,.19);paint=mat('paint-shell',(.32,.006,.022),.35,.2)
cube('pedestal',(0,-.34,.505),(.22,.23,.18),pipe,.022)
cube('nose',(0,.66,.363),(.30,.25,.195),paint,.066)
cube('reflector',(0,.786,.369),(.177,.025,.087),lamp,.017)
cube('dash',(0,.535,.90),(.209,.16,.142),paint,.054)
for i in [-1,1]:
 x=i*.342
 tube((x,-.55,.46),(x,-.55,1.86),.012,pipe)
 tube((x,-.55,1.41),(x,-.28,1.843),.009,pipe)
 tube((x,-.55,1.842),(x,.49,1.842),.012,chrome)
 tube((x,.655,.203),(x,.813,.203),.018,chrome)
 cube('arch',(x,.524,.364),(.183,.395,.134),paint,.06)
 for y in [-.44,.544]:tube((x*.7,y,.16),(x,y,.16),.035,pipe)
tube((-.342,.813,.203),(.342,.813,.203),.018,chrome)
# tapered diamond basket
cube('base',(0,.745,.502),(.346,.212,.017),pipe,.006)
def basket(u,h):
 a=u*2*pi
 return ((.172+.049*h)*math.copysign(abs(cos(a))**.42,cos(a)),.745+(.106+.041*h)*math.copysign(abs(sin(a))**.42,sin(a)),.51+.267*h)
for i in range(48):
 for h in [0,1]:tube(basket(i/48,h),basket((i+1)/48,h),.005,pipe)
v=[];f=[]
for i in range(76):
 for j in range(11):
  for d in [-1,1]:
   u=(i+(j%2)*.5)/76
   a=basket(u-.00175,j/11);z=basket(u+.00175,j/11)
   t=basket(u+d/152+.00175,(j+1)/11);q=basket(u+d/152-.00175,(j+1)/11)
   n=len(v);v.extend([a,z,t,q]);f.append((n,n+1,n+2,n+3))
mesh('mesh-weave',v,f,pipe)
for i in [-1,1]:
 tube((i*.122,.63,.545),(i*.122,.54,.55),.014,pipe)
 tube((i*.31,-.49,.49),(i*.17,-.48,.49),.019,pipe)
# sewn waterproof canopy with rolled edge and scalloped valance
v=[];f=[];n=96
for k in range(n):
 a=k*2*pi/n
 x=.437*math.copysign(abs(cos(a))**.32,cos(a));y=-.059+.606*math.copysign(abs(sin(a))**.32,sin(a))
 for d,h in [(1,1.693+.015*cos(a*16)),(1,1.83),(.96,1.89),(.81,1.92),(.42,1.946)]:
  v.append((x*d,y*d,h))
 for q in range(4):
  j=k*5+q;t=((k+1)%n)*5+q;f.append((j,t,t+1,j+1))
f.append(tuple(range(4,5*n,5)))
roof=mesh('roof',v,f,vinyl)
for p in roof.data.polygons:p.use_smooth=True
md=roof.modifiers.new('cloth','SOLIDIFY');md.thickness=.004
for i in [-1,1]:
 tube((i*.423,-.51,1.838),(i*.423,.39,1.838),.004,chrome)
cube('badge',(0,.550,1.779),(.119,.009,.071),lamp,.004)
for i in range(3):cube('stripe',((i-1)*.027,.556,1.78),(.017,.005,.045),paint).rotation_euler.y=.32
extras=join(list(set(b.context.scene.objects)-old),'shell');extras.parent=body
b.ops.object.camera_add(location=(2.02,3.61,2.04));cam=b.context.object;cam.name='reference';cam.rotation_euler=(Vector((0,0,.97))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=67
b.context.scene.camera=cam
save('vehicles','vehicle-01')
glb('vehicles/vehicle-01/vehicle-01.glb')

