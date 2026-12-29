import os,sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); WD=os.environ.get('FIG_WORK','/tmp/figure/work')+'/'
import mh,view,numpy as np,json,fit
from PIL import Image,ImageOps
lam=sys.argv[1]; outn=sys.argv[2]; t=np.load(WD+f'fit_{lam}.npy'); PS=np.load(WD+'poses.npy'); B=fit.B
def shaped(t):
    V=mh.shape(mh.MALE); ws={}
    for (id,tt,g,a,b),v in zip(B,t):
        for p in tt:
            n=p[1] if v>0 else p[0]
            if n and abs(v)>.01: ws[n]=ws.get(n,0)+abs(v)
    return mh.shape(ws,V)
def head(V,R=None,cen=None):
    view.reset(); F,FU,UV=mh.quads(); X=lambda V:(np.stack([V[:,2],V[:,0],V[:,1]-fit.z0],1)*.1-fit.cen)@(np.eye(3) if R is None else R.T)
    view.mesh('b',X(V),F,view.mat('s',img=mh.A+'textures/skin_young_caucasian_male.jpg'),UV,FU)
    for n,x,al,r in (('eyes_low-poly','eyes_brown.png',False,.1),('eyebrows_eyebrow008','eyebrows_eyebrow008.png',True,.6)):
        P,m,D=mh.proxy(n,V); view.mesh(n,X(P),D['faceVerts'].reshape(-1,4),view.mat(n,rough=r,img=mh.A+'textures/'+x,alpha=al),D['uvs'].reshape(-1,2),D['faceUVs'].reshape(-1,4))
fs=sys.argv[3:]      # the same photos, in the same order, as for corr.py
V=shaped(t); ims=[]
for a in range(min(2,len(fit.use))):
    i=fit.use[a]; p=PS[a]; t_,PSx,_=(None,None,None); _,_,R,_=fit.cam(p,fit.X0,1); head(V,R); d=float(np.exp(p[5])); f=float(np.exp(p[6])); 
    im=ImageOps.exif_transpose(Image.open(fs[i])).convert('RGB'); im.thumbnail((1600,1600)); s=max(im.size); cx,cy=p[3]*s,p[4]*s; h=.34/d*f*s; crop=im.crop((int(cx-h/2*.9),int(cy-h*.62),int(cx+h/2*.9),int(cy+h*.38))).resize((576,640)); ims.append(crop)
    view.shot(WD+'o.png',(0,0,.0),(d,0,0),36*d/.34,(576,640)); o=Image.open(WD+'o.png').convert('RGB'); 
    # the head is a little over the middle: shift
    ims.append(o)
head(V); view.shot(WD+'o.png',(0,0,-.0),(1.0,-.75,.02),36*1.25/.34,(576,640)); ims.append(Image.open(WD+'o.png').convert('RGB'))
O=Image.new('RGB',(576*len(ims),640)); [O.paste(m,(576*k,0)) for k,m in enumerate(ims)]; O.resize((O.width*2//3,427)).save(WD+outn)
