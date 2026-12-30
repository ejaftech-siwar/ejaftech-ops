import os; WD=os.environ.get('FIG_WORK','/tmp/figure/work')+'/'
import mediapipe as mp,numpy as np,sys
from mediapipe.tasks import python as P
from mediapipe.tasks.python import vision as Vv
def run(paths):
    d=Vv.FaceLandmarker.create_from_options(Vv.FaceLandmarkerOptions(base_options=P.BaseOptions(model_asset_path=WD+'fl.task'),num_faces=1,min_face_detection_confidence=.3)); o=[]
    from PIL import Image,ImageOps
    for p in paths:
        im=ImageOps.exif_transpose(Image.open(p)).convert('RGB'); 
        if max(im.size)>1600: im.thumbnail((1600,1600))
        a=np.asarray(im); r=d.detect(mp.Image(image_format=mp.ImageFormat.SRGB,data=np.ascontiguousarray(a)))
        if not r.face_landmarks: o.append((im,None)); continue
        L=r.face_landmarks[0]; o.append((im,np.array([[q.x*im.width,q.y*im.height,q.z*im.width] for q in L])))
    return o
