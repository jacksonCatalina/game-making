# skin.py: one clean skin from a repainted 4x2 sheet. New unwrap with padding, view tones levelled, smooth hand-overs on the mesh, baked light removed.
NEW=('duane','lorna','gary','knutA','knutB','rhA','rhB','rhC','rick','leech','mc')
import numpy as np,os,shutil,sys
from PIL import Image
from scipy import ndimage as nd, sparse as sp
import sheet as sh,bake as bk
S=sh.S
def unwrap(don,N):
  f=don+'_U.npy'
  if os.path.exists(f):return np.load(f)
  import xatlas;d=np.load(don+'0.npz');V,T=d['V'].astype('f4'),d['T'].astype('u4');A=xatlas.Atlas();A.add_mesh(V,T,bk.vnorm(V,T).astype('f4'));c=xatlas.ChartOptions();c.max_cost=8.;c.normal_seam_weight=1.;c.max_iterations=3;p=xatlas.PackOptions();p.padding=7;p.resolution=N;p.bilinear=True;A.generate(c,p);vm,I,uv=A[0]
  assert (vm[I]==T).all();print('charts',A.chart_count,'use',round(A.utilization,2),A.width,A.height,A.atlas_count);assert A.atlas_count==1
  U=uv[I];np.save(f,U);return U
def adj(T,n):
  i=np.r_[T[:,0],T[:,1],T[:,2]];j=np.r_[T[:,1],T[:,2],T[:,0]];M=sp.coo_matrix((np.ones(len(i)*2),(np.r_[i,j],np.r_[j,i])),shape=(n,n)).tocsr();M.data[:]=1;return M
def limbs(out,P,T,V,ti,b,don,strength=.85):
  # even out painted shadow around sleeves and trouser legs: every ring around a limb gets one tone (fine detail stays)
  import json
  r=np.load(don+'_rig.npz');J=json.loads(str(r['J']));nm=[str(x) for x in r['names']];n=len(V);tv=T[ti];lg=np.log(np.clip(out.mean(1),6,255));s=np.zeros(n);w=np.zeros(n)
  for k in range(3):np.add.at(s,tv[:,k],lg*b[:,k]);np.add.at(w,tv[:,k],b[:,k])
  L=s/np.maximum(w,1e-9);has=w>0;cor=np.zeros(n);cw=np.zeros(n)
  for sd in 'LR':
    for bones,(a,m,e) in((('arm','shH','elH','fore'),('sh','el','wr')),(('leg','hpH','knH','shin'),('hp','kn','an'))):
      W=sum((r['ww']*(r['wi']==nm.index(x+sd))).sum(1) for x in bones if x+sd in nm)
      A,M_,E=[np.array(J[x+sd]) for x in(a,m,e)];ax1,ax2=M_-A,E-M_;l1,l2=np.linalg.norm(ax1),np.linalg.norm(ax2);u1,u2=ax1/l1,ax2/l2;t1=(V-A)@u1;t2=(V-M_)@u2;lo=t2<0;t=np.where(lo,t1/(l1+l2),(l1+t2)/(l1+l2));c=np.where(lo[:,None],A+t1[:,None]*u1,M_+t2[:,None]*u2);ax=E-A;ax/=np.linalg.norm(ax);f=np.array([0,0,1.]);f-=ax*(f@ax);f/=np.linalg.norm(f);g=np.cross(ax,f);R=V-c;th=np.arctan2(R@g,R@f)
      q=(W>.45)&has;nt,na=22,14;ti_=np.clip((t*nt),0,nt-1);ai=((th/(2*np.pi))%1)*na;G=np.full((nt,na),np.nan)
      for i in range(nt):
        for j in range(na):
          k=q&(np.abs(ti_-i-.5)<1.1)&(np.abs((ai-j-.5+na/2)%na-na/2)<.9)
          if k.sum()>4:G[i,j]=np.median(L[k])
      if np.isnan(G).all():continue
      ref=np.nanpercentile(np.where(np.isnan(G).all(1,keepdims=True),np.nanmedian(G),G),62,axis=1);ref=nd.gaussian_filter1d(ref,1.2);D=np.where(np.isnan(G),0,np.clip(ref[:,None]-G,-.3,.9));D=nd.gaussian_filter(D,(.8,.8),mode=('nearest','wrap'));k=np.clip((W-.35)/.3,0,1)*np.clip((1.02-t)/.06,0,1);v=nd.map_coordinates(D,[ti_-.5,(ai-.5)%na],order=1,mode='grid-wrap');cor+=v*k;cw+=k
  print('limb shade evened',np.abs(cor[cw>.5]).mean().round(3));return out*np.exp(strength*(cor[tv]*b).sum(1))[:,None]
