# chin.py: wives only. The painted shadow line right under the chin becomes soft skin; white specks in the hair become hair. Nothing else is touched.
import numpy as np,json,os
import bake as bk
from scipy import ndimage as nd
WHO=('nikki','kieran')
def clean(n,A,V,T,U):
  return neck(n,clean1(n,A,V,T,U),V,T,U)
def clean1(n,A,V,T,U):
  f='/home/user/game-making/sequel/game/people/'+n+'.bin'
  if n in('sam',) and os.path.exists(f):return fleck(f,A,V,T,U)
  if n not in WHO or not os.path.exists(f):return A
  b=open(f,'rb').read();h=json.loads(b[4:4+int.from_bytes(b[:4],'little')]);S=h['shape'];nk=h['J']['neck'];mo=np.array(S['mouth']);eR,eL=np.array(S['eyeR']),np.array(S['eyeL']);fw=abs(eL[0]-eR[0]);d=(eR[1]+eL[1])/2-mo[1]
  N=A.shape[0];uv=np.stack([U[...,0]*N,(1-U[...,1])*N,np.zeros(U.shape[:2])],-1);_,I,B=bk.raster(uv.reshape(-1,3),np.arange(len(T)*3).reshape(-1,3),N,N);ok=I>=0;ti=I[ok];w=B[ok];P=(V[T[ti]]*w[...,None]).sum(1);Nn=(bk.vnorm(V,T)[T[ti]]*w[...,None]).sum(1)
  c=A[ok].astype('f');L=c.mean(1);r=c[:,0]/np.maximum(c[:,1],1);x=np.abs(P[:,0]-mo[0]);dn=-(P[:,1]-mo[1])/d;ram=lambda v,a,b_:np.clip((v-a)/(b_-a),0,1)
  ck=(dn<0)&(dn>-.7)&(x<fw*.75)&(x>fw*.35)&(Nn[:,2]>.5)&(r>1.1)&(L>110);ref=np.median(c[ck],0)
  fr=ram(P[:,2],nk[2]+.005,nk[2]+.025);xl=fw*np.interp(dn,[.4,.8,1.3],[.62,.55,.42]);side=1-ram(x,xl*.8,xl)
  k=ram(dn,.35,.6)*(1-ram(dn,1.25,1.55))*side*fr*ram(ref.mean()*.8-L,0,25)*np.maximum(r>1.0,(L<70)&(dn<1.05))
  t=ref*np.array([.90,.85,.80])
  hz=(L<95)&(r>1.2)&(P[:,1]>nk[1]-.02)&(P[:,2]<nk[2]);hc=np.median(c[hz],0)
  hk=((L>150)&(r<1.42)&(x>fw*.95)&(dn>1.55)&(x<.14)&(P[:,1]>nk[1]-.2)) if n=='kieran' else np.zeros(len(L),bool)
  g=lambda v:(lambda m:nd.gaussian_filter(m,2.5)[ok])(np.pad(np.zeros((0,0)),0) if 0 else _img(ok,v));k=np.maximum(k,0);k=np.minimum(1,g(k)*1.1)*(k>0)+0;M=nd.binary_dilation(_img(ok,hk.astype('f'))>.5,iterations=9);hk=nd.gaussian_filter(M.astype('f'),3)[ok]
  skn=ram(r,1.12,1.22)*ram(L,95,130)*ram(2.2-r,0,.2);bh=ram(nk[2]+.034-P[:,2],0,.03)*(1-ram(dn,.9,1.7))*ram(dn,-.7,-.4)*(1-ram(x,fw*1.15,fw*1.3))*skn*(Nn[:,2]<.75);bh=np.minimum(1,g(bh))
  if os.environ.get('SHOW'):o=c.copy();o[k>.2]=(0,255,0);o[hk>.2]=(0,0,255);o[bh>.2]=(255,0,255)
  else:o=c+(t-c)*k[:,None]*.9;o=o+(hc*1.55-o)*hk[:,None];o=o*(1-bh[:,None]*np.array([.4,.52,.56]))
  O=A.copy();O[ok]=o.clip(0,255).astype('u1');ix=nd.distance_transform_edt(~ok,return_distances=False,return_indices=True);print('chin ref',ref.round(),'touched',round(float((k>.2).mean()),5),'hair',hc.round(),round(float((hk>.2).mean()),5));return O[ix[0],ix[1]]
