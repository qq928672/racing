# Stage-specific scenery, using the road frame and common mesh batches.
zones=json.loads(Path('src/game/tracks/zones.json').read_text(encoding='utf8')).get(id,[])
def zone(i):
 return max([k for k,q in enumerate(zones) if q[0]<=i]+[0])
def local(a,b1,c):return O+u*a+v*b1+Vector((0,0,c))
def disk(a,b1,c,r,col,n=9):
 poly([local(a+r*cos(k*pi*2/n),b1+r*sin(k*pi*2/n),c) for k in range(n)],col)
def counter(X):
 box(X,.05,1.38,4.31,.82,0x845833)
 box(X,.86,1.56,4.4,.1,0xecd2aa)
def bazaar():
 strip(E(.29),E(11),.14,0x967e6a)
 if s%5:return
 X=x+j*1.88
 C=R([[0x387452,0xba342c,0xdc8329],[0xac2924,0x8f3625],[0x20649e,0x0c7c85],[0x517983],[0xaf4963,0x58496f],[0x765237,0xbb6721]][D])
 height=U(6,15)
 box(x+8*j,0,5.4,5.13,height,R([0x8c9898,0xba9b7d,0xdac69c,0x987c73]))
 for h in [4.6,7.5,10.4]:
  if h+1.6<height:
   box(x+j*5.28,h,.18,3.85,1.62,0x2b495b)
   box(x+j*4.93,h-.15,.92,4.35,.13,0xbebbb2)
   box(x+j*4.51,h+.55,.044,4.35,.043,dark)
   for a in [-1.7,0,1.7]:box(x+j*4.5,h,.05,.7e-1,.58,dark,a)
 if any(abs(m-s)<3 for m in data['cross']):return
 if D==3:
  for k in range(3):box(X,k*.55+.12,1.41,1.66,.52,band if k%2 else gold)
  box(X,.33,1.26,1.2,.12,gray,1.74);box(X,.4,.07,1,.83,dark,2)
  for k in [-1,1]:post(X+k*.48,.14,.144,.2,dark,1.74)
  return
 for k in [-1,1]:post(X-j*1.31,.12,.041,3.01,dark,k*2.35,n=5)
 # Folded fabric pitched inwards with a scalloped valance.
 a=x+j*4.87;b0=x+j*(.46 if D!=1 else -1.17)
 for k in range(8):
  y=k*.625-2.5;col=C if k%2 or D in [1,2] else 0xffeac4
  poly([local(a,y,3.93),local(a,y+.625,3.93),local(b0,y+.625,3.05),local(b0,y,3.05)],col)
  poly([local(b0,y,3.05),local(b0,y+.625,3.05),local(b0,y+.625,2.78),local(b0,y+.31,2.68),local(b0,y,2.78)],col)
 if D==4:
  for a in [-1,0,1]:
   post(X,.13,.36,.67,0xae6537,a*1.45,.52)
   for l in range(5):
    dx=U(-.48,.48);dy=a*1.45+U(-.44,.44);h=U(1.22,1.95)
    post(X+dx,.72,.133,h-.84,0x427546,dy,.21,4)
    post(X+dx,h-.14,.182,.22,R([0xe78fa1,0xeac35a,0xffefdc,0xdd5177]),dy,.11,5)
  return
 counter(X)
 for k in [-1,0,1]:
  Y=k*1.396
  if D==1:
   post(X,.94,.51,.32,0xa68656,Y,.52)
   post(X,1.28,.55,.054,0xd1aa6f,Y)
   post(X,1.34,.075,.09,dark,Y)
  elif D==2:
   box(X,.94,1.36,1.29,.192,0xdbedea,Y)
   for q in [-1,0,1]:
    t=Y+q*.354
    poly([local(X+dx,t+dy,h) for dx,dy,h in [(-.58,0,1.14),(-.21,-.144,1.17),(.24,-.12,1.17),(.58,0,1.15),(.31,.1,1.18),(-.37,.133,1.17)]],0x487a91)
    poly([local(X+dx,t+dy,1.17) for dx,dy in [(.31,0),(.62,.13),(.61,-.13)]],0x39627a)
    disk(X-.31,t,1.201,.033,dark,5)
  elif D==5:
   box(X,.94,1.32,1.24,.22,0x583b29,Y)
   for q in range(4):post(X+U(-.35,.35),1.13,.15,.25,R([0xe9c38c,0xbf743d,0xf6d57c]),Y+U(-.4,.4),.127,6)
  else:
   col=R([0xf38719,0xa82528,0x5d902a,0xe5b72a])
   box(X,.95,1.33,1.32,.22,0x326834,Y)
   for a in [-1,0,1]:
    for q in [-1,0,1]:post(X+a*.391,1.14,.18,.23,col,Y+q*.39,.115,5)
 box(X-j*.73,1.23,.42,.57,.2,gray,1.71);box(X-j*.73,1.44,.49,.63,.04,white,1.71)
 if s%10==0:
  for k in [-1,1]:post(X-j*.74,2.1,.18,.36,red,k*1.4,.16)
