# Makes models/figure.bin, the one file the app reads (module 120): python bake.py OUT
# Layout: "GKF1", length of the JSON header, the header, then a gzip of the numbers, then the pictures as they are.
# Every number block is named in the header: [name, kind, start, count].
import sys,io,json,gzip,struct,os,numpy as np
from PIL import Image
import fig; from fig import mh,lbs,pweights,AX,W as WB,BN,BI,PA,MIX,F,FU,UV,m as META
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
nB=13380
B17=['hip','spine','chest','neck','head','armL','foreL','handL','armR','foreR','handR','legL','shinL','footL','legR','shinR','footR']
def fold(n):
    s=n[-1] if n[-2:] in('.L','.R') else ''; b=n[:-2] if s else n
    for k,v in (('upperarm','arm'),('lowerarm','fore'),('wrist','hand'),('metacarpal','hand'),('finger','hand'),('upperleg','leg'),('lowerleg','shin'),('foot','foot'),('toe','foot')):
        if b.startswith(k): return v+s
    if b in('root','pelvis','spine05'): return 'hip'
    if b in('spine04','spine03'): return 'spine'
    if b in('spine02','spine01','clavicle','shoulder01','breast'): return 'chest'
    if b.startswith('neck'): return 'neck'
    return 'head'
FM=np.zeros((len(BN),17),np.float32)
for i,n in enumerate(BN): FM[i,B17.index(fold(n))]=1
def top3(w):          # weights over the 163 bones -> three of the 17, bytes that add up to 255
    w=w@FM; o=np.argsort(-w,1)[:,:3]; v=np.take_along_axis(w,o,1); v/=np.maximum(v.sum(1,keepdims=True),1e-9); q=np.round(v*255).astype(int); q[:,0]+=255-q.sum(1); return o.astype(np.uint8),q.astype(np.uint8)
# ── the shapes of the body: the ordinary one and what each build adds ──
AV='macrodetails/universal-male-young-averagemuscle-averageweight'; MN='macrodetails/universal-male-young-averagemuscle-minweight'
def mix(**k): d=dict(MIX); d.update(k.get('d',{})); return d
BUILD={'heavy':mix(d={AV:.3,MN:0,'macrodetails/universal-male-young-averagemuscle-maxweight':.7}),'slim':mix(d={AV:.1,MN:.9}),'strong':mix(d={AV:.25,MN:0,'macrodetails/universal-male-young-maxmuscle-averageweight':.75}),'belly':mix(d={'stomach/stomach-pregnant-incr':.62})}
class Body:
    def __init__(s,ws,z0=None):
        s.V=mh.shape(ws); fig.J=fig.joints(s.V); s.M=fig.rest(); s.H={b:s.M[b][0]@fig.H(b)+s.M[b][1] for b in BN}; s.A=lbs(s.V,WB,s.M); s.z0=s.A[:nB,1].min() if z0 is None else z0
        s.P=AX(s.A,s.z0); s.G=AX(lbs(s.V,WB,fig.rest(1.0)),s.z0); s.pt=None
        s.J=np.array([AX(np.array([s.H[b]]),s.z0)[0] for b in ('root','spine04','spine02','neck01','head','upperarm01.L','lowerarm01.L','wrist.L','upperarm01.R','lowerarm01.R','wrist.R','upperleg01.L','lowerleg01.L','foot.L','upperleg01.R','lowerleg01.R','foot.R')])
        s.J[0]=[(s.J[11][0]+s.J[14][0])/2,0,s.J[11][2]+.03]; s.J[1][0]=-.005; s.J[2][0]=-.005
    def proxy(s,f):
        P,m,D=mh.proxy(f,s.V); return AX(lbs(P,pweights(D),s.M),s.z0),D
B0=Body(MIX); BS={k:Body(v) for k,v in BUILD.items()}
print('height',B0.P[:nB,2].max())
# ── writing ──
blk=[]; hdr={'b':[], 'img':{}, 'parts':{}, 'px':{}}; buf=bytearray(); pics=[]
def put(name,a):
    a=np.ascontiguousarray(a); k={'uint8':'u1','int8':'i1','uint16':'u2','int16':'i2','float32':'f4'}[a.dtype.name]
    while len(buf)%4: buf.append(0)
    hdr['b'].append([name,k,len(buf),int(a.size)]); buf.extend(a.tobytes())
