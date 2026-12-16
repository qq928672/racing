# Fairground twin-seat electric dodgem, dimensions in metres.
paint=mat('paint-candy',(.76,.009,.072),.42,.21)
cream=mat('ivory',(.98,.81,.52),.22,.26)
cyan=mat('chasing-lights',(.014,.64,.92))
ruby=mat('rear-lens',(.95,.008,.003))
for m,col in [(cyan,(.02,.82,1)),(ruby,(1,.025,.002)),(gold,(1,.56,.012))]:
 n=m.node_tree.nodes.get('Principled BSDF');n.inputs['Emission Color'].default_value=(*col,1);n.inputs['Emission Strength'].default_value=2
def shell(levels,material):
 n=56;verts=[];faces=[]
 for k,(z,a,b1) in enumerate(levels):
  for l in range(n):
   A=l*pi*2/n
   verts.append((a*math.copysign(abs(cos(A))**.76,cos(A)),b1*math.copysign(abs(sin(A))**.76,sin(A)),z))
   if k:
    q=(k-1)*n+l;j=(k-1)*n+(l+1)%n;faces.append((q,j,j+n,q+n))
 o=mesh('coachwork',verts,faces,material)
 for f in o.data.polygons:f.use_smooth=True
shell([(.08,.65,.93),(.105,.817,1.08),(.17,.877,1.117),(.26,.89,1.13),(.33,.87,1.114),(.39,.79,1.04),(.4,.68,.95)],black)
for z0 in [.178,.289]:shell([(z0,.888,1.131),(z0+.018,.894,1.135),(z0+.026,.887,1.127)],skin)
shell([(.365,.69,.97),(.415,.747,1.01),(.56,.75,1.01),(.67,.716,.978),(.718,.645,.915),(.728,.569,.822),(.48,.508,.72)],paint)
shell([(.42,.752,1.018),(.45,.756,1.02),(.484,.755,1.017)],cream)
shell([(.49,.756,1.018),(.507,.756,1.019)],cyan)
shell([(.699,.68,.951),(.72,.66,.933),(.731,.619,.89)],silver)
cube('floor',(0,0,.391),(1.13,1.67,.14),black,.06)
cube('bonnet',(0,.635,.662),(1.04,.539,.223),paint,.106)
for j in [-1,1]:
 x=j*.286
 cube('seat',(x,-.226,.557),(.545,.565,.197),black,.084)
 cube('padded backrest',(x,-.501,.85),(.561,.196,.641),black,.092,-.13)
 for k in range(5):cube('piping',(x-.191+k*.095,-.407,.899),(.088,.055,.433),skin,.026,-.13)
 for y0 in [-1,1]:
  sphere((j*.413,.863*y0,.607),(.162,.068,.099),silver)
  sphere((j*.413,.884*y0,.607),(.139,.064,.076),ruby if y0<0 else gold)
 for k in range(7):sphere((j*.745,-.465+k*.144,.577),(.022,.032,.032),gold if k%2 else cyan)
 for k in range(3):cube('grille',(0,.999,.55+k*.044),(.39,.046,.028),skin,.012)
tube((-.239,.52,.582),(-.239,.257,.945),.034,silver)
b.ops.mesh.primitive_torus_add(major_radius=.192,minor_radius=.024,major_segments=40,minor_segments=10,location=(-.239,.257,.945),rotation=(.65,0,0))
b.context.object.data.materials.append(black)
for k in range(3):
 a=2*pi*k/3
 tube((-.239,.257,.945),(-.239+.192*cos(a),.257+.153*sin(a),.945+.116*sin(a)),.014,silver)
sphere((-.239,.257,.945),(.069,.061,.064),gold)
tube((.49,-.64,.64),(.49,-.81,2.34),.021,silver)
for k in range(7):sphere((.49,-.642-.006*k,.709+.049*k),(.059,.058,.036),black)
sphere((.49,-.81,2.32),(.069,.069,.074),cyan)
tube((.49,-.81,2.34),(.49,-.95,2.46),.02,silver)
tube((.49,-1.102,2.46),(.49,-.825,2.46),.032,black)
