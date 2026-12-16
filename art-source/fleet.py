from pathlib import Path
exec(Path('art-source/build.py').read_text(encoding='utf8').split('\nfresh()')[0])
origcube=cube
def cube(name,loc,d,m,r=0,rx=0):
 obj=origcube(name,loc,d,m,r);obj.rotation_euler.x=rx;return obj
def sphere(pos,size,m):
 b.ops.mesh.primitive_uv_sphere_add(segments=20,ring_count=12,location=pos)
 o=b.context.object;o.scale=size;o.data.materials.append(m)
 for p in o.data.polygons:p.use_smooth=True
 return o
def torus(pos,r,t,m):
 b.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=t,major_segments=40,minor_segments=10,location=pos,rotation=(0,pi/2,0))
 o=b.context.object;o.data.materials.append(m)
 for p in o.data.polygons:p.use_smooth=True
def objects():return set(b.context.scene.objects)
for index in [5]:
 fresh()
 uid='vehicle-0'+str(index)
 (root/'public/assets/vehicles'/uid).mkdir(exist_ok=True)
 p=json.loads((root/('src/game/vehicles/'+uid+'.json')).read_text(encoding='utf8'))
 classic=index==5
 paint=mat('paint-body',[(.024,.38,.43),(.024,.103,.32),(.83,.62,.20),(.32,.014,.017)][index-2],.35,.26)
 dark=mat('leather',(.019,.019,.023),.12,.6);tyre=mat('tread',(.007,.009,.012),.04,.82)
 metal=mat('polished',(.61,.64,.69),.74,.2);rim=mat('nickel',(.24,.26,.27),.57,.34)
 glass=mat('lens',(.99,.93,.76),.04,.15);red=mat('stop',(.93,.005,.002),.1,.22);amber=mat('amber',(.96,.21,.015))
 r=p['radius'];fr=p['wheelbase']-p['rearZ'];rear=-p['rearZ']
 if index<4:
  b.ops.import_scene.gltf(filepath=str(root/'art-source/shared/mobility.glb'))
  group=b.data.objects['city' if index==2 else 'tour']
  take=list(group.children_recursive);orig=list(b.data.objects['wheel'].children_recursive)
  for obj in list(objects()):
   if obj.type=='MESH' and obj not in take+orig:b.data.objects.remove(obj,do_unlink=True)
  for obj in take+orig:
   obj.parent=None
   for slot in obj.material_slots:
    if slot.material.name.startswith('paint'):slot.material=paint
  for o in list(objects()):
   if o.type=='EMPTY':b.data.objects.remove(o,do_unlink=True)
  wheel=join(orig,'wheel')
  cube('seat-post',(0,-.37,.51),(.22,.21,.16),rim,.028)
  if index==2:
   cube('mesh',(0,.716,.54),(.40,.22,.023),dark,.01)
   for j in [-1,1]:
    for k in range(6):
     cube('wire',(0,.716+j*.112,.54+k*.044),(.41,.008,.009),dark)
     cube('wire',(.20*j,.716,.54+k*.044),(.008,.23,.009),dark)
    for i in range(-8,9):cube('wire',(i*.024,.716+j*.112,.65),(.006,.007,.23),dark)
  else:
   cube('luggage',(0,-.695,.65),(.5,.251,.338),dark,.058)
   cube('lid',(0,-.695,.81),(.51,.259,.087),paint,.039)
   cube('reflector',(0,-.829,.72),(.34,.018,.046),red,.009)
   for j in [-1,1]:tube((j*.19,-.66,.39),(j*.19,-.66,.6),.023,rim)
  chassis=join([o for o in objects() if o!=wheel],'chassis')
 else:
  t=.044 if classic else .057
  torus((0,0,0),r-t,t,tyre);torus((0,0,0),r-2*t,.016,metal)
  for i in range(13):
   th=2*pi*i/13
   for j in [-1,1]:
    tube((.045*j,0,0),(0,cos(th+.18*j)*(r-2*t),sin(th+.18*j)*(r-2*t)),.003 if classic else .011,metal if classic else rim)
  tube((-.07,0,0),(.07,0,0),.066,rim);tube((.049,0,0),(.056,0,0),.112,metal)
  wheel=join(list(objects()),'wheel')
  for j in [-1,1]:
   x=j*.078
   tube((x,fr,r),(x,.409,.928),.023,metal)
   tube((x,fr,r),(x,.56,.54),.035,rim)
   tube((x,rear,r),(x,-.037,.34),.027,rim)
   tube((x,rear,r),(x,-.41,.70),.021,metal)
   for k in range(9):
    y=rear+.07+k*.016;z=r+(.70-r)*(y-rear)/(-.41-rear)
    sphere((x,y,z),(.039,.038,.015),dark)
   tube((x,.396,.891),(j*.29,.31,1.024),.019,metal)
   tube((j*.225,.333,1.01),(j*.37,.288,1.04),.027,dark)
   tube((j*.239,.32,1.025),(j*.34,.408,1.217),.008,metal)
   sphere((j*.34,.414,1.223),(.064,.018,.048),dark)
   for y in [.537,-.797]:
    tube((0,y,.742),(j*.234,y,.742),.011,metal)
    sphere((j*.224,y,.742),(.047,.039,.034),amber)
  tube((0,-.74,.677),(0,.387,.691),.062,dark)
  tube((0,.399,.828),(0,.16,.31),.04,dark)
  tube((0,.14,.345),(0,-.4,.607),.044,rim)
  cube('saddle',(0,-.37,.755),(.36,.814,.135),dark,.063)
  cube('rear',(0,-.79,.708),(.211,.118,.084),red,.03)
  cube('plate',(0,-.833,.578),(.202,.024,.112),glass,.009,.24)
  tube((.164,.164,.41),(.164,-.15,.24),.032,metal)
  tube((.164,-.15,.243),(.164,-.838,.361),.058,metal if classic else dark)
  if classic:
   sphere((0,.232,.787),(.202,.258,.145),paint)
   sphere((0,.232,.782),(.205,.259,.028),metal)
   sphere((0,-.126,.572),(.154,.183,.13),paint)
   sphere((0,.009,.354),(.191,.19,.139),rim)
   for k in range(10):cube('fin',(0,.149,.435+k*.022),(.261,.19,.014),metal,.006)
   tube((0,.438,.831),(0,.62,.831),.108,rim);tube((0,.618,.831),(0,.638,.831),.095,glass)
   sphere((0,.38,.964),(.077,.081,.083),dark)
  else:
   cube('deck',(0,.042,.283),(.428,.684,.075),dark,.033)
   sphere((0,-.398,.573),(.236,.418,.182),paint)
   cube('shield',(0,.372,.61),(.461,.174,.718),paint,.081,-.15)
   sphere((0,.411,.982),(.246,.108,.102),paint)
   sphere((0,.491,.987),(.167,.047,.069),glass)
   cube('insert',(0,.485,.698),(.174,.049,.362),dark,.022)
  for k in range(13):
   th=(k-6)*.145
   cube('fender',(0,fr+(r+.034)*sin(th),r+(r+.034)*cos(th)),(.148,.065,.019),metal if classic else paint,.008,-th)
  chassis=join([o for o in objects() if o!=wheel],'chassis')
  before=objects()
  fabric=mat('jersey',(.06,.18,.28));visor=mat('visor',(.015,.038,.062),.37,.09)
  cube('torso',(0,-.143,1.081),(.41,.268,.551),fabric,.112,-.19)
  sphere((0,-.053,1.49),(.172,.178,.197),dark)
  sphere((0,.028,1.496),(.169,.155,.112),visor)
  sphere((0,-.069,1.573),(.177,.18,.134),fabric)
  for j in [-1,1]:
   x=j*.153
   tube((x,-.132,1.242),(j*.244,-.045,1.041),.065,fabric)
   tube((j*.244,-.045,1.041),(j*.286,.31,1.027),.058,fabric)
   sphere((j*.286,.31,1.027),(.064,.076,.064),dark)
   tube((j*.091,-.227,.863),(j*.197,.117,.69),.094,dark)
   tube((j*.197,.117,.69),(j*.174,-.059 if classic else .07,.367),.074,dark)
   cube('boot',(j*.174,0 if classic else .14,.345),(.122,.252,.105),tyre,.042)
  join(list(objects()-before),'rider')
 for end,y in [('rear',rear),('front',fr)]:
  for j in ([0] if index>3 or (index==2 and end=='front') else [-1,1]):
   o=wheel.copy();b.context.collection.objects.link(o)
   o.name=end+('L' if j<=0 else 'R');o.location=(j*p['track']/2,y,r)
 b.data.objects.remove(wheel,do_unlink=True)
 (root/'art-source/vehicles'/uid).mkdir(exist_ok=True)
 save('vehicles',uid);glb('vehicles/'+uid+'/'+uid+'.glb')
