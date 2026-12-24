# rig.py name [overrides k=v..] : finds joints, bone-heat weights, writes name_rig.npz
import bpy,sys,numpy as np,json
a=sys.argv[sys.argv.index('--')+1:];n=a[0];ov=dict((k,float(v)) for k,v in (x.split('=') for x in a[1:]))
d=np.load(n+'.npz');V0,T=d['V'],d['T'];r_=np.random.default_rng(0);a_=V0[T];ar=np.linalg.norm(np.cross(a_[:,1]-a_[:,0],a_[:,2]-a_[:,0]),axis=1);i_=r_.choice(len(T),160000,p=ar/ar.sum());u_=r_.random((160000,2));f_=u_.sum(1)>1;u_[f_]=1-u_[f_];V=np.concatenate([V0,a_[i_,0]+u_[:,:1]*(a_[i_,1]-a_[i_,0])+u_[:,1:]*(a_[i_,2]-a_[i_,0])])
def cen(m):return V[m].mean(0)
J={}
def arm(s):
  X=V[:,0]*s;tip=X.max();xs=np.arange(tip-.015,.03,-.01);L=[]
  for x in xs:
    m=(abs(X-x)<.008);y=V[m,1];
    if len(y)<3:continue
    lo=y.min();e=np.ptp(y);
    if len(L)>8 and e>1.9*np.median([l[3] for l in L[-6:]]) and e>.13:break
    L.append((x,(y.max()+y.min())/2,(V[m,2].max()+V[m,2].min())/2,e))
  L=np.array(L);return L
Ls,Rs=arm(1),arm(-1);crotch=ov.get('crotch') or None
if crotch is None:
  c=[]
  for x in np.arange(-.03,.031,.005):
    m=abs(V[:,0]-x)<.006
    if m.any():c.append(V[m,1].min())
  crotch=float(np.max(c)) if c else 0
  print('crotch guess',round(crotch,3));crotch=crotch if .36<crotch<.44 else .4
