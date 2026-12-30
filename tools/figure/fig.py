import os,sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); WD=os.environ.get('FIG_WORK','/tmp/figure/work')+'/'
import mh,numpy as np
from scipy.spatial.transform import Rotation as Ro
m,D=mh.base(); BN=[b['name'] for b in m['bones']]; PA={b['name']:b['parent'] for b in m['bones']}; BI={n:i for i,n in enumerate(BN)}
MIX={'macrodetails/caucasian-male-young':1,'macrodetails/universal-male-young-averagemuscle-averageweight':.72,'macrodetails/universal-male-young-averagemuscle-minweight':.28,'macrodetails/proportions/male-young-averagemuscle-averageweight-idealproportions':.35}
V0=mh.shape(MIX); F,FU,UV=mh.quads(); nV=len(V0)
W=np.zeros((nV,len(BN)),np.float32)
o=D['wOff']
for v in range(nV): W[v,D['wBone'][o[v]:o[v+1]]]+=D['wVal'][o[v]:o[v+1]]
W/=np.maximum(W.sum(1,keepdims=True),1e-9)
def joints(V): return {k:V[v].mean(0) for k,v in m['joints'].items()}
J=joints(V0); H=lambda b:J[[x for x in m['bones'] if x['name']==b][0]['head']]; TL=lambda b:J[[x for x in m['bones'] if x['name']==b][0]['tail']]
order=[]; 
def walk(n):
    order.append(n); [walk(c) for c in BN if PA[c]==n]
[walk(n) for n in BN if PA[n] not in BI]
def fk(rot):      # rot: bone -> function(current parent matrix 3x3) or a rotation in world axes
    M={}
    for n in order:
        P=M[PA[n]] if PA[n] in M else (np.eye(3),np.zeros(3)); h=H(n); c=P[0]@h+P[1]; R=P[0]
        if n in rot: R=rot[n](R)@R
        M[n]=(R,c-R@h)
    return M
def align(a,b):
    a=a/np.linalg.norm(a); b=np.asarray(b,float); b=b/np.linalg.norm(b); v=np.cross(a,b); s=np.linalg.norm(v); return np.eye(3) if s<1e-9 else Ro.from_rotvec(v/s*np.arctan2(s,a@b)).as_matrix()
def rest(grip=0.0,curl=(14,22,14)):
    R={}
    for s,S in (('L',1),('R',-1)):
        rz=lambda deg:(lambda Rp,deg=deg,S=S:Ro.from_euler('z',-S*deg,degrees=True).as_matrix())
        R['shoulder01.'+s]=rz(5)
        ua=H('lowerarm01.'+s)-H('upperarm01.'+s); R['upperarm01.'+s]=lambda Rp,ua=ua,S=S:align(Rp@ua,(S*.135,-1,-.03))
        fa=H('wrist.'+s)-H('lowerarm01.'+s); R['lowerarm01.'+s]=lambda Rp,fa=fa,S=S:align(Rp@fa,(S*.055,-1,.115))
        ha=H('finger3-1.'+s)-H('wrist.'+s); R['wrist.'+s]=lambda Rp,ha=ha,S=S:align(Rp@ha,(S*-.02,-1,.08))
        pal=np.cross(H('finger2-1.'+s)-H('wrist.'+s),H('finger5-1.'+s)-H('wrist.'+s))
        for f in range(1,6):
            for k in range(1,4):
                b=f'finger{f}-{k}.{s}'; d=TL(b)-H(b); ax=-np.cross(d,pal)*S; ax/=np.linalg.norm(ax)
                g=(curl[k-1]*(1+.12*(f-2)) if f>1 else (6,8,8)[k-1]); g2=(62,78,48)[k-1] if f>1 else (18,30,40)[k-1]; a=np.radians(g+(g2-g)*grip)
                R[b]=lambda Rp,ax=ax,a=a:Ro.from_rotvec(Rp@ax*a).as_matrix()
        lg=H('foot.'+s)-H('upperleg01.'+s); R['upperleg01.'+s]=lambda Rp,lg=lg,S=S:align(Rp@lg,(S*.006,-1,-.012))
        ft=TL('foot.'+s)-H('foot.'+s); R['foot.'+s]=lambda Rp,S=S:Rp.T
    return fk(R)
def lbs(P,Wt,M):
    O=np.zeros_like(P)
    for n,(R,t) in M.items():
        w=Wt[:,BI[n]]; k=w>0
        if k.any(): O[k]+=w[k,None]*(P[k]@R.T+t)
    return O
def pweights(Dp): 
    r=Dp['refs'].reshape(-1,3).astype(int); w=np.clip(Dp['weights'].reshape(-1,3),0,None); w=w/np.maximum(w.sum(1,keepdims=True),1e-9); return (W[r]*w[:,:,None]).sum(1)
AX=lambda V,z0:np.stack([V[:,2],V[:,0],V[:,1]-z0],1)*.1
