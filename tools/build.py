# Създава фигурата: ASSETS=папка с изходните данни (zip "Изходни данни за фигурата") python3 tools/build.py   Записва в assets/. Нужни са numpy, scipy, pillow.
import json,gzip,numpy as np,sys,os
from PIL import Image,ImageFilter
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); A=os.environ['ASSETS'].rstrip('/')+'/'; OUT=os.environ.get('OUT',ROOT+'/assets').rstrip('/')+'/'
T={'f':'<f4','I':'<u4','h':'<i2','H':'<u2'}
def load(j,b,info=None):
    info=info or json.load(open(A+j)); L=info['layout']; raw=bytearray(gzip.open(A+b).read()); o={}
    for k,v in L.items():
        off,n,t=v[:3]; fl=v[3] if len(v)>3 else None
        if fl:
            u=np.frombuffer(raw,np.uint8,n*2,off); a=(u[:n].astype(np.uint16)|(u[n:].astype(np.uint16)<<8)).astype(T['H'])
            if t=='h': a=a.view('<i2')
            if fl=='xyz': a=a.reshape(3,-1).T.reshape(-1)
            o[k]=a
        else: o[k]=np.frombuffer(raw,T[t],n,off).copy()
    return info,o
bi,b=load('base.json','base.bin.gz'); mi,m=load('macros.json','macros.bin.gz')
_,m2=load(None,'macros-more.bin.gz',mi['more']); m.update(m2)
fi,mod=load('modifiers.json','modifiers.bin.gz'); fa,face=load('faces.json','faces.bin.gz')
rig,sk=load('rig.json','skin.bin.gz')
N=bi['vertexCount']; P=b['positions'].reshape(-1,3).astype(float)
BODY=dict(gender=1,age=.70,muscle=.72,weight=.50); FACE=json.loads(sys.argv[1]) if len(sys.argv)>1 else {}
def comp(name,v):
    r=[]
    for p in mi['macro']['macrotargets'][name]['parts']:
        if p['lowest']<v<p['highest']:
            t=(v-p['lowest'])/(p['highest']-p['lowest'])
            if p.get('low'): r.append((p['low'],1-t))
            if p.get('high'): r.append((p['high'],t))
    return r
c={k:comp(k,v) for k,v in BODY.items()}; st=[]
for a,w in c['age']: st+=[(f'caucasian-{g}-{a}',w*gw) for g,gw in c['gender']]
for g,gw in c['gender']:
  for a,aw in c['age']:
    for mu,mw in c['muscle']:
      for we,ww in c['weight']: st.append((f'universal-{g}-{a}-{mu}-{we}',gw*aw*mw*ww))
def add(P,src,n,w):
    i=np.cumsum(src[n+':g'].astype(int))-1; P[i]+=src[n+':d'].reshape(-1,3)*w
for n,w in st:
    if w>.01 and n+':g' in m: add(P,m,n,w*mi['quant']); print(n,round(w,2))
for md in fi['modifiers']:
    v=FACE.get(md['id'],0)
    for t in (md.get('decr') if v<0 else md.get('incr')) or []:
        if abs(v)>.001: add(P,mod,t,abs(v)*mi['quant'])
J=sk['joints'].reshape(-1,4).astype(int); W=sk['weights'].reshape(-1,4)
U=bi['unitsPerMeter']; src=b['source'].astype(int); low=P[src][:,1].min()
def met(p): q=p.copy(); q[:,1]-=low; return q/U
def pt(e): return P[rig['cubes'][e['cube']] if 'cube' in e else e['mean']].mean(0)
bones=[dict(name=x['name'],parent=x['parent'],head=met(pt(x['head'])[None])[0],tail=met(pt(x['tail'])[None])[0]) for x in rig['bones']]
idx={x['name']:i for i,x in enumerate(bones)}
blink=np.zeros((N,3)); 
for sh,w in (fa['expressions'].get('blink') or []): add(blink,face,sh,w*fa['quant']/U)
print('expr',{k:v for k,v in list(fa['expressions'].items())[:4]})
def item(id):
    inf,o=load(f'items/{id}.json',f'items/{id}.bin.gz'); r=o['refs'].reshape(-1,3).astype(int); w=o['weights'].reshape(-1,3); off=o['offsets'].reshape(-1,3); sc=inf['scale']
    s=np.array([abs(P[sc[a][0],k]-P[sc[a][1],k])/sc[a][2] if a in sc and sc[a] else 1 for k,a in enumerate('xyz')])
    pos=(P[r]*w[...,None]).sum(1)+off*s
    D=np.zeros((len(r),len(bones)))
    for q in range(3):
        for k in range(4): np.add.at(D,(np.arange(len(r)),J[r[:,q],k]),np.maximum(W[r[:,q],k]*w[:,q],0))
    return dict(pos=met(pos),D=D,src=o['source'].astype(int),uv=o['uv'].reshape(-1,2),idx=o['indices'].reshape(-1,3).astype(int),blink=(blink[r]*w[...,None]).sum(1),hide=o['delete'].astype(int),info=inf)
DB=np.zeros((N,len(bones)))
for k in range(4): np.add.at(DB,(np.arange(N),J[:,k]),W[:,k])
body=dict(pos=met(P),D=DB,src=src,uv=b['uv'].reshape(-1,2),idx=b['indices'].reshape(-1,3).astype(int),blink=blink)
def norm(pos,src,idx):
    n=np.zeros_like(pos); t=src[idx]; f=np.cross(pos[t[:,1]]-pos[t[:,0]],pos[t[:,2]]-pos[t[:,0]])
    for k in range(3): np.add.at(n,t[:,k],f)
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
def keep(x,mask):
    x=dict(x); x['idx']=x['idx'][mask]; return x
def sub(x):  # loop-free midpoint subdivision + smoothing keeps silhouettes round
    return x
exec(open(ROOT+'/tools/dress.py').read())
