import os,sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); WD=os.environ.get('FIG_WORK','/tmp/figure/work')+'/'
import mh,lm,numpy as np
V=mh.shape(mh.MALE); F,_,_=mh.quads(); z0=V[:13380,1].min(); P=np.stack([V[:,2],V[:,0],V[:,1]-z0],1)*.1
im,L=lm.run([WD+'front.png'])[0]; print(L is not None, im.size)
d,fw=3.0,.34; h=1.7481; cz=h-.115; n=im.width; f=n*d/fw
T=np.concatenate([F[:,[0,1,2]],F[:,[0,2,3]]]); hd=(P[T][:,:,2]>1.45).all(1)&(P[T][:,:,0]>-.02).any(1); T=T[hd]
def proj(P): dx=d-P[...,0]; return np.stack([n/2+P[...,1]*f/dx, n/2-(P[...,2]-cz)*f/dx],-1)
q=proj(P)[T]; out=[]
# note: +y is the left of the person, at the right of the picture
for k in range(478):
    p=L[k,:2]; a,b,c=q[:,0],q[:,1],q[:,2]; v0=b-a; v1=c-a; v2=p-a; D=v0[:,0]*v1[:,1]-v1[:,0]*v0[:,1]; D=np.where(abs(D)<1e-9,1e-9,D); u=(v2[:,0]*v1[:,1]-v1[:,0]*v2[:,1])/D; v=(v0[:,0]*v2[:,1]-v2[:,0]*v0[:,1])/D; ok=(u>=-1e-6)&(v>=-1e-6)&(u+v<=1+1e-6)
    if not ok.any(): out.append(None); continue
    i=np.where(ok)[0]; x=(P[T[i]][:,:,0]*np.stack([1-u[i]-v[i],u[i],v[i]],1)).sum(1); j=i[x.argmax()]; out.append((*T[j],1-u[j]-v[j],u[j],v[j]))
bad=[k for k,o in enumerate(out) if o is None]; print('missing',len(bad),bad[:40]); C=np.array([o if o else (0,0,0,np.nan,0,0) for o in out]); np.save(WD+'corr.npy',C)
from PIL import ImageDraw; g=ImageDraw.Draw(im)
for p in L: g.ellipse([p[0]-2,p[1]-2,p[0]+2,p[1]+2],fill=(0,220,60))
im.crop((150,60,750,840)).save(WD+'front_lm.png')
# photos: given on the command line, never kept in the repository
R=lm.run(sys.argv[1:]); np.save(WD+'ph.npy',np.array([np.concatenate([r[1],[[r[0].width,r[0].height,0]]]) if r[1] is not None else np.zeros((479,3)) for r in R])); print([r[1] is not None for r in R])
