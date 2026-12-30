# The vest: no ready one in the package. The trunk of the T-shirt, each quad cut in four, smoothed, moved outwards,
# with a rolled edge at the arms and the hem and a standing collar. Its picture places are metres on the front or the back.
import numpy as np
def split(P,q,W):          # every quad into four; points on shared sides are shared
    n=len(W); e=np.concatenate([q[:,[i,(i+1)%4]] for i in range(4)]); es=np.sort(e,1); u,inv=np.unique(es,axis=0,return_inverse=True); inv=inv.reshape(4,-1).T; m=n+inv; c=n+len(u)+np.arange(len(q)); f=lambda A:np.concatenate([A,(A[u[:,0]]+A[u[:,1]])/2,A[q].mean(1)])
    Q=np.concatenate([np.stack([q[:,i],m[:,i],c,m[:,(i+3)%4]],1) for i in range(4)]); return [f(p) for p in P] if isinstance(P,list) else f(P),Q,f(W)
def topo(n,q):
    e=np.concatenate([q[:,[i,(i+1)%4]] for i in range(4)]); es=np.sort(e,1); u,i,c=np.unique(es,axis=0,return_index=True,return_counts=True); return u,e[i[c==1]]
def smooth(P,u,bd,k,l=.5):
    n=len(P); isb=np.zeros(n,bool); isb[bd.ravel()]=1; ui=u[~(isb[u[:,0]]&isb[u[:,1]])]
    for _ in range(k):
        S=np.zeros_like(P); c=np.zeros(n); np.add.at(S,ui[:,0],P[ui[:,1]]); np.add.at(S,ui[:,1],P[ui[:,0]]); np.add.at(c,ui[:,0],1); np.add.at(c,ui[:,1],1); Q=P+(S/np.maximum(c,1)[:,None]-P)*l; Q[isb]=P[isb]
        S=np.zeros_like(P); c=np.zeros(n); np.add.at(S,bd[:,0],P[bd[:,1]]); np.add.at(S,bd[:,1],P[bd[:,0]]); np.add.at(c,bd[:,0],1); np.add.at(c,bd[:,1],1); R=P+(S/np.maximum(c,1)[:,None]-P)*l*.8; Q[isb]=R[isb]; P=Q
    return P
def normals(P,q):
    N=np.zeros_like(P); f=np.cross(P[q[:,2]]-P[q[:,0]],P[q[:,3]]-P[q[:,1]]); [np.add.at(N,q[:,i],f) for i in range(4)]; return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-12)
def loops(bd):
    nx={int(a):int(b) for a,b in bd}; L=[]
    while nx:
        a=next(iter(nx)); l=[a]; b=nx.pop(a)
        while b!=a and b in nx: l.append(b); b=nx.pop(b)
        L.append(np.array(l))
    return L
