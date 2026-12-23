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
    y,x = G(b.shape[0]); s,v = hsv(b); blue = (b[...,2]>b[...,0]*1.7)&(s>.5)&(v>45)&(y>.05); leg = ((x<.31)|(x>.69))&(y<.42)&(v>12); b = tint(b,blue,(212,36,42),92); t = lambda q,k,w: (np.abs((q*k)%1-.5)<w)*1.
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
# ---- the outfits from the first set of people, piece by piece (positions are fractions of the clothes picture) ----
def at(b,x0,x1,y0,y1): y,x = G(b.shape[0]); return (x>=x0)&(x<x1)&(y>=y0)&(y<y1)
def two(b,x0,x1,y0,y1): return at(b,x0,x1,y0,y1)|at(b,1-x1,1-x0,y0,y1)          # same patch on the left and the right half
def lit(b,lo=14): return b.max(2)>lo
def rb(b): return b[...,0]/(b[...,2]+1.)
def jackson2(b):                                       # gray bibs, black knees and boots, navy shirt
    b = jackson(b); s,v = hsv(b); t = (rb(b)>1.28)&lit(b,20)&~at(b,0,1,.80,1); b = tint(b,t|two(b,0,.3,0,.41)&lit(b,20),(132,129,123),88)
    y,x = G(b.shape[0]); kn = lambda c: (np.abs(x-c)<.12)&(y>.17)&(y<.33); b = tint(b,(kn(.145)|kn(.855))&lit(b,20),(34,34,37),120); b = tint(b,two(b,0,.3,.345,.41)&lit(b,20),(34,34,37),120)
    return tint(b,two(b,.2,.42,.80,1)&lit(b,20)&((rb(b)>1.72)|two(b,.27,.42,.80,1)),(42,41,42),150)
def coat(b,shirt,jacket,jeans,shoes):
    b0 = b; s,v = hsv(b0); y,x = G(b.shape[0]); mid = (x>.25)&(x<.75); red = (x>.335)&(x<.665)&(rb(b0)>1.35)&(y>.38)&(y<.93); jk = ~red&(s<.28)&(v>24)&(y<.85)&~((~mid)&(y<.42)); jk |= mid&(rb(b0)>1.35)&(y<.38); b = tint(tint(b,red,shirt),jk,jacket,86)
    b = tint(b,two(b,0,.285,.02,.46)&(b0[...,2]>b0[...,0]*.95)&lit(b0)&~jk,jeans,None,.65); return tint(b,(two(b,.2,.335,.84,1)|two(b,.33,.42,.905,1)|two(b,.255,.335,.42,.86)&~two(b,0,.287,0,.836))&~two(b,0,.255,.83,1)&(rb(b0)>1.15)&lit(b0,8)&(v<150),shoes)
def nikki(b):                                          # white sweater, charcoal pants, tan boots
    s,v = hsv(b); y,x = G(b.shape[0]); legs = two(b,0,.29,.55,1)&lit(b,8); boots = two(b,.12,.30,0,.29)&(v<100)&lit(b,4); knit = ((y>.26)&(y<.54)|(x>.29)&(x<.71))&(v>58)&~legs&~two(b,0,.2,0,.27); b = tint(b,knit,(224,220,210),142); b = tint(b,at(b,.40,.60,.38,.56)&(v<=58)&lit(b,4),(206,202,192),30,.4); b = tint(b,legs,(76,78,84)); return tint(b,boots,(160,112,70),46,.7)
def nikkihair(h): m = (hsv(h)[1]<112)&lit(h,8)&~at(h,.31,.655,.13,.45)&~at(h,0,.22,.6,1)&~at(h,.19,.33,.85,1); return tint(h,m,(104,70,46),48)
def kieran2(b):                                        # black top, maroon leggings, tan boots
    s,v = hsv(b); y,x = G(b.shape[0]); skin = at(b,.42,.58,.44,.60)&(v>150)&(s>.18)&(rb(b)<1.95); legs = two(b,0,.31,.545,.877)&lit(b,8); shaft = two(b,0,.31,.877,1)&lit(b,8); boots = two(b,.12,.30,0,.27)&(v<100)&lit(b,4)
    top = ((x>.29)&(x<.71)|(y>.25)&(y<.52))&~skin&~legs&~shaft&~two(b,0,.2,0,.27)&lit(b,6); w = top&(v>110); b = tint(b,w,(38,38,42),170); b = tint(b,top&~w,(42,42,46),52); b = tint(b,legs,(76,22,36)); return tint(tint(b,shaft,(160,112,70),None,.7),boots,(160,112,70),46,.7)
