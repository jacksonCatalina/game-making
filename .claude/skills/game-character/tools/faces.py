# faces.py: make blink / talk / yell / sad / sick / glad faces from the resting picture by sliding features and painting lids and mouths
import numpy as np
from PIL import Image,ImageFilter
from scipy import ndimage as nd
def make(im,L,which):  # im: HxWx3 picture, L: eyeR,eyeL,mouth in picture pixels, optional ew (eye half width), eh, mw (mouth half width)
  H,W=im.shape[:2];eR,eL,mo=[np.array(L[k],float) for k in('eyeR','eyeL','mouth')];sep=np.linalg.norm(eL-eR);ew=L.get('ew',.25)*sep;eh=L.get('eh',.15)*sep;mw=L.get('mw',.44)*sep
  x0,x1=int(eR[0]-sep),int(eL[0]+sep);y0,y1=int(min(eR[1],eL[1])-sep*1.1),int(mo[1]+sep*1.5);y0=max(y0,0);y1=min(y1,H);x0=max(x0,0);x1=min(x1,W);C=im[y0:y1,x0:x1].astype('f');h,w=C.shape[:2];Y,X=np.mgrid[0:h,0:w].astype('f');o=np.array([x0,y0]);eR,eL,mo=eR-o,eL-o,mo-o;out={}
  G=lambda cx,cy,sx,sy:np.exp(-((X-cx)/sx)**2-((Y-cy)/sy)**2);smp=lambda A,x,y:np.stack([nd.map_coordinates(A[...,c],[y,x],order=1,mode='nearest') for c in range(3)],-1)
  def lids(A,amt):  # amt 1 = shut, .5 = heavy
    A=A.copy()
    for e in(eR,eL):
      m=((X-e[0])/ew)**2+((Y-e[1])/eh)**2<1.15;top=np.clip(e[1]-eh*1.12,0,h-1);bot=np.clip(e[1]+eh*1.12,0,h-1);xs=np.arange(w);tp=nd.gaussian_filter1d(A[int(top)-1:int(top)+2].mean(0),3,axis=0);bt=nd.gaussian_filter1d(A[int(bot)-1:int(bot)+2].mean(0),3,axis=0)
      ref=np.median(A[int(bot)-1:int(bot)+3,int(e[0]-ew*.6):int(e[0]+ew*.6)].reshape(-1,3),0);tp=np.where(tp.mean(1,keepdims=True)<ref.mean()*.8,ref*.95,tp)
      f=np.clip((Y-top)/(bot-top),0,1)[...,None];sk=tp[None]*(1-f)+bt[None]*f;sk=sk*(1-.10*np.sin(np.pi*f)[...]);
      edge=e[1]-eh+2*eh*amt*(.86 if amt==1 else 1)-(eh*.42*((X-e[0])/ew)**2 if amt==1 else 0);cov=np.clip(edge-Y+.5,0,1)*nd.gaussian_filter(m.astype('f'),1.6) if amt<1 else nd.gaussian_filter(m.astype('f'),2.2)
      A=A*(1-cov[...,None])+sk*cov[...,None];ln=np.exp(-((Y-edge)/max(1.6,sep*.018))**2)*np.clip(1.05-((X-e[0])/(ew*.92))**2,0,1)**.5;A=A*(1-.86*ln[...,None])+np.array([52,30,24.])*.86*ln[...,None]
    return A
  def brows(dx,ang,up):  # inner ends up (+) = worried, down (-) = mad
    D=np.zeros((h,w),'f')
    for e,s in((eR,1),(eL,-1)):by=e[1]-sep*.3;D+=G(e[0]+s*sep*.2,by,sep*.24,sep*.2)*ang*sep+G(e[0]-s*sep*.2,by,sep*.24,sep*.2)*(-ang*.5)*sep+G(e[0],by,sep*.42,sep*.2)*up*sep
    return D
  def mouth(A,H_,wide=1.,corners=0.):
    cx,cy=mo;u=np.clip((X-cx)/(mw*wide),-1,1);op=H_*sep*(1-np.abs(u)**2.2)*(np.abs(X-cx)<mw*wide);upg=op*.10;dng=op*.90;ch=sep*1.05
    corner=corners*sep*G(cx-mw,cy,mw*.5,sep*.2)+corners*sep*G(cx+mw,cy,mw*.5,sep*.2)
    sy=np.where(Y<cy,Y+upg*np.clip(1-(cy-Y)/(sep*.18),0,1),Y-dng*np.clip(1-(Y-cy-dng)/ch,0,1));B=smp(A,X,sy+corner)
    ins=(Y>cy-upg)&(Y<cy+dng)&(op>1.2)
    if ins.any():
      v=np.clip((Y-(cy-upg))/np.maximum(op,1),0,1);ink=np.array([64,18,16.])*(1-.35*v[...,None])+0;teeth=np.clip((.30-v)/.05,0,1)*np.clip((op-sep*.1)/(sep*.08),0,1)*(np.abs(u)<.78);ton=np.clip((v-.62)/.12,0,1)*np.clip(1-(u/.68)**2,0,1);ink=ink*(1-teeth[...,None])+np.array([238,230,214.])*teeth[...,None];ink=ink*(1-.85*ton[...,None])+np.array([186,82,74.])*.85*ton[...,None];a=nd.gaussian_filter(ins.astype('f'),1.1)[...,None];B=B*(1-a)+ink*a
    return B
  mv=lambda A,D:smp(A,X,Y+D)
  for k in which:
    if k=='blink':B=lids(C,1)
    elif k=='talk':B=mouth(C,.17,.82)
    elif k=='yell':B=mouth(mv(C,brows(0,-.08,-.025)),.40,.86)
    elif k=='glad':B=mouth(mv(C,brows(0,.015,.035)),.22,1.0,-0.035)
    elif k=='sad':B=mv(lids(C,.26),brows(0,.08,0));B=mouth(B,0,1,.0);B=mv(B,-.045*sep*(G(mo[0]-mw,mo[1],mw*.55,sep*.18)+G(mo[0]+mw,mo[1],mw*.55,sep*.18)))
    elif k=='sick':
      B=mv(lids(C,.42),brows(0,.08,0));B=mv(B,-.04*sep*(G(mo[0]-mw,mo[1],mw*.55,sep*.18)+G(mo[0]+mw,mo[1],mw*.55,sep*.18)));g=B.mean(2,keepdims=True);sk=np.clip((B[...,0:1]-B[...,2:3]-25)/40,0,1)*np.clip((g-90)/40,0,1);B=B*(1-.42*sk)+(g*.96+np.array([30,20,12.]))*.42*sk
    a=np.zeros((h,w),'f');b_=6;a[b_:-b_,b_:-b_]=1;a=nd.gaussian_filter(a,3)[...,None];r=im.astype('f').copy();r[y0:y1,x0:x1]=C*(1-a)+B*a;out[k]=r.clip(0,255).astype('u1')
  return out
