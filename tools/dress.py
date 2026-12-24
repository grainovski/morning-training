su=item('male_casualsuit06')
import scipy.sparse as sp, scipy.sparse.csgraph as cg
def lab(x):
    t=x['src'][x['idx']]; n=len(x['pos'])
    return cg.connected_components(sp.coo_matrix((np.ones(len(t)*2),(np.r_[t[:,0],t[:,1]],np.r_[t[:,1],t[:,2]])),(n,n)),False)[1]
l=lab(su); tl=l[su['src'][su['idx'][:,0]]]
shirt=keep(su,tl==0); pants=keep(su,tl==1)
def seg_t(p,a,b): d=b-a; return ((p-a)@d)/(d@d)
B=lambda n:bones[idx[n]]['head']
# ---- shorts: widen, clip above the knee
HEM=0.60
pos=pants['pos'].copy()
for s in 'lr':
    sg=1 if s=='l' else -1; a,b_=B('thigh_'+s),B('calf_'+s); t=np.clip(seg_t(pos,a,b_),0,1.2); ax=a+(b_-a)*t[:,None]
    side=(pos[:,0]*sg>0.0); r=pos-ax; r[:,1]=0; ln=np.linalg.norm(r,axis=1,keepdims=True)
    f=np.clip((0.90-pos[:,1])/(0.90-HEM),0,1)**1.1
    # less widening on the inner side so the legs do not collide
    inner=np.clip(-r[:,0]*sg/np.maximum(ln[:,0],1e-6),0,1)
    pos+= (r/np.maximum(ln,1e-6))*(0.004+0.030*f*(1-.65*inner))[:,None]*side[:,None]
    pos[:,2]+=np.where(side&(r[:,2]>0),.022*f*np.clip(r[:,2]/np.maximum(ln[:,0],1e-6),0,1),0)
pants['pos']=pos
def clip(x,h):
    pos=list(x['pos']);D=list(x['D']);bl=list(x['blink']);src=list(x['src']);uv=list(x['uv']);out=[];ce={};cs={}
    def cut(i,j):
        key=(min(i,j),max(i,j))
        if key in ce: return ce[key]
        a,b_=src[key[0]],src[key[1]]; t=(h-pos[a][1])/(pos[b_][1]-pos[a][1]); sk_=(min(a,b_),max(a,b_))
        if sk_ not in cs:
            cs[sk_]=len(pos); pos.append(pos[a]*(1-t)+pos[b_]*t); D.append(D[a]*(1-t)+D[b_]*t); bl.append(bl[a]*0)
        ce[key]=len(src); src.append(cs[sk_]); uv.append(uv[key[0]]*(1-t)+uv[key[1]]*t); return ce[key]
    for tri in x['idx']:
        up=[pos[src[i]][1]>=h for i in tri]; k=sum(up)
        if k==3: out.append(tri)
        elif k==2:
            q=up.index(False); c_,a,b_=tri[q],tri[(q+1)%3],tri[(q+2)%3]; p1,p2=cut(b_,c_),cut(c_,a); out+=[[a,b_,p1],[a,p1,p2]]
        elif k==1:
            q=up.index(True); a,b_,c_=tri[q],tri[(q+1)%3],tri[(q+2)%3]; out.append([a,cut(a,b_),cut(c_,a)])
    return dict(x,pos=np.array(pos),D=np.array(D),blink=np.array(bl),src=np.array(src),uv=np.array(uv),idx=np.array(out))
shorts=clip(pants,HEM)
for s in 'lr':
    shorts['D'][:,idx['thigh_'+s]]+=shorts['D'][:,idx['calf_'+s]]; shorts['D'][:,idx['calf_'+s]]=0
