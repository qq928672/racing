from pathlib import Path
import sys,random
exec(Path('art-source/build.py').read_text(encoding='utf8').split('\nfresh()')[0])
for meta in json.loads(Path('src/game/tracks/catalog.json').read_text()):
 id=meta['id']
 if sys.argv[-1]=="districts" and id=="garage":continue
 if sys.argv[-1] not in [id,"districts",'gray','all']:continue
 path='tracks/'+id+'/'
 data=json.loads((root/'public/assets'/path/'route.json').read_text())
 rows=data['rows'];L=data['L'];down=id in ['summit','airport'];branch=data['branch']
 def row(i):
  if not down:return rows[i%L]
  if 0<=i<=L:return rows[i]
  k=0 if i<0 else L;d=1 if i<0 else -1
  return [a+(b-a)*d*(i-k) for a,b in zip(rows[k],rows[k+d])]
 def center(i):
  x,z,y,*_=row(i);return Vector((x,-y,z))
 def pt(i,x=0,h=0,y=0):
  a=center(i);t=center(i+1)-center(i-1);t.z=0;t.normalize()
  return a+Vector((t.y,-t.x,0))*x+Vector((0,0,h))+t*y
 def edge(i,j):
  w,e=row(i)[3:];return j*w+(e if j>0 else 0)
 def ribbon(p,q):
  v=[];f=[]
  for i in range(-16 if down else 0,L+(18 if down else 0)):
   for a,b1 in [(p(i),q(i))]:
    k=len(v);v.extend([a,b1,q(i+1),p(i+1)]);f.append((k,k+1,k+2,k+3))
  return v,f
 fresh()
 v,f=ribbon(lambda i:pt(i,edge(i,-1)),lambda i:pt(i,edge(i,1)))
 mesh('ground',v,f,None)
 v=[];f=[]
 for j in [-1,1,0]:
  for i in (range(branch-12,branch+12) if j==0 and branch>0 else range(0) if not j else range(-12 if down else 0,L)):
   def wall(k,h):return pt(k,edge(k,j) if j else row(k)[3]-.2,h)
   k=len(v);v.extend([wall(i,0),wall(i+1,0),wall(i+1,1),wall(i,1)]);f.append((k,k+1,k+2,k+3))
 mesh('rails',v,f,None);glb(path+'collision.glb')
 if sys.argv[-1]=='gray':continue
 fresh();random.seed(109)
 exec(Path('art-source/scenery.py').read_text(encoding='utf8'))
 glb(path+'visual.glb');save('tracks',id)