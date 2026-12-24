# pack.py name out front.png [mood=pic.png ...] : writes out.bin + out.jpg + out_<mood>.jpg
import numpy as np,sys,json
from PIL import Image
from scipy import ndimage as nd
from bake import proj,vnorm,mask,raster,slide
n,out,front=sys.argv[1:4];ex=[a.split('=') for a in sys.argv[4:]]
d=np.load(n+'.npz');r=np.load(n+'_rig.npz');V,T,U=d['V'],d['T'],d['U'];J=json.loads(str(r['J']));pz=np.load(n+'_t_p.npz');p=pz['p'];VN=vnorm(V,T)
def slim(V):  # sleeves a touch thinner toward the shoulder (only in the finished file; painting uses the full shape)
  V=V.copy();nm=[str(x) for x in r['names']];amt=float(json.load(open('slim.json')).get(n,.07))
  for s_ in 'LR':
    ids=[nm.index(x+s_) for x in('arm','shH','elH') if x+s_ in nm];w=sum((r['ww']*(r['wi']==i)).sum(1) for i in ids);a,b=np.array(J['sh'+s_]),np.array(J['el'+s_]);ax=b-a;t=((V-a)@ax)/(ax@ax);c=a+np.clip(t,-.25,1.1)[:,None]*ax;g=np.clip(w,0,1)*np.interp(t,[-.6,-.1,.3,.8,1.2],[.25,.9,1,.7,.2]);V-=(amt*g)[:,None]*(V-c)
  return V
def sculpt(V,VN):  # fix.json name:[[u,v,radius,rounds,bump]] : smooth a lumpy spot of the face (and pull out a round nose)
  L=json.load(open('fix.json')).get(n)
  if not L:return V,VN
  from scipy import sparse as sp
  V=V.copy();i=np.r_[T[:,0],T[:,1],T[:,2]];j=np.r_[T[:,1],T[:,2],T[:,0]];A=sp.coo_matrix((np.ones(len(i)*2),(np.r_[i,j],np.r_[j,i])),shape=(len(V),)*2).tocsr();A.data[:]=1;D=np.asarray(A.sum(1)).ravel();D[D==0]=1;k=1/(np.ptp(q0[:,1])/np.ptp(V[:,1]))*s/640;tot=np.zeros(len(V));fv=np.where(VN[:,2]>.15)[0]
  for u_,v_,rad,it,bump in L:
    px=np.array([bx[0]+u_/640*s,bx[1]+v_/640*s]);dd=np.linalg.norm(q0[fv,:2]-px,axis=1);near=fv[np.argsort(dd)[:14]];c=V[near[V[near,2]>V[near,2].max()-.03]].mean(0);R=rad*k
    e=np.linalg.norm((V-c)*[1,1,.7],axis=1)/R;w=np.clip((1-e)/.45,0,1)
    if not bump:w=w*np.clip((V[:,2]-c[2]+R*1.2)/(R*.4),0,1)
    if bump<0:
      for _ in range(it):V+=(w*.6)[:,None]*(A@V/D[:,None]-V)
      tot=np.maximum(tot,np.clip(w*2,0,1)*.9);continue
    for _ in range(it):V[:,2]+=(w*.6)*(A@V[:,2]/D-V[:,2])
    if bump:
      sg=bump*k;x=(V[:,0]-c[0])/sg;y=(V[:,1]-c[1])/sg;r2=x*x+y*y;g=np.exp(-r2/2)*(VN[:,2]>-.2)*(w>0);V[:,2]+=g*sg*1.25
    tot=np.maximum(tot,np.clip(w*2,0,1)*.85)
  N2=vnorm(V,T)
  for _ in range(8):N2=N2+1.*(A@N2/D[:,None]);N2/=np.linalg.norm(N2,axis=1,keepdims=True)+1e-9
  VN=VN*(1-tot[:,None])+N2*tot[:,None];return V,VN/(np.linalg.norm(VN,axis=1,keepdims=True)+1e-9)