LO=np.array([-.4,-.5,-.05]); SP=2.2      # places: 16 bits over 2.2 m
def qp(P): return np.clip(np.round((P-LO)/SP*65535),0,65535).astype(np.uint16)
def morph(name,D,eps=2e-5):              # which points move and how: steps along the list, moves in bytes
    k=np.where(abs(D).max(1)>eps)[0]
    if not len(k): return None
    s=float(abs(D[k]).max()/127); put(name+'.i',np.diff(k,prepend=0).astype(np.uint16)); put(name+'.d',np.round(D[k]/s).astype(np.int8).T.copy()); return s
def picture(name,im,kind='WEBP',q=80,**k):
    b=io.BytesIO(); im.save(b,kind,quality=q,**({'method':6} if kind=='WEBP' else {'optimize':True}),**k); pics.append((name,b.getvalue(),kind.lower())); print('  picture',name,im.size,len(b.getvalue())//1024,'KB')
def corners(q,fu,uv):       # quads with their own picture places -> points of the drawing
    c=np.stack([q.ravel(),fu.ravel()],1); u,inv=np.unique(c,axis=0,return_inverse=True); inv=inv.reshape(-1,4); T=np.concatenate([inv[:,[0,1,2]],inv[:,[0,2,3]]]); T=T[(u[T][:,:,0][:,0]!=u[T][:,:,0][:,1])&(u[T][:,:,0][:,1]!=u[T][:,:,0][:,2])&(u[T][:,:,0][:,0]!=u[T][:,:,0][:,2])]; return u[:,0],uv[u[:,1]],T
def part(name,P,q,fu,uv,w163,builds,box=None,extra=None,w3=None):
    used=np.unique(q); 
    if extra is not None: used=np.unique(np.concatenate([used,extra]))
    mp=np.full(len(P),-1); mp[used]=np.arange(len(used)); v,t,T=corners(mp[q],fu,uv); t=t.copy(); t[:,1]=1-t[:,1]
    if box is not None: t=(t-np.array(box[:2]))/(np.array(box[2:])-np.array(box[:2]))
    assert len(v)<65536; o,b=top3(w163[used]) if w3 is None else (w3[0][used],w3[1][used]); put(name+'.p',qp(P[used])); put(name+'.v',v.astype(np.uint16)); put(name+'.t',np.clip(np.round(t*65535),0,65535).astype(np.uint16)); put(name+'.f',T.astype(np.uint16)); put(name+'.wb',o); put(name+'.wv',b)
    h={'m':{}}
    for k,Pb in builds.items():
        s=morph(name+'~'+k,Pb[used]-P[used]); 
        if s: h['m'][k]=s
    hdr['parts'][name]=h; print('  part',name,len(used),'points',len(T),'faces',{k:round(v*127,3) for k,v in h['m'].items()}); return used,mp,T
# ── head and arms ──
z=B0.P[:,2]; Fb=F[(F<nB).all(1)]; FUb=FU[(F<nB).all(1)]; dom=(WB@FM).argmax(1); arm=np.isin(dom,[5,6,7,8,9,10])
uvc=UV[FUb].mean(1); isl=(uvc[:,0]>.632)&(1-uvc[:,1]>.18)&(1-uvc[:,1]<.86)&(z[Fb].mean(1)>1.3); k_head=isl
k_arm=~isl&((arm[Fb].all(1))|((z[Fb]>1.16).all(1)&np.isin(dom[Fb],[2,3,4,5,8]).all(1)))
box_h=(1290/2048,370/2048,1.0,1745/2048)
HAIR=['long01','ponytail01','rehmanpolanski_hair_bun_brown']; HN=['long','pony','bun']      # short hair is grown by the app itself
BROW=['001','002','003','004','005','008','009','010','012']
def raw(f): m,D=mh.pack('proxies/'+f+'.pack'); return D
PX=[('hair_'+n,'hair-'+k) for n,k in zip(HAIR,HN)]+[('eyebrows_eyebrow'+n,'brow-%d'%(i+1)) for i,n in enumerate(BROW)]+[('eyelashes_eyelashes01','lash'),('eyes_low-poly','eye')]
refs=[]; D_={}
for f,n in PX:
    D=raw(f); D_[n]=D; k=D['weights'].reshape(-1,3); r=D['refs'].reshape(-1,3); refs.append(r[abs(k)>1e-6])
ex=np.unique(np.concatenate(refs)).astype(int)
hb={k:b.P for k,b in BS.items()}
uH,mH,TH=part('head',B0.P,Fb[k_head],FUb[k_head],UV,WB,hb,box_h,ex)
# the face: every shape of the catalogue, both sides together
cat=json.load(open(mh.A+'catalog.json')); seen=set(); FC=[]; ax=lambda d:np.stack([d[:,2],d[:,0],d[:,1]],1)*.1
def dl(ns):
    D=np.zeros_like(B0.P)
    for n in ns:
        if n: i,d=mh.tg(n); D[i]+=ax(d)
    return D[uH]
for g in cat['sliders']:
    if g['category']!='Face': continue
    for s in g['sliders']:
        key=json.dumps(sorted(map(str,s['targets'])))
        if key in seen or s['id'].startswith(('head/head-trans','neck/neck-trans','neck/neck-scale-vert')): continue
        seen.add(key); n=s['id'].split('/')[1]; a=morph('head~'+n+'-',dl([t[0] for t in s['targets']])); b=morph('head~'+n+'+',dl([t[1] for t in s['targets']])); FC.append([n,g['group'].replace('right ','').replace('left ',''),a or 0,b or 0])
hdr['face']=FC; print(len(FC),'shapes of the face')
E_='expression/units/caucasian/'
hdr['live']={k:morph('head~'+k,dl(v)) for k,v in {'blinkL':[E_+'eye-left-closure'],'blinkR':[E_+'eye-right-closure'],'smile':[E_+'mouth-corner-puller'],'browup':[E_+'eyebrows-left-up',E_+'eyebrows-right-up']}.items()}
# points not in the picture of the skin but needed by the others: placed by the same points of the head
for f,n in PX:
    D=D_[n]; r=D['refs'].reshape(-1,3).astype(int); w=D['weights'].reshape(-1,3); r=np.where(abs(w)>1e-6,r,r[np.arange(len(r)),abs(w).argmax(1)][:,None]); P0,_=B0.proxy(f); base=(B0.P[r]*w[:,:,None]).sum(1); off=P0-base
    fs=D['faceSizes'] if 'faceSizes' in D else None; q=D['faceVerts'].reshape(-1,4).astype(int); fu=D['faceUVs'].reshape(-1,4).astype(int); v,t,T=corners(q,fu,D['uvs'].reshape(-1,2)); t=t.copy(); t[:,1]=1-t[:,1]
    so=float(abs(off).max()/32767) or 1; put(n+'.r',mH[r].astype(np.uint16)); assert (mH[r]>=0).all(); put(n+'.w',np.round(w[:,:2]*16384).astype(np.int16)); put(n+'.o',np.round(off/so).astype(np.int16)); put(n+'.v',v.astype(np.uint16)); put(n+'.t',np.clip(np.round(t*65535),0,65535).astype(np.uint16)); put(n+'.f',T.astype(np.uint16)); hdr['px'][n]=so
uA,mA,TA=part('arm',B0.P,Fb[k_arm],FUb[k_arm],UV,WB,hb)
hdr['grip']=morph('arm~grip',(B0.G-B0.P)[uA])
def pose(**k): return AX(lbs(B0.V,WB,fig.rest(**k)),B0.z0)
fig.J=fig.joints(B0.V)
# the finger that presses: fingers shut, the first one straight
gr=fig.rest(1.0); re=fig.rest(0.0,curl=(4,6,4)); mixM={b:(re[b] if b.startswith('finger2-') else gr[b]) for b in BN}; hdr['point']=morph('arm~point',(AX(lbs(B0.V,WB,mixM),B0.z0)-B0.P)[uA])
Tq=Fb[k_arm]; vA=TA
# ── clothes ──
def comps(q,n):
    e=np.concatenate([q[:,[i,(i+1)%4]] for i in range(4)]); return connected_components(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(n,n)),directed=False)[1]
