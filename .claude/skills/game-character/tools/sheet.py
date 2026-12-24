# sheet.py render name out.png [tex]   -> 4x2 sheet of flat-painted views (heads on top, bodies below)
# sheet.py bake name sheet.png out.png [keepfront]  -> projects a repainted sheet back on the model
import numpy as np,sys
from PIL import Image
from scipy import ndimage as nd
from multiprocessing import Pool
from scipy.optimize import minimize
from bake import raster,vnorm,samp
S=640;YAW=(0,62,-62,180)
def geom(n):
  d=np.load(n+'.npz');V,T,U=d['V'],d['T'],d['U'];return V,T,U,vnorm(V,T)
def cams(n,V):
  import json;J=json.loads(str(np.load(n+'_rig.npz')['J']));K=json.load(open('neck.json')) if __import__('os').path.exists('neck.json') else {};b=n[:-1] if n.endswith('0') else n;hy=K.get(b,J['neck'][1])-.03;m=V[:,1]>hy;top=V[:,1].max();h=top-hy;w=np.abs(V[m][:,[0,2]]).max()*2;hs=max(h,min(w,h*1.5))*1.04
  return [(y,np.array([0,(top+hy)/2,V[m,2].mean() if 1 else 0]),S/hs) for y in YAW]+[(y,np.array([0,.5,0]),S/1.03) for y in YAW]
def tr(P,c):
  a=np.radians(c[0]);R=np.array([[np.cos(a),0,-np.sin(a)],[0,1,0],[np.sin(a),0,np.cos(a)]]);Q=(P-c[1])@R.T;return np.stack([S/2+Q[:,0]*c[2],S/2-Q[:,1]*c[2],Q[:,2]],1),R
def one(a):
  V,T,U,A,c=a;P,R=tr(V,c);Z,I,B=raster(P,T,S,S);k=I>=0;o=np.full((S,S,3),255,'f')
  if A is not None:uv=(U[I[k]]*B[k][...,None]).sum(1);o[k]=samp(A,uv[:,0]*A.shape[1],(1-uv[:,1])*A.shape[0])
  return o,Z
def views(n,A):
  V,T,U,N=geom(n);C=cams(n,V)
  with Pool(4) as p:return V,T,U,N,C,p.map(one,[(V,T,U,A,c) for c in C])
def put(vs):
  o=np.full((1440,2560,3),255,'u1')
  for i,(v,_) in enumerate(vs):r,c=divmod(i,4);o[60+r*(S+40):60+r*(S+40)+S,c*S:c*S+S]=v.clip(0,255)
  return o
def render(n,out,tex=None):
  A=np.asarray(Image.open(tex or n+'_t.png').convert('RGB'),'f');Image.fromarray(put(views(n,A)[5])).save(out)
def align(g,t,m,tm,local):  # first the whole view (shift+scale), then gentle local slides
  r=4;z=lambda x:nd.zoom(x.astype('f'),1/r,order=1);hp=lambda x:x-nd.gaussian_filter(x,5);a,b=z(g.mean(2)),z(t.mean(2));ma,mb=z(m),z(tm);a=hp(np.where(ma>.5,a,255))/40;b=hp(np.where(mb>.5,b,255))/40
  h,w=a.shape;yy,xx=np.mgrid[0:h,0:w].astype('f');c0=((w-1)/2,(h-1)/2);best=(1e18,0,0,1)
  def wr(im,dx,dy,s):return nd.map_coordinates(im,[(yy-c0[1])*s+c0[1]+dy,(xx-c0[0])*s+c0[0]+dx],order=1,mode='nearest')
  cost=lambda dx,dy,s:((a-wr(b,dx,dy,s))**2).mean()+1.5*((ma-wr(mb,dx,dy,s))**2).mean()+1e-5*(dx*dx+dy*dy)
  for s in(.97,.985,1,1.015,1.03):
    for dx in range(-5,6):
      for dy in range(-5,6):
        c=cost(dx,dy,s)
        if c<best[0]:best=(c,dx,dy,s)
  o=minimize(lambda q:cost(q[0],q[1],1+q[2]/50),[best[1],best[2],(best[3]-1)*50],method='Nelder-Mead',options=dict(maxiter=60,initial_simplex=np.array([best[1],best[2],(best[3]-1)*50])+np.array([[0,0,0],[.6,0,0],[0,.6,0],[0,0,.4]])));dx,dy,s=o.x[0],o.x[1],1+o.x[2]/50
  D=np.stack([(xx-c0[0])*(s-1)+dx,(yy-c0[1])*(s-1)+dy])
  if local:
    b2=wr(b,dx,dy,s);bs=np.full(a.shape,1e9);E=np.zeros((2,)+a.shape)
    for ey in range(-3,4):
      for ex in range(-3,4):
        c=nd.uniform_filter((a-np.roll(b2,(-ey,-ex),(0,1)))**2,17)+.006*(ex*ex+ey*ey);k=c<bs;bs[k]=c[k];E[0][k]=ex;E[1][k]=ey
    ww=(ma>.5)+1e-3;D+=np.stack([nd.gaussian_filter(e*ww,6)/nd.gaussian_filter(ww,6) for e in E])
  return np.stack([nd.zoom(e,r,order=1)*r for e in D]),(round(dx*r,1),round(dy*r,1),round(s,3))