def skin(n,don,N=2048,local=True,delight=.75):
  for e in('.npz','_t.png'):
    k=don+('0' if e=='.npz' else '_t0')+(e if e=='.npz' else '.png')
    if not os.path.exists(k):shutil.copy(don+e,k)
  A0=np.asarray(Image.open(don+'_t0.png').convert('RGB'),'f');g0=sh.geom;sh.geom=lambda _:g0(don+'0');cam=sh.cams;V,T,_,VN=g0(don+'0');C=cam(don,V)
  from multiprocessing import Pool
  d=np.load(don+'0.npz')
  with Pool(4) as p:vs=p.map(sh.one,[(V,T,d['U'],A0,c) for c in C])
  U=unwrap(don,N);im=np.asarray(Image.open(n+'_sh2.png').convert('RGB').resize((2560,1440),Image.LANCZOS).filter(__import__('PIL.ImageFilter').ImageFilter.UnsharpMask(1.6,90,1)))
  uv=np.stack([U[...,0]*N,(1-U[...,1])*N,np.zeros(U.shape[:2])],-1);_,I,B=bk.raster(uv.reshape(-1,3),np.arange(len(T)*3).reshape(-1,3),N,N);ok=I>=0;ti=I[ok];b=B[ok].astype('f8');b/=b.sum(1,keepdims=True)
  P=(V[T[ti]]*b[...,None]).sum(1);M=adj(T,len(V));deg=np.asarray(M.sum(1)).ravel();sm=lambda x:.5*x+.5*(M@x)/deg[:,None]
  cols=[];wv=[];vc=[]
  for i,(c,(g,Z)) in enumerate(zip(C,vs)):
    r,cc=divmod(i,4);t=im[60+r*(S+40):60+r*(S+40)+S,cc*S:cc*S+S].astype('f');m=Z>-1e8;w0=t.min(2)>238;L,_=nd.label(w0);e=set(np.r_[L[0],L[-1],L[:,0],L[:,-1]])-{0};bg=np.isin(L,list(e));D,af=sh.align(g,t,m,~bg,local);print(i,af,end=' ')
    dt=nd.distance_transform_edt(~bg);ix=nd.distance_transform_edt(dt<4,return_distances=False,return_indices=True);t=t[ix[0],ix[1]]
    def look(X):
      q,R=sh.tr(X,c);x,y=q[:,0].clip(0,S-1),q[:,1].clip(0,S-1);sx=x+bk.samp(D[0][...,None],x,y)[:,0];sy=y+bk.samp(D[1][...,None],x,y)[:,0];return q,R,x.astype(int),y.astype(int),sx,sy
    q,R,x,y,sx,sy=look(V);cv=bk.samp(t,sx,sy);cols.append(bk.samp(t,*look(P)[4:]));vc.append(cv)
    jump=nd.maximum_filter(np.where(m,Z,-9),5)-Z;nz=(VN@R.T)[:,2];inn=(q[:,0]>6)&(q[:,0]<S-6)&(q[:,1]>6)&(q[:,1]<S-6);E=dt[sy.astype(int).clip(0,S-1),sx.astype(int).clip(0,S-1)]
    weak=(q[:,2]>Z[y,x]-.006)&(nz>.1)&inn&(E>1)&((jump[y,x]<.012)|(jump[y,x]>9)|(nz>.5));vis=(q[:,2]>nd.maximum_filter(Z,3)[y,x]-.008)&(nz>.12)&inn&(E>2)&((jump[y,x]<.03)|(jump[y,x]>9));vis=vis&((M@(~vis).astype('f'))==0)  # drop anything touching a hidden edge
    w=np.clip((nz-.1)/.8,0,1)**5*vis*(1. if r else 60.)*(1.8 if cc==0 else 1.)*(.8 if cc==3 else 1)
    if r==0:hb=c[1][1]-S/2/c[2];w=w*np.clip((V[:,1]-hb-.012)/.03,0,1)
    k=(w>0)[:,None].astype('f');w=w[:,None]
    for _ in range(5):w=sm(w)*k;k2=k
    f=k.copy()
    for _ in range(3):f=np.minimum(f,sm(f))  # fade to nothing at the edge of what this view can see
    kw=(weak&((V[:,1]>c[1][1]-S/2/c[2]+.012) if r==0 else True)).astype('f')[:,None];ww=1e-4*np.clip(nz,0,1)[:,None]**2*(8 if r==0 else 1)*kw;ww=np.minimum(sm(ww)*kw,ww)
    wv.append((w*np.clip((f-.5)*2,0,1)+ww)[:,0])
  Wv=np.stack(wv,1);X=np.stack(vc,1).astype('f8')
  # level the tones: every view may drift slowly, never sharply, toward what all views agree on
  off=np.zeros_like(X);has=(Wv>1e-9)
  for it in range(14):
    w=np.where(has,1.,0)*np.array([3,2,2,2,1,1,1,1]);mu=((X+off)*w[...,None]).sum(1)/np.maximum(w.sum(1),1e-9)[:,None];dif=(mu[:,None]-(X+off));good=has&(np.abs(dif).max(-1)<60)
    for i in range(8):
      a=np.c_[dif[:,i]*good[:,i,None],good[:,i,None]]
      for _ in range(12):a=sm(a)
      off[:,i]+=.7*a[:,:3]/(a[:,3:]+.02)
  PW=Wv/np.maximum(Wv.max(1,keepdims=True),1e-12);PW=np.where(has,PW**2,0);tot=PW.sum(1,keepdims=True);PW=np.where(tot>0,PW/np.maximum(tot,1e-9),0)
  known=(Wv.max(1)>1e-8);cvx=((X+off)*PW[...,None]).sum(1);K=known[:,None].astype('f8')
  # places no view can see: let the colour creep in along the surface
  cc_=cvx*K;k=K.copy()
  for _ in range(400):
    a=M@cc_;bb=M@k;cc_=np.where(known[:,None],cvx,a/np.maximum(bb,1e-9));k=np.where(known[:,None],1.,np.minimum(bb,1.)*(bb>0))
  cvx=cc_;conf=K
  for _ in range(2):conf=np.minimum(conf,sm(conf))
  tv=T[ti];itp=lambda a:(a[tv]*b[...,None]).sum(1);w=itp(PW);o=itp(off.reshape(len(V),-1)).reshape(-1,8,3);out=np.zeros((len(P),3))
  for i in range(8):out+=(cols[i]+o[:,i])*w[:,i,None]
  s=w.sum(1,keepdims=True);cf=np.clip(itp(conf),0,1)*np.clip(s*1.2-.2,0,1);out=np.where(s>1e-6,out/np.maximum(s,1e-6),0)*cf+itp(cvx)*(1-cf)
  # take the painted light out (warm one side, blue the other): what follows the surface direction is light, not paint
  Nn=itp(VN);Nn/=np.linalg.norm(Nn,axis=1,keepdims=True)+1e-9;x,y,z=Nn.T;H=np.stack([x,y,z,x*y,y*z,x*z,x*x-y*y,3*z*z-1],1);lg=np.log(np.clip(out,4,255)/255)
  from scipy.cluster.vq import kmeans2
  r=np.random.default_rng(0);ii=r.choice(len(P),min(len(P),60000),replace=False);ch=lambda l:np.c_[l-l.mean(1,keepdims=True),l.mean(1,keepdims=True)*.35];ce,_=kmeans2(ch(lg[ii]),14,seed=1,minit='++');lab=np.argmin(((ch(lg[ii])[:,None]-ce[None])**2).sum(-1),1);Y=lg[ii].copy();G=H[ii].copy()
  for k_ in range(14):
    q=lab==k_
    if q.sum():Y[q]-=Y[q].mean(0);G[q]-=G[q].mean(0)
  Co=np.linalg.solve(G.T@G+30*np.eye(8),G.T@Y);sh_=(H-H[ii].mean(0))@Co;print('\nlight removed',np.abs(sh_).mean().round(3));out=np.exp(lg-delight*sh_)*255
  out=np.clip(limbs(out,P,T,V,ti,b,don),0,255)
  # shadowed skin (back and sides of the neck, wrists): paint it the light skin colour instead of leaving the picture's shadow in
  import json;J=json.loads(str(np.load(don+'_rig.npz')['J']));hy,top=J['neck'][1],V[:,1].max();L_=out.mean(1);r_=out[:,0]/np.maximum(out[:,1],1);q_=out[:,1]/np.maximum(out[:,2],1)
  sk=(r_>1.18)&(r_<2.3)&(q_>1.12)&(L_>58);face=sk&(P[:,1]>hy+.03)&(Nn[:,2]>.5)&(P[:,2]>0);ref=np.median(out[face][L_[face]>np.percentile(L_[face],45)],0) if face.sum()>200 else np.array([232,160,118.])
  if don in NEW:q9=face&(L_>115)&(r_>1.32)&(q_>1.25)&(P[:,1]<J['head'][1]+.09);ref=np.median(out[q9],0) if q9.sum()>200 else ref
  nk0=J['neck'];b0=(np.abs(V[:,1]-(hy+.02))<.02)&(np.abs(V[:,0])<.09);r0=np.percentile(np.hypot(V[b0,0],V[b0,2]-nk0[2]),12);Rp=np.hypot(P[:,0],P[:,2]-nk0[2]);dn=(don in('nikki','kieran','nikkiN','kieranN','grandma','indy','ivy'))
  lo_=np.clip((r0*(1.12 if dn else 1.3)-Rp)/(r0*.1),0,1)*np.clip((P[:,1]-(hy-.045))/.012,0,1)*np.clip((hy+.075-P[:,1])/.02,0,1)*(np.clip((.012-Nn[:,2])/.25+.4,0,1))*(np.abs(P[:,0])<.075)
  wr_=np.zeros(len(P))
  for s_ in 'LR':w3=np.array(J['wr'+s_]);h3=np.array(J['ht'+s_]);wr_=np.maximum(wr_,(np.linalg.norm(P-(w3*.3+h3*.7),axis=1)<.085)*1.)
  sat=np.clip((r_-1.18)/.1,0,1)*np.clip((L_-58)/34,0,1)*sk;f_=np.maximum(lo_,wr_*.8)*sat;want=ref*np.clip((L_/np.maximum(ref.mean(),1))**.25,.8,1.05)[:,None];dark=np.clip((ref.mean()*.97-L_)/14,0,1);out=out+(want-out)*(f_*dark)[:,None];print('skin ref',ref.round(),'relit',(f_*dark>.3).mean().round(4),'neck',round(hy,3))
  # the bare neck itself (by shape, not by colour) from hairline to collar at the back and sides
  nk=J['neck'];band=(np.abs(V[:,1]-(hy+.02))<.02)&(np.abs(V[:,0])<.09);rad=np.hypot(V[band,0],V[band,2]-nk[2]);rn=np.percentile(rad,12);R_=np.hypot(P[:,0],P[:,2]-nk[2]);hair=(L_<75)&(P[:,1]>hy+.045)
  outward=(Nn[:,0]*P[:,0]+Nn[:,2]*(P[:,2]-nk[2]))/np.maximum(R_,1e-4);nf=np.clip((rn*1.16-R_)/(rn*.08),0,1)*np.clip((P[:,1]-(hy-.06))/.01,0,1)*np.clip((hy+.055-P[:,1])/.012,0,1)*np.clip((.35-Nn[:,2])/.3,0,1)*(outward>.35)*~hair
  hands_=[]
  for s_ in 'LR':  # bare hands: one clean skin tone, only fine drawing kept
    a_=np.array(J['wr'+s_]);h_=np.array(J['ht'+s_]);ax=h_-a_;t_=((P-a_)@ax)/(ax@ax);near=np.linalg.norm(P-a_-np.clip(t_,-.2,1.2)[:,None]*ax,axis=1)<.095;core=near&(t_>.35)&(t_<1.3)
    if core.sum()<50 or (np.linalg.norm(out-ref,axis=1)[core]<95).mean()<.45:continue
    warm=np.clip((out[:,0]-out[:,2]-22)/25,0,1);w_=near*np.clip((t_-.10)/.14,0,1);w_=np.maximum(w_,near*(t_>-.1)*warm*(t_>.0));lum=out.mean(1);fa=(np.linalg.norm(P-a_-np.clip(t_,-1.6,1.2)[:,None]*ax,axis=1)<.11)&(t_>-1.1)&(t_<-.35);bare=don in('bibs','lorna','rhC','leech') and fa.sum()>200 and (np.linalg.norm(out-ref,axis=1)[fa]<75).mean()>.55;hr=np.median(out[fa],0) if bare else ref;print('bare arm',bare,hr.round());tone=np.median(lum[core]);det=np.clip(lum/tone,.55,1.18);det=np.where(det<1,1-(1-det)*.42,1+(det-1)*.5);c_=hr*.985*det[:,None];hands_.append((w_,c_));out=out+(c_-out)*w_[:,None];print('hand',s_,int(core.sum()),'tone',tone.round())
  L2=out.mean(1);out=out+(ref*np.clip((np.maximum(L2,1)/ref.mean())**.1,.93,1.03)[:,None]-out)*(nf*np.clip((ref.mean()*.985-L2)/8,0,1))[:,None];print('neck r',rn.round(3),'painted',(nf>.4).mean().round(4))
  O=np.zeros((N,N,3));O[ok]=out;ix=nd.distance_transform_edt(~ok,return_distances=False,return_indices=True);A=O[ix[0],ix[1]].clip(0,255).astype('u1');Image.fromarray(A).save(n+'_t.png');sh.geom=g0
  np.savez(n+'.npz',V=V,T=T,U=U,img=A[:8,:8])
  if n!=don:shutil.copy(don+'_rig.npz',n+'_rig.npz')
  print('known',known.mean().round(3));return A
if __name__=='__main__':skin(sys.argv[1],sys.argv[2],local=sys.argv[1]==sys.argv[2])
