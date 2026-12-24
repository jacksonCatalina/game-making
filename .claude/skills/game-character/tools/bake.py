import numpy as np,sys
from PIL import Image
from scipy import ndimage as nd
from scipy.optimize import minimize
Image.MAX_IMAGE_PIXELS=None
def mask(im):
  a=np.asarray(im).astype(int);bg=(a.min(2)>236)&(a.max(2)-a.min(2)<12);L,_=nd.label(bg);e=set(np.r_[L[0],L[-1],L[:,0],L[:,-1]])-{0};b=np.isin(L,list(e));sz=nd.sum(bg,L,range(1,L.max()+1))
  big=[i+1 for i,s in enumerate(sz) if s>a.shape[0]*a.shape[1]*.0015];hole=np.isin(L,[i+1 for i,s in enumerate(sz) if s>150]);hole&=nd.uniform_filter(a.min(2).astype('f'),9)>249;m=~(b|hole);L,n=nd.label(m);s=nd.sum(m,L,range(1,n+1));return L==(np.argmax(s)+1)
def proj(p,V):  # p: scale,cx,cy,k(persp),pitch
  s,cx,cy,k,t=p;c,q=np.cos(t),np.sin(t);y=(V[:,1]-.5);z=V[:,2];y,z=y*c-z*q,y*q+z*c;w=s/(1-k*z);return np.stack([cx+V[:,0]*w,cy-y*w,z],1)
def dense(V,T,n=90000,seed=0):
  r=np.random.default_rng(seed);a=V[T];ar=np.linalg.norm(np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]),axis=1);i=r.choice(len(T),n,p=ar/ar.sum());u=r.random((n,2));f=u.sum(1)>1;u[f]=1-u[f];return a[i,0]+u[:,:1]*(a[i,1]-a[i,0])+u[:,1:]*(a[i,2]-a[i,0])
def sil(P,h,w):
  g=np.zeros((h,w),bool);x=P[:,0].astype(int);y=P[:,1].astype(int);o=(x>=0)&(x<w)&(y>=0)&(y<h);g[y[o],x[o]]=1;return nd.binary_closing(g,iterations=2)
def fit(V,T,M,pitch=True):
  H=300;W=round(H*M.shape[1]/M.shape[0]);m=np.asarray(Image.fromarray(M).resize((W,H)));D=dense(V,T);ys,xs=np.where(m);s=np.ptp(ys);x0=[s,(xs.min()+xs.max())/2,(ys.min()+ys.max())/2,.3,0.]
  def f(q):
    if not 0<=q[3]<1.2 or abs(q[4])>.25:return 2
    g=sil(proj(q,D),H,W);return 1-(g&m).sum()/(g|m).sum()
  best=None
  for k,t in ((.1,0),(.5,.05),(.5,-.05)):
    x=[*x0[:3],k,t];S=np.array([x]+[[*x[:i],x[i]+d,*x[i+1:]] for i,d in enumerate((8,5,5,.2,.05))]);r=minimize(f,x,method='Nelder-Mead',options=dict(initial_simplex=S,maxiter=160,xatol=1e-3,fatol=1e-5))
    if best is None or r.fun<best.fun:best=r
  k=M.shape[0]/H;p=best.x.copy();p[:3]*=k;print('fit iou',1-best.fun,p.round(3));return p