def _img(ok,v):
  a=np.zeros(ok.shape,'f');a[ok]=v;return a
def fleck(f,A,V,T,U):  # copy the clean brow tail from the other side of the face
  from scipy.spatial import cKDTree
  b=open(f,'rb').read();h=json.loads(b[4:4+int.from_bytes(b[:4],'little')]);S=h['shape'];eL,eR=S['eyeL'],S['eyeR'];xm=(eL[0]+eR[0])/2;N=A.shape[0];uv=np.stack([U[...,0]*N,(1-U[...,1])*N,np.zeros(U.shape[:2])],-1);_,I,B=bk.raster(uv.reshape(-1,3),np.arange(len(T)*3).reshape(-1,3),N,N);ok=I>=0;P=(V[T[I[ok]]]*B[ok][...,None]).sum(1);c=A[ok].astype('f')
  x=P[:,0]-xm;y=P[:,1]-eL[1];r=lambda v,a,b:np.clip((v-a)/(b-a),0,1)
  w=r(x,.024,.031)*(1-r(x,.040,.045))*r(y,-.002,.003)*(1-r(y,.021,.026))*(P[:,2]>0);q=np.where(w>0)[0];src=np.where((x<-.015)&(np.abs(y)<.05)&(P[:,2]>0))[0]
  g=P[q].copy();g[:,0]=2*xm-g[:,0];g[:,1]+=eR[1]-eL[1];d,k=cKDTree(P[src]).query(g,k=4);W=1/(d+1e-5);W/=W.sum(1,keepdims=True);m=(c[src[k]]*W[...,None]).sum(1)
  c[q]+=(m-c[q])*w[q,None];print('brow copied',len(q),float(d.max()));O=A.copy();O[ok]=c.clip(0,255).astype('u1');ix=nd.distance_transform_edt(~ok,return_distances=False,return_indices=True);return O[ix[0],ix[1]]