def grandma2(b):                                       # flowery jacket, navy shirt and pants, pink slippers
    s,v = hsv(b); y,x = G(b.shape[0]); wool = (rb(b)>1.3)&(s>.25)&(v<175)&(y<.82)&~two(b,0,.31,.52,1)&~two(b,0,.2,0,.262)&~two(b,.15,.315,0,.27); shirt = at(b,.40,.60,.42,.66)&~wool&(s<.35)|at(b,.36,.65,.78,.9)
    l = np.clip(b.mean(2)/60,.45,1.5)[...,None]; k = soft(wool); o = b*(1-k)+np.clip(floral(b.shape[0])*l,0,255)*k; o = tint(o,shirt&lit(b,10),(44,54,88),120); o = tint(o,two(b,0,.32,.52,1)&lit(b,5),(44,53,82)); return tint(o,two(b,.15,.315,0,.27)&~wool&lit(b,4)&(v<110),(232,164,192),34)
def jeep(b):                                           # the red Jeep on the front of his sweatshirt
    n = b.shape[0]; im = Image.new('RGBA',(n,n)); D = ImageDraw.Draw(im); X = lambda x: (.5+x*.68)*n; Y = lambda y: (.605+y*.68)*n; box = lambda x0,y0,x1,y1,c,r=.004: D.rounded_rectangle((X(x0),Y(y0),X(x1),Y(y1)),r*n,fill=c); red,dk,wh = (190,32,36,255),(34,35,40,255),(240,240,232,255)
    for k in (-1,1): a = sorted((k*.068,k*.040)); box(a[0],.012,a[1],.052,dk); a = sorted((k*.066,k*.056)); box(a[0],-.03,a[1],-.018,dk)
    box(-.050,-.062,.050,-.014,dk); box(-.043,-.055,.043,-.018,(150,176,196,255)); box(-.054,-.018,.054,.024,red); box(-.066,-.004,.066,.010,red); box(-.030,-.008,.030,.020,dk,.003)
    for i in range(7): x = -.024+i*.008; box(x-.0018,-.005,x+.0018,.017,(210,60,60,255),.001)
    for k in (-1,1): D.ellipse((X(k*.042-.0095),Y(.004-.0095),X(k*.042+.0095),Y(.004+.0095)),fill=wh)
    box(-.060,.024,.060,.034,dk); a = np.asarray(im.filter(ImageFilter.GaussianBlur(n/2048)),float); k = a[...,3:]/255*.94; l = np.clip(b.mean(2)/200,.6,1.1)[...,None]; return b*(1-k)+a[...,:3]*l*k
def grandpa2(b):                                       # white sweatshirt with red sleeves and a Jeep, blue plaid pants, black boots
    b0 = b; s,v = hsv(b0); y,x = G(b.shape[0]); o = grandpa(b); body = (x>.32)&(x<.68)&(y<.785)&~at(b,.455,.545,.36,.44); n = b.shape[0]; w = body&lit(b0,8); g = np.clip(.93+.10*(noise(n,90)-.5)+.05*(noise(n,5)-.5),0,1.05)
    dark = w&((b0[...,2]>b0[...,0]*1.5)|(v<75)|(np.abs(x-.5)<.012)&(y>.4)); k = soft(dark,3); fold = np.clip(.86+(b0.mean(2)-np.asarray(Image.fromarray(b0.mean(2).astype('uint8')).filter(ImageFilter.GaussianBlur(n/60)),float))/70,.72,1.06); o = o*(1-k)+(np.array([230,228,222.])*(g*fold)[...,None])*k
    o = tint(o,at(b,.3,.7,.79,1)&lit(b0,8)&~two(b,.2,.40,.7,1)|at(b,.455,.545,.36,.44)&lit(b0,8),(128,128,130)); o = tint(o,two(b,0,.31,.44,.77)&(v<60)&lit(b0,8),(214,212,206),34); o = tint(o,(two(b,.2,.322,.68,1)|two(b,.32,.40,.79,1))&lit(b0,8)&(s<.32)&~two(b,0,.29,0,.835),(44,44,47),170); return jeep(o)