O='/home/user/game-making/sequel/game/people/'
im=np.asarray(Image.open(front).convert('RGB'));H,W=im.shape[:2];q0=proj(p,V);q=slide((pz['F'],.3),q0)
hy=J['head'][1];hm=(V[:,1]>hy-.035)&(abs(V[:,0])<.2)
x0,x1=q[hm,0].min(),q[hm,0].max();y0,y1=q[hm,1].min(),q[hm,1].max();s=max(x1-x0,y1-y0)*1.04;cx,cy=(x0+x1)/2,(y0+y1)/2;bx=(cx-s/2,cy-s/2,cx+s/2,cy+s/2)
F=640
def crop(a):return Image.fromarray(a).transform((F,F),Image.EXTENT,bx,Image.BICUBIC)
M=mask(im);dt=nd.distance_transform_edt(M);idx=nd.distance_transform_edt(dt<5,return_distances=False,return_indices=True)
# face triangles: in the head, facing front, visible, away from the outline
fn=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]);fn/=np.linalg.norm(fn,axis=1,keepdims=True)+1e-12
rr=.6;Q=q0.copy();Q[:,:2]*=rr;Z,_,_=raster(Q,T,int(H*rr),int(W*rr));Zm=nd.minimum_filter(np.where(Z<-1e8,1e9,Z),3)
gx=(Q[:,0]).astype(int).clip(0,Z.shape[1]-1);gy=Q[:,1].astype(int).clip(0,Z.shape[0]-1);vis=(q[:,2]>Zm[gy,gx]-.012)&(dt[q[:,1].astype(int).clip(0,H-1),q[:,0].astype(int).clip(0,W-1)]>7)
face=hm[T].all(1)&(fn[:,2]>.22)&(VN[T][:,:,2].min(1)>.2)&vis[T].all(1)
_l=json.load(open('lm.json')).get(n)
if _l:  # neck faces must never wear the face picture (a sliver of chin or beard would land on the neck)
  _p=np.array([bx[0]+_l['mouth'][0]/640*s,bx[1]+_l['mouth'][1]/640*s]);_k=np.argsort(np.linalg.norm(q[:,:2]-_p,axis=1)+1e3*(q[:,2]<q[hm,2].max()-9e9))[:40];_z=V[_k,2].max();_y=V[_k[V[_k,2]>_z-.02],1].mean();_c=V[T].mean(1);_b=face&(_c[:,1]<_y-.02)&(_c[:,2]<_z-.03);print('neck out of face',int(_b.sum()),round(float(_y),3),round(float(_z),3));face&=~_b
print('face tris',face.sum(),'of',len(T))
_v0=slim(V);VS,VN=sculpt(_v0.copy(),VN);q=q+(proj(p,VS)-proj(p,_v0))
UF=np.stack([(q[:,0]-bx[0])/s,1-(q[:,1]-bx[1])/s],1)[T];UU=np.where(face[:,None,None],UF,U)
o=np.argsort(face,kind='stable');T,UU=T[o],UU[o];nb=int((~face).sum())*3
LMs=json.load(open('lm.json'));LM=LMs.get(n);WI,WW=r['wi'],r['ww'].astype('f8')
def region(V0,pad=1.):  # face, jaw and neck in model space
  k=np.ptp(V[:,1])/np.ptp(q0[:,1]);X=lambda u:(bx[0]+u/640*s-q0[:,0].mean())*k+V[:,0].mean();a,b,m=LM['eyeR'],LM['eyeL'],LM['mouth'];y=lambda v:V[:,1].max()-(bx[1]+v/640*s-q0[:,1].min())*k
  ye=y((a[1]+b[1])/2);ym=y(m[1]);x0_=X((a[0]+b[0])/2);fw=abs(X(b[0])-X(a[0]));d=ye-ym;z=J['neck'][2]
  return (np.abs(V0[:,0]-x0_)<fw*1.35*pad)&(V0[:,1]<ye+d*.9)&(V0[:,1]>max(ym-d*2.1,J['neck'][1]-.075))&(V0[:,2]>z-.04),(x0_,ye,ym,fw,d,z)
