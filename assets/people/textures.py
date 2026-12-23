"""Packs the face and hair pictures for the top graphics setting.  ROCKETBOX=... python textures.py OUTDIR   (writes OUTDIR/hd)"""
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
def gray(h): y,x = G(h.shape[0]); l = h.mean(2); m = (y<.44)&(l<88)&~((x>.36)&(x<.64)&(y>.24)); return tint(h,m,(176,176,180),52,.75)
def at(b,x0,x1,y0,y1): y,x = G(b.shape[0]); return (x>=x0)&(x<x1)&(y>=y0)&(y<y1)
def lit(b,lo=14): return b.max(2)>lo
def nikkihair(h): m = (hsv(h)[1]<112)&lit(h,8)&~at(h,.31,.655,.13,.45)&~at(h,0,.22,.6,1)&~at(h,.19,.33,.85,1); return tint(h,m,(104,70,46),48)
def calm(h):                                           # softer painted-in shadows, and eyes that do not glow
    n = h.shape[0]; bl = np.stack([np.asarray(Image.fromarray(h[...,c].astype('uint8')).filter(ImageFilter.GaussianBlur(n/28)),float) for c in range(3)],2); l = bl.mean(2); skin = soft((h[...,0]>h[...,2]*1.12)&(h.mean(2)>70)&~at(h,0,.38,.6,1),n/160)
    lift = np.clip((np.median(l[skin[...,0]>.5])/(l+1))**.45,.8,1.35)[...,None]; o = h*(1-skin)+np.clip(h*lift,0,255)*skin
    e = soft(at(h,.19,.36,.85,1.0),n/200); return o*(1-e)+(o*.78*np.array([1.,.97,.93]))*e
def eyes(c):                                           # iris colour
    def f(h):
        y,x = G(h.shape[0]); d = np.hypot(x-.263,y-.93); return tint(h,(d<.021)&(d>.0085),c,None,.8)
    return f
def stubble(my,amt,wd=.17):                            # short beard and moustache, brown
    def f(h):
        n = h.shape[0]; y,x = G(n); a = np.abs(x-.5); line = np.where(a<.06,my-.004,my+.012-.85*(a-.06)); jaw = (y>line)&(y<my+.105-1.4*np.maximum(a-.05,0)**1.5)&(a<wd); mus = (a<.055)&(y>my-.036+.25*a)&(y<my-.008); lip = (a/.05)**2+((y-my)/.0125)**2<1
        k = soft((jaw|mus)&~lip,n/110)*amt*(.72+.55*noise(n,3))[...,None]; k = np.clip(k,0,.92); return h*(1-k)+h*np.array([.50,.39,.32])*k
    return f
def chain(*fs):
    def f(h):
        for g in fs: h = g(h)
        return h
    return f
WHO = {'jackson':('Professions/Sports_Male_01',chain(stubble(.415,.75),eyes((92,128,160)))),'sam':('Professions/Business_Male_06',chain(stubble(.395,.62),eyes((92,128,160)))),'nikki':('Adults/Female_Adult_08',chain(nikkihair,eyes((92,62,40)))),'kieran':('Adults/Female_Adult_15',eyes((92,128,160))),'grandma':('Professions/Business_Female_02',eyes((92,128,160))),'grandpa':('Adults/Male_Adult_05',gray),'randy':('Professions/Business_Male_07',None),'ivy':('Children/Female_Child_01',None),'indy':('Children/Female_Child_01',None)}
def enc(im,n,q): b = io.BytesIO(); im.resize((n,n),Image.LANCZOS).save(b,'WEBP',quality=q,method=4); return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
for w,(h,fh) in WHO.items():
    if ONLY and w not in ONLY: continue
    im = {'head':load(h,'head_color'),'hair':load(h,'opacity_color','RGBA'),'headN':load(h,'head_normal')}
    if w=='nikki': h_ = np.asarray(im['hair'],float); im['hair'] = Image.fromarray(np.dstack([np.clip((h_[...,:3].mean(2)/48)[...,None]*np.array([104,70,46.]),0,255),h_[...,3]]).astype('uint8'))
    if w=='kieran': h_ = np.asarray(im['hair'],float); im['hair'] = Image.fromarray(np.dstack([np.clip((h_[...,:3].mean(2)/max(20,np.percentile(h_[...,:3].mean(2)[h_[...,3]>90],60)))[...,None]*np.array([98,68,45.]),0,255),h_[...,3]]).astype('uint8'))
    if w=='grandpa': h_ = np.asarray(im['hair'],float); l_ = np.clip(h_[...,:3].mean(2)/45,.35,1.4)[...,None]*np.array([176,176,180.]); im['hair'] = Image.fromarray(np.dstack([np.clip(l_,0,255),h_[...,3]]).astype('uint8'))
    a = np.asarray(im['head'],float); a = fh(a) if fh else a; im['head'] = Image.fromarray(np.clip(calm(a),0,255).astype('uint8'))
    os.makedirs(f'{OUT}/hd',exist_ok=True); s = ','.join(f'{k}:"{enc(v,1024,88)}"' for k,v in im.items() if v); open(f'{OUT}/hd/{w}.js','w').write('export default {'+s+'};\n'); print(w,len(s)//1024,'KB')
