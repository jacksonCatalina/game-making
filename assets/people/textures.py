"""Recolours the Rocketbox clothes and packs one texture file per person.  ROCKETBOX=... python textures.py OUTDIR   (OUTDIR/tx for normal, OUTDIR/hd for the top graphics setting)"""
import os, sys, io, glob, base64, numpy as np
from PIL import Image, ImageDraw, ImageFilter
R = os.environ['ROCKETBOX']+'/Assets/Avatars/'; OUT = sys.argv[1]; ONLY = sys.argv[2:]; rng = np.random.default_rng(3)
def load(p,k,mode='RGB'):
    g = glob.glob(f'{R}{p}/Textures/*_{k}.tga'); return Image.open(g[0]).convert(mode) if g else None
G = lambda n: np.mgrid[0:n,0:n]/n
def soft(m,r=2): return np.asarray(Image.fromarray((np.clip(m,0,1)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(r)),float)[...,None]/255
def tint(a,m,c,ref=None,gam=1.):                       # recolour where the mask is on, keeping every fold and stitch
    l = a.mean(2); w = m>.5; ref = ref or np.percentile(l[w],60); s = np.clip(l/ref,0,1.9)[...,None]**gam; k = soft(m); return a*(1-k)+np.clip(s*np.array(c,float),0,255)*k
def hsv(a): x = a.max(2); n = a.min(2); return (x-n)/(x+1e-3), x
def noise(n,s): return np.asarray(Image.fromarray(rng.integers(0,255,(n//s,n//s),dtype='uint8')).resize((n,n),Image.BICUBIC),float)/255
def jackson(b):
    y,x = G(b.shape[0]); s,v = hsv(b); blue = (b[...,2]>b[...,0]*1.5)&(s>.45); arm = ((x<.29)|(x>.71))&(y>.40)&(y<.835)&(v>40); top = (s<.3)&(v>70)&(x>.28)&(x<.72); n = b.shape[0]; cloth = b.copy(); f = .55+.5*noise(n,64)+.25*noise(n,14)
    cloth[arm&(y>.6)] = (np.full(b.shape,150.)*f[...,None])[arm&(y>.6)]; b = np.where(arm[...,None],cloth,b); b = tint(b,arm|top,(37,39,50),150); return tint(b,blue,(128,108,84),88)
def sam(b):
    y,x = G(b.shape[0]); s,v = hsv(b); mid = (x>.25)&(x<.75); red = (x>.335)&(x<.665)&(b[...,0]>b[...,2]*1.35)&(y>.38)&(y<.93); jk = ~red&(s<.28)&(v>24)&(y<.85)&~((~mid)&(y<.42)); jk |= mid&(b[...,0]>b[...,2]*1.35)&(y<.38); return tint(tint(b,red,(58,100,84)),jk,(178,122,64),86)
def grandpa(b):
    n = b.shape[0]; b = b.copy(); i = lambda f: int(f*n); b[i(.505):i(.535),i(.50):i(.585)] = b[i(.505):i(.535),i(.415):i(.50)][:,::-1][:i(.535)-i(.505),:i(.585)-i(.50)]
    y,x = G(b.shape[0]); s,v = hsv(b); blue = (b[...,2]>b[...,0]*1.7)&(s>.5)&(v>45)&(y>.05); leg = ((x<.31)|(x>.69))&(y<.42)&(v>12); b = tint(b,blue,(186,30,36),92); t = lambda q,k,w: (np.abs((q*k)%1-.5)<w)*1.
    p = np.stack([28+26*t(x,17,.2)+22*t(y,17,.2)+70*t(x,17,.03)+70*t(y,17,.03)]*3,2)*np.array([.8,.95,1.35]); l = np.clip(b.mean(2)/60,.5,1.35)[...,None]; k = soft(leg); return b*(1-k)+np.clip(p*l,0,255)*k
def floral(n):
    r = np.random.default_rng(11); im = Image.new('RGB',(n,n),(196,150,112)); D = ImageDraw.Draw(im); q = n/2048
    for k in range(210):
        x,y,a,rr = *r.uniform(0,n,2),r.uniform(0,360),r.uniform(22,60)*q; D.arc((x-rr,y-rr,x+rr,y+rr),a,a+130,[(60,38,40),(238,208,140),(122,40,42)][k%3],int(8*q)+1)
    for k in range(150):
        x,y,t0 = *r.uniform(0,n,2),r.uniform(0,6)
        for p in range(6): t = t0+p*1.047; X,Y = x+17*q*np.cos(t),y+17*q*np.sin(t); D.ellipse((X-11*q,Y-11*q,X+11*q,Y+11*q),(244,236,224))
        D.ellipse((x-8*q,y-8*q,x+8*q,y+8*q),(186,44,46))
    return np.asarray(im.filter(ImageFilter.GaussianBlur(1)),float)
def grandma(b):
    s,v = hsv(b); m = (b[...,0]>b[...,2]*1.3)&(s>.25)&(v<150)&(G(b.shape[0])[0]<.82); l = np.clip(b.mean(2)/52,.45,1.5)[...,None]; k = soft(m); return b*(1-k)+np.clip(floral(b.shape[0])*l,0,255)*k
def pink(c): return lambda b: tint(b,(b[...,0]>b[...,1]*1.9)&(b[...,2]>b[...,1]*1.7)&(hsv(b)[1]>60),c,78)
def kieran(b): y,x = G(b.shape[0]); return tint(b,(b[...,0]>b[...,1]*2.2)&(x>.42)&(x<.58)&(y>.48)&(y<.66),(214,204,188))
def gray(h): y,x = G(h.shape[0]); l = h.mean(2); m = (y<.44)&(l<88)&~((x>.36)&(x<.64)&(y>.24)); return tint(h,m,(176,176,180),52,.75)
def neckline(h):                                       # her old dress left a black line across the chest
    y,x = G(h.shape[0]); n = h.shape[0]; bl = np.asarray(Image.fromarray(h.astype('uint8')).filter(ImageFilter.MaxFilter(9)).resize((n//16,n//16)).filter(ImageFilter.MaxFilter(3)).resize((n,n),Image.BICUBIC),float); z = (y>.55)&(y<.68)&(h.mean(2)<118)&((np.abs(x-.5)>.12))&(np.abs(x-.5)<.5); k = soft(Image.fromarray((z*255).astype('uint8')).filter(ImageFilter.MaxFilter(9)),2) if 0 else soft(np.asarray(Image.fromarray((z*255).astype('uint8')).filter(ImageFilter.MaxFilter(9)))/255.,2); return h*(1-k)+np.array([205,158,130.])*k
def brown(h): y,x = G(h.shape[0]); s,v = hsv(h); face = (y<.72)&(((x-.5)/.23)**2+((y-.33)/.20)**2<1); m = ~face&(s<.62)&(s>.18)&((y>.62)&(x>.13)|((y<.5)&((x<.22)|(x>.68)|(y<.12)))); return tint(h,m,(150,112,78))
WHO = {'jackson':('Professions/Sports_Male_01','Professions/Construction_Male_04',jackson,None),'sam':('Professions/Business_Male_06','Adults/Male_Adult_07',sam,None),'nikki':('Adults/Female_Adult_08','Adults/Female_Adult_14',None,None),'kieran':('Adults/Female_Adult_15','Adults/Female_Adult_07',kieran,neckline),
  'grandma':('Professions/Business_Female_02',)*2+(grandma,None),'grandpa':('Adults/Male_Adult_05','Adults/Male_Adult_17',grandpa,gray),'randy':('Professions/Delivery_Male_01',)*2+(None,None),'ivy':('Children/Female_Child_01',)*2+(pink((150,112,190)),None),'indy':('Children/Female_Child_01',)*2+(pink((226,132,160)),None)}
def enc(im,n,q): b = io.BytesIO(); im.resize((n,n),Image.LANCZOS).save(b,'WEBP',quality=q,method=4); return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
for w,(h,b,fb,fh) in WHO.items():
    if ONLY and w not in ONLY: continue
    im = {'head':load(h,'head_color'),'body':load(b,'body_color'),'hair':load(h,'opacity_color','RGBA'),'headN':load(h,'head_normal'),'bodyN':load(b,'body_normal')}
    if w=='grandpa': h_ = np.asarray(im['hair'],float); l_ = np.clip(h_[...,:3].mean(2)/45,.35,1.4)[...,None]*np.array([176,176,180.]); im['hair'] = Image.fromarray(np.dstack([np.clip(l_,0,255),h_[...,3]]).astype('uint8'))
    for k,f in (('body',fb),('head',fh)):
        if f: im[k] = Image.fromarray(np.clip(f(np.asarray(im[k],float)),0,255).astype('uint8'))
    for d,c,n,q in (('tx',1024,512,84),('hd',2048,1024,88)):
        os.makedirs(f'{OUT}/{d}',exist_ok=True); s = ','.join(f'{k}:"{enc(v,n if k[-1]=="N" else c//(1 if d=="hd" or k!="hair" else 2),q)}"' for k,v in im.items() if v); open(f'{OUT}/{d}/{w}.js','w').write('export default {'+s+'};\n'); print(w,d,len(s)//1024,'KB')