for s,L,k in ((1,Ls,'L'),(-1,Rs,'R')):
  xt=L[-1,0];f=np.polyfit(L[len(L)//4:,0],L[len(L)//4:,1],1);sx=ov.get('sx',xt*.7);sy=ov.get('sy',float(np.polyval(f,sx))-.004);z=L[-3:,2].mean()
  tip=np.array([L[0,0],L[0,1],L[0,2]]);sh=np.array([sx,sy,z]);wr=sh+(tip-sh)*ov.get('wr',.78)
  def at(p):i=np.argmin(abs(L[:,0]-p[0]));return np.array([p[0],L[i,1]*.7+p[1]*.3,L[i,2]])
  wr=at(wr);el=at(sh+(wr-sh)*.5);el[2]-=.004
  for q,p in (('sh',sh),('el',el),('wr',wr),('ht',tip)):J[q+k]=p*[s,1,1]
  J['fi'+k]=J['wr'+k]*.5+J['ht'+k]*.5;J['fj'+k]=J['wr'+k]*.24+J['ht'+k]*.76
  y=crotch-.05;m=(V[:,0]*s>.005)&(abs(V[:,1]-y)<.02)&(V[:,0]*s<.16);hx=(V[m,0].min()+V[m,0].max())/2;hz=(V[m,2].min()+V[m,2].max())/2
  J['hp'+k]=np.array([hx*.95,crotch+.055,hz]);ay=ov.get('ank',.055);m=(V[:,0]*s>.005)&(abs(V[:,1]-ay-.03)<.015)&(V[:,0]*s<.3);J['an'+k]=np.array([V[m,0].mean(),ay,(V[m,2].min()+V[m,2].max())/2]);
  ky=ov.get('knee') or ay+(crotch+.055-ay)*.5;m=(V[:,0]*s>.005)&(abs(V[:,1]-ky)<.015)&(V[:,0]*s<.18);J['kn'+k]=np.array([(V[m,0].min()+V[m,0].max())/2,ky,(V[m,2].min()+V[m,2].max())/2+.006]);J['to'+k]=np.array([J['an'+k][0],.02,V[(V[:,1]<.05)&(V[:,0]*s>0),2].max()])
sy=(J['shL'][1]+J['shR'][1])/2;w=[]
for y in np.arange(sy+.01,min(sy+.2,.93),.005):
  m=(abs(V[:,1]-y)<.004);w.append((np.ptp(V[m,0]) if m.sum()>4 else 9,y))
ny=ov.get('neck') or min(w)[1];m=(abs(V[:,1]-ny)<.01)&(abs(V[:,0])<.08);nz=(V[m,2].min()+V[m,2].max())/2
cz=lambda y:(lambda q:(V[q,2].min()+V[q,2].max())/2)((abs(V[:,1]-y)<.015)&(abs(V[:,0])<.05))
for k in 'LR':J['cl'+k]=J['sh'+k]*[.2,1,1]+[0,.004,.0]
hy=crotch+.065;J['hips']=np.array([0,hy,cz(hy+.03)]);J['spine']=np.array([0,hy+(sy-hy)*.3,cz(hy+(sy-hy)*.3)]);J['chest']=np.array([0,hy+(sy-hy)*.65,cz(hy+(sy-hy)*.6)]);ny=ov.get('ny',ny-.03);J['neck']=np.array([0,ny-.035,nz]);J['head']=np.array([0,ny,nz+.003]);J['top']=np.array([0,1,nz])
print(json.dumps({k:[round(float(x),3) for x in v] for k,v in J.items()}))
B=[('hips','hips','spine',None),('spine','spine','chest','hips'),('chest','chest','neck','spine'),('neck','neck','head','chest'),('head','head','top','neck')]
for s in 'LR':B+=[('clav'+s,'cl'+s,'sh'+s,'chest'),('arm'+s,'sh'+s,'el'+s,'clav'+s),('fore'+s,'el'+s,'wr'+s,'arm'+s),('hand'+s,'wr'+s,'fi'+s,'fore'+s),('fing'+s,'fi'+s,'fj'+s,'hand'+s),('tips'+s,'fj'+s,'ht'+s,'fing'+s),('leg'+s,'hp'+s,'kn'+s,'hips'),('shin'+s,'kn'+s,'an'+s,'leg'+s),('foot'+s,'an'+s,'to'+s,'shin'+s)]
V=V0
bpy.ops.wm.read_factory_settings(use_empty=True);S=10
me=bpy.data.meshes.new('m');me.from_pydata([(x*S,-z*S,y*S) for x,y,z in V.tolist()],[],T.tolist());ob=bpy.data.objects.new('m',me);bpy.context.collection.objects.link(ob)
ar=bpy.data.armatures.new('a');ao=bpy.data.objects.new('a',ar);bpy.context.collection.objects.link(ao);bpy.context.view_layer.objects.active=ao;bpy.ops.object.mode_set(mode='EDIT');E={}
cv=lambda p:(p[0]*S,-p[2]*S,p[1]*S)
for b,h,t,p in B:
  e=ar.edit_bones.new(b);e.head=cv(J[h]);e.tail=cv(J[t]);E[b]=e
  if p:e.parent=E[p]
bpy.ops.object.mode_set(mode='OBJECT');ob.select_set(True);ao.select_set(True);bpy.ops.object.parent_set(type='ARMATURE_AUTO')
names=[b[0] for b in B];W=np.zeros((len(V),len(names)));gi={g.index:names.index(g.name) for g in ob.vertex_groups}
for v in me.vertices:
  for g in v.groups:
    if g.group in gi:W[v.index,gi[g.group]]=g.weight
miss=W.sum(1)<.01
P0=np.array([J[b[1]] for b in B]);P1=np.array([J[b[2]] for b in B]);ab=P1-P0;t=np.clip(((V[:,None]-P0)*ab).sum(2)/(ab**2).sum(1),0,1);D=np.linalg.norm(V[:,None]-P0-t[...,None]*ab,axis=2)
if miss.any():
  if miss.mean()>.5:X=1/(D+.01)**5;W[miss]=X[miss]
  else:
    from scipy.spatial import cKDTree
    _,i=cKDTree(V[~miss]).query(V[miss]);W[miss]=W[~miss][i]
# the head is rigid: everything above the neck joint near the middle belongs to it
from collections import defaultdict
import scipy.sparse as sp
ii=np.r_[T[:,0],T[:,1],T[:,2]];jj=np.r_[T[:,1],T[:,2],T[:,0]];A_=sp.coo_matrix((np.ones(len(ii)*2),(np.r_[ii,jj],np.r_[jj,ii])),shape=(len(V),len(V))).tocsr();A_.data[:]=1;dg=np.asarray(A_.sum(1)).ravel()[:,None];W/=W.sum(1,keepdims=True)
# arms never drag the belly, legs never drag the other leg
for k_,s_ in(('L',1),('R',-1)):
  for b_ in('leg','shin','foot'):W[:,names.index(b_+k_)]*=np.clip(V[:,0]*s_/.02+.6,0,1)
  for b_ in('clav','arm','fore','hand','fing','tips'):W[:,names.index(b_+k_)]*=np.clip((V[:,0]*s_-.03)/.03,0,1)
W/=np.maximum(W.sum(1,keepdims=True),1e-9)
fg=[names.index(x) for x in('fingL','fingR','handL','handR','tipsL','tipsR')];keep=W[:,fg].sum(1)>.5
for _ in range(int(ov.get('smooth',6))):W=np.where(keep[:,None],W,.5*W+.5*(A_@W)/dg)
for _ in range(1):W=.5*W+.5*(A_@W)/dg
ih=names.index('head');hd=np.clip((V[:,1]-J['head'][1])/.03+.3,0,1)*(abs(V[:,0])<.16);W*=(1-hd)[:,None];W[:,ih]+=hd*np.maximum(W.sum(1),1)
# fingers: clean bands along the hand
TH={}
for k_ in 'LR':
  a_=J['wr'+k_];ax=J['ht'+k_]-a_;L_=np.linalg.norm(ax);ax=ax/L_;q=(W[:,[names.index(x+k_) for x in('hand','fing','tips')]].sum(1)>.6);tt=(V[q]-a_)@ax;Lf=np.percentile(tt,99.7);J['ht'+k_]=a_+ax*Lf;J['fi'+k_]=a_+ax*Lf*.44;J['fj'+k_]=a_+ax*Lf*.7;print('hand length',round(L_,3),'->',round(float(Lf),3))
  for nm_,key in(('fing','fi'),('tips','fj')):P0[names.index(nm_+k_)]=J[key+k_].copy()
  a_,b_=J['wr'+k_],J['ht'+k_];ax=b_-a_;t_=((V-a_)@ax)/(ax@ax);H_=[names.index(x+k_) for x in('hand','fing','tips')];tot=W[:,H_].sum(1)*(np.linalg.norm(V-a_-np.clip(t_,0,1)[:,None]*ax,axis=1)<.09);sm_=lambda x,c,w:np.clip((x-c)/w+.5,0,1)
  # thumb = the separate finger piece that ends first and sits furthest forward; it stays with the palm
  import scipy.sparse.csgraph as cg
  pc=np.where((t_>.36)&(tot>.5))[0];nl,lb=cg.connected_components(A_[pc][:,pc],directed=False);big_=[l for l in range(nl) if (lb==l).sum()>12];th=np.zeros(len(V))
  if len(big_)>1:
    l_=max(big_,key=lambda l:V[pc[lb==l],2].mean()-.35*t_[pc[lb==l]].max());print('fingers',len(big_),'thumb reach',t_[pc[lb==l_]].max().round(2));th[pc[lb==l_]]=1
    for _ in range(4):th=np.maximum(th,np.where(tot>.5,.9*(A_@th)/dg[:,0],0))
  TH[k_]=np.clip(th*1.2,0,1);th=np.clip(th*1.3,0,1)
  f1=sm_(t_,.44,.1);f2=sm_(t_,.7,.1)*(1-th);f1=f1*(1-.4*th);q_=tot>0;W[q_,H_[0]]=(tot*(1-f1))[q_];W[q_,H_[1]]=(tot*(f1-f2).clip(0))[q_];W[q_,H_[2]]=(tot*f2)[q_]
# crisp elbows and knees: a narrow clean band right at the joint
for k_ in 'LR':
  for up_,lo_,j0,j1,j2,wd in(('arm','fore','sh','el','wr',.062),('leg','shin','hp','kn','an',.085)):
    d0=J[j1+k_]-J[j0+k_];d1=J[j2+k_]-J[j1+k_];dv=d0/np.linalg.norm(d0)+d1/np.linalg.norm(d1);dv/=np.linalg.norm(dv);x_=np.clip((V-J[j1+k_])@dv/wd+.5,0,1);c=x_*x_*(3-2*x_);a_,b_=names.index(up_+k_),names.index(lo_+k_);tot=W[:,a_]+W[:,b_];W[:,a_]=tot*(1-c);W[:,b_]=tot*c
W/=W.sum(1,keepdims=True)
par=[-1]+[names.index(b[3]) for b in B[1:]];P0=list(P0)
def add(nm,p,at,col):
  global W
  names.append(nm);par.append(names.index(p));P0.append(np.asarray(at));W=np.c_[W,col]
# thumbs get their own bone
for k_ in 'LR':
  a_,b_=J['wr'+k_],J['ht'+k_];ax=b_-a_;t_=((V-a_)@ax)/(ax@ax);th_=TH[k_]
  if (th_>.5).sum()>8:
    q=th_>.6;base=V[q&(t_<np.quantile(t_[q],.15))].mean(0) if q.sum()>10 else a_+ax*.35
    tip=V[q][np.argmax(t_[q])];J['tb'+k_]=base;J['tt'+k_]=tip;c=np.clip((th_-.25)/.6,0,1)*W[:,[names.index(x+k_) for x in('hand','fing','tips')]].sum(1)
    for x in('hand','fing','tips'):W[:,names.index(x+k_)]*=1-np.clip((th_-.25)/.6,0,1)
    add('thmb'+k_,'hand'+k_,base,c)
# half-turn helpers: the skin around a joint follows halfway, so nothing pinches
def under(i,b):
  while i>=0:
    if i==b:return True
    i=par[i]
  return False
desc=lambda b:[i for i in range(len(names)) if under(i,b)]
for k_ in 'LR':
  for nm,ch,p in(('elH','fore','arm'),('shH','arm','clav'),('knH','shin','leg'),('hpH','leg','hips')):
    ci=names.index(ch+k_);D_=desc(ci);c=W[:,D_].sum(1);hi=c>=.5;O_=[i for i in range(len(names)) if i not in D_]
    W[:,O_]*=np.where(hi,0,(1-2*c)/np.maximum(1-c,1e-6))[:,None];W[:,D_]*=np.where(hi,(2*c-1)/np.maximum(c,1e-6),0)[:,None]
    add(nm+k_,p+(k_ if p!='hips' else ''),P0[ci],np.where(hi,2-2*c,2*c))
o=np.argsort(-W,1)[:,:4];w=np.take_along_axis(W,o,1);w/=w.sum(1,keepdims=True)
print('weights missing',miss.mean().round(3),len(names),'bones')
np.savez(n+'_rig.npz',jo=np.array(P0),par=par,names=names,wi=o,ww=w,J=json.dumps({k:np.asarray(v).tolist() for k,v in J.items()}))