def cap(h):                                            # blaze orange hat, gray beard
    y,x = G(h.shape[0]); s,v = hsv(h); edge = .175+.62*np.abs(x-.5)**1.0; hat = (y<.385)&(s<.36)&(v<130)&lit(h,8)&((y<edge)|(np.abs(x-.5)>.26)&(y<.36)); fx,fy = (x-.5)/.215,(y-.40)/.175; bl = lambda a,r: np.stack([np.asarray(Image.fromarray(np.clip(a[...,c],0,255).astype('uint8')).filter(ImageFilter.GaussianBlur(r)),float) for c in range(3)],2)
    n = h.shape[0]; h = tint(h,hat,(226,104,30),50); L = h.mean(2); face = soft((np.abs(x-.5)<.20)&(y>.19)&(y<.60)&~hat,n/90)
    skin = soft((L>78)&(np.abs(x-.5)<.20)&(y>.19)&(y<.56)&~hat,n/200)*face; even = np.clip(h/(bl(h,n/40)+8)*np.array([200,140,110.]),0,255); h = h*(1-.8*skin)+even*.8*skin       # wash his face
    beard = soft((fx**2+fy**2<1.25)&(y>.345)&~((np.abs(x-.5)<.062)&(y<.368))&~((np.abs(x-.5)<.055)&(y>.388)&(y<.425)),n/160)*np.clip((118-L)/60,0,1)[...,None]; side = soft((np.abs(x-.5)>.27)&(y>.36)&(y<.50)&(L<90)&lit(h,8)&~hat,n/300)
    k = np.clip(beard+side,0,1)*.9; return h*(1-k)+np.clip(84+L*1.15,0,215)[...,None]*np.array([1.,.985,.96])*k
def kid(top,pants,shoes):
    def f(b):
        s,v = hsv(b); y,x = G(b.shape[0]); sl = two(b,0,.337,.26,.53)&lit(b); trim = at(b,.325,.675,0,.8)&(s<.16)&lit(b); shirt = (b[...,0]>b[...,1]*1.9)&(b[...,2]>b[...,1]*1.7)&(v>60); sh = (rb(b)<1.22)&lit(b,14)&two(b,.12,.325,0,.29); shirt &= ~sh; b0 = b
        b = tint(b,shirt,top,92); b = tint(b,(sl|trim)&~sh,np.clip(np.array(top)*1.12,0,255),165); b = tint(b,sh,shoes,150,.6); return tint(b,two(b,0,.337,.6,1)&lit(b0)&(b0[...,2]>b0[...,0]*.9),pants)
    return f
WHO = {'jackson':('Professions/Sports_Male_01','Professions/Construction_Male_04',jackson2,None),'sam':('Professions/Business_Male_06','Adults/Male_Adult_07',lambda b: coat(b,(58,100,84),(192,136,74),(140,162,182),(66,58,50)),None),'nikki':('Adults/Female_Adult_08','Adults/Female_Adult_14',nikki,nikkihair),'kieran':('Adults/Female_Adult_15','Adults/Female_Adult_07',kieran2,neckline),
  'grandma':('Professions/Business_Female_02',)*2+(grandma2,None),'grandpa':('Adults/Male_Adult_05','Adults/Male_Adult_17',grandpa2,gray),'randy':('Professions/Delivery_Male_01','Adults/Male_Adult_07',lambda b: coat(b,(138,36,34),(42,43,47),(140,162,182),(40,39,40)),cap),'ivy':('Children/Female_Child_01',)*2+(kid((150,124,194),(84,86,96),(150,124,194)),None),'indy':('Children/Female_Child_01',)*2+(kid((222,138,164),(150,152,160),(226,132,160)),None)}
def enc(im,n,q): b = io.BytesIO(); im.resize((n,n),Image.LANCZOS).save(b,'WEBP',quality=q,method=4); return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
for w,(h,b,fb,fh) in WHO.items():
    if ONLY and w not in ONLY: continue
    im = {'head':load(h,'head_color'),'body':load(b,'body_color'),'hair':load(h,'opacity_color','RGBA'),'headN':load(h,'head_normal'),'bodyN':load(b,'body_normal')}
    if w=='nikki': h_ = np.asarray(im['hair'],float); im['hair'] = Image.fromarray(np.dstack([np.clip((h_[...,:3].mean(2)/48)[...,None]*np.array([104,70,46.]),0,255),h_[...,3]]).astype('uint8'))
    if w=='grandpa': h_ = np.asarray(im['hair'],float); l_ = np.clip(h_[...,:3].mean(2)/45,.35,1.4)[...,None]*np.array([176,176,180.]); im['hair'] = Image.fromarray(np.dstack([np.clip(l_,0,255),h_[...,3]]).astype('uint8'))
    for k,f in (('body',fb),('head',fh)):
        if f: im[k] = Image.fromarray(np.clip(f(np.asarray(im[k],float)),0,255).astype('uint8'))
    for d,c,n,q in (('tx',1024,512,84),('hd',2048,1024,88)):
        os.makedirs(f'{OUT}/{d}',exist_ok=True); s = ','.join(f'{k}:"{enc(v,n if k[-1]=="N" else c//(1 if d=="hd" or k!="hair" else 2),q)}"' for k,v in im.items() if v); open(f'{OUT}/{d}/{w}.js','w').write('export default {'+s+'};\n'); print(w,d,len(s)//1024,'KB')