hide={}
def cover(name,D):         # what of the skin a piece of clothes hides
    dv=np.zeros(len(B0.P),bool); d=D['deleteVerts']; dv[d[d<len(dv)]]=1; dv&=~((abs(B0.P[:,1])>.2)&(B0.P[:,2]<.93)); hide[name]=dv      # never the hands
def outfit(f,groups):
    P0,D=B0.proxy(f); bl={k:b.proxy(f)[0] for k,b in BS.items()}; w=pweights(D); q=D['faceVerts'].reshape(-1,4).astype(int); fu=D['faceUVs'].reshape(-1,4).astype(int); uv=D['uvs'].reshape(-1,2); l=comps(q,len(P0)); c=np.stack([uv[fu].mean(1)[:,0],1-uv[fu].mean(1)[:,1]],1)
    for n,sel in groups.items():
        k=sel(l[q[:,0]],c,P0[q].mean(1)); part(n,P0,q[k],fu[k],uv,w,bl); cover(n,D)
    return P0,D,w,q,fu,uv,l,bl
tee=outfit('outfit_male_casualsuit06',{'tee':lambda l,c,p:l==0,'jeans':lambda l,c,p:l==1})
sh=outfit('outfit_male_casualsuit01',{'shirt':lambda l,c,p:~(((c[:,0]>.36)&(c[:,0]<.72))|((c[:,1]<.32)&(c[:,0]<.36))|((c[:,0]>.72)&(c[:,1]<.2))),'jeans2':lambda l,c,p:((c[:,0]>.36)&(c[:,0]<.72))|((c[:,1]<.32)&(c[:,0]<.36))|((c[:,0]>.72)&(c[:,1]<.2))})
ja=outfit('outfit_male_casualsuit05',{'jacket':lambda l,c,p:(l==0)|(l==1),'inner':lambda l,c,p:l==2})
co=outfit('outfit_male_casualsuit03',{'collar':lambda l,c,p:(l==0)&(((c[:,0]<.13)&(c[:,1]<.52))|((c[:,0]>.43)&(c[:,0]<.48)&(c[:,1]<.56)))})
ov=outfit('outfit_male_worksuit01',{'bib':lambda l,c,p:l!=0,'bibtee':lambda l,c,p:l==0})
su=outfit('outfit_male_elegantsuit01',{'chino':lambda l,c,p:l==0,'suit':lambda l,c,p:l!=0})
for i,n in ((1,'boot'),(2,'sneak'),(3,'formal')): outfit('shoes_shoes0%d'%i,{n:lambda l,c,p:p[:,2]>-1})
# the vest: the trunk of the T-shirt, finer, moved outwards; collar and hem of its own
import vest; vest.bake(tee,part,put,hdr,B17,top3)
# which faces of the arms and the neck stay in sight under each top
hd=np.concatenate([Tq[:,[0,1,2]],Tq[:,[0,2,3]]]); 
vb=np.array([uA]).ravel(); vmap=None
u0=corners(mA[Tq],FUb[k_arm],UV)[0]
for n in ('tee','shirt','jacket','bibtee','suit'):
    a=hide[n][uA][u0][TA].any(1) if n=='x' else hide[n][uA][u0][TA].all(1); put('hide.'+n,np.packbits(a,bitorder='little')); print('  hidden under',n,int(a.sum()),'of',len(a))