def soften(V0,it):  # shape-keeping smoothing: jaw, chin, neck (eyes, nose and lips stay)
  from scipy import sparse as sp
  g,(x0_,ye,ym,fw,d,z)=region(V0);i=np.r_[T[:,0],T[:,1],T[:,2]];j=np.r_[T[:,1],T[:,2],T[:,0]];A=sp.coo_matrix((np.ones(len(i)*2),(np.r_[i,j],np.r_[j,i])),shape=(len(V0),)*2).tocsr();A.data[:]=1;D=np.asarray(A.sum(1)).ravel();D[D==0]=1;V0=V0.copy()
  keep=np.exp(-(((V0[:,0]-x0_)/(fw*.62))**2+((V0[:,1]-(ye+ym)/2)/(d*.72))**2)**2)*(VN[:,2]>0);dn_=(ym-V0[:,1])/d;w=g*np.clip((dn_-.28)/.35,0,1)*np.clip((1.75-dn_)/.4,0,1)*np.clip((V0[:,2]-z-.0)/.02,0,1)*np.clip((fw*1.0-np.abs(V0[:,0]-x0_))/(fw*.2),0,1)
  for _ in range(3):w=np.minimum(w,.5*w+.5*(A@w)/D)
  for k in range(it*2):V0+=(w*(.6 if k%2==0 else -.42))[:,None]*(A@V0/D[:,None]-V0)
  return V0
FX=json.load(open('fix.json'));FX=json.loads(__import__('os').environ['FX']) if 'FX' in __import__('os').environ else FX;sf=FX.get('soft',{}).get(n,0)
if LM and sf:
  VS=soften(VS,sf);g_,_=region(VS);N2=vnorm(VS,T);ee=np.unique(np.sort(np.r_[T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]],1),axis=0)
  for _ in range(5):
    q_=N2.copy();np.add.at(q_,ee[:,0],.6*N2[ee[:,1]]);np.add.at(q_,ee[:,1],.6*N2[ee[:,0]]);N2=q_/(np.linalg.norm(q_,axis=1,keepdims=True)+1e-9)
  dq=(region(VS)[1][2]-VS[:,1])/region(VS)[1][4];g_=g_*np.clip((dq-.2)/.4,0,1)*np.clip((1.9-dq)/.4,0,1)
  w_=(g_*.8)[:,None];VN=VN*(1-w_)+N2*w_;VN/=np.linalg.norm(VN,axis=1,keepdims=True)+1e-9