def raster(P,T,h,w,attr=None):  # returns tri index & bary, nearest = max z (or no z)
  Z=np.full((h,w),-1e9);I=np.full((h,w),-1,int);B=np.zeros((h,w,3),'f');A=P[T]
  lo=np.floor(A[:,:,:2].min(1)).astype(int);hi=np.ceil(A[:,:,:2].max(1)).astype(int)
  for i in range(len(T)):
    x0,y0=max(lo[i,0],0),max(lo[i,1],0);x1,y1=min(hi[i,0]+1,w),min(hi[i,1]+1,h)
    if x1<=x0 or y1<=y0:continue
    a,b,c=A[i];d=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
    if abs(d)<1e-9:continue
    X=np.arange(x0,x1)[None]+.5;Y=np.arange(y0,y1)[:,None]+.5
    v=((X-a[0])*(c[1]-a[1])-(c[0]-a[0])*(Y-a[1]))/d;u=((b[0]-a[0])*(Y-a[1])-(X-a[0])*(b[1]-a[1]))/d;o=1-u-v
    e=-.02;k=(u>=e)&(v>=e)&(o>=e);z=o*a[2]+v*b[2]+u*c[2];s=Z[y0:y1,x0:x1];k&=z>s
    if k.any():s[k]=z[k];I[y0:y1,x0:x1][k]=i;B[y0:y1,x0:x1][k]=np.stack([o+0*z,v+0*z,u+0*z],-1)[k]
  return Z,I,B
def vnorm(V,T):
  n=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]);N=np.zeros_like(V)
  for i in range(3):np.add.at(N,T[:,i],n)
  return N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-12)
def samp(a,x,y):return np.stack([nd.map_coordinates(a[...,c].astype('f'),[y-.5,x-.5],order=1,mode='nearest') for c in range(a.shape[-1])],-1)
def view(V,T,N,im,p,flip):
  Vv=V*[-1,1,-1] if flip else V;Nv=N*[-1,1,-1] if flip else N;h,w=im.shape[:2];r=.5;P=proj(p,Vv);Q=P.copy();Q[:,:2]*=r;Z,_,_=raster(Q,T,int(h*r),int(w*r));return Vv,Nv,Z,r
def warp(V,T,M,p):  # nudge sideways/vertical so silhouette rows line up with the picture
  return V
def flow(V,T,U,base,im,M,p):  # where the painted picture has to slide so eyes, nose and mouth land on the model's own
  r=.3;H,W=int(M.shape[0]*r),int(M.shape[1]*r);Q=proj(p,V);Q[:,:2]*=r;Z,I,B=raster(Q,T,H,W);ok=I>=0;h,w=base.shape[:2];uv=(U[I[ok]]*B[ok][...,None]).sum(1)
  g=np.zeros((H,W),'f');g[ok]=samp(base,uv[:,0]%1.00001*w,(1-uv[:,1])*h).mean(1);t=np.asarray(Image.fromarray(im).convert('L').resize((W,H),Image.LANCZOS),'f');m=ok&nd.binary_erosion(np.asarray(Image.fromarray(M).resize((W,H))),iterations=2)
  loc=lambda a,s:(a-nd.gaussian_filter(np.where(m,a,0),s)/np.maximum(nd.gaussian_filter(m.astype('f'),s),1e-3))
  a=np.where(m,loc(g,9),0);b=np.where(np.asarray(Image.fromarray(M).resize((W,H))),loc(t,9),0);best=np.full((H,W),1e9,'f');D=np.zeros((2,H,W),'f');R=9
  for dy in range(-R,R+1):
    for dx in range(-R,R+1):
      c=nd.uniform_filter((a-np.roll(b,(-dy,-dx),(0,1)))**2,21)+.35*(dx*dx+dy*dy);k=c<best;best[k]=c[k];D[0][k]=dx;D[1][k]=dy
  w=m*np.sqrt(np.maximum(nd.uniform_filter(a*a,21),0))+1e-3*m;s=7;n=nd.gaussian_filter(w,s)+1e-6;D=np.stack([nd.gaussian_filter(D[i]*w,s)/n for i in (0,1)])/r;print('slide px',np.abs(D[:,m]).mean().round(2),np.abs(D[:,m]).max().round(1));return D,r
def slide(F,q):
  D,r=F;q=q.copy();o=[nd.map_coordinates(D[i],[q[:,1]*r,q[:,0]*r],order=1,mode='nearest') for i in (0,1)];q[:,0]+=o[0];q[:,1]+=o[1];return q
