import os,sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); WD=os.environ.get('FIG_WORK','/tmp/figure/work')+'/'
import mh,view,numpy as np
from PIL import Image
V=mh.shape(mh.MALE); F,FU,UV=mh.quads(); z0=V[:13380,1].min(); X=lambda V:np.stack([V[:,2],V[:,0],V[:,1]-z0],1)*.1; ims=[]
for n in sys.argv[2:]:
    view.reset(); k,sfx=(n.split('+')+[''])[:2]; P,m,D=mh.proxy(k,V); dv=np.zeros(len(V),bool); dl=D['deleteVerts']; dv[dl[dl<len(V)]]=1; keep=~dv[F].all(1)
    view.mesh('b',X(V),F[keep],view.mat('s',img=mh.A+'textures/skin_young_caucasian_male.jpg'),UV,FU[keep])
    fs=D['faceSizes']; fv=np.split(D['faceVerts'],np.cumsum(fs)[:-1]) if len(set(fs))>1 else D['faceVerts'].reshape(-1,int(fs[0])); fu=np.split(D['faceUVs'],np.cumsum(fs)[:-1]) if len(set(fs))>1 else D['faceUVs'].reshape(-1,int(fs[0]))
    M=view.mat(k,rough=.85,img=mh.A+'textures/'+k+(sfx or '')+'.jpg'); 
    if 'normal' in m['material']:
        import bpy; nt=M.node_tree; t=nt.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(mh.A+'textures/'+m['material']['normal']); t.image.colorspace_settings.name='Non-Color'; q=nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(t.outputs[0],q.inputs[1]); nt.links.new(q.outputs[0],nt.nodes['Principled BSDF'].inputs['Normal'])
    view.mesh(k,X(P),fv,M,D['uvs'].reshape(-1,2),fu); print(k,len(P),len(fv))
    view.shot(WD+'o.png',(0,0,.9),(4.6,-1.6,1.2),82,(330,620),12); ims.append(Image.open(WD+'o.png').convert('RGB'))
O=Image.new('RGB',(330*len(ims),620)); [O.paste(i,(330*k,0)) for k,i in enumerate(ims)]; O.save(WD+sys.argv[1])