def subdiv(VS,VN,V,WI,WW,T,UU,face,reg):  # split every edge inside reg, midpoints lifted onto the curve
  E=np.sort(np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]),1);ue,inv=np.unique(E,axis=0,return_inverse=True);inv=inv.ravel().reshape(3,-1).T;mk=reg[ue].all(1);a,b=ue[mk].T;mid=np.full(len(ue),-1);mid[mk]=len(VS)+np.arange(mk.sum())
  G=vnorm(VS,T);SM=np.zeros_like(G);np.add.at(SM,ue[:,0],G[ue[:,1]]);np.add.at(SM,ue[:,1],G[ue[:,0]]);cn=np.bincount(ue.ravel(),minlength=len(VS))[:,None];G=G+.7*SM/np.maximum(cn,1);G/=np.linalg.norm(G,axis=1,keepdims=True)+1e-9
  m=(VS[a]+VS[b])/2;na,nb=G[a],G[b];pa=m-((m-VS[a])*na).sum(1,keepdims=True)*na;pb=m-((m-VS[b])*nb).sum(1,keepdims=True)*nb;dl=((pa+pb)/2-m)*.7;L=np.linalg.norm(VS[a]-VS[b],axis=1,keepdims=True);dn=np.linalg.norm(dl,axis=1,keepdims=True)+1e-12;dl*=np.minimum(1,.1*L/dn)*np.clip(((na*nb).sum(1,keepdims=True)-.55)/.3,0,1)
  VS2=np.r_[VS,m+dl];nn=VN[a]+VN[b];VN2=np.r_[VN,nn/(np.linalg.norm(nn,axis=1,keepdims=True)+1e-9)];V2=np.r_[V,(V[a]+V[b])/2];nB=int(WI.max())+1;Dn=np.zeros((len(a),nB))
  for e in(a,b):
    for c in range(WI.shape[1]):np.add.at(Dn,(np.arange(len(a)),WI[e,c]),WW[e,c]/2)
  tp=np.argsort(-Dn,1)[:,:WI.shape[1]];tw=np.take_along_axis(Dn,tp,1);tw/=tw.sum(1,keepdims=True)+1e-12;WI2=np.r_[WI,tp];WW2=np.r_[WW,tw]
  oT,oU,oF=[],[],[]
  for t in range(len(T)):
    v=T[t];u=UU[t];e=mid[inv[t]];k=(e>=0).sum()
    if k==0:oT.append(v);oU.append(u);oF.append(face[t]);continue
    mu=[(u[0]+u[1])/2,(u[1]+u[2])/2,(u[2]+u[0])/2];P=list(v)+list(e);Q=list(u)+mu
    if k==3:tr=[(0,3,5),(3,1,4),(5,4,2),(3,4,5)]
    elif k==1:
      z=int(np.argmax(e>=0));A_,B_,C_=z,(z+1)%3,(z+2)%3;tr=[(A_,3+z,C_),(3+z,B_,C_)]
    else:
      z=int(np.argmin(e>=0));A_,B_,C_=z,(z+1)%3,(z+2)%3;tr=[(3+B_,C_,3+C_),(A_,B_,3+B_),(A_,3+B_,3+C_)]
    for q_ in tr:oT.append([P[i] for i in q_]);oU.append([Q[i] for i in q_]);oF.append(face[t])
  return VS2,VN2,V2,WI2,WW2,np.array(oT),np.array(oU),np.array(oF)
face=face[o];o=np.arange(len(T))
if LM:
  for _ in range(FX.get('split',{}).get(n,0)):
    VS,VN,V,WI,WW,T,UU,face=subdiv(VS,VN,V,WI,WW,T,UU,face,region(V)[0]) if _==0 else subdiv(VS,VN,V,WI,WW,T,UU,face,region(V)[0]);o=np.argsort(face,kind='stable');T,UU,face=T[o],UU[o],face[o]
  nb=int((~face).sum())*3;o=np.arange(len(T));q0=proj(p,V);print('tris',len(T))
