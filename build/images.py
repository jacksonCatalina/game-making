"""Turns original photos into web-ready WebP files + build/images.json.
Usage: python3 build/images.py <originals_dir> <generated_dir>
Only needed when adding photos; build.py works from images.json alone."""
import sys,json,os,re,glob
from concurrent.futures import ProcessPoolExecutor
from PIL import Image,ImageOps
sys.path.insert(0,os.path.dirname(__file__))
from grade import grade
SRC,GEN=sys.argv[1:3]; ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
content=json.load(open(f'{ROOT}/build/content.json'))
use={}
for p,d in content.items():
    for s in (d.get('secs') or [d.get('blocks')]):
        for b in s:
            if b['t']=='img' and b.get('id'): use.setdefault(b['id'],[]).append((p,b.get('alt') or ''))
def slug(t): return re.sub(r'-+','-',re.sub(r'[^a-z0-9]+','-',t.lower())).strip('-')[:54].strip('-')
BAD=re.compile(r'\.(jpe?g|png)$|^(copy of|img|dsc|shutterstock)|^\d*$|^image',re.I)
jobs=[]
swatch={b['id'] for s in content['/colors']['secs'][1:] for b in s if b['t']=='img'} if len(content['/colors']['secs'])>1 else set()
if not swatch:
    swatch={b['id'] for s in content['/colors']['secs'] for b in s if b['t']=='img'}-{'6b0b63_063db65fad1f49fea8a3adc698b14065.jpg'}
for i,us in use.items():
    if i in swatch or not os.path.exists(f'{SRC}/{i}') or i.endswith('.png') and i[:6]=='6b0b63': continue
    alt=next((a for _,a in us if a and not BAD.search(a.strip())),'')
    base=slug(alt) or slug(us[0][0].split('/')[-1] or 'custom-closets')+('-project' if us[0][0].startswith('/gallery') else '')
    jobs.append((i,f'{SRC}/{i}',f'{base}-{i[7:11]}',alt,'photo'))
for f in sorted(glob.glob(f'{GEN}/*.png')):
    n=os.path.basename(f)[:-4]; jobs.append((n,f,f'catalina-{n}','','gen'))
def run(j):
    i,f,name,alt,kind=j
    im=ImageOps.exif_transpose(Image.open(f)).convert('RGB')
    if kind=='photo': im=grade(im)
    W,H=im.size; ws=[w for w in ((640,1280,2000) if kind=='gen' else (640,1280)) if w<W] or []
    if not ws or W<ws[-1]*1.15 or len(ws)<2: ws=sorted(set([w for w in ws if w<W*.8]+[min(W,1280 if kind!='gen' else 2000)]))
    for w in ws:
        o=im.resize((w,round(H*w/W)),Image.LANCZOS); o.save(f'{ROOT}/site/assets/img/{name}-{w}.webp',quality=76 if kind=='gen' else 70,method=5)
    if kind=='gen' or True:
        j=im.copy(); j.thumbnail((1200,1200)); 
        if kind=='gen': j.save(f'{ROOT}/site/assets/img/{name}.jpg',quality=80,optimize=True,progressive=True)
    t=im.resize((1,1),Image.BOX).getpixel((0,0))
    return i,dict(n=name,ws=ws,w=W,h=H,alt=alt,c='#%02x%02x%02x'%t,k=kind)
def sw(i):
    im=Image.open(f'{SRC}/{i}').convert('RGB'); W,H=im.size
    im=im.resize((420,round(H*420/W)),Image.LANCZOS); im.save(f'{ROOT}/site/assets/finishes/{i[7:15]}.webp',quality=74,method=5)
    return i,'#%02x%02x%02x'%im.resize((1,1),Image.BOX).getpixel((0,0)),W>H*0.9
if __name__=='__main__':
    with ProcessPoolExecutor() as ex:
        m=dict(ex.map(run,jobs,chunksize=4)); s=list(ex.map(sw,sorted(swatch)))
    json.dump(dict(img=m,sw={i:dict(c=c,strip=st) for i,c,st in s}),open(f'{ROOT}/build/images.json','w'),indent=0)
    print(len(m),len(s))
