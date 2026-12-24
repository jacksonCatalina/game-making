# bst.py name [ref.png] : four-legged model -> bones + weights + one small file
import numpy as np,json,sys
from PIL import Image
from scipy import sparse as sp
import bake as bk
R={ # side view (z,y)
'charlie':dict(F=[(.30,.49),(.25,.30),(.28,.08)],B=[(-.20,.50),(-.355,.23),(-.31,.07)],xf=.15,xb=.15,nk=(.35,.67),nn=(.674,.738),hd=(.41,.80),tail=[(-.34,.62),(-.50,.47),(-.60,.37),(-.70,.32)],nose=(.69,.77)),
'peanut':dict(F=[(.25,.48),(.21,.29),(.24,.08)],B=[(-.24,.50),(-.365,.23),(-.33,.07)],xf=.16,xb=.16,nk=(.31,.64),nn=(.56,.83),hd=(.36,.75),tail=[(-.34,.60),(-.47,.63),(-.57,.72),(-.60,.80)],nose=(.6,.71)),
}
R.update(json.load(open('bst.json')) if __import__('os').path.exists('bst.json') else {})
n=sys.argv[1];r=R[n];d=np.load(n+'.npz');V,T,U,A=d['V'].astype('f8'),d['T'],d['U'],d['img']
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1));x,y,z=V.T
names=['body','chest','neck','head','tail1','tail2','tail3']+[k+i for k in('fL','fR','bL','bR') for i in '123'];par=[-1,0,1,2,0,4,5]+[1,7,8,1,10,11,0,13,14,0,16,17]
mid=lambda zc,yc,w=.08:float(np.median(x[(abs(z-zc)<w)&(abs(y-yc)<w)])) if ((abs(z-zc)<w)&(abs(y-yc)<w)).any() else 0.
J={'body':[0,.56,r['B'][0][0]],'chest':[0,.57,.06],'neck':[0,r['nk'][1],r['nk'][0]],'head':[mid(r['hd'][0],r['hd'][1],.12)*.5,r['hd'][1],r['hd'][0]],'nose':[mid(*r['nose'],.05),r['nose'][1],r['nose'][0]]}
for i in range(3):J['tail%d'%(i+1)]=[mid(*r['tail'][i],.05),r['tail'][i][1],r['tail'][i][0]]
W=np.zeros((len(V),len(names)));ix={k:i for i,k in enumerate(names)}
nn=np.array(r['nn']);N=ss(-.07,.07,(z-r['nk'][0])*nn[0]+(y-r['nk'][1])*nn[1])*ss(.40,.5,y);H=ss(-.06,.06,(z-r['hd'][0])*nn[0]+(y-r['hd'][1])*nn[1])
# tail: near its own curve
tl=np.array(r['tail']);q=np.stack([z,y],1);D=np.full(len(V),9.);S=np.zeros(len(V))
for i in range(len(tl)-1):
  a,b=tl[i],tl[i+1];t=np.clip(((q-a)@(b-a))/((b-a)@(b-a)),0,1);e=np.linalg.norm(q-a-t[:,None]*(b-a),axis=1);m=e<D;D[m]=e[m];S[m]=(i+t)[m]
