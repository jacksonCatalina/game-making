# fin.py name donor|- [mood=pic ...] : sheet repaint -> clean final person files
import numpy as np,sys,os,shutil,subprocess
from PIL import Image
from scipy import ndimage as nd
import sheet,skin,bake as bk
b0=(sys.argv[2] if sys.argv[2]!='-' else sys.argv[1])

n,don=sys.argv[1:3];ex=[a.split('=') for a in sys.argv[3:]]
if not os.environ.get('FACES'):skin.skin(n,b0,local=don=='-');shutil.copy(n+'_t.png',n+'_t1.png')
A1=np.asarray(Image.open(n+'_t1.png').convert('RGB'));d=np.load(n+'.npz');V,T,U=d['V'],d['T'],d['U']
import chin;A1=chin.clean(n,A1,V,T,U)

if not os.path.exists(b0+'_p0.npz'):shutil.copy(b0+'_t_p.npz',b0+'_p0.npz')
pz=np.load((don if don!='-' else n)+'_p0.npz');p=pz['p']
def shot(A,h,w,r=1.):
  P=bk.proj(p,V);P[:,:2]*=r;H,W=int(h*r),int(w*r);Z,I,B=bk.raster(P,T,H,W);k=I>=0;o=np.full((H,W,3),255,'f');uv=(U[I[k]]*B[k][...,None]).sum(1);o[k]=bk.samp(A,uv[:,0]%1.00001*A.shape[1],(1-uv[:,1])*A.shape[0]);return o,k
src=(don if don!='-' else n)+'.png';im=np.asarray(Image.open(src).convert('RGB'));H,W=im.shape[:2]
o,k=shot(A1,H,W);R0=o.clip(0,255);Image.fromarray(R0.astype('u1')).save(n+'_c.png');Image.fromarray(A1).save(n+'_t.png');np.savez(n+'_t_p.npz',p=p,F=pz['F']*0)
import json;J=json.loads(str(np.load(n+'_rig.npz')['J']));hm=(V[:,1]>J['head'][1]-.035)&(abs(V[:,0])<.2);qv=bk.proj(p,V)[hm];x0,x1,y0,y1=qv[:,0].min(),qv[:,0].max(),qv[:,1].min(),qv[:,1].max();s_=max(x1-x0,y1-y0)*1.04;ox,oy=(x0+x1)/2-s_/2,(y0+y1)/2-s_/2
lm=json.load(open('lm.json'))[n];pt=lambda a:(ox+a[0]/640*s_,oy+a[1]/640*s_);eR,eL,mo=pt(lm['eyeR']),pt(lm['eyeL']),pt(lm['mouth']);ey=(eR[1]+eL[1])/2;d_e=mo[1]-ey;ec=(eR[0]+eL[0])/2
import tone
SZ={'nikkiN':.012,'kieranN':.012}
YJ={'nikkiN':(.783,.81),'kieranN':(.826,.85)}
if n in tone.SET:
  Gf=tone.field(n,R0,k,eR,eL,mo);tx=U;Hs=A1.shape[0];A2=A1.astype('f');qa=bk.proj(p,V);VNn=bk.vnorm(V,T);ft=np.where((V[T][:,:,1].min(1)>J['head'][1]-.03)&(VNn[T][:,:,2].mean(1)>-.15)&(V[T][:,:,2].mean(1)>J['neck'][2]))[0]
  uvp=np.concatenate([tx*Hs*[1,-1]+[0,Hs],np.zeros(tx.shape[:2]+(1,))],2);Zt,It,Bt=bk.raster(uvp[ft].reshape(-1,3),np.arange(len(ft)*3).reshape(-1,3),Hs,Hs);kt=It>=0;tv=T[ft[It[kt]]];b_=Bt[kt][...,None];Q2=(qa[tv]*b_).sum(1);nz_=(VNn[tv]*b_).sum(1)[:,2];ga=bk.samp(Gf.astype('f'),Q2[:,0],Q2[:,1]);P3=(V[tv]*b_).sum(1);yj=np.interp(P3[:,2]-J['neck'][2],[0,.09],[YJ[n][1],YJ[n][0]]);wt=(np.clip((nz_+.05)/.25,0,1)*np.clip((P3[:,1]-yj)/.012,0,1))[:,None]
  gT=np.ones(A2.shape,'f');gT[kt]=1+(ga-1)*wt;ix_=nd.distance_transform_edt(~kt,return_distances=False,return_indices=True);dd_=nd.distance_transform_edt(~kt);gT=np.where((dd_<5)[...,None],gT[ix_[0],ix_[1]],gT);mlu=np.median(R0[(np.abs(np.mgrid[0:H,0:W][0]-(ey+.6*d_e))<d_e*.2)&(np.abs(np.mgrid[0:H,0:W][1]-ec)<(eL[0]-eR[0])*.7)],0).mean()
  L1=np.zeros((Hs,Hs),'f');L1[kt]=(A2*gT).mean(2)[kt];okh=np.zeros((Hs,Hs),bool);zf=P3[:,2]-J['neck'][2];my=V[:,1].max()*0+YJ[n][1];sidez=(np.abs(P3[:,0])>.05)&(P3[:,1]>YJ[n][0]+.012)&(P3[:,1]<YJ[n][0]+.10)&(zf>SZ[n]);c1=(A2*gT)[kt];okh[kt]=sidez&(c1.mean(1)>mlu*.5)&(c1[:,0]>c1[:,2]*1.25)
  okh=nd.binary_opening(okh,iterations=2);w5=nd.gaussian_filter(okh.astype('f'),7);Ls=nd.gaussian_filter(L1*okh,7)/np.maximum(w5,1e-3);gs=np.clip(mlu*.93/np.maximum(Ls,1),1,1.4);gs=1+(gs-1)*nd.gaussian_filter(okh.astype('f'),3);gT=gT*np.where(okh|(nd.gaussian_filter(okh.astype('f'),3)>.05),gs,1)[...,None];print('side',int(okh.sum()),round(float(mlu)))
  gT=np.nan_to_num(gT,nan=1.);A1=(A2*gT).clip(0,255).astype('u1');o,k=shot(A1,H,W);R0=o.clip(0,255)
  if n=='nikkiN':
    u=s_/640;Y,X=np.mgrid[0:H,0:W].astype('f');lb=oy+511*u;dy=11*u*np.exp(-((X-(ox+325*u))/(26*u))**2)*np.clip((Y-(mo[1]+3*u))/(lb-mo[1]-3*u),0,1)*np.clip((lb+22*u-Y)/(20*u),0,1);R0=np.stack([nd.map_coordinates(R0[...,c],[Y+dy,X],order=1) for c in range(3)],-1)
  Image.fromarray(R0.astype('u1')).save(n+'_c.png');Image.fromarray(A1).save(n+'_t.png')