def bake(n,sheet,out,keep=False,N=2048,base=None,local=True):
  A=np.asarray(Image.open(base or n+'_t.png').convert('RGB').resize((N,N)),'f');V,T,U,VN,C,vs=views(n,A);sh=np.asarray(Image.open(sheet).convert('RGB').resize((2560,1440),Image.LANCZOS))
  uv=np.stack([U[...,0]%1.00001*N,(1-U[...,1])*N,np.zeros(U.shape[:2])],-1);_,I,B=raster(uv.reshape(-1,3),np.arange(len(T)*3).reshape(-1,3),N,N);ok=I>=0;ti=I[ok];b=B[ok].astype(float);P=(V[T[ti]]*b[...,None]).sum(1);Nn=(VN[T[ti]]*b[...,None]).sum(1);Nn/=np.linalg.norm(Nn,axis=1,keepdims=True)+1e-9
  acc=np.zeros((len(P),3));W=np.zeros(len(P))
  for i,(c,(g,Z)) in enumerate(zip(C,vs)):
    r,cc=divmod(i,4);t=sh[60+r*(S+40):60+r*(S+40)+S,cc*S:cc*S+S].astype('f');m=Z>-1e8;w0=(t.min(2)>238);L,_=nd.label(w0);e=set(np.r_[L[0],L[-1],L[:,0],L[:,-1]])-{0};bg=np.isin(L,list(e))
    D,af=align(g,t,m,~bg,local);jump=(nd.maximum_filter(Z,7)-nd.minimum_filter(np.where(Z<-1e8,9,Z),7)*1.)>.03;jump=nd.maximum_filter(np.where(m,Z,-9),7)-Z>.025;q,R=tr(P,c);nz=(Nn@R.T)[:,2];inn=(q[:,0]>3)&(q[:,0]<S-3)&(q[:,1]>3)&(q[:,1]<S-3)
    x,y=q[:,0].clip(0,S-1),q[:,1].clip(0,S-1);Zm=nd.maximum_filter(Z,3)[y.astype(int),x.astype(int)];vis=(q[:,2]>Zm-.012)
    sx=x+samp(D[0][...,None],x,y)[:,0];sy=y+samp(D[1][...,None],x,y)[:,0];dt=nd.distance_transform_edt(~bg);ix=nd.distance_transform_edt(dt<4,return_distances=False,return_indices=True);col=samp(t[ix[0],ix[1]],sx,sy);E=dt[sy.astype(int).clip(0,S-1),sx.astype(int).clip(0,S-1)]
    w=(np.clip((nz-.1)/.75,0,1)**9+1e-7*(nz>.02))*vis*inn*np.where(jump[y.astype(int),x.astype(int)],.003,1)*np.clip(E/5,.02,1)*(200 if r==0 else 1)
    if i%4==0 and r==0:w*=1.6
    if r==0:hb=C[0][1][1]-S/2/C[0][2];w*=np.clip((P[:,1]-hb-.01)/.03,0,1)
    if keep:
      if i%4==0:w*=0
    print(i,af,end=' ')
    acc+=col*w[:,None];W+=w
  if keep:  # the big front picture already painted these: leave them alone where they face us
    fz=Nn[:,2];Zf=vs[4][1];q,_=tr(P,C[4]);v=q[:,2]>nd.maximum_filter(Zf,3)[q[:,1].astype(int).clip(0,S-1),q[:,0].astype(int).clip(0,S-1)]-.015;w=np.clip((fz-.45)/.3,0,1)*v*8;acc+=A[ok]*w[:,None];W+=w
  base=A[ok];f=W>1e-8;col=np.where(f[:,None],acc/np.maximum(W,1e-12)[:,None],0)
  if (~f).any():  # hidden bits: colour from the closest painted spot
    from scipy.spatial import cKDTree;g=np.where(f)[0];g=np.random.default_rng(0).choice(g,min(len(g),120000),replace=False);_,j=cKDTree(np.c_[P[g],Nn[g]*.03]).query(np.c_[P[~f],Nn[~f]*.03],k=4,workers=4);col[~f]=col[g][j].mean(1)
  O=np.zeros((N,N,3));O[ok]=col;ix=nd.distance_transform_edt(~ok,return_distances=False,return_indices=True);Image.fromarray(O[ix[0],ix[1]].clip(0,255).astype('u1')).save(out);print('\npainted',f.mean().round(3))
if __name__=='__main__':
  a=sys.argv
  if a[1]=='render':render(a[2],a[3],*a[4:5])
  else:bake(a[2],a[3],a[4],len(a)>5 and a[5]=='keepfront')