def neck(n,A,V,T,U):  # bare neck: one smooth skin tone, scratches and smudges out
  from scipy import sparse as sp
  np.savez('raw_in_'+n+'.npz',A=A,V=V,T=T,U=U)
  J=json.loads(str(np.load(n.replace('dbg','')+'_rig.npz')['J']));nk=np.array(J['neck']);hd=J['head'];N=A.shape[0];uv=np.stack([U[...,0]*N,(1-U[...,1])*N,np.zeros(U.shape[:2])],-1);_,I,B=bk.raster(uv.reshape(-1,3),np.arange(len(T)*3).reshape(-1,3),N,N);ok=I>=0;ti=I[ok];w=B[ok];w=w/w.sum(1,keepdims=True);P=(V[T[ti]]*w[...,None]).sum(1);VN=bk.vnorm(V,T);Nn=(VN[T[ti]]*w[...,None]).sum(1)
  ram=lambda v,a,b_:np.clip((v-a)/(b_-a),0,1);c=A[ok].astype('f');L=c.mean(1);r=c[:,0]/np.maximum(c[:,1],1);g=c[:,1]/np.maximum(c[:,2],1)
  ys=np.linspace(nk[1]-.06,nk[1]+.06,13);rad=[];cz=[]
  R0=lambda X,z:np.hypot(X[:,0],X[:,2]-z)
  for y in ys:
    b=np.abs(V[:,1]-y)<.012;q=b&(R0(V,nk[2])<.085);rad.append(np.percentile(R0(V[q],nk[2]),15) if q.sum()>6 else np.nan)
  rad=np.array(rad);rn=np.nanmin(rad[2:11]);R=R0(P,nk[2]);out=(Nn[:,0]*P[:,0]+Nn[:,2]*(P[:,2]-nk[2]))/np.maximum(R,1e-4)
  zone=(1-ram(R,rn*1.28,rn*1.4))*ram(P[:,1],nk[1]-.075,nk[1]-.065)*(1-ram(P[:,1],nk[1]+.035,nk[1]+.05))*ram(out,.1,.35)
  hue=ram(r,1.16,1.26)*(1-ram(r,2.0,2.3))*ram(g,1.06,1.14);z=zone>.3
  good=z&(hue>.6)&(L>95)
  if good.sum()<400:print('neck: covered');return A
  med=np.median(L[good]);good&=(L>med*.82)&(L<med*1.2);n_=len(V);S=np.zeros((n_,3));W=np.zeros(n_)
  for k in range(3):
    np.add.at(S,T[ti[good],k],c[good]*w[good,k,None]);np.add.at(W,T[ti[good],k],w[good,k])
  i=np.r_[T[:,0],T[:,1],T[:,2]];j=np.r_[T[:,1],T[:,2],T[:,0]];M=sp.coo_matrix((np.ones(len(i)*2),(np.r_[i,j],np.r_[j,i])),shape=(n_,n_)).tocsr();M.data[:]=1;D=np.asarray(M.sum(1)).ravel()+1e-9;S=np.c_[S,W]
  S/=max(W.max(),1);S0=S.copy()
  for _ in range(26):S=.5*S+.5*(M@S)/D[:,None]
  F=S[:,:3]/np.maximum(S[:,3:],1e-7);F[S[:,3]<1e-7]=np.median(c[good],0);f=(F[T[ti]]*w[...,None]).sum(1);fl=f.mean(1)
  same=hue*ram(L,fl*.38,fl*.52);k=zone*same*.92;a=np.zeros(ok.shape,'f');a[ok]=k;a=nd.gaussian_filter(nd.grey_closing(a,5),1.5)[ok]*zone;a=np.minimum(a,np.maximum(k,.0)+ram(L,fl*.3,fl*.42)*zone*(r>1.1)*(r<2.2)*.9)
  # small dark specks: dark faces in the neck column that are not joined to the beard, hair or collar
  nf=len(T);cnt=np.bincount(ti,minlength=nf);fL=np.bincount(ti,L,minlength=nf)/np.maximum(cnt,1);fF=np.bincount(ti,fl,minlength=nf)/np.maximum(cnt,1);C=V[T].mean(1);RC=R0(C,nk[2]);ar=np.linalg.norm(np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]),axis=1)/2
  fb=np.bincount(ti,c[:,2],minlength=nf)/np.maximum(cnt,1);fr=np.bincount(ti,c[:,0],minlength=nf)/np.maximum(cnt,1);dk=(cnt>0)&(fL<fF*.8);_,vi=np.unique(np.round(V,5),axis=0,return_inverse=True);vi=vi.ravel();Tm=vi[T];e=np.sort(np.r_[Tm[:,[0,1]],Tm[:,[1,2]],Tm[:,[2,0]]],1);fi=np.tile(np.arange(nf),3);od=np.lexsort((e[:,1],e[:,0]));e=e[od];fi=fi[od];sm=(e[1:]==e[:-1]).all(1);p,q_=fi[:-1][sm],fi[1:][sm];kk=dk[p]&dk[q_]
  from scipy.sparse.csgraph import connected_components as cc
  _,lab=cc(sp.coo_matrix((np.ones(kk.sum()),(p[kk],q_[kk])),shape=(nf,nf)),directed=False);tot=np.bincount(lab,ar);inz=(RC<rn*1.45)&(C[:,1]>nk[1]-.07)&(C[:,1]<nk[1]+.085);bad=dk&inz&(tot[lab]<2.5e-4)&(fr>fb);print('specks',int(bad.sum()),'big dark',int((dk&inz&~bad).sum()),np.round(np.sort(np.unique(tot[lab][dk&inz]))[-6:]*1e4,2))
  if n in SKIN:c,a=skinneck(n,P,Nn,c,f,a,ok,nk,good)
  if n in LINE:c,a=beardline(n,P,c,f,a,ok,nk,T,ti,w)
  o=c+(f-c)*a[:,None];O=A.copy();O[ok]=o.clip(0,255).astype('u1');ix=nd.distance_transform_edt(~ok,return_distances=False,return_indices=True);print('neck radius',round(float(rn),3),'cleaned',int((a>.3).sum()));return O[ix[0],ix[1]]

