# genera i dati statici: terre (OSM via geo-maps), confini, paesi, regioni, città
import json,gzip,struct,math,numpy as np,shapely
from shapely.geometry import shape,box,Polygon,MultiPolygon
from shapely.strtree import STRtree
O='../dati/'
mx=lambda lo:(lo+180)/360
def my(la):
  la=np.clip(la,-85.0511,85.0511);return (1-np.arcsinh(np.tan(np.radians(la)))/math.pi)/2
def polys(g):
  if g.is_empty:return []
  if g.geom_type=='Polygon':return [g]
  return [p for p in getattr(g,'geoms',[]) if p.geom_type=='Polygon']
def merc(g):return shapely.transform(g,lambda a:np.stack([mx(a[:,0]),my(a[:,1])],1))
def rings(ps):
  for p in ps:
    yield np.array(p.exterior.coords)
    for h in p.interiors:yield np.array(h.coords)
def enc(ps,x0,y0,s):
  # anelli: n uint16, poi delta int16 su griglia 0..16384 per cella
  o=b'';n=0
  for r in rings(ps):
    q=np.round((r-[x0,y0])/s*16384).astype(int);k=np.r_[True,np.any(np.diff(q,axis=0)!=0,axis=1)];q=q[k]
    if len(q)<4:continue
    for c in range(0,1):
      if len(q)>65000:raise SystemExit('anello lungo')
    o+=struct.pack('<H',len(q))+q[:1].astype('<i4').tobytes()+np.diff(q,axis=0).astype('<i2').tobytes();n+=1
  return struct.pack('<I',n)+o
def load(p):
  d=json.load(open(p));gs=d['geometries'] if 'geometries' in d else [f['geometry'] for f in d.get('features',[d])]
  P=[]
  for g in gs:
    for q in polys(shape(g)):P.append(q)
  return P
lo=[merc(Polygon(p.exterior)) for p in load('node_modules/@geo-maps/earth-lands-5km/map.geo.json')]
lo=[q for p in lo for q in polys(p)]
b=enc(lo,0,0,1.0);open(O+'terre-mondo.bin','wb').write(gzip.compress(b,9));print('mondo',len(b),len(lo))
import time;t0=time.time();hi=[]
area=lambda r:abs(np.dot(r[:-1,0],r[1:,1])-np.dot(r[1:,0],r[:-1,1]))/2
g=json.load(open('node_modules/@geo-maps/earth-lands-500m/map.geo.json'))['geometries'][0]['coordinates']
for p in g:
  R=[]
  for k,r in enumerate(p):
    if k and len(r)<200:continue
    r=np.array(r)[:,:2];r=np.stack([mx(r[:,0]),my(r[:,1])],1);A=area(r)
    if A<(2e-9 if k==0 else 4e-6):
      if k==0:break
      continue
    R.append(r)
  if not R:continue
  q=Polygon(R[0],R[1:]).simplify(2.5e-6,preserve_topology=False);hi+=polys(q)
print('hi',len(hi),time.time()-t0,flush=True)
Z=5;S=1/32;tot=0;blobs={}
def rec(ps,x,y,n):
  if not ps:return
  if n==1:blobs[(x,y)]=enc(ps,x*S,y*S,S);return
  h=n//2
  for i in(0,1):
    for j in(0,1):
      X,Y=x+i*h,y+j*h;m=S*.02;bb=(X*S-m,Y*S-m,(X+h)*S+m,(Y+h)*S+m);o=[]
      for p in ps:
        q=p.bounds
        if q[2]<bb[0] or q[0]>bb[2] or q[3]<bb[1] or q[1]>bb[3]:continue
        if q[0]>=bb[0] and q[2]<=bb[2] and q[1]>=bb[1] and q[3]<=bb[3]:o.append(p);continue
        o+=polys(shapely.clip_by_rect(p,*bb))
      rec(o,X,Y,h)
rec(hi,0,0,32)
# raggruppa 4x4 celle in un file
for by in range(8):
  for bx in range(8):
    B=[(x,y,blobs[(x,y)]) for x in range(bx*4,bx*4+4) for y in range(by*4,by*4+4) if (x,y) in blobs]
    if not B:continue
    h=struct.pack('<I',len(B));body=b''
    for x,y,d in B:h+=struct.pack('<BBI',x,y,len(d));body+=d
    z=gzip.compress(h+body,9);tot+=len(z);open(O+f'terre-{bx}-{by}.bin','wb').write(z)
print('celle',len(blobs),'kB',tot//1000)