def bake(npz,front,back,N=2048,pf=None,img=None):
  d=np.load(npz);V,T,U,base=d['V'],d['T'],d['U'],(d['img'] if img is None else img);VN=vnorm(V,T)
  uv=np.stack([U[...,0]%1.00001*N,(1-U[...,1])*N,np.zeros(U.shape[:2])],-1);_,I,B=raster(uv.reshape(-1,3),np.arange(len(T)*3).reshape(-1,3),N,N)
  ok=I>=0;ti=I[ok];b=B[ok].astype(float);P=(V[T[ti]]*b[...,None]).sum(1);Nn=(VN[T[ti]]*b[...,None]).sum(1);u0=(U[ti]*b[...,None]).sum(1);h,w=base.shape[:2];C=samp(base,u0[:,0]%1.00001*w,(1-u0[:,1])*h)
  acc=np.zeros_like(C);W=np.zeros(len(C));info={}
  for nm,f,flip in (('front',front,0),('back',back,1)):
    if not f:continue
    im=np.asarray(Image.open(f).convert('RGB'));M=mask(im);Vv=V*[-1,1,-1] if flip else V;p=fit(Vv,T,M) if pf is None else pf;info[nm]=p
    r=.6;Q=proj(p,Vv);Q[:,:2]*=r;Z,_,_=raster(Q,T,int(M.shape[0]*r),int(M.shape[1]*r))
    Pv=P*[-1,1,-1] if flip else P;q=proj(p,Pv);q0=q
    if not flip:F=flow(V,T,U,base,im,M,p);info['F']=F[0];q=slide(F,q)
    nz=Nn[:,2]*(-1 if flip else 1)
    gx=(q0[:,0]*r).astype(int).clip(0,Z.shape[1]-1);gy=(q0[:,1]*r).astype(int).clip(0,Z.shape[0]-1);Zm=nd.maximum_filter(Z,5);vis=q[:,2]>Zm[gy,gx]-.02
    dt=nd.distance_transform_edt(M);E=dt[q[:,1].astype(int).clip(0,M.shape[0]-1),q[:,0].astype(int).clip(0,M.shape[1]-1)]
    # pull colours near the picture edge from inside so the white background never bleeds
    idx=nd.distance_transform_edt(dt<5,return_distances=False,return_indices=True);im2=im[idx[0],idx[1]]
    c=samp(im2,q[:,0],q[:,1]);wt=np.clip((nz-.12)/.4,0,1)**1.5*vis*np.clip(E/6,0,1) if img is None else np.clip((nz-.45)/.3,0,1)*vis*np.clip((E-4)/14,0,1)
    # tone-match the base texture to the picture
    g=wt>.6;info[nm+'g']=g
    acc+=c*wt[:,None]*(1 if nm=='front' else .8);W+=wt*(1 if nm=='front' else .8)
  # carry the picture's colours into the parts neither picture sees
  from scipy.spatial import cKDTree
  g=np.where(W>.5)[0]
  if len(g)>500 and img is None:
    r=np.random.default_rng(1);g=r.choice(g,min(len(g),40000),replace=False);diff=acc[g]/W[g][:,None]-C[g];same=np.linalg.norm(diff,axis=1)<130;g=g[same];diff=diff[same]
    F=np.c_[P[g]*1.0,C[g]/255*.4];need=np.where(W<.36)[0];_,j=cKDTree(F).query(np.c_[P[need],C[need]/255*.4],k=24,workers=4);C[need]+=np.median(diff[j],axis=1)
  k=(np.clip(W/.35,0,1) if img is None else W.clip(0,1))[:,None];out=np.where(W[:,None]>1e-4,acc/np.maximum(W,1e-4)[:,None],0)*k+C*(1-k)
  A=np.zeros((N,N,3),'f');A[ok]=out;ix=nd.distance_transform_edt(~ok,return_distances=False,return_indices=True);A=A[ix[0],ix[1]]
  return d,np.clip(A,0,255).astype('u1'),info,VN
if __name__=='__main__':
  n,f,b,o=sys.argv[1:5];d,A,info,_=bake(n,f,None if b=='-' else b);Image.fromarray(A).save(o+'.png');np.savez(o+'_p.npz',p=info['front'],F=info['F'])
