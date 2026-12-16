from pathlib import Path
exec(Path('art-source/fleet.py').read_text(encoding='utf8').split('for index in')[0])
import sys
for i in ([6] if sys.argv[-1]=='dodgem' else [2,3,4,1,5,6]):
 fresh()
 p=json.loads(Path('src/game/vehicles/vehicle-0'+str(i)+'.json').read_text(encoding='utf8'));id=p['id']
 black=mat('rubber',(.014,.019,.032));skin=mat('visor',(.031,.055,.094),.59,.13);white=mat('stripe',(.88,.85,.69));paint=mat('paint',(.98,.13,.026),.26,.28);silver=mat('chrome',(.43,.55,.65),.66,.34);cloth=mat('jersey',(.02,.46,.55));gold=mat('visor-rim',(1,.54,.01))
 r=p['radius']
 if i in [2,3,4,6]:
  tube((-r*.48,0,0),(r*.48,0,0),r,black)
  tube((-r*.5,0,0),(r*.5,0,0),r*.55,silver)
  for k in [-1,1]:tube((k*r*.51,0,0),(k*r*.51,r*.43,0),r*.1,paint)
  wheel=join(list(objects()),'wheel')
  if i==2:
   post=(0,0,.173)
   tube(post,(0,0,.53),.054,silver)
   for x,y in [(-.285,-.285),(.285,-.285),(-.285,.285),(.285,.285),(0,-.39)]:
    tube(post,(x,y,.15),.037,black);tube((x,y,.15),(x,y,.078),.023,silver)
   cube('seat',(0,0,.535),(.62,.56,.133),black,.059)
   cube('pad',(0,-.283,1.019),(.55,.1,.84),black,.045,-.13)
   for j in [-1,1]:
    tube((j*.299,0,.48),(j*.299,0,.807),.025,silver)
    cube('rest',(j*.31,.052,.813),(.085,.39,.058),black,.024)
    cube('spine',(j*.18,-.37,1),(.043,.056,.81),paint,.015,-.13)
   for k in range(10):cube('mesh',(0,-.38-k*.008,.81+k*.057),(.43,.015,.012),silver)
   cube('headrest',(0,-.37,1.45),(.38,.159,.173),paint,.066)
  if i==3:
   for j in [-1,1]:
    x=j*.28
    tube((x,-.435,.184),(x,.43,.184),.031,silver)
    tube((x,.34,.19),(x,-.4,.98),.021,silver)
    tube((x,-.42,.19),(x,-.42,1.068),.022,silver)
    for k in range(13):
     y=k*.076-.43;tube((x,y,.41),(x*1.13,y,1.006),.008,silver)
    for k in range(6):
     h=.41+k*.118
     tube((x*(1+k*.026),-.43,h),(x*(1+k*.026),.49,h),.009,silver)
     tube((-.28*(1+k*.026),j*.46+.03,h),(.28*(1+k*.026),j*.46+.03,h),.009,silver)
    for k in range(10):
     X=k*.063-.285;tube((X,j*.46+.03,.41),(X,j*.46+.03,1.006),.009,silver)
    tube((x*1.13,-.43,1.02),(x*1.13,.49,1.02),.019,paint)
   cube('basket',(0,.03,.41),(.61,.926,.054),silver,.016)
   tube((-.35,-.43,1.076),(.35,-.43,1.076),.031,paint)
   tube((-.33,.49,1.017),(.33,.49,1.017),.022,paint)
   cube('seat',(0,-.14,.62),(.46,.35,.19),paint,.039)
  if i==4:
   for z,a,d,h,m in [(.224,.79,1.035,.208,black),(.343,.77,1,.077,silver),(.427,.71,.94,.163,paint),(.541,.68,.88,.116,paint),(.61,.556,.69,.092,black)]:
    sphere((0,0,z),(a,d,h),m)
   cube('back',(0,-.42,.822),(.66,.24,.61),black,.11)
   tube((.44,-.6,.49),(.44,-.6,2.11),.019,silver);sphere((.44,-.6,2.14),(.089,.089,.089),gold)
   tube((0,.58,.5),(0,.38,.977),.039,silver)
   tube((-.27,.38,.977),(.27,.38,.977),.046,black)
   for j in [-1,1]:
    sphere((j*.365,.7,.505),(.132,.08,.092),white)
    sphere((j*.353,-.74,.46),(.118,.066,.057),gold)
  if i==6:exec(Path('art-source/dodgem.py').read_text(encoding='utf8'))
  join(list(objects()-{wheel}),'chassis')
  for name,y in [('rear',-p['rearZ']),('front',p['wheelbase']-p['rearZ'])]:
   for j in [-1,1]:
    w=wheel.copy();b.context.collection.objects.link(w);w.name=name+('L' if j==-1 else 'R');w.location=(j*p['track']/2,y,r)
  if i==2:
   w=wheel.copy();b.context.collection.objects.link(w);w.name='caster';w.location=(0,-.39,r)
  b.data.objects.remove(wheel,do_unlink=True)
 else:
  b.ops.import_scene.gltf(filepath=str(root/'public/assets/vehicles'/id/(id+'.glb')))
  for o in list(objects()):
   if o.name in ['rider','torso','helmet','legs','gloves']:b.data.objects.remove(o,do_unlink=True)
 y,z,hand,high,width=[(-.14,.685,.42,1.058,.265),(0,.60,.182,.868,.309),(-.12,.70,.49,1.035,.232),(-.15,.691,.38,.978,.215),(-.16,.82,.312,1.024,.29),(-.18,.658,.257,.945,.192)][i-1]
 def group(prev,name,origin):
  o=join(list(objects()-prev),name)
  b.context.scene.cursor.location=origin;b.ops.object.origin_set(type='ORIGIN_CURSOR')
 prev=objects()
 cube('jacket',(0,y+.05,z+.298),(.457,.301,.544),cloth,.115,-.15)
 cube('zip',(0,y+.197,z+.302),(.036,.033,.425),white,.012,-.15)
 for j in [-1,1]:
  sphere((j*.2,y+.083,z+.47),(.085,.124,.103),paint)
 group(prev,'torso',(0,y,z))
 prev=objects()
 sphere((0,y+.111,z+.724),(.206,.218,.22),paint)
 sphere((0,y+.192,z+.722),(.211,.213,.146),black)
 sphere((0,y+.214,z+.731),(.211,.207,.104),skin)
 sphere((0,y+.215,z+.827),(.212,.195,.019),white)
 for j in [-1,1]:tube((.196*j,y+.11,z+.72),(.22*j,y+.11,z+.72),.046,silver)
 group(prev,'helmet',(0,y+.081,z+.52))
 prev=objects()
 for j in [-1,1]:
  x=j*(.197 if i==5 else .149)
  tube((j*.1,y,z+.06),(x,y+.33,z-.088),.094,black)
  foot=.36 if i==5 else .49 if i in [3,4,6] else .216
  tube((x,y+.33,z-.088),(x,0 if i==5 else y+.374,foot),.076,black)
  cube('shoe',(x,.063 if i==5 else y+.428,foot),(.139,.237,.115),paint,.033)
 group(prev,'legs',(0,y,z))
 prev=objects()
 for j in [-1,1]:sphere((width*j,hand,high),(.064,.078,.069),black)
 group(prev,'gloves',(0,hand,high))
 if i==6:
  for n in ['gloves','torso','helmet','legs']:b.data.objects[n].location.x-=.239
 save('vehicles',id);glb('vehicles/'+id+'/'+id+'.glb')