if don=='-' and ex:  # bring the expression pictures onto the model: same slides, same tones, only where the face changed
  r=.25;F=bk.flow(V,T,U,A1.astype('f'),im,bk.mask(im),p);yy,xx=np.mgrid[0:H,0:W];q=bk.slide(F,np.stack([xx.ravel(),yy.ravel()],1).astype('f'));wp=lambda a:bk.samp(a,q[:,0]+.5,q[:,1]+.5).reshape(H,W,3);w0=wp(im)
  dif=np.where(k[...,None],R0-w0,0);w=(nd.binary_erosion(k,iterations=6)&(np.abs(dif).max(-1)<90)).astype('f');L=np.stack([nd.gaussian_filter(dif[...,c]*w,26) for c in range(3)],-1)/np.maximum(nd.gaussian_filter(w,26),1e-3)[...,None];out=[]
  ys=np.where(k)[0].min()
  yy_,xx_=np.mgrid[0:H,0:W];rr_=np.hypot((xx_-ec)/((eL[0]-eR[0])*.98),(yy_-ey-.72*d_e)/(d_e*1.42));FM=np.clip((1-rr_)/.16,0,1)*np.clip((nd.distance_transform_edt(k)-6)/10,0,1)
  for m,f in ex:
    e=np.asarray(Image.open(f).convert('RGB').resize((W,H)));sm=lambda a:nd.zoom(a.mean(2),.25,order=1);A0,E0=sm(im.astype('f')),sm(e.astype('f'));y1,y2=int(ys/4),int(ys/4+H/4*.09);x1,x2=int(W/8-W/16),int(W/8+W/16)
    b=min((np.abs(A0[y1:y2,x1:x2]-E0[y1+j:y2+j,x1+i:x2+i]).mean(),j,i) for j in range(-min(10,y1),11) for i in range(-10,11));e=np.roll(e,(-b[1]*4,-b[2]*4),(0,1))
    we=wp(e);d_=nd.gaussian_filter(np.abs(we-w0).mean(2),5);M_=(d_>9)&k;M_[int(ys+H*.24):]=0;M_=nd.binary_dilation(nd.binary_closing(M_,iterations=8),iterations=8);M_=nd.gaussian_filter(M_.astype('f'),7)*FM;M_=M_[...,None]
    c=R0*(1-M_)+(we+L)*M_;Image.fromarray(c.clip(0,255).astype('u1')).save(f'{n}_c_{m}.png');out.append((m,f'{n}_c_{m}.png'));print(m,b)
  ex=out
import faces;have=[m for m,_ in ex]
for m,a_ in faces.make(np.asarray(Image.open(n+'_c.png').convert('RGB')),dict(eyeR=eR,eyeL=eL,mouth=mo,**{q:lm[q] for q in('ew','eh','mw') if q in lm}),[q for q in('blink','talk','yell','glad','sad','sick') if q not in have]).items():Image.fromarray(a_).save(f'{n}_c_{m}.png');ex.append((m,f'{n}_c_{m}.png'))
src=n+'_c.png'
print(subprocess.run([sys.executable,'pack.py',n,n,src]+[f'{m}={f}' for m,f in ex],capture_output=True,text=True).stdout)