shirt['pos']=shirt['pos']+norm(shirt['pos'],shirt['src'],shirt['idx'])*0.004
shoes=item('shoes05'); hair=item('short04'); brow=item('eyebrow001'); lash=item('eyelashes01'); eyes=item('low-poly')
nb=norm(body['pos'],body['src'],body['idx'])
hid=np.zeros(N,bool); hid[su['hide']]=True; hid&=(body['pos'][:,1]>HEM+0.22); hid[shoes['hide']]=True
s=body['src'][body['idx']]; body=keep(body,~hid[s].any(1))
# ---- twist helper bones
tw={}
for s in 'lr':
    for n,ch in (('upperarm','lowerarm'),('thigh','calf'),('lowerarm','hand')):
        tw[f'{n}_{s}']=len(bones); bones.append(dict(name=f'{n}_tw_{s}',parent=idx[f'{n}_{s}'],head=B(f'{n}_{s}'),tail=B(f'{ch}_{s}')))
def retw(x):
    D=np.c_[x['D'],np.zeros((len(x['D']),len(bones)-x['D'].shape[1]))]
    for s in 'lr':
        for n,ch in (('upperarm','lowerarm'),('thigh','calf'),('lowerarm','hand')):
            i=idx[f'{n}_{s}']; t=seg_t(x['pos'],B(f'{n}_{s}'),B(f'{ch}_{s}'))
            f=np.clip((t-.05)/.7,0,1) if n=='lowerarm' else 1-np.clip((t-.05)/.6,0,1)
            f=f*f*(3-2*f); w=D[:,i].copy(); D[:,tw[f'{n}_{s}']]=w*f; D[:,i]=w*(1-f)
    return D
parts=dict(body=body,shirt=shirt,shorts=shorts,shoes=shoes,hair=hair,brow=brow,lash=lash,eyes=eyes)
blob=b''; meta=dict(bones=[dict(name=x['name'],parent=x['parent'],head=np.round(x['head'],5).tolist(),tail=np.round(x['tail'],5).tolist()) for x in bones],meshes={})
def put(a):
    global blob
    blob+=b'\0'*(-len(blob)%4); o=len(blob); blob+=a.tobytes(); return [o,a.size]
for n,x in parts.items():
    D=retw(x); nr=norm(x['pos'],x['src'],x['idx']) if n not in('hair','brow','lash') else None
    if nr is None: # hair cards shaded like the scalp under them
        c0=np.array([0,1.64,0.02]); nr=x['pos']-c0; nr/=np.linalg.norm(nr,axis=1,keepdims=True)
    used,inv=np.unique(x['idx'],return_inverse=True); ix=inv.reshape(-1,3); sv=x['src'][used]
    if n=='body': np.save('/tmp/w/bodyuv.npy',np.c_[x['uv'][used],x['pos'][sv],nr[sv]]); np.save('/tmp/w/bodyix.npy',ix)
    o=np.argsort(-D[sv],1)[:,:4]; w=np.take_along_axis(D[sv],o,1); w/=np.maximum(w.sum(1,keepdims=True),1e-9); w8=np.round(w*255); w8[:,0]+=255-w8.sum(1)
    e=dict(pos=put(x['pos'][sv].astype('<f4')),nrm=put(np.round(nr[sv]*32767).astype('<i2')),uv=put(np.c_[x['uv'][used][:,0],1-x['uv'][used][:,1]].astype('<f4')),idx=put(ix.astype('<u2')),j=put(o.astype(np.uint8)),w=put(w8.astype(np.uint8)))
    if n in('body','lash'): e['blink']=put((x['blink'][sv]*1e5).round().astype('<i2'))
    meta['meshes'][n]=e; print(n,len(used),len(ix))