def bake(tee,part,put,hdr,B17,top3):
    P0,D,w,q,fu,uv,l,bl=tee; c=np.stack([uv[fu].mean(1)[:,0],1-uv[fu].mean(1)[:,1]],1); k=(l[q[:,0]]==0)&(c[:,0]<.66); q=q[k]; us=np.unique(q); mp=np.full(len(P0),-1); mp[us]=np.arange(len(us)); q=mp[q]
    # rows folded inside at the hem and at the neck are not wanted: only faces that look outwards
    W=w[us]; names=['']+list(bl); Ps=[P0[us]]+[bl[n][us] for n in names[1:]]
    P=Ps[0]; N=normals(P,q); fc=P[q].mean(1); fn=N[q].mean(1); r=fc-np.array([.012,0,0]); r[:,2]=0; keep=(fn*r).sum(1)>-.02; e_=None
    def main(q):       # the largest piece
        from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components as cc
        e=np.concatenate([q[:,[i,(i+1)%4]] for i in range(4)]); _,l=cc(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(len(P),len(P))),directed=False); lq=l[q[:,0]]; return q[lq==np.bincount(lq).argmax()]
    keep&=fc[:,2]>.935; print('  shoulder seam',round(float(abs(fc[keep&(fc[:,2]>1.4)][:,1]).max()),3)); keep&=(abs(fc[:,1])<.158)|(fc[:,2]<1.36); q=main(q[keep]); us=np.unique(q); mp=np.full(len(P),-1); mp[us]=np.arange(len(us)); q=mp[q]; W=W[us]; Ps=[p[us] for p in Ps]
    Ps,q2,W2=split(Ps,q,W); u,bd=topo(len(W2),q2); Ps=[smooth(p,u,bd,14) for p in Ps]; L=loops(bd); base=Ps[0]
    kind=[]
    for lp in L: ce=base[lp].mean(0); kind.append('neck' if abs(ce[1])<.05 and ce[2]>1.3 else 'hem' if abs(ce[1])<.05 else 'arm')
    print('  vest: edges',[(k,len(lp),base[lp].mean(0).round(2).tolist()) for k,lp in zip(kind,L)])
    out=[]; 
    # how far each point is from an edge: the thickness runs out softly there
    from scipy.spatial import cKDTree
    ed=np.concatenate([lp for lp,k in zip(L,kind) if k!='neck']); dist=cKDTree(base[ed]).query(base)[0]
    for p in Ps:
        p=smooth(p,u,bd,6); n=smooth(normals(p,q2),u,bd,10); n/=np.linalg.norm(n,axis=1,keepdims=True); th=.0065+.0115*np.sqrt(np.clip(dist/.016,0,1)); v=p+n*th[:,None]; V=[v]; 
        for lp,k in zip(L,kind):
            if k!='neck': V.append(p[lp]+n[lp]*.0055+0); V.append(p[lp]-n[lp]*.004+(np.array([0,0,.02]) if k=='hem' else np.array([-.0,-np.sign(p[lp][:,1].mean())*.012,0])))
            else:
                m=v[lp].copy(); ctr=np.array([m[:,0].mean(),0,0]); a=m-ctr; a[:,2]=0; a/=np.linalg.norm(a,axis=1,keepdims=True); f=np.clip(a[:,0],0,1)
                for h,o,z in ((.012,-.002,0),(.026,-.007,0),(.040,-.0085,0),(.050,-.0085,0),(.055,-.012,0),(.051,-.0165,0),(.034,-.0165,0),(.014,-.010,0),(-.01,-.004,0)): V.append(m+a*(o+.0*h)+np.stack([f*0-h*.10,0*f,h*(1-.18*f)],1))
        out.append(np.concatenate(V))
    Q=[q2]; WW=[W2]; n=len(W2); ro=[]
    def strip(A,B): m=len(A); i=np.arange(m); j=(i+1)%m; Q.append(np.stack([A[j],A[i],B[i],B[j]],1))
    for lp,k in zip(L,kind):
        prev=lp; 
        for r in range(2 if k!='neck' else 9): cur=n+np.arange(len(lp)); n+=len(lp); strip(prev,cur); WW.append(W2[lp]); ro+=[(cur,k,r)]; prev=cur
    Q=np.concatenate(Q); WW=np.concatenate(WW); p=out[0]
    # the collar follows chest and neck half and half
    o3,b3=top3(WW); 
    for cur,k,r in ro:
        if k=='neck': t=min(1,r/3)*.55; o3[cur]=[2,3,2]; b3[cur]=[int(255-255*t),int(255*t),0]; b3[cur,0]=255-b3[cur,1]
    # places in the picture: y and z in metres; the left half is the front, the right half the back
    N=normals(p,Q); fx=(p[Q].mean(1)[:,0]-(-.004+.0*0))>.012; uvq=[]; fuq=np.zeros_like(Q); cnt=0; UVs=[]
    for side in (1,0):
        k=fx==bool(side); vv=np.unique(Q[k]); m=np.full(len(p),-1); m[vv]=cnt+np.arange(len(vv)); cnt+=len(vv); fuq[k]=m[Q[k]]; y=p[vv,1]*(1 if side else -1); UVs.append(np.stack([(.25 if side else .75)+y/1.0/1.2,(p[vv,2]-.9)/.68],1))
    U=np.concatenate(UVs); print('  vest places',U.min(0).round(3),U.max(0).round(3)); part('vest',p,Q,fuq,U,None,{k:o for k,o in zip(names[1:],out[1:])},w3=(o3,b3)); hdr['vest']={'y':1.2,'z0':.9,'zh':.68}
