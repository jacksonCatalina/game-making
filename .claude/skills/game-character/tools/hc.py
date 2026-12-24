import numpy as np,json,sys
from PIL import Image,ImageDraw
import bake as bk
o=[]
for n in sys.argv[2:]:
  d=np.load(n+'.npz');V=d['V'];p=np.load(n+'_t_p.npz')['p'];J=json.loads(str(np.load(n+'_rig.npz')['J']));hm=(V[:,1]>J['head'][1]-.035)&(abs(V[:,0])<.2);q=bk.proj(p,V)[hm];x0,x1,y0,y1=q[:,0].min(),q[:,0].max(),q[:,1].min(),q[:,1].max();s=max(x1-x0,y1-y0)*1.04;ox,oy=(x0+x1)/2-s/2,(y0+y1)/2-s/2
  im=Image.open(n+'.png').convert('RGB').crop((int(ox),int(oy),int(ox+s),int(oy+s))).resize((640,640));g=ImageDraw.Draw(im)
  for k in range(0,640,80):g.line((k,0,k,640),fill=(0,160,255));g.line((0,k,640,k),fill=(0,160,255));g.text((k+2,2),str(k),fill=(255,0,0));g.text((2,k+2),str(k),fill=(255,0,0))
  g.text((300,20),n,fill=(255,0,255));o.append(im)
w=min(4,len(o));S=Image.new('RGB',(640*w,640*((len(o)+w-1)//w)))
for i,a in enumerate(o):S.paste(a,(i%w*640,i//w*640))
S.save(sys.argv[1])
