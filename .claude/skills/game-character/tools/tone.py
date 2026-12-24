# tone.py : take painted-in light (grey glare, heavy blush, hard shadow) out of a face, so the game light does the shading
import numpy as np
from scipy import ndimage as nd
SET={'nikkiN':dict(hat=1.12,ch=.36,lu=.45,k=1.),'kieranN':dict(hat=1.0,ch=.42,lu=.55,k=1.)}
def field(n,R,k,eR,eL,mo):
  """R front picture, k model mask -> smooth gain picture"""
  o=SET[n];H,W=k.shape;yy,xx=np.mgrid[0:H,0:W].astype('f');ex=(eR[0]+eL[0])/2;ey=(eR[1]+eL[1])/2;w=eL[0]-eR[0];d=mo[1]-ey
  E=lambda cx,cy,a,b:((xx-cx)/a)**2+((yy-cy)/b)**2
  face=E(ex,ey+.35*d,w*1.02,d*1.75)<1;hole=(E(eR[0],eR[1],w*.36,d*.27)<1)|(E(eL[0],eL[1],w*.36,d*.27)<1)|(E(mo[0],mo[1],w*.44,d*.2)<1)|(E(ex,mo[1]-d*.44,w*.2,d*.1)<1)
  R=R.astype('f');L=R.mean(2);s0=face&~hole&k;med=np.median(R[s0&(L>120)],0);ml=med.mean()
  sk=(L>ml*.62)&(R[...,0]>R[...,2]*1.08);sk=nd.binary_erosion(nd.binary_opening(sk,iterations=3),iterations=3);S=s0&sk;sg=w*.085;sm=lambda a:nd.gaussian_filter(a,sg)
  den=sm(S.astype('f'));Lo=np.stack([sm(R[...,c]*S) for c in range(3)],-1)/np.maximum(den,1e-3)[...,None]
  big=np.stack([nd.gaussian_filter(R[...,c]*S,sg*3.5) for c in range(3)],-1)/np.maximum(nd.gaussian_filter(S.astype('f'),sg*3.5),1e-4)[...,None];q=np.clip(den/.12,0,1)[...,None];Lo=Lo*q+big*(1-q)
  xm=(2*ex-xx).clip(0,W-1);mir=np.stack([nd.map_coordinates(Lo[...,c],[yy,xm],order=1) for c in range(3)],-1);avg=(Lo+mir)/2
  l=avg.mean(2,keepdims=True)/ml;ch=avg/avg.mean(2,keepdims=True)/(med/ml);mt=med*np.array([1.075,1.055,1.03]);tgt=ml*(1+(l-1)*o['lu'])*(mt/ml)*(1+(ch-1)*o['ch']);G=np.clip(tgt/np.maximum(Lo,1),.72,1.5)
  g=nd.gaussian_filter((nd.binary_dilation(nd.binary_opening((L>ml*.5)&(R[...,0]>R[...,2]*1.05),iterations=2),iterations=2)|hole).astype('f'),2.5)
  r=np.sqrt(E(ex,ey+.35*d,w*1.02,d*1.75));g*=1-np.clip((r-1.)/.22,0,1)
  hat=np.clip((yy-(ey-d*o['hat']-((xx-ex)/w)**2*-d*.45))/(d*.08),0,1);g*=hat
  # both eyes equally bright
  m=[np.median(R[(E(e[0],e[1],w*.27,d*.17)<1)],0).mean() for e in(eR,eL)];t=(max(m)+sum(m)/2)/2
  for e,v in zip((eR,eL),m):
    ew=(E(e[0],e[1],w*.29,d*.19)<1)&((R[...,0]-R[...,2])<np.maximum(26,.3*R[...,0]));a=nd.gaussian_filter(ew.astype('f'),2)[...,None];G=G*(1-a)+np.clip(t/v,.9,1.3)*a
  print('tone',med.round(),'eyes',[round(float(x)) for x in m]);return 1+(G-1)*g[...,None]*o['k']
