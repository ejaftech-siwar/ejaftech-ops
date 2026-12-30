from fig import *; import view
from PIL import Image
M=rest(); A=lbs(V0,W,M); z0=A[:13380,1].min(); print('height',(A[:13380,1].max()-z0)*.1)
for n in ('hand palm',): pass
view.reset(); P,mt,Dp=mh.proxy('outfit_male_casualsuit06',V0); Pw=pweights(Dp); Q=lbs(P,Pw,M); dv=np.zeros(nV,bool); dl=Dp['deleteVerts']; dv[dl[dl<nV]]=1; k=~dv[F].all(1)
view.mesh('b',AX(A,z0),F[k],view.mat('s',img=mh.A+'textures/skin_young_caucasian_male.jpg'),UV,FU[k]); view.mesh('c',AX(Q,z0),Dp['faceVerts'].reshape(-1,4),view.mat('c',rough=.85,img=mh.A+'textures/outfit_male_casualsuit06.jpg'),Dp['uvs'].reshape(-1,2),Dp['faceUVs'].reshape(-1,4))
ims=[]
for at,frm,l in (((0,0,.9),(4.6,-1.6,1.2),82),((0,0,.9),(-4.4,-2,1.4),82),((0,-.2,1.35),(1.8,-1.2,1.5),95),((0,-.25,.8),(1.0,-1.1,.9),120),((0,-.2,.8),(.2,-1.5,.9),120)): view.shot(WD+'o.png',at,frm,l,(380,620),10); ims.append(Image.open(WD+'o.png').convert('RGB'))
O=Image.new('RGB',(380*len(ims),620)); [O.paste(i,(380*k,0)) for k,i in enumerate(ims)]; O.save(WD+'o5.png')
