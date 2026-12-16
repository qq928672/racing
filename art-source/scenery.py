# Batch by sector and surface. Local S is metres from start, X is driver's right.
from collections import defaultdict
P=defaultdict(lambda:[[],[],[]])
def poly(v,c,key='details'):
 a,f,cols=P[(sector,key)]
 f.append(tuple(range(len(a),len(a)+len(v))));a.extend(v);cols.append(c)
def rect(x,y,w,d,h,c,z=0):
 poly([pt(i,j,z) for i,j in [(y,x-w),(y,x+w),(y+d,x+w),(y+d,x-w)]],c)
def strip(l,r,h,c,t=None,key='details'):
 poly([pt(i,l(i) if callable(l) else l,h) if j==0 else pt(i,r(i) if callable(r) else r,t if t!=None else h) for i,j in [(s,0),(s,1),(s+1,1),(s+1,0)]],c,key)
def box(x,z,w,d,h,c,y=0):
 vs=[O+u*(x+a*w*.5)+v*(y+b*d*.5)+Vector((0,0,z+k*h)) for k in [0,1] for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]]
 for ids in [[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]]:poly([vs[i] for i in ids],c)
def post(x,z,r,h,c,y=0,end=None,n=8):
 ring=lambda i,t:O+u*(x+cos(i*2*pi/n)*(end if t and end!=None else r))+v*(y+sin(i*2*pi/n)*(end if t and end!=None else r))+Vector((0,0,z+h*t))
 for i in range(n):poly([ring(i,0),ring(i+1,0),ring(i+1,1),ring(i,1)],c)
 if end!=0:poly([ring(i,1) for i in range(n)],c)
def text(label,x,z,size,c,y=0):
 cv=b.data.curves.new('glyph','FONT');cv.body=label;cv.size=size;cv.align_x='CENTER';cv.align_y='CENTER'
 o=b.data.objects.new('letter',cv);b.context.collection.objects.link(o)
 o.location=O+u*x+v*y+Vector((0,0,z));o.rotation_euler=(pi/2,0,math.atan2(u.y,u.x))
 b.context.view_layer.update()
 g=o.evaluated_get(b.context.evaluated_depsgraph_get()).to_mesh()
 for p in g.polygons:poly([o.matrix_world@g.vertices[i].co for i in p.vertices],c,'letters')
 b.data.objects.remove(o,do_unlink=True)
def arch(label,col):
 for j in [-1,1]:box(j*(w+.17),0,.27,.32,4.2,dark)
 box(0,3.33,2*w+.7,.35,.84,col);box(0,3.29,2*w+.7,.39,.055,light)
 text(label,0,3.76,.68,white,-.19)
def car(x,c):
 box(x,.2,1.86,4.25,.75,c);box(x,.95,1.67,2.55,.64,glass)
 box(x,1.59,1.69,2.6,.08,c);box(x,.32,1.55,.04,.16,dark,-2.14)
 for k in [-1,1]:
  box(x+.94*k,.3,.04,.15,1.23,c)
  box(x+.64*k,.7,.41,.08,.15,light,-2.14)
  for j in [-1,1]:box(x+.88*k,0,.23,.65,.62,dark,j*1.38)
def pine(x,z,h):
 post(x,z,.24,h*.7,0x503e37)
 for k in range(5):
  a=h*(.216-.024*k);base=z+h*(.19+.13*k)
  tip=local(x,0,base+h*.37)
  cone=[local(x+cos(i*pi/7)*a*U(.68,1.24),sin(i*pi/7)*a,base+h*U(-.093,.06)) for i in range(14)]
  for i in range(14):poly([cone[i-1],cone[i],tip],R([0x123641,0x1a4651,0x20505b,0x122f35]))
