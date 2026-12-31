# Makes models/face.bin, the small networks that find a face in a photo (module 149): python facenet.py DIR OUT
# DIR holds, from the npm packages @mediapipe/face_mesh 0.4.1633559619 and @mediapipe/selfie_segmentation
# 0.1.1675465747 (Google, Apache License 2.0): face_detection_short_range.tflite, face_landmark_with_attention.tflite
# (both inside face_mesh_solution_packed_assets.data) and selfie_segmentation.tflite.
# Nothing is changed in the numbers: the steps are written down as a list the app can read, the weights as they are
# (16-bit). Layout as figure.bin: "GKF2", length of the JSON header, the header, then the weights.
import sys,json,struct,numpy as np
import tflread as tfl
from flatbuffers import flexbuffers, number_types as N
D,OUT=sys.argv[1:3]
NETS={'det':'face_detection_short_range.tflite','mark':'face_landmark_with_attention.tflite','seg':'selfie_segmentation.tflite'}
buf=bytearray(); hdr={'net':{}}
def put(a):
    while len(buf)%2: buf.append(0)
    o=len(buf); buf.extend(a.astype(np.float16).tobytes()); return o
I8,I32,F32=N.Int8Flags,N.Int32Flags,N.Float32Flags
for name,fn in NETS.items():
    M=tfl.load(D+'/'+fn); T=M['t']; al={}; con={}; ops=[]
    val=lambda k:T[k]['a']
    def ref(k):
        k=al.get(k,k)
        if val(k) is not None and str(k) not in con:
            a=val(k); con[str(k)]=[a.reshape(-1).tolist(),list(a.shape)] if a.size<=16 else [put(a),list(a.shape)]
        return int(k)
    for o in M['ops']:
        op,i,u,q=o['op'],o['i'],o['o'],o['opt']; sh=T[u[0]]['sh']
        if op=='DEQUANT': al[u[0]]=al.get(i[0],i[0]); continue
        if op in('RESHAPE','STRIDED_SLICE'): ops.append(['same',[ref(i[0])],u[0],{'s':sh}]); continue
        if op=='PAD': ops.append(['pad',[ref(i[0])],u[0],{'p':val(i[1]).tolist(),'s':sh}]); continue
        if op in('CONV','DWCONV'):
            b=1 if op=='DWCONV' else 0; ops.append([op.lower(),[ref(k) for k in i],u[0],{'v':q.num(0,I8),'st':[q.num(2,I32),q.num(1,I32)],'a':q.num(3+b,I8),'s':sh}]); assert q.num(4+b,I32,1)==1; continue
        if op in('MAXPOOL','AVGPOOL'): ops.append([op.lower(),[ref(i[0])],u[0],{'v':q.num(0,I8),'st':[q.num(2,I32),q.num(1,I32)],'k':[q.num(4,I32),q.num(3,I32)],'a':q.num(5,I8),'s':sh}]); continue
        if op in('ADD','MUL'): ops.append([op.lower(),[ref(k) for k in i],u[0],{'a':q.num(0,I8) if q else 0,'s':sh}]); continue
        if op in('PRELU','RELU','HARD_SWISH','LOGISTIC'): ops.append([op.lower(),[ref(k) for k in i],u[0],{'s':sh}]); continue
        if op=='CONCAT': ops.append(['concat',[ref(k) for k in i],u[0],{'x':q.num(0,I32),'s':sh}]); continue
        if op=='RESIZE': ops.append(['resize',[ref(i[0])],u[0],{'ac':q.num(2,N.BoolFlags),'hp':q.num(3,N.BoolFlags),'s':sh}]); continue
        if op=='C:Landmarks2TransformMatrix': c=flexbuffers.Loads(o['cus']); ops.append(['l2m',[ref(i[0])],u[0],{'l':c['left_rotation_idx'],'r':c['right_rotation_idx'],'x':c['scale_x'],'w':c['output_width'],'q':c['subset_idxs'],'s':sh}]); continue
        if op=='C:TransformTensorBilinear': ops.append(['warp',[ref(k) for k in i],u[0],{'s':sh}]); continue
        if op=='C:TransformLandmarks': ops.append(['move',[ref(k) for k in i],u[0],{'s':sh}]); continue
        if op=='C:Convolution2DTransposeBias': ops.append(['up2',[ref(k) for k in i],u[0],{'s':sh}]); continue
        raise SystemExit('unknown step '+op)
    hdr['net'][name]={'i':M['i'][0],'in':T[M['i'][0]]['sh'],'o':[int(al.get(k,k)) for k in M['o']],'c':con,'ops':ops}
hdr['mk']=json.load(open('marks.json'))      # where each of the 468 marks lies on the plain head: three points and how much of the second and third (README.md says how they were found)
h=json.dumps(hdr,separators=(',',':')).encode(); h+=b' '*((-(8+len(h)))%4)
open(OUT,'wb').write(b'GKF2'+struct.pack('<I',len(h))+h+bytes(buf)); print(len(h),len(buf))