# unique (vertex,uv,face)
c=np.concatenate([T.reshape(-1,1).astype('f8'),np.round(UU.reshape(-1,2)*8192),np.repeat(face[o],3)[:,None]],1);u,ix,inv=np.unique(c,axis=0,return_index=True,return_inverse=True);inv=inv.ravel();vi=T.reshape(-1)[ix];uv=UU.reshape(-1,2)[ix]
lo,hi=VS.min(0),VS.max(0);pos=np.round((VS[vi]-lo)/(hi-lo)*65535).astype('<u2');nor=np.round(VN[vi]*127).astype('i1');uq=np.round(np.clip(uv,0,1)*65535).astype('<u2');wi=WI[vi].astype('u1');ww=np.round(WW[vi]*255).astype('u1');I=inv.astype('<u2' if len(vi)<65536 else '<u4')
LM=json.load(open('lm.json')).get(n) or json.load(open('lm.json')).get(sys.argv[-1] if '=' not in sys.argv[-1] else '',None)
pct=lambda a,q:np.percentile(a,q) if len(a) else np.nan
nm=[str(x) for x in r['names']];dom=np.array(nm)[WI[np.arange(len(V)),WW.argmax(1)]];tor=np.isin(dom,['hips','spine','chest']);hp_=J['hips'][1];sh_=J['shL'][1];S_=dict(bw=float(pct(np.abs(V[tor&(np.abs(V[:,1]-hp_-.06)<.03),0]),96)))
S_['bz']=[float(pct(V[tor&(np.abs(V[:,1]-y)<.025)&(np.abs(V[:,0])<.09),2],97)) for y in np.linspace(hp_,sh_,8)];lg=dom=='legL';md=(np.array(J['hpL'])+np.array(J['knL']))/2;S_['th']=float(pct(V[lg&(np.abs(V[:,1]-md[1])<.03),2],95)-md[2])
S_['bz']=np.interp(np.arange(8),np.where(~np.isnan(S_['bz']))[0],np.array(S_['bz'])[~np.isnan(S_['bz'])]).tolist();S_['th']=.05 if np.isnan(S_['th']) else S_['th']
if LM:
  fv=np.where(VN[:,2]>.2)[0]
  for k_,(u_,v_) in [(a,b) for a,b in LM.items() if isinstance(b,list)]:
    px=np.array([bx[0]+u_/640*s,bx[1]+v_/640*s]);dd_=np.linalg.norm(q0[fv,:2]-px,axis=1);c_=fv[dd_<max(s*.03,np.sort(dd_)[8])];S_[k_]=[float((px[0]-W/2)*0+np.average(V[c_,0])),float(np.average(V[c_,1])),float(V[c_,2].max())]
h=dict(shape=S_,nv=len(vi),ni=len(I),nb=nb,w=I.itemsize,lo=lo.round(5).tolist(),hi=hi.round(5).tolist(),bones=[str(x) for x in r['names']],par=r['par'].tolist(),jo=r['jo'].round(4).tolist(),J={k:[round(x,4) for x in v] for k,v in J.items()},faces=[m for m,_ in ex])
hb=json.dumps(h,separators=(',',':')).encode();hb+=b' '*(-(len(hb)+4)%4);pad=lambda b:b+b'\0'*(-len(b)%4)
open(O+out+'.bin','wb').write(len(hb).to_bytes(4,'little')+hb+pad(pos.tobytes())+pad(nor.tobytes())+pad(uq.tobytes())+pad(wi.tobytes())+pad(ww.tobytes())+I.tobytes())
Image.open(n+'_t.png').resize((2048,2048),Image.LANCZOS).save(O+out+'.jpg',quality=86);A=im[idx[0],idx[1]];crop(A).save(O+out+'_f.jpg',quality=88)
G=lambda a:np.asarray(crop(a).convert('L').resize((160,160)),'f')
g0=G(im)
for m,f in ex:
  b=np.asarray(Image.open(f).convert('RGB').resize((W,H)));g=np.asarray(Image.fromarray(b).convert('L').resize((W//4,H//4)),'f');a=np.asarray(Image.fromarray(im).convert('L').resize((W//4,H//4)),'f')
  y0,y1,x0_,x1_=[int(v/4) for v in (bx[1],bx[1]+s*.45,bx[0],bx[2])];y0=max(y0,14);A0=a[y0:y1,x0_:x1_];best=(0,0,0) if '_c' in front else min(((np.abs(A0-g[y0+j:y1+j,x0_+i:x1_+i]).mean(),j,i) for j in range(-14,15) for i in range(-14,15) if g[y0+j:y1+j,x0_+i:x1_+i].shape==A0.shape));print(m,'shift',best)
  b=np.roll(b,(-best[1]*4,-best[2]*4),(0,1));dm=nd.distance_transform_edt(mask(b));ii=nd.distance_transform_edt(dm<5,return_distances=False,return_indices=True);crop(b[ii[0],ii[1]]).save(O+out+'_'+m+'.jpg',quality=88)
