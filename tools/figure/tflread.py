import flatbuffers, struct, sys, numpy as np
from flatbuffers import table, number_types as N, encode
class T:
    def __init__(s,b,p): s.t=table.Table(b,p); s.b=b
    def o(s,i): return s.t.Offset(4+2*i)
    def num(s,i,f,d=0):
        o=s.o(i); return s.t.Get(f,o+s.t.Pos) if o else d
    def sub(s,i):
        o=s.o(i); return T(s.b,s.t.Indirect(o+s.t.Pos)) if o else None
    def vec(s,i):
        o=s.o(i)
        if not o: return []
        v=s.t.Vector(o); return [T(s.b,s.t.Indirect(v+4*k)) for k in range(s.t.VectorLen(o))]
    def arr(s,i,dt):
        o=s.o(i)
        if not o: return np.zeros(0,dt)
        v=s.t.Vector(o); n=s.t.VectorLen(o); return np.frombuffer(s.b,dt,n,v)
    def st(s,i):
        o=s.o(i); return s.t.String(o+s.t.Pos).decode() if o else ''
OPS={0:'ADD',1:'AVGPOOL',2:'CONCAT',3:'CONV',4:'DWCONV',5:'D2S',6:'DEQUANT',9:'FC',14:'LOGISTIC',17:'MAXPOOL',18:'MUL',19:'RELU',21:'RELU6',22:'RESHAPE',23:'RESIZE',25:'SOFTMAX',28:'TANH',32:'CUSTOM',34:'PAD',36:'GATHER',39:'TRANSPOSE',40:'MEAN',41:'SUB',42:'DIV',43:'SQUEEZE',45:'STRIDED_SLICE',49:'SPLIT',53:'CAST',54:'PRELU',55:'MAXIMUM',57:'MINIMUM',65:'SLICE',67:'TCONV',74:'SUM',75:'SQRT',78:'POW',83:'PACK',102:'SPLIT_V',117:'HARD_SWISH',122:'MATDIAG',126:'BATCH_MATMUL'}
TY={0:np.float32,1:np.float16,2:np.int32,3:np.uint8,4:np.int64,9:np.int8}
def load(fn):
    b=bytearray(open(fn,'rb').read()); m=T(b,encode.Get(N.UOffsetTFlags.packer_type,b,0))
    codes=[(max(c.num(0,N.Int8Flags),c.num(3,N.Int32Flags)),c.st(1)) for c in m.vec(1)]
    buf=m.vec(4); g=m.vec(2)[0]; tens=[]
    for t in g.vec(0):
        ty=t.num(1,N.Int8Flags); bi=t.num(2,N.Uint32Flags); raw=buf[bi].arr(0,np.uint8); sh=[int(v) for v in t.arr(0,np.int32)]
        a=np.frombuffer(raw.tobytes(),TY[ty]).reshape(sh) if len(raw) else None
        tens.append(dict(sh=sh,ty=ty,name=t.st(3),a=a))
    ops=[]
    for o in g.vec(3):
        c=codes[o.num(0,N.Uint32Flags)]; ops.append(dict(op=OPS.get(c[0],c[0]) if c[0]!=32 else 'C:'+c[1],i=[int(v) for v in o.arr(1,np.int32)],o=[int(v) for v in o.arr(2,np.int32)],opt=o.sub(4),cus=bytes(o.arr(5,np.uint8))))
    return dict(t=tens,ops=ops,i=[int(v) for v in g.arr(1,np.int32)],o=[int(v) for v in g.arr(2,np.int32)])
if __name__=='__main__':
    for f in sys.argv[1:]:
        M=load(f); from collections import Counter
        print(f,Counter(o['op'] for o in M['ops'])); print(' in',[(M['t'][k]['name'],M['t'][k]['sh']) for k in M['i']]); print(' out',[(M['t'][k]['name'],M['t'][k]['sh']) for k in M['o']])
        print(' const bytes',sum(t['a'].nbytes for t in M['t'] if t['a'] is not None), Counter(t['ty'] for t in M['t'] if t['a'] is not None))