json.dump(meta,open(OUT+'man.json','w')); open(OUT+'man.bin','wb').write(blob); print(len(blob))
# ---- textures
S=2048; TX=A+'textures/'
def im(f): return np.asarray(Image.open(f).convert('RGB').resize((S,S))).astype(np.float32)/255
sk_=im(TX+'skin_middleage_caucasian_male.jpg')*.72+im(TX+'skin_old_caucasian_male.jpg')*.28
mask=1.25*np.asarray(Image.open(A+'masks/mask_beard.png').convert('L').resize((S,S)).filter(ImageFilter.GaussianBlur(5))).astype(np.float32)/255
rng=np.random.default_rng(3)
no=rng.random((S,S)).astype(np.float32); st1=np.asarray(Image.fromarray((no*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.0))).astype(np.float32); st1=np.clip((st1-st1.mean())/st1.std()*.28+.62,0,1)
big=np.asarray(Image.fromarray((rng.random((64,64))*255).astype(np.uint8)).resize((S,S),Image.BICUBIC)).astype(np.float32)/255
bc=np.array([.47,.45,.435],np.float32)*(.62+.55*st1)[...,None]*(.8+.35*big)[...,None]
al=np.clip(mask*1.0,0,1)[...,None]*.93; sk_=sk_*(1-al)+bc*al
Image.fromarray((np.clip(sk_,0,1)*255).astype(np.uint8)).save(OUT+'skin.jpg',quality=88)
def tint(f,col,out,size,strength=.8,gamma=1.,q=86,alpha=False):
    i=Image.open(TX+f).convert('RGBA').resize((size,size)); a=np.asarray(i).astype(np.float32)/255; L=a[...,:3]@[.3,.59,.11]; mm=L[a[...,3]>.5].mean()
    k=1+(np.clip(L/mm,0,2.2)-1)*strength; o=np.clip(k[...,None]*np.array(col),0,1)
    if alpha: Image.fromarray((np.dstack([o,a[...,3]])*255).astype(np.uint8)).save(OUT+out,quality=88)
    else: Image.fromarray((o*255).astype(np.uint8)).save(OUT+out,quality=q)
tint('male_casualsuit06.jpg',(.075,.105,.17),'shirt.jpg',1024,.5)
j=Image.open(TX+'male_casualsuit06.jpg').convert('L').resize((1024,1024)); a=np.asarray(j).astype(np.float32); lo=np.asarray(j.filter(ImageFilter.GaussianBlur(5))).astype(np.float32); hi=np.asarray(j.filter(ImageFilter.GaussianBlur(40))).astype(np.float32)
k=np.clip(1+(lo-hi)/255*.8,.7,1.4); Image.fromarray((np.clip(k[...,None]*np.array([.115,.115,.125]),0,1)*255).astype(np.uint8)).save(OUT+'shorts.jpg',quality=86)
tint('short04.webp',(.50,.485,.47),'hair.webp',1024,.9,alpha=True)
tint('eyebrow001.webp',(.33,.30,.28),'brow.webp',512,.8,alpha=True); tint('eyelashes01.webp',(.12,.1,.09),'lash.webp',256,.8,alpha=True)
i=im(TX+'shoes05.jpg'); Image.fromarray((i*255).astype(np.uint8)).resize((1024,1024)).save('/tmp/w/shoes_src.jpg'); 
Image.fromarray((im(TX+'eye_blue.jpg')*255).astype(np.uint8)).resize((512,512)).save(OUT+'eyes.jpg',quality=88)
g=i@np.array([.3,.59,.11],np.float32); sat=i.max(2)-i.min(2); gr=(i[...,1]>i[...,0]+.12)&(i[...,1]>i[...,2]+.10)
yy,xx=np.mgrid[0:S,0:S]/S; o=np.repeat((np.clip(g,0,1)**1.1*.42+.02)[...,None],3,2)*np.array([.96,1.,1.06]); o=np.where(g[...,None]>.75,o*1.15,o)
o[gr]=np.stack([g[gr]*2.0+.1,g[gr]*.8+.04,g[gr]*.25],1); sock=(xx>.755)&(yy>.84); o[sock]=(g[sock]*.09+.02)[:,None]
Image.fromarray((np.clip(o,0,1)*255).astype(np.uint8)).resize((1024,1024)).save(OUT+'shoes.jpg',quality=86)
e=np.asarray(Image.open(OUT+'eyes.jpg')).astype(np.float32); L=e.mean(2,keepdims=True); Image.fromarray(np.clip(L+(e-L)*.38,0,255).astype(np.uint8)).save(OUT+'eyes.jpg',quality=88)