hdr['bn']=B0.J.round(5).tolist(); hdr['bb']={k:(b.J-B0.J).round(5).tolist() for k,b in BS.items()}; hdr['lo']=LO.tolist(); hdr['sp']=SP; hdr['h']=float(B0.P[:nB,2].max())
# ── pictures ──
A=mh.A+'textures/'; op=lambda f:Image.open(A+f)
sk=op('skin_young_caucasian_male_bare.jpg').convert('RGB'); picture('skin',sk.crop((1290,370,2048,1745)),'WEBP',96); b=sk.copy(); b.paste(b.getpixel((1000,20)),(1990,1500,2048,2048)); picture('body',b.resize((1024,1024),Image.LANCZOS),'WEBP',82)
def dye(f): 
    a=np.asarray(op(f).convert('L')).astype(float); return a
def clean(im,c): 
    im=im.copy(); w,h=im.size
    for x0,y0,x1,y1 in c: im.paste(im.getpixel((int(x0*w)-3 if x0>0 else int(x1*w)+3,int((y0+y1)/2*h))),(int(x0*w),int(y0*h),int(x1*w),int(y1*h)))
    return im
def cloth(n,f,mark,size=1024,q=72,nq=78,top=None):
    d=op(f+'_dye.jpg').convert('L'); d=clean(d,mark)
    if top is not None: a=np.asarray(d).copy(); a[:int(a.shape[0]*top)]=255; d=Image.fromarray(a)
    picture(n,d.resize((size,size),Image.LANCZOS),'WEBP',q)
    if os.path.exists(A+f+'_normal.jpg'): picture(n+'-n',clean(op(f+'_normal.jpg').convert('RGB'),mark).resize((size,size),Image.LANCZOS),'WEBP',nq)