# one smooth beard line under the jaw: crease height by angle round the neck, crease radius
LINE={'jackson':([0,30,60,85,105],[.806,.815,.832,.857,.882],.0455)}
def beardline(n,P,c,f,a,ok,nk,T,ti,w):
  from scipy.interpolate import PchipInterpolator as PI
  A_,Y_,r0=LINE[n];th=np.degrees(np.arctan2(np.abs(P[:,0]),P[:,2]-nk[2]));R=np.hypot(P[:,0],P[:,2]-nk[2]);yc=PI(A_,Y_)(np.clip(th,0,A_[-1]));s=(R-r0)+(P[:,1]-yc)
  sm=lambda v,p,q:(lambda t:t*t*(3-2*t))(np.clip((v-p)/(q-p),0,1))
  use=(1-sm(th,A_[-1]-12,A_[-1]))*(R<.1);cloth=(c[:,2]>c[:,0]*.86)&(P[:,1]<yc-.028);L=c.mean(1)
  g=np.zeros(ok.shape,'f');g[ok]=cloth;near=nd.binary_dilation(g>.5,iterations=2)[ok]
  brd=(s>.004)&(s<.03)&(R<.1)&(L<125)&(c[:,0]>c[:,2]*1.35)
  # smooth beard colour over the surface
  nv=len(np.unique(T));m_=T.max()+1;S=np.zeros((m_,4))
  for k in range(3):np.add.at(S,T[ti[brd],k],np.c_[c[brd],np.ones(brd.sum())]*w[brd,k,None])
  from scipy import sparse as sp
  i=np.r_[T[:,0],T[:,1],T[:,2]];j=np.r_[T[:,1],T[:,2],T[:,0]];M=sp.coo_matrix((np.ones(len(i)*2),(np.r_[i,j],np.r_[j,i])),shape=(m_,m_)).tocsr();M.data[:]=1;D=np.asarray(M.sum(1)).ravel()+1e-9
  for _ in range(14):S=.5*S+.5*(M@S)/D[:,None]
  B=S[:,:3]/np.maximum(S[:,3:],1e-7);B[S[:,3]<1e-6]=np.median(c[brd],0);b=(B[T[ti]]*w[...,None]).sum(1)
  rn_=np.random.default_rng(3).random(ok.shape);rn_=nd.gaussian_filter(rn_,1.2);rn_=(rn_-rn_.mean())/rn_.std();b=b*(1+.07*rn_[ok][:,None])
  skin=f*(1-.16*sm(s,-.012,0))[:,None]
  t=sm(s,-.0011,.0011)[:,None];lo=use*(1-sm(R,r0+.004,r0+.009))*(s<.0011)*(s>-.034)*sm(s,-.034,-.028)*(~near);light=(L>b.mean(1)*1.12);g[ok]=light&(s>0)&(s<.02);lg=nd.gaussian_filter(nd.binary_dilation(g>.5,iterations=2).astype('f'),1)[ok]
  hi=use*(s>-.0011)*np.maximum(lg*(1-sm(s,.013,.02)),1-sm(s,.001,.003))*(~cloth)
  # nothing brown behind the front of the earlobe, and the nape stays clean above the hood
  z=P[:,2];y=P[:,1];brown=(c[:,0]>c[:,2]*1.2)&(L<f.mean(1)*.93)
  bz=(1-sm(z,.0225,.0265))*sm(z,-.004,.002)*sm(y,.822,.828)*(1-sm(y,.870,.876))*(R<.075);hi=hi*(1-bz);t=t*(1-bz[:,None]);skin=skin*(1-bz[:,None])+f*bz[:,None]
  g[ok]=brown&(bz>.02);bk_=nd.gaussian_filter(nd.binary_dilation(g>.5,iterations=3).astype('f'),1.2)[ok]*bz
  g[ok]=brown&(z<.004)&(y>.795)&(y<.838)&(R<r0+.006);nz=nd.gaussian_filter(nd.binary_dilation(g>.5,iterations=2).astype('f'),1)[ok]*(z<.004)*(y>.795)*(1-sm(y,.832,.838))*(~cloth)
  c=c+(f*.97-c)*np.maximum(bk_,nz)[:,None]
  k=np.maximum(lo,hi);print('line',int((lo>.3).sum()),int((hi>.3).sum()));tgt=skin*(1-t)+b*t;return c+(tgt-c)*k[:,None],a*(1-k)

