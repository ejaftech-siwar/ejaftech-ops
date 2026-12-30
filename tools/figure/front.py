import os,sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); WD=os.environ.get('FIG_WORK','/tmp/figure/work')+'/'
import mh,view,numpy as np
V=mh.shape(mh.MALE); F,FU,UV=mh.quads(); z0=V[:13380,1].min(); W=lambda V:np.stack([V[:,2],V[:,0],V[:,1]-z0],1)*.1
s=view.reset(); view.mesh('b',W(V),F,view.mat('s',img=mh.A+'textures/skin_young_caucasian_male.jpg'),UV,FU)
import glob
def prox(n,tex,alpha=False,rough=.4):
    P,m,D=mh.proxy(n,V); view.mesh(n,W(P),D['faceVerts'].reshape(-1,4),view.mat(n,rough=rough,img=mh.A+'textures/'+tex,alpha=alpha),D['uvs'].reshape(-1,2),D['faceUVs'].reshape(-1,4))
prox('eyes_'+sys.argv[1] if False else sys.argv[1],'eyes_brown.png',False,.1); prox('eyebrows_eyebrow001','eyebrows_eyebrow001.png',True)
h=1.7481; C=(3.0,0,h-.115); view.shot(WD+'front.png',(0,0,h-.115),C,36*3/.34,(900,900)); np.save(WD+'front_cam.npy',np.array([*C,.34,3.0]))
