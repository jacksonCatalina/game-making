"""Makes the 1200px JPG share images that pages reference as og:image / schema image (many apps still can't read WebP)."""
import re,glob,os
from PIL import Image
S=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'site'); n=0
for f in glob.glob(S+'/**/*.html',recursive=True):
    for m in set(re.findall(r'(?:content="|"image": ?"|"url": ?"|")https://www\.catalinaclosets\.com(/assets/img/([^"]+?)-(\d+)\.webp)',open(f).read())):
        j=f'{S}/assets/img/{m[1]}.jpg'
        if os.path.exists(j): continue
        im=Image.open(S+m[0]).convert('RGB'); im.thumbnail((1200,1200)); im.save(j,quality=80,optimize=True,progressive=True); n+=1
print(n,'share images written')
