# guard.py name y0 y1 [w] : did a fix change anything outside its band?  (heights in metres on a 1.65 m person, w = half width from the middle)
# approved copy lives in lock/<name>*, the candidate is what is in the game folder. Any change outside -> candidate moved to rejected/, approved put back.
import sys,subprocess,glob,shutil,os,numpy as np
from PIL import Image
G='/home/user/game-making/sequel/game/people/';n,y0,y1=sys.argv[1],float(sys.argv[2]),float(sys.argv[3]);W=float(sys.argv[4]) if len(sys.argv)>4 else 9
os.makedirs('rejected',exist_ok=True)
def files(d):return [f for f in glob.glob(d+n+'*') if os.path.basename(f)[len(n)] in '._']
def shot(o):
  subprocess.run(['node','pv.js',o,'1600x900','1',f'ids={n}&n=4&dx=.62&d=5.2&fov=20&cy=.86&tall=1.65&p=stand:still:0,stand:still:.8,stand:still:-.8,stand:still:3.1'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,timeout=58)
  return np.asarray(Image.open(o).convert('RGB')).astype('f')
new=shot('g_new.png');tmp={f:open(f,'rb').read() for f in files(G)}
for f in files('lock/'):shutil.copy(f,G)
old=shot('g_old.png')
d=np.abs(new-old).max(2);H,Wd=d.shape;mpp=2*5.2*np.tan(np.radians(10))/H;y=.86+(H/2-np.arange(H))*mpp;x=(np.arange(Wd)-Wd/2)*mpp;xc=np.min([np.abs(x-(i-1.5)*.62) for i in range(4)],0)
from scipy import ndimage as nd
ch=nd.uniform_filter((d>26).astype('f'),3)>.6;ins=((y>=y0)&(y<=y1))[:,None]&(xc<=W)[None];out=ch&~ins
print(n,'changed inside',int((ch&ins).sum()),'outside',int(out.sum()))
if out.sum()>25:
  yy,xx=np.where(out);print('REJECTED, heights',round(float(y[yy].min()),2),round(float(y[yy].max()),2),'-> approved copy is back')
  for f,b in tmp.items():open('rejected/'+os.path.basename(f),'wb').write(b)
else:
  for f,b in tmp.items():open(f,'wb').write(b)
  print('OK')