cloth('t-tee','outfit_male_casualsuit06',[(.8,.955,1,1)],top=.42); cloth('t-shirt','outfit_male_casualsuit01',[(0,0,.25,.06)]); cloth('t-jacket','outfit_male_casualsuit05',[(.8,0,1,.03)]); cloth('t-bib','outfit_male_worksuit01',[]); cloth('t-suit','outfit_male_elegantsuit01',[(0,0,.2,.03)]); 
for i,n in ((1,'boot'),(2,'sneak'),(3,'formal')): picture('t-'+n,op('outfit_shoes0%d.jpg'%i).convert('RGB').resize((512,512),Image.LANCZOS),'WEBP',76)
if os.path.exists(A+'outfit_shoes05.jpg'): picture('t-sneakw',op('outfit_shoes05.jpg').convert('RGB').resize((512,512),Image.LANCZOS),'WEBP',76)
for f,n in zip(HAIR,HN):
    p='hair_'+f+'_dye.png'; im=op(p).convert('RGBA'); w,h=im.size
    a=np.asarray(im).copy()
    if n in('fringe','sweep','slick','messy','pony','long','afro'): a[int(h*.965):,int(w*.72):,3]=0
    if n=='pony': a[:int(h*.03),int(w*.8):,3]=0
    if n=='messy': a[int(h*.965):,:int(w*.3),3]=0
    picture('t-hair-'+n,Image.fromarray(a).resize((768,768) if n in('quiff','messy','slick') else (512,512),Image.LANCZOS),'WEBP',74,alpha_quality=80)
for i,n in enumerate(BROW):
    a=np.asarray(op('eyebrows_eyebrow%s.png'%n).convert('RGBA').resize((256,256),Image.LANCZOS))[:,:,3]; picture('t-brow-%d'%(i+1),Image.merge('RGBA',[Image.new('L',(256,256),255)]*3+[Image.fromarray(a)]),'WEBP',50,alpha_quality=90)
a=np.asarray(op('eyelashes_eyelashes01.png').convert('RGBA').resize((512,512),Image.LANCZOS))[:,:,3].astype(float); yy,xx=np.mgrid[0:512,0:512]/512; a=np.where((yy>.58)|((xx>.6)&(yy>.5)),a*.3,a).astype(np.uint8); picture('t-lash',Image.merge('RGBA',[Image.new('L',(512,512),20)]*3+[Image.fromarray(a)]),'WEBP',50,alpha_quality=80)
import colorsys
IRIS={'darkbrown':(24,.62,.62,1.15),'brown':(26,.62,.8,1.35),'brownlight':(31,.55,.85,1.3),'green':(88,.36,.6,1),'bluegreen':(172,.32,.6,1),'blue':(207,.42,.6,1),'grey':(205,.12,.6,1)}      # what the iris is dyed with: hue, saturation, how much of it, how bright
for n,(hh,ss,kk,vv) in IRIS.items():
    a=np.asarray(op('eyes_%s.png'%n).convert('RGB').crop((5,435,595,1019)).resize((256,256),Image.LANCZOS)).astype(float)/255; yy,xx=np.mgrid[0:256,0:256]; rr=np.hypot(xx-127.5,yy-127.5)/128; m=np.clip((.40-rr)/.03,0,1)[:,:,None]
    v=a.max(2,keepdims=True); c=np.array(colorsys.hsv_to_rgb(hh/360,ss,1))*v*vv; a=np.clip(a*(1-m*kk)+c*m*kk,0,1); picture('t-eye-'+n,Image.fromarray((a*255).astype(np.uint8)),'WEBP',88)
for n,b,k in pics:
    while len(buf)%4: buf.append(0)
szs={}
for i,(n,k,o,c) in enumerate(hdr['b']): e=hdr['b'][i+1][2] if i+1<len(hdr['b']) else len(buf); g=n.split('~')[0].split('.')[0]+('~' if '~' in n else ''); szs[g]=szs.get(g,0)+len(gzip.compress(bytes(buf[o:e])))
print({k:v//1024 for k,v in sorted(szs.items(),key=lambda x:-x[1])})
z_=gzip.compress(bytes(buf),9,mtime=0); o=0
for n,b,k in pics: hdr['img'][n]=[o,len(b),k]; o+=len(b)
hdr['gz']=len(z_); hdr['len']=len(buf); j=json.dumps(hdr,separators=(',',':')).encode(); j+=b' '*((4-len(j)%4)%4); out=b'GKF1'+struct.pack('<I',len(j))+j+z_+b''.join(b for _,b,_ in pics); os.makedirs(os.path.dirname(os.path.abspath(sys.argv[1])),exist_ok=True); open(sys.argv[1],'wb').write(out); print('numbers',len(z_)//1024,'KB, pictures',o//1024,'KB, all',len(out)//1024,'KB')
