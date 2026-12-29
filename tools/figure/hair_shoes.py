import os,sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); WD=os.environ.get('FIG_WORK','/tmp/figure/work')+'/'
import mh,view,numpy as np
from PIL import Image
V=mh.shape(mh.MALE); F,FU,UV=mh.quads(); z0=V[:13380,1].min(); X=lambda V:np.stack([V[:,2],V[:,0],V[:,1]-z0],1)*.1; ims=[]
def add(k,al,rough,tex=None):
    P,m,D=mh.proxy(k,V); fs=D['faceSizes']; f=D['faceVerts'].reshape(-1,int(fs[0])); fu=D['faceUVs'].reshape(-1,int(fs[0])); view.mesh(k,X(P),f,view.mat(k,rough=rough,img=mh.A+'textures/'+(tex or m['material']['diffuse']),alpha=al),D['uvs'].reshape(-1,2),fu); print(k,len(P),len(f)); return X(P)
for i in range(1,7):
    view.reset(); add('shoes_shoes0%d'%i,False,.5); view.shot(WD+'o.png',(0.02,0,.05),(1.3,-1.0,.7),190,(300,240),12); ims.append(Image.open(WD+'o.png').convert('RGB'))
for h in ('hair_short01','hair_short02','hair_short03','hair_short04','hair_culturalibre_hair_01','hair_culturalibre_hair_02','hair_culturalibre_hair_05','hair_afro01','hair_long01','hair_ponytail01','hair_rehmanpolanski_hair_bun_brown','hair_bob01'):
    view.reset(); view.mesh('b',X(V),F,view.mat('s',img=mh.A+'textures/skin_young_caucasian_male.jpg'),UV,FU); add('eyes_low-poly',False,.1,'eyes_brown.png'); add(h,True,.6); view.shot(WD+'o.png',(0,0,1.655),(1.1,-.6,1.72),120,(300,340),12); ims.append(Image.open(WD+'o.png').convert('RGB'))
O=Image.new('RGB',(300*6,240+680)); [O.paste(i,(300*(k%6),0 if k<6 else 240+340*(k//6-1))) for k,i in enumerate(ims)]; O.save(WD+sys.argv[1])
