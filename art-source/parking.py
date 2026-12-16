# Linked, metre-scale props: +Y forward, Z up. A single packed vertex-colour mesh per prototype.
from math import atan2
kits={}
def kit(key,builder,x,y=0,angle=0,z=0):
 global sector,O,u,v
 if key not in kits:
  state=(sector,O,u,v)
  sector=-999;O=Vector((0,0,0));u=Vector((1,0,0));v=Vector((0,1,0))
  builder()
  a,faces,colors=P.pop((sector,'details'))
  g=b.data.meshes.new('prop-'+key);g.from_pydata(a,[],faces);g.update()
  attr=g.color_attributes.new(name='Color',type='BYTE_COLOR',domain='CORNER')
  buf=[]
  for face,c in zip(faces,colors):buf.extend([(c>>16)/255,((c>>8)&255)/255,(c&255)/255,1]*len(face))
  attr.data.foreach_set('color_srgb',buf);g.materials.append(propMat)
  kits[key]=g;sector,O,u,v=state
 obj=b.data.objects.new('unit-'+key,kits[key]);b.context.collection.objects.link(obj)
 obj.location=O+u*x+v*y+Vector((0,0,z));obj.rotation_euler.z=atan2(u.y,u.x)+angle
propMat=mat('parking-metal',(.75,.75,.75),.2,.39)
n=propMat.node_tree.nodes.new('ShaderNodeVertexColor');n.layer_name='Color'
propMat.node_tree.links.new(n.outputs[0],propMat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
def connect(A,B,c):
 for i in range(len(A)):poly([A[i-1],A[i],B[i],B[i-1]],c)
def rod(a,b1,r,col,n=10):
 A=Vector(a);B=Vector(b1);w=(B-A).normalized();i=w.orthogonal().normalized()*r;j=w.cross(i)
 ring=[i*cos(t*2*pi/n)+j*sin(t*2*pi/n) for t in range(n)]
 connect([A+p for p in ring],[B+p for p in ring],col)
def profile(a,d,h,bevel):
 return [Vector((j*(a-bevel+bevel*cos(t)),k*(d-bevel+bevel*sin(t)),h)) for j,k in [(1,1),(-1,1),(-1,-1),(1,-1)] for t in ([0,.52,1.047,pi/2] if j==k else [pi/2,1.047,.52,0])]
def pier(C):
 for lo,hi,r,c in [(-.45,.04,.5,0x242831),(.04,.26,.473,0x323638),(.26,.85,.447,0x99978a),(.85,.91,.448,white),(.91,2.62,.45,C),(2.62,2.67,.45,white),(2.67,4.2,.444,0xc1bfb3),(3.82,4.4,.61,0xa4a499)]:
  connect(profile(r,r,lo,.084),profile(r,r,hi,.084),c)
 for i in [-1,1]:
  for j in [-1,1]:
   post(.388*i,.12,.093,1.17,0x222326,.388*j,n=10)
   for k in range(4):post(.388*i,.25+k*.268,.095,.112,0xffb620,.388*j,n=10)
 box(0,2.82,.47,.21,.18,dark)
 box(0,2.88,.41,.25,.069,0x40ff96)
def vehicle(C,kind):
 # Body loft, bumpers, roof and glazing
 h=[1.44,1.73,1.56][kind];tall=kind==1
 def ring(y,r,l,t):
  return [Vector((r*x,y,l+(t-l)*z)) for x,z in [(-.86,0),(.86,0),(.98,.14),(1,.58),(.966,.87),(.88,.98),(.6,1),(-.6,1),(-.88,.98),(-.966,.87),(-1,.58),(-.98,.14)]]
 stations=[(-2.26,.74,.32,.74),(-2.21,.858,.235,.9),(-2.04,.93,.179,.978),(-1.65,.948,.17,.984),(-1.04,.93,.16,.943),(.04,.918,.15,.881),(1.2,.93,.174,.873),(1.73,.936,.188,.814),(2.11,.871,.21,.75),(2.24,.73,.297,.668)]
 rings=[ring(y,r,l,t+(.1 if tall else 0)) for y,r,l,t in stations]
 for A,B in zip(rings,rings[1:]):connect(A,B,C)
 poly(rings[0],C);poly(rings[-1],C)
 glazing=0x26343e;trim=0x181e25
 foot=[(-1.91 if kind else -1.56,.83,.941),(-1.32 if kind else -.9,.692,h-.065),(-.84,.696,h),(.21,.693,h-.022),(.42,.71,h-.093),(1.147,.841,.841)]
 def roof(y,r,z):
  return [Vector((x*r,y,z-(x*x)*.059)) for x in [-1,-.87,-.49,0,.49,.87,1]]
 for k in range(5):
  A=roof(*foot[k]);B=roof(*foot[k+1])
  for i in range(6):poly([A[i],A[i+1],B[i+1],B[i]],glazing if k in [0,4] else C)
 for j in [-1,1]:
  def p(x,y,z):return Vector((x*j,y,z))
  bottom=lambda y:p(.857,y,.8-.035*y)
  top=[p(r,y,z-.058) for y,r,z in foot]
  for k in range(5):
   poly([bottom(foot[k][0]),bottom(foot[k+1][0]),top[k+1],top[k]],glazing)
   rod(top[k],top[k+1],.038,C)
  rod(bottom(foot[0][0]),bottom(1.15),.017,0xb6c5cf)
  for k in [1,2,3]:rod(bottom(foot[k][0]),top[k],.038,trim)
  for y in [-1.05,.06]:
   box(j*.937,.709,.034,.181,.034,0xb6bbbe,y)
  box(j*.929,.25,.027,1.94,.056,trim)
  box(j*.972,.916,.244,.159,.11,C,.75)
  for y in [-1.414,1.424]:
   z=.336
   def wheel(r,d):return [p(d,y+r*cos(k*pi/10),z+r*sin(k*pi/10)) for k in range(20)]
   for r,a,d,c in [(.349,.792,.929,0x131618),(.325,.929,.966,0x191a1b),(.227,.966,.98,0x929aa4)]:connect(wheel(r,a),wheel(r,d),c)
   poly(wheel(.325,.966),0x12171b);poly(wheel(.223,.98),0x30343c);poly(wheel(.088,.99),0x9aa2a9)
   for k in range(7):
    t=k*2*pi/7;rod(p(.984,y,z),p(.984,y+.219*cos(t),z+.219*sin(t)),.019,0xbac3c6,5)
  for k in [-1,1]:
   y=k*2.212
   poly([p(.349,y,.608),p(.767,y,.55),p(.887,k*2.09,.733),p(.454,y,.715)],0xc01827 if k<0 else 0x9eafbc)
   rod(p(.383,y,.693),p(.782,k*2.192,.678),.018,0xfb2335 if k<0 else white)
 box(0,.309,1.285,.046,.231,trim,2.247)
 for k in range(5):box(0,.316+.046*k,1.16,.028,.009,0x65707c,2.28)
 for j in [-1,1]:
  box(0,.379,.479,.033,.142,0xcecec6,j*2.308)
  for k in range(6):box((k-2.5)*.062,.407,.025,.012,.067,0x303744,j*2.329)
 for k in range(3):box(0,.004+k*.003,2.23-k*.16,4.79-k*.17,.002,[0x444848,0x333839,0x202429][k])
def plumbing():
 for x,r,c in [(3.48,.097,0x9f2420),(3.78,.051,0xcd392d),(4.117,.083,0x939997)]:
  rod((x,-1.57,3.54),(x,1.57,3.54),r,c,12)
  for y in [-1.4,1.36]:
   rod((x,y,3.54),(x,y+.075,3.54),r+.021,0x33363a,12)
 box(3.82,3.4,1.21,.06,.047,0x777978)
 for k in [3.27,4.36]:post(k,3.438,.012,.78,0x828888)
 post(3.78,3.21,.021,.32,0xa72d1d,.6);post(3.78,3.181,.054,.041,0xad8751,.6)
def luminaire():
 box(0,3.513,2.36,.215,.091,0x282c30)
 for j in [-1,1]:
  post(j*.91,3.566,.012,.74,gray)
  rod((-1.111,j*.053,3.48),(1.111,j*.053,3.48),.037,0xfffbe9)
  box(j*1.15,3.45,.1,.21,.089,0xb3b8ba)
def parking():
 ramp=134<s<394 or L-164<s<L-21
 loading=394<=s<535
 EV=643<s<808
 col=0x138367 if EV else (0xbf501b if lower else 0x00788d)
 X=x+.85*j
 wall=1.15 if ramp else 8.5
 strip(E(.0),E(wall),-.016,0x555b5c)
 strip(E(wall),E(wall),-.4,0xa9a7a1,4.42)
 strip(E(wall-.06),E(wall-.06),.74,col,1.42)
 strip(E(wall),0,4.23,0x82827e)
 strip(E(0),E(.1),.017,0xeceadb)
 if s%3==0:
  kit('pipes',plumbing,0,0,0 if j>0 else pi)
 if s%9==0:
  kit('light',luminaire,j*2.2)
  box(4.7*j,3.78,9.5,.37,.56,0x989999,1.7)
  if not ramp:
   kit('pier'+str(col),lambda:pier(col),X)
   text('B2' if lower else 'B1',X,2.022,.55,white,-.459)
   text('%02d'%((s//9)%100),X,1.458,.337,white,-.46)
   box(X,2.8,.443,.92,.121,0x43ffa3)
  if s%27==0:
   rod(pt(s,j*3.48,3.54),pt(s,0,3.54),.039,0xb43124)
   for k in [1,3]:post(j*k,3.36,.018,.2,0xad3524);post(j*k,3.33,.055,.03,gold)
 if ramp:
  strip(E(.28),E(.28),0,0x686b6b,.77)
  if s%4==0:box(x+.21*j,.54,.13,.34,.12,gold)
 elif s%3==0:
  if loading:
   if s%12==0:
    box(x+j*4,0,.38,9,3.73,0x434851)
    for k in range(21):box(x+j*3.8,k*.167,.083,8.6,.138,0x82888c)
    for k in [-1,1]:
     post(x+j*3.06,0,.127,1.14,gold,3.72*k)
     post(x+j*3.06,.74,.131,.19,dark,3.72*k)
   if s%9==0:
    for k in range(2):
     box(x+j*1.9,k*.76,1.69,1.32,.73,0x997247,2.2)
     box(x+j*1.9,k*.76+.31,1.704,1.33,.061,0x523d2c,2.2)
  elif s in [12,15]:
   if s==12:
    box(x+2.69*j,0,2.41,3.6,1,col);box(x+2.69*j,1,2.34,3.56,1.38,0x263b45)
    box(x+2.69*j,2.38,2.76,3.93,.241,0xe1e3d9)
    for k in [-1,1]:
     for l in [-1,1]:box(x+j*2.69+k*1.163,.99,.072,.079,1.43,gray,l*1.761)
    text('PAY',x+j*2.69,.68,.53,white,-1.823)
  elif abs(turn)<.54 or turn*j<0:
   box(x+j*3.77,.002,5.82,.084,.008,white)
   box(x+j*5.66,.002,.19,1.712,.121,dark,1.5)
   for k in [-1,1]:box(x+j*5.66,.123,.185,.423,.013,gold,1.5+k*.51)
   if EV:
    box(x+j*6.28,0,.639,.825,1.79,white,1.5)
    box(x+j*5.951,.93,.09,.69,.55,0x253341,1.5)
    box(x+j*5.942,1.56,.105,.62,.085,0x3dffa6,1.5)
   if random.random()<.78:
    kind=random.randrange(3);C=R([0xc5c7c4,0x9ba7b4,0x283449,0x912637,0xe7e6dc,0x424d57])
    kit('auto%d-%d'%(kind,C),lambda:vehicle(C,kind),x+3.64*j,1.5,j*pi/2*R([1,1,-1]))
