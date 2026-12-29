import gzip,struct,json,numpy as np
import os
A=os.environ.get('FIG_DATA','/tmp/figure/package/assets')+'/'      # the assets folder of the npm package ara3d-data 1.4.0 (CC0)
def pack(f):
    b=gzip.decompress(open(A+f,'rb').read()); n=struct.unpack('<I',b[4:8])[0]; h=json.loads(b[8:8+n]); o=8+n; D={}
    T={'Uint32Array':'<u4','Float32Array':'<f4','Uint16Array':'<u2','Uint8Array':'u1','Int16Array':'<i2','Int8Array':'i1','Int32Array':'<i4'}
    for a in h['arrays']: D[a['name']]=np.frombuffer(b,T[a['type']],a['length'],o+a['offset'])
    return h['meta'],D
class Base: pass
def base():
    m,D=pack('base.pack'); return m,D
_T=None
def targets():
    global _T
    if _T is None:
        m,D=pack('targets.pack'); _T=(m,D)
    return _T
def target(name):
    m,D=targets(); s,n,k=m['targets'][name]; idx=np.cumsum(D['idx'][s:s+n].astype(np.int64)); g=lambda a:(D[a+'lo'][s:s+n].astype(np.int64)|(D[a+'hi'][s:s+n].astype(np.int64)<<8))
    def z(v): return np.where(v&1,-(v+1)//2,v//2) if True else v
    raw=[g(a) for a in 'xyz']; return idx,raw,k
def tg(name):
    m,D=targets(); s,n,k=m['targets'][name]; idx=np.cumsum(D['idx'][s:s+n].astype(np.int64))&65535
    f=lambda a:(np.cumsum(D[a+'lo'][s:s+n].astype(np.int64)|(D[a+'hi'][s:s+n].astype(np.int64)<<8))&65535).astype(np.uint16).astype(np.int16).astype(np.float64)*k
    return idx,np.stack([f('x'),f('y'),f('z')],1)
def names(): return list(targets()[0]['targets'])
def shape(ws,V=None):
    if V is None: V=base()[1]['positions'].reshape(-1,3).astype(np.float64).copy()
    for n,w in ws.items():
        if w: i,d=tg(n); V[i]+=d*w
    return V
MALE={'macrodetails/caucasian-male-young':1,'macrodetails/universal-male-young-averagemuscle-averageweight':1,'macrodetails/proportions/male-young-averagemuscle-averageweight-idealproportions':0.3}
def quads():
    D=base()[1]; return D['faceVerts'].reshape(-1,4).astype(np.int64),D['faceUVs'].reshape(-1,4).astype(np.int64),D['uvs'].reshape(-1,2)
def proxy(f,V):
    m,D=pack('proxies/'+f+'.pack'); r=D['refs'].reshape(-1,3).astype(int); w=D['weights'].reshape(-1,3); o=D['offsets'].reshape(-1,3).astype(float).copy()
    for a in range(3):
        i,j,L=m['scale'][a]; o[:,a]*=abs(V[int(i),a]-V[int(j),a])/L
    P=(V[r]*w[:,:,None]).sum(1)+o; return P,m,D
