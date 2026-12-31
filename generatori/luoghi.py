import json,gzip,math,collections
from shapely.geometry import shape
O='../dati/'
def w(n,o):
  b=gzip.compress(json.dumps(o,ensure_ascii=False,separators=(',',':')).encode(),9);open(O+n,'wb').write(b);print(n,len(b)//1000,'kB')
C=json.load(open('cit.json'))
print(collections.Counter(c[5] for c in C).most_common(8))
P=[(f['properties'].get('NAME_IT'),f['properties']['LATITUDE'],f['properties']['LONGITUDE'],f['properties']['POP_MAX'],f['properties']['ISO_A2'],f['properties'].get('NAME_EN')) for f in json.load(open('pp.json'))['features']]
g=collections.defaultdict(list)
for p in P:
  if p[0]:g[(round(p[1]),round(p[2]))].append(p)
S=[];rn=0
for n,la,lo,pop,cc,fc in C:
  en=n
  if fc=='PPLX' or (cc!='IT' and pop<3500):continue
  if pop>40000 or cc=='IT':
    best=None
    for i in(-1,0,1):
      for j in(-1,0,1):
        for p in g.get((round(la)+i,round(lo)+j),[]):
          d=math.hypot((p[1]-la)*111,(p[2]-lo)*111*math.cos(math.radians(la)))
          if d<9 and p[4]==cc and pop>.08*p[3] and (best is None or d<best[0]):best=(d,p[0],p[5])
    if best and best[1]!=n:rn+=1;n=best[1];en=best[2] or en
  S.append((pop,n,la,lo,en))
S.sort(reverse=True)
seen=set();out=[]
EN={}
for pop,n,la,lo,en in S:
  k=(n,round(la*5),round(lo*5))
  if k in seen:continue
  if en!=n:EN[len(out)]=en
  seen.add(k);out.append([n,round(la*1000),round(lo*1000),max(1,round(pop/100))])
print(len(out),'rinominate',rn,[x[0] for x in out if 'ilan' in x[0] or x[0] in('Torino','Parigi','Napoli','Tolosa','Monaco di Baviera','Turin','Rome','Roma','Lyon','Lione')][:14])
w('citta.bin',[ [x[0] for x in out],[x[1] for x in out],[x[2] for x in out],[x[3] for x in out]])
w('citta-en.bin',EN)
def pol(g,t):
  g=g.simplify(t);r=[]
  for p in (g.geoms if g.geom_type=='MultiPolygon' else [g]):
    r.append([round(v*1000) for q in p.exterior.coords for v in q[:2]])
  return r
w('paesi.bin',[[f['properties'].get('NAME_IT') or f['properties']['NAME'],f['properties']['ISO_A2_EH'],pol(shape(f['geometry']),.02),f['properties'].get('NAME_EN') or f['properties']['NAME']] for f in json.load(open('c50.json'))['features']])
R=json.load(open('reg.json'))['features'];print(R[0]['properties'])
w('regioni.bin',[[f['properties']['reg_name'],'IT',pol(shape(f['geometry']),.006)] for f in R])
L=[]
for f in json.load(open('b10.json'))['features']:
  G=shape(f['geometry']).simplify(.01)
  for l in (G.geoms if G.geom_type=='MultiLineString' else [G]):L.append([round(v*1000) for q in l.coords for v in q[:2]])
w('confini.bin',L)