tx=np.interp(S,[0,1,2,3],[J['tail1'][0],J['tail2'][0],J['tail3'][0],mid(*r['tail'][3],.06)]);tw=ss(.12,.075,np.hypot(D,(x-tx)*.9))*ss(tl[0][0]+.05,tl[0][0]-.04,z)
left=1-N;W[:,2]=N*(1-H);W[:,3]=N*H
a1=ss(.75,1.2,S);a2=ss(1.7,2.2,S);W[:,4]=left*tw*(1-a1);W[:,5]=left*tw*a1*(1-a2);W[:,6]=left*tw*a2;left=left*(1-tw)
for k in('fL','fR','bL','bR'):
  s=1 if k[1]=='L' else -1;c=r['F'] if k[0]=='f' else r['B'];xx=r['xf'] if k[0]=='f' else r['xb']
  zl=np.interp(y,[c[2][1],c[1][1],c[0][1]],[c[2][0],c[1][0],c[0][0]]);top=c[0][1]
  g=ss(top+.05,top-.16,y)*np.maximum(ss(.0,.07,x*s),0)*ss(.27,.17,abs(z-zl));lo=ss(c[1][1]+.055,c[1][1]-.055,y);ft=ss(c[2][1]+.03,c[2][1]-.02,y)
  i=ix[k+'1'];W[:,i]=left*g*(1-lo);W[:,i+1]=left*g*lo*(1-ft);W[:,i+2]=left*g*lo*ft
  zz=lambda yc,z0:(lambda m:float(np.median(x[m])) if m.sum()>5 else s*xx)((abs(y-yc)<.03)&(abs(z-z0)<.1)&(x*s>.03))
  fx=zz(c[1][1]-.05,c[1][0]);J[k+'1']=[fx*.92,c[0][1],c[0][0]];J[k+'2']=[fx,c[1][1],c[1][0]];J[k+'3']=[fx,c[2][1],c[2][0]]
rest=np.maximum(0,1-W.sum(1));ch=ss(-.10,.20,z);W[:,0]=rest*(1-ch);W[:,1]=rest*ch
e=np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]);M=sp.coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(len(V),)*2).tocsr();M.data[:]=1;dg=np.maximum(np.asarray(M.sum(1)).ravel(),1)[:,None]
for _ in range(6):W=.5*W+.5*(M@W)/dg
VN=bk.vnorm(V,T)
im=Image.fromarray(A).convert('RGB').resize((1024,1024),Image.LANCZOS)
if len(sys.argv)>2:  # bring the colour back to the drawing
  from skimage import color as C
  ref=np.asarray(Image.open(sys.argv[2]).convert('RGB').resize((400,300)));k=ref.min(2)<235;l=C.rgb2lab(ref[k][None]/255.)[0];a=C.rgb2lab(np.asarray(im)/255.);ma,sa=np.median(a.reshape(-1,3),0),a.reshape(-1,3).std(0);mr,sr=np.median(l,0),l.std(0);print('lab',ma.round(),mr.round());b=a.copy();b[...,0]=(a[...,0]-ma[0])*np.clip(sr[0]/sa[0],.8,1.3)+mr[0]+4
  for c in(1,2):b[...,c]=a[...,c]*(mr[c]/ma[c])
  b[...,0]=b[...,0]*.80;b[...,1]*=.46;b[...,2]*=.56
  im=Image.fromarray((C.lab2rgb(b)*255).clip(0,255).astype('u1'))
O='/home/user/game-making/sequel/game/people/';im.save(O+n+'.jpg',quality=88)
c=np.concatenate([T.reshape(-1,1),np.round(U.reshape(-1,2)*65535)],1).astype('i8');u,inv=np.unique(c,axis=0,return_inverse=True);vi=u[:,0];Wt=np.argsort(-W[vi],1)[:,:4];ww=np.take_along_axis(W[vi],Wt,1);ww/=ww.sum(1,keepdims=True);wi=np.round(ww*255).astype(int);wi[:,0]+=255-wi.sum(1)
h=dict(nv=len(u),ni=T.size,bones=names,par=par,J={k:[round(float(q),4) for q in v] for k,v in J.items()},half=round(float(np.percentile(abs(x[(y>.35)&(y<.6)]),95)),3));hb=json.dumps(h).encode();hb+=b' '*(-len(hb)%4)
open(O+n+'.bst','wb').write(len(hb).to_bytes(4,'little')+hb+(V[vi]*16000).round().astype('<i2').tobytes()+(u[:,1:]%65536).astype('<u2').tobytes()+(VN[vi]*127).round().astype('i1').tobytes()+Wt.astype('u1').tobytes()+wi.astype('u1').tobytes()+inv.astype('<u2').tobytes())
print(n,len(u),{k:v for k,v in h['J'].items() if k[0] in 'fb'})
