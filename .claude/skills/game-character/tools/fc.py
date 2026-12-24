# fc.py out.jpg names... : faces of everyone in a grid with 640 crop coords ticks
import sys
from PIL import Image,ImageDraw
P='/home/user/game-making/sequel/game/people/';N=sys.argv[2:];s=480;o=Image.new('RGB',(s*4,s*((len(N)+3)//4)))
for i,n in enumerate(N):
  im=Image.open(P+n+'_f.jpg').convert('RGB').resize((640,640));d=ImageDraw.Draw(im)
  for k in range(0,640,40):d.line([(k,0),(k,14 if k%200==0 else 7)],fill=(0,255,0),width=2);d.line([(0,k),(14 if k%200==0 else 7,k)],fill=(0,255,0),width=2)
  o.paste(im.resize((s,s)),((i%4)*s,(i//4)*s))
o.save(sys.argv[1])