def departments():
 roof=[7,5.6,4.55,5.5,6.25,4.9,6.4,7.2][D]
 wall=[0xaaa599,0x667e88,0x171e2c,0x718b9c,0xa17959,0x80593f,0xd7b5a4,0x30333b][D]
 X=x+2.35*j
 strip(E(0),E(9.1),-.02,0x4b5968 if D==2 else 0xb5ada2)
 strip(E(8.91),E(8.91),-.3,wall,roof+.3)
 strip(E(9),0,roof,wall)
 strip(E(.09),E(.09),.03,accent,.29)
 if s%6==0:
  box(x+j*3.6,roof-.27,8,.18,.34,0x495056)
  box(j*2.01,roof-.21,3.4,.26,.16,light if D!=2 else 0x4ce5ec)
  box(j*2.01,roof-.1,3.5,.37,.08,dark)
  if D in [0,3,4,6]:
   box(x+8.8*j,.36,.18,5.47,roof-1,0x9cbacd);box(x+8.6*j,2.45,.24,5.6,.09,dark)
 if s==zones[D][0]:
  box(x+j*4.41,-.3,9.04,.39,8,accent)
  box(x,0,.37,.64,4.4,dark)
  box(j*w*.5,4.1,w,.41,3.48,accent)
 if s%4:return
 if D==0:
  if j==1:
   post(X,0,.71,.86,dark);post(X,.85,.93,2,0x376951,0,.25)
   for k in range(6):box(X+2.89,.04,.12,.12,6.91,0xaa7651,k*.62-1.62)
  else:
   box(X,0,1.42,3.93,1.05,white);box(X,1.03,1.6,4,.083,0xc28a55);box(X,1.16,.11,1.14,.64,dark)
  if s in [12,16]:box(x+j*.65,0,.39,1,.86,gray);box(x+j*.65,.86,.41,1,.056,teal)
 elif D in [1,6]:
  for l in [0,3.3]:
   A=X+j*l
   box(A,.73,1.83,3.55,.09,0xe4d6ba)
   box(A,.02,.1,3.52,1.39,accent)
   for k in [-1,1]:
    box(A-j*.37,.9,.105,1.26,.73,dark,k*.88);box(A-j*.43,.94,.03,1.17,.63,0x65c7d4 if D==1 else R([gold,red,0xc067b5]),k*.88)
    box(A-j*.63,.819,.31,.65,.031,gray,k*.88)
    box(A-j*1.22,.48,.61,.6,.13,dark,k*.87);box(A-j*1.46,.48,.1,.6,.74,accent,k*.87)
    post(A-j*1.22,0,.067,.5,dark,k*.87,n=5)
  if D==6:
   for i in range(3):post(X+U(-.72,.72),3.65,.46,.94,R([gold,teal,red,accent]),i-1,.22)
 elif D==2:
  for k in [-1,1]:
   A=X-j*.78
   box(A,.08,1.39,1.91,3.21,0x111725,k)
   for q in range(11):
    box(A-.714*j,.24+q*.259,.07,1.77,.18,0x324350,k)
    box(A-.76*j,.3+q*.259,.052,U(.13,.85),.037,R([teal,gold,0x38bcff]),k+.28)
   box(A-.768*j,.08,.041,.055,3.18,0x50cfff,k-.91)
  box(X+j*3,0,1,4,4,0x252635)
 elif D==3:
  box(x+j*.65,0,.11,.13,5,dark);box(x+j*.68,1.4,.12,4,.135,0x92c9d1)
  post(X+j*1.6,.04,.18,.78,dark);post(X+j*1.6,.79,1.59,.1,0xb28361,n=18)
  for k in range(6):
   y=sin(k*pi/3)*1.87;A=X+j*1.6+cos(k*pi/3)*1.87
   box(A,.48,.55,.58,.12,dark,y);box(A+.22,.55,.11,.58,.62,accent,y);post(A,0,.065,.51,gray,y)
 elif D==4:
  counter(X);box(X,1,.64,.66,.81,dark);box(X-.34*j,1.27,.07,.59,.28,gray)
  for k in [-1,1]:post(X,1,.12,.21,white,k);post(X,3.63,.44,.45,gold,k,.14);post(X,4,.025,2.32,dark,k)
 elif D==5:
  box(X,0,1.09,3.85,3.76,0x362820)
  for k in range(7):
   box(X,.48*k,1.21,3.86,.086,0xba926e)
   for t in range(9):box(X-j*.52,.48*k+.09,.18,.36,U(.25,.39),R([0x55494e,0xb9704e,0x4e7272,0xe4ceaf]),t*.416-1.66)
 elif D==7:
  box(X+j*4,.07,.22,3.98,5,R([0xe39143,0xdf6881,0x27b9a6]))
  post(X,.03,.052,2,gray)
  box(X,1.86,1.1,.25,1.1,dark);box(X,1.92,.97,.27,.97,light)
  for k in [-1,1]:post(X+j*2.22,0,.51,.81,white,k)