# women: everything on the bare neck column and the underside of the jaw is skin.  crease height by angle, jaw radius by angle, column radius, collar height by angle
SKIN={'nikkiN':([0,35,70,105],[.779,.788,.803,.822],[.079,.070,.054,.044],[.043,.040,.0335,.0335],[.735,.737,.752,.770]),'kieranN':([0,35,70,105],[.821,.824,.838,.858],[.066,.060,.049,.043],[.028,.030,.029,.034],[.785,.790,.803,.815])}
def skinneck(n,P,Nn,c,f,a,ok,nk,good):
  from scipy.interpolate import PchipInterpolator as PI
  A_,Y_,Rj,rc,Yc=SKIN[n];th=np.degrees(np.arctan2(np.abs(P[:,0]),P[:,2]-nk[2]));t_=np.clip(th,0,105);R=np.hypot(P[:,0],P[:,2]-nk[2]);yc=PI(A_,Y_)(t_);rj=PI(A_,Rj)(t_);rc=PI(A_,rc)(t_);out=(Nn[:,0]*P[:,0]+Nn[:,2]*(P[:,2]-nk[2]))/np.maximum(R,1e-4);yl=PI(A_,Yc)(t_);y=P[:,1]
  sm=lambda v,p,q:(lambda t:t*t*(3-2*t))(np.clip((v-p)/(q-p),0,1))
  L=c.mean(1);cloth=((c[:,1]>c[:,0]*1.02)|(c[:,0]>c[:,1]*2.6)&(L>40))&(y<yl+.02)
  g=np.zeros(ok.shape,'f');g[ok]=cloth;cl=nd.gaussian_filter(g,1)[ok]
  col=(1-sm(R,rc,rc+.004))*sm(out,-.05,.15)*sm(y,yl,yl+.005)*(1-sm(y,yc+.012,yc+.018))*(1-sm(th,84,96))*(1-cl)
  und=(1-sm(R,rj-.003,rj+.003))*sm(y,yc-.006,yc)*(1-sm(y,yc+.010,yc+.016))*(1-sm(th,58,74))
  tone=np.median(f[(col>.8)],0);tone=.6*tone+.4*np.median(c[good],0)
  sh=1-.17*sm(R,rc-.008,rc+.010)*(1-sm(R,rj-.022,rj-.002))-.10*sm(y,yc-.022,yc)*(R<rc+.004)
  tgt=(f*.35+tone*.65)*sh[:,None]
  dark=L<tgt.mean(1)*.86;g[ok]=dark&(und>.05);dk=nd.gaussian_filter(nd.binary_dilation(g>.5,iterations=5).astype('f'),2)[ok]
  fk=(L<tone.mean()*.72)&(c[:,0]>c[:,2]*1.5)&(c[:,0]<c[:,1]*2.9)&(R<rc+.012)&(out>.2)&(y>yl+.004)&(y<yc)&(th<75);g[ok]=fk;fk=nd.gaussian_filter(nd.binary_dilation(g>.5,iterations=3).astype('f'),1)[ok]*(R<rc+.014)*(out>.1)*(1-cl);col=np.maximum(col,fk)
  if n=='kieranN':
    gl=(c[:,2]>c[:,0]*1.06)&(c[:,2]>c[:,1]*1.02)&(L>62)&(y<.8);g[ok]=gl;gl=nd.gaussian_filter(nd.binary_dilation(g>.5,iterations=5).astype('f'),2)[ok]*(y<.8);v_=np.median(c[(y<.7)&(y>.5)&(L<75)&(L>30)&(c[:,0]>c[:,1])&(c[:,0]<c[:,1]*1.4)],0);c=c+(v_-c)*gl[:,None];print('glint',int((gl>.5).sum()),v_)
  if n=='nikkiN':col=np.maximum(col,np.exp(-(((P[:,0]-.025)/.007)**2+((P[:,1]-.771)/.012)**2+((P[:,2]-.032)/.008)**2)**3)*((c[:,0]<c[:,1]*2.9)))
  k=np.maximum(col,und*np.maximum(dk,.55));print('skinneck',int((col>.5).sum()),int((und>.5).sum()),tone.round());return c+(tgt-c)*k[:,None],a*(1-k)
