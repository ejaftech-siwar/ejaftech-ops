import os,sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); WD=os.environ.get('FIG_WORK','/tmp/figure/work')+'/'
import mh,json,numpy as np
from scipy.spatial.transform import Rotation as Ro
cat=json.load(open(mh.A+'catalog.json')); NM=set(mh.names())
S=[]
for g in cat['sliders']:
    if g['category']=='Face':
        for s in g['sliders']:
            if s['id'].split('/')[0] in ('head','forehead','eyebrows','eyes','nose','mouth','cheek','chin') and not s['id'].startswith(('head/head-trans','head/head-age','head/head-back')) : S.append((s['id'],s['targets'],g['group']))
V0=mh.shape(mh.MALE); C=np.load(WD+'corr.npy'); ok=~np.isnan(C[:,3]); T=C[:,:3].astype(int); W=np.nan_to_num(C[:,3:]); z0=V0[:13380,1].min()
ax=lambda V:np.stack([V[...,2],V[...,0],V[...,1]],-1)*.1
X0=(ax(V0)-[0,0,z0*.1])[T]; X0=(X0*W[:,:,None]).sum(1)
def dl(n):
    D=np.zeros_like(V0)
    if n: i,d=mh.tg(n); D[i]+=d
    return (ax(D)[T]*W[:,:,None]).sum(1)
_P=ax(V0)-[0,0,z0*.1]; SK=np.where((np.arange(len(V0))<13380)&(_P[:,2]>1.655)&((_P[:,0]<.055)|(_P[:,2]>1.70)))[0][::3]
def dsk(n):
    D=np.zeros_like(V0)
    if n: i,d=mh.tg(n); D[i]+=d
    return ax(D)[SK]
seen=set(); B=[]; SN=[]; SP=[]
for id,tt,g in S:
    k=json.dumps(tt)
    if k in seen: continue
    seen.add(k)
    neg=sum(dl(a) for a,b in tt); pos=sum(dl(b) for a,b in tt); 
    if abs(pos).max()+abs(neg).max()<1e-5: continue
    B.append((id,tt,g,neg,pos)); SN.append(sum(dsk(a) for a,b in tt)); SP.append(sum(dsk(b) for a,b in tt))
SN=np.stack(SN); SP=np.stack(SP); N=len(B); NEG=np.stack([b[3] for b in B]); POS=np.stack([b[4] for b in B]); ids=[b[0] for b in B]
ph=np.load(WD+'ph.npy'); wh=ph[:,478,:2]; L=ph[:,:478,:2]; use=[i for i in range(len(ph)) if ph[i].any()]
DARK=[int(i) for i in os.environ.get('FIG_DARK','').split(',') if i]      # photos with sun glasses: the eyes count less
cen=np.array([X0[ok].mean(0)])
# weights of the points: the outline depends on the view; the lips are half hidden by hair; sun glasses hide the eyes
oval=[10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109]
eye=set([33,7,163,144,145,153,154,155,133,173,157,158,159,160,161,246,362,382,381,380,374,373,390,249,263,466,388,387,386,385,384,398]+list(range(468,478)))
w=np.where(ok,1.0,0); w[oval]*=.5
def model(t): return X0+np.einsum('i,ijk->jk',np.maximum(t,0),POS)+np.einsum('i,ijk->jk',np.maximum(-t,0),NEG)
def cam(p,X,s):   # p: rotvec, tx, ty, log dist, log f
    R=Ro.from_rotvec(p[:3]).as_matrix(); Y=(X-cen)@R.T; d=np.exp(p[5]); f=np.exp(p[6])*s; q=f/(d-Y[:,0]); return np.stack([p[3]*s+Y[:,1]*q,p[4]*s-Y[:,2]*q],1),q,R,Y
def solve(lam=.12,it=40):
    t=np.zeros(N); PS=[]
    for i in use:
        s=wh[i].max(); c=L[i].mean(0)/s; sz=(L[i][:,1].max()-L[i][:,1].min())/s; PS.append(np.array([0,0,0,c[0],c[1],np.log(.42),np.log(.8)])); PS[-1][5]=np.log(.8*.16/sz)
    for k in range(it):
        X=model(t); 
        for a,i in enumerate(use):       # poses
            s=wh[i].max(); 
            for _ in range(3):
                f0=cam(PS[a],X,s)[0]; r=((f0-L[i])/s*w[:,None]).ravel(); J=np.zeros((r.size,7))
                for j in range(7): e=np.zeros(7); e[j]=1e-5; J[:,j]=((cam(PS[a]+e,X,s)[0]-f0)/s*w[:,None]).ravel()/1e-5
                R_=np.diag([1e-6]*5+[1e-5,4e-3]); g=J.T@r; g[6]+=4e-3*(PS[a][6]-np.log(.8)); PS[a]=PS[a]-np.linalg.solve(J.T@J+R_,g)
        A=np.zeros((N,N)); b=np.zeros(N); G=np.where(t[:,None,None]>=0,POS,-NEG)
        for a,i in enumerate(use):
            s=wh[i].max(); f0,q,R,Y=cam(PS[a],X,s); ww=w.copy(); 
            if i in DARK: ww[list(eye)]*=.15
            sc=.16/((L[i][:,1].max()-L[i][:,1].min())/s)     # to metres
            D=G@R.T; Ju=(D[:,:,1]*q+Y[:,1]*q*D[:,:,0]*q/(np.exp(PS[a][6])*s))/s*sc; Jv=-(D[:,:,2]*q+Y[:,2]*q*D[:,:,0]*q/(np.exp(PS[a][6])*s))/s*sc
            r=(L[i]-f0)/s*sc; A+=(Ju*ww**2)@Ju.T+(Jv*ww**2)@Jv.T; b+=(Ju*ww**2)@r[:,0]+(Jv*ww**2)@r[:,1]
        g=np.where(t[:,None,None]>=0,SP,-SN).reshape(N,-1); ws=3.*478/len(SK)*.33; A+=ws*g@g.T; b-=ws*g@(np.einsum('i,ijk->jk',np.maximum(t,0),SP)+np.einsum('i,ijk->jk',np.maximum(-t,0),SN)).ravel()
        l=lam*1e-3*.16*np.array([6. if ('depth' in q or 'forward' in q or 'eyebrows-trans' in q or 'temple' in q) else 1. for q in ids]); H=A+np.diag(l); dt=np.linalg.solve(H,b-l*t); t=np.clip(t+.6*dt,-1,1)
    X=model(t); e=[np.sqrt((((cam(PS[a],X,wh[i].max())[0]-L[i])/wh[i].max()*.16/((L[i][:,1].max()-L[i][:,1].min())/wh[i].max()))[ok]**2).sum(1).mean())*1000 for a,i in enumerate(use)]
    return t,PS,e
if __name__=='__main__':
    print(N,'sliders'); X=model(np.zeros(N))
    for lam in (3,.6,.12):
        t,PS,e=solve(lam); print(lam,'rms mm',np.round(e,2),'|t|>.9:',(abs(t)>.9).sum(), 'f',[round(float(np.exp(p[6])),2) for p in PS],'d',[round(float(np.exp(p[5])),2) for p in PS])
        np.save(WD+f'fit_{lam}.npy',t)
        o=np.argsort(-abs(t))[:14]; print([(ids[i].split('/')[1],round(float(t[i]),2)) for i in o])
    json.dump([(b[0],b[1],b[2]) for b in B],open(WD+'sliders.json','w')); np.save(WD+'poses.npy',np.array(PS))