R=random.choice;U=random.uniform
white=0xe1e7e4;light=0xfff9d2;dark=0x202737;glass=0x265068;red=0xea4c39;gold=0xffbf32;teal=0x1ed3bc;gray=0x7d8692
garage=id=='garage';office=id=='office';market=id=='market';airfield=id=='airport'
exec(Path('art-source/districts.py').read_text(encoding='utf8'))
if garage:exec(Path('art-source/parking.py').read_text(encoding='utf8'))
for s in range(-16 if down else 0,L+(18 if down else 0)):
 sector=s//54;D=zone(s);accent=int(zones[D][3],16) if zones else 0
 O=pt(s);u=pt(s,1)-O;v=pt(s,0,0,1)-O
 w=row(s)[3];z=O.z;lower=z<-5.5
 band=(0xff7139 if lower else 0x00c4cf) if garage else 0x3374a3 if office else 0x167357 if market else 0x327592
 turn=u.dot(pt(s+5)-O)
 if s==0 and not office:arch('S T A R T' if down else 'C O R N E R    /    R U S H',dark)
 if down and not airfield and s==L:arch('F I N I S H',red)
 if s in [0,1] or (down and s in [L-1,L]):
  for n in range(-10,10):
   for k in range(2):box((n+.5)*.5,.029,.5,.5,.01,white if (n+k)%2 else dark,k*.5+.25)
 if s in [L-2,L-5,L-8] and not down or down and s in [-2,-5,-8]:
  for x in [-1.45,1.45]:
   for j in [-1,1]:box(x+j*.92,.026,.06,2.4,.01,white)
   box(x,.026,1.9,.07,.01,white,1.2)
 surf=0x777e7c if garage else 0x8b8a81 if market else (0x435870 if 108<s<238 else 0xa3acb0) if office else 0x404855 if airfield else 0x263249
 if office:surf=[0xafaca4,0x425f74,0x292f3d,0x606874,0xb48359,0x765844,0x97787c,0x42424b][D]
 if garage and 160<s<395:surf=0x696e6c
 if airfield:surf=0xa6afb0 if s<212 else 0x747979 if s<465 else 0x888684
 if market and 210<s<294:surf=0x696e71
 strip(lambda i:edge(i,-1),lambda i:edge(i,1),0,surf,key='floor')
 if (s%7<3 and not office) or airfield or down:strip(-.065,.065,.018,gold if airfield or down else white)
 if garage and abs(pt(s+1).z-z)>.032 and s%2==0:box(0,.013,w*1.7,.086,.009,0x313947)
 if s%37==15 and s>7 and not airfield and not down:
  for lane in [-1,1]:
   x=lane*w*.50
   strip(x-.09,x+.09,.024,white)
   poly([pt(s+1,x-.53,.025),pt(s+1,x+.53,.025),pt(s+2,x,.025)],white)
 if abs(s-branch)<12:
  x=w-.2;box(x,0,.36,1.08,.76,band if s%4<2 else white)
  if s==branch-11:text('>>',x,1.26,.53,dark,-.19);box(x,.8,1.14,.22,.85,gold)
 if s==branch-22:arch('MAIN                     /               SHORT  >>',band)
 for m in data['cross']:
  if s==m-12:arch('S L O W     /     X I N G',red)
  if m-2<=s<m+2:
   for k in range(-5,6):strip(k-.32,k+.32,.023,white)
 for j in [-1,1]:
  def E(d):return lambda i:edge(i,j)+d*j
  x=edge(s,j)
  strip(E(-.31),E(-.2),.021,white if not garage else gold)
  if office:
   departments();continue
  if not garage:strip(E(0),E(.35),.19,gray);strip(E(0),E(0),-.5,band if s%6<3 else white,.19)
  if (not office and s%7==0):
   box(x-j*.58,.022,.38,.85,.016,dark)
   for k in range(7):box(x-j*.58,.042,.38,.04,.015,gray,k*.115-.34)
  if abs(turn)>.28 and j*turn<0 and s%6==0:
   X=x+.42*j;box(X,.2,.09,.12,1.3,dark);box(X,1,1.13,.12,.89,gold)
   for k in range(-4,5):box(X+j*(abs(k)*.085-.19),1.41+k*.081,.34,.05,.095,dark,-.08)
  if garage:
   parking()
   continue
  if market:bazaar()
  else:
   strip(E(.4),E(.4),.56,0x99aab8,.91)
   if s%4==0:
    box(x+j*.42,.04,.19,.24,.91,gray);box(x+j*.42,.91,.23,.25,.14,gold if j>0 else red)
   if airfield:airport()
   else:
    strip(E(.3),E(16),-.08,0x172d32)
    if j>0:
     strip(E(2),E(2),-.1,0x425060,3.9)
     if s%4==0:box(x+1.97,0,.26,.41,4.05,0x293540)
    if s%4==0 and not 985<s<1210:pine(x+j*U(3,9),0,U(6,16))
    if s%18==0:
     # No street lights on this descent.
     if abs(turn)>.27:post(x+j*.86,0,.075,2.72,red)
     if abs(turn)>.27:
      X=x+j*.86
      for k in range(18):
       t=k*pi/9;t2=(k+1)*pi/9
       def ring(t,r):return O+u*(X+cos(t)*r)+Vector((0,0,2.6+sin(t)*r))
       poly([ring(t,.45),ring(t2,.45),ring(t2,.39),ring(t,.39)],0xff6331)
       poly([ring(t,.39),ring(t2,.39),ring(0,0)-v*.12],0xb4cdd4 if k<9 else gray)
    if 985<s<1210:
     strip(E(1),E(1),0,0x596372,3.7)
     for k in range(8):
      def arc(q):return pt(q,edge(q,j)*1.18*cos(k*pi/16),3.7+3.35*sin(k*pi/16))
      a=arc(s);b1=arc(s+1);k+=1;poly([a,b1,arc(s+1),arc(s)],0x495059 if s%8 else 0x333944)
     if s%10==0:box(x,1.13,.19,.23,.32,gold)
    if s<40 and j<0 and s%6==0:car(x-4,gray)
 if garage and s in [39,124,397,533,645,810,921]:
  box(0,2.95,5.22,.123,.633,0x172629)
  for k in [-1,1]:post(k*2,3.58,.019,.74,gray)
  text({39:'P    /    B1    >',124:'B2    /    DOWN',397:'LOADING   /   02',533:'P    /    WEST',645:'EV    /    CHARGE',810:'B1    /    EXIT',921:'MALL   /   B1'}[s],0,3.27,.452,white,-.071)


 if down and not airfield and s in [987,1209]:arch('TUNNEL    /    60',0x236854)


if airfield:airframes()
for key in ['floor','details','letters']:
 m=mat(key,(1,1,1));node=m.node_tree.nodes.new('ShaderNodeVertexColor');node.layer_name='Color'
 m.node_tree.links.new(node.outputs[0],m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
 for (sec,name),(a,f,cols) in P.items():
  if name!=key:continue
  o=mesh(name+str(sec),a,f,m)
  g=o.data;attr=g.color_attributes.new(name='Color',type='BYTE_COLOR',domain='CORNER')
  if name=='floor':
   uv=g.uv_layers.new()
   for k,p in enumerate(g.polygons):
    i=max(sec*54,-16)+k
    for idx,d,j in zip(p.loop_indices,[0,0,1,1],[-1,1,1,-1]):uv.data[idx].uv=(edge(i+d,j),1-i-d)
  arr=[]
  for face,c in zip(f,cols):arr.extend([(c>>16)/255,((c>>8)&255)/255,(c&255)/255,1]*len(face))
  attr.data.foreach_set('color_srgb',arr)