def airport():
 X=x+j*3.44
 if s<465:
  h=10.4 if s<214 else 6.55
  strip(E(.24),E(14),-.04,0x85969a)
  strip(E(14),E(14),-.4,0x658197,h+.4)
  strip(E(14),0,h,0xcad3d4 if s<215 else 0x485864)
  if s%9==0:
   post(X+j*3,-.86,.58,h+2,white,n=14)
   box(j*4,h-.42,9.7,.28,.48,gray)
   box(j*3,h-.55,4.2,.19,.15,light)
   box(x+j*13.77,0,.57,.34,h,dark)
  if s<214:
   for k in [2,5,8]:strip(E(13.79),E(13.79),k,dark,k+.11)
   if s%5==0:
    if j<0:
     box(X,0,3.31,4.46,1.28,0x145276)
     box(X,1.28,3.54,4.56,.094,white)
     box(X,1.55,.146,1.27,.74,dark)
     box(X,2.95,2.96,.2,1.08,0x133764)
     text('CHECK IN   '+str(s//5+1),X,3.51,.33,white,-.12)
     for k in [-1,1]:post(X+k,4,.019,6.4,dark)
    else:
     for k in range(4):
      box(X,.48,.88,.89,.13,0x264860,k-1.5);box(X+.44,.48,.17,.89,.87,0x264860,k-1.5)
      post(X,0,.068,.49,gray,k-1.5)
     box(X-j*.94,.02,.45,.78,.88,R([gold,teal,red]),.52)
     box(X-j*.94,.9,.054,.25,.39,dark,.52)
  else:
   strip(E(1),E(3.3),1,0x1b252c)
   for k in [1,3.3]:strip(E(k),E(k),.55,gray,1.1)
   if s%2==0:
    box(x+j*2.14,1,1.21,.72,.56,R([0xd67839,0xa63829,0x288576,0x28455a]))
    box(x+j*2.14,1.26,1.25,.77,.082,dark)
    post(x+j*1.21,-.3,.069,1.2,dark)
 elif s<L-101:
  if s%8==0:
   box(x+j*1.55,-.104,1.09,.77,.223,0x23262c)
   box(x+j*1.55,.125,.81,.57,.088,0x5786ef)
  if s%11==0:
   box(x+j*.72,0,.27,.27,.13,0x4c4d51);post(x+j*.72,.1,.098,.2,0x2786ff)
  if s%63==0 and s<1350:
   post(X,0,.31,.94,red,0,.048);post(X,.36,.233,.17,white,0,.173)
   for k in range(3):
    box(X+j*2,.4,2.24,2.75,.31,gray,k*3.2)
    box(X+j*2,.71,2.23,2.71,1.26,0xb1b8b7,k*3.2)
    box(X+j*2,1.4,2.26,2.74,.12,0x284c6a,k*3.2)
    for d in [-1,1]:post(X+j*2+d*.8,0,.26,.51,dark,k*3.2)
 else:
  strip(E(.25),E(.25),-.6,0x465767,1.08)
  strip(E(.21),E(.31),1.09,0xffbb30)
  if s%6==0 and s<L-6:post(X-j*3,-8,.144,9,white)
 if j==1:
  if s in [38,173,300,456,872,1268,L-100,L-22]:
   arch({38:'DEPARTURES     /     A',173:'BAGGAGE   >>',300:'SORTING   /   02',456:'APRON',872:'A08    /    GATE',1268:'FINAL CALL   /   A08',L-100:'GATE    A08',L-22:'BOARDING'}[s],0x17395a)
  if s==L:
   box(0,.024,6,.97,.013,gold)
def airframes():
 global sector,O,u,v
 def basis(px,py,h,angle=0):
  global O,u,v
  O=Vector((px,py,h));u=Vector((cos(angle),sin(angle),0));v=Vector((-sin(angle),cos(angle),0))
 sector=120
 basis(90,500,-.31)
 box(0,-.42,1750,1430,.52,0x727b80)
 for r in [-39,261]:
  box(r,.121,37,1192,.038,0x424c54)
  for j1 in [-1,1]:box(r+j1*17.41,.155,.28,1192,.025,white)
  for k in range(47):box(r,.16,.4,13,.018,white,k*24-500)
 for k in range(52):box(0,.124,1750,.086,.013,0x51565c,k*22-550)
 for i in range(2):
  basis(-81+i*407,390+90*i,0)
  post(0,0,4.6,46,0xb9c0bd,0,3.1,16)
  post(0,46,4.1,4.7,white,0,10,16);post(0,50.7,10.01,5,glass,0,11,16)
  post(0,55.7,11.7,1,white,n=16);post(0,56,1,11,red)
 for k in range(9):
  basis(324,260+k*55,0);box(0,0,65,51,16,0xb9c1bf)
  box(-32.6,1,.6,43,13,0x425567)
 for index,(px,py,ang) in enumerate([(86,316,0),(175,434,pi),(275,313,pi/2),(-57,435,pi/2),(29,542,pi),(250,651,pi/2),(100,756,0)]):
  sector=130+index
  basis(px,py,5.4,ang)
  col=[0x19598a,0xd64e27,0x22746e][index%3]
  def fus(a,r,h=0):
   return [local(a,r*cos(k*pi/16),h+r*sin(k*pi/16)+.94) for k in range(32)]
  stations=[(-17,.25,-.46),(-16,1.73,-.44),(-14,3.23,-.17),(-11,4.16,0),(-6,4.48,0),(-3.5,4.48,0),(3.5,4.48,0),(32,4.48,0),(42,3.97,.41),(51,2,1.6),(58,.35,2.51)]
  for i in range(len(stations)-1):
   A=fus(*stations[i]);B=fus(*stations[i+1])
   for k in range(32):
    if index==6 and i==5 and 11<=k<=18:continue
    q=(k+1)%32
    C=col if i>=9 or k in [17,31] else 0x999fa4 if 19<=k<=29 else 0xe3e8eb
    if i in [1,2] and (12<=k<=14 or 1<=k<=3):C=0x1a3446
    poly([A[k],A[q],B[q],B[k]],C)
  if index==6:
   box(0,-.26,6.98,10.5,.26,0x42556a)
   box(0,.04,6.98,.22,4.1,0xe8e9e5,3.16)
   box(0,1.55,5.61,.26,1.1,col,2.96)
   text('WELCOME   ABOARD',0,2.09,.417,white,2.8)
   for j1 in [-1,1]:
    box(j1*3.42,0,.15,7.62,4.3,white)
    box(j1*3.33,0,.048,8,.087,gold)
    for k in range(4):box(j1*2.88,0,.78,.65,1.27,0x175283,k*1.57-2)
  for j1 in [-1,1]:
   for k in range(28):
    xx=k*1.47-8.7
    if abs(xx)>3.6:box(xx,1.31,.56,.144,.78,0x183444,j1*4.445)
   for k in [0,.43]:
    poly([local(a,j1*b1,h+k) for a,b1,h in [(6,2,-.58),(29,37,2.52),(32,37,2.52),(24,2,-.58)]],0xc5cbd2)
   poly([local(a,j1*b1,h) for a,b1,h in [(43,2,2),(53,16,3.54),(57,16,3.54),(52,2,2)]],col)
   for k in [-1,1]:
    post(18+k,-5.52,.32,4.29,dark,j1*3)
   box(14,-1.48,4,1.1,2.1,gray,j1*13)
   for a,r,C in [(10,2.1,0x273841),(10.13,2.23,col),(15,2,gray)]:
    ring=fus(a,r,-3.15)
    for p in ring:p.y+=j1*13*cos(ang);p.x-=j1*13*sin(ang)
    if a==10:poly(ring,C)
    else:
     for k in range(32):poly([prev[k-1],prev[k],ring[k],ring[k-1]],C)
    prev=ring
  poly([local(a,0,h) for a,h in [(34,4),(48,18),(53,18),(51,3)]],col)
  post(-9,-5.53,.23,3,dark)
  for wheelX in [-9,17,19]:
   for j1 in [-1,1]:post(wheelX,-5.65,.51,.96,0x20212a,j1*(.34 if wheelX==-9 else 3))
  if index!=6:box(14,-5.68,58,8,.115,0x444955)
  else:
   for i in [-1,1]:
    box(i*2.23,3.84,.13,7.5,.18,light)
   for i in range(4):
    for j1 in [-1,1]:box(j1*2.91,1.29,.73,.21,.27,0x9da3ba,i*1.57-2)
   text('CORNER   AIR',15,2.41,1.33,0x174277,-4.68)
