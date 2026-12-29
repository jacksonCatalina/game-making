from PIL import Image,ImageOps,ImageEnhance,ImageFilter
import numpy as np
def grade(im):
    a=np.asarray(im.convert('RGB')).astype(np.float32)/255
    s=a[::8,::8].reshape(-1,3); L=s@np.array([.2126,.7152,.0722],np.float32)
    # partial neutral balance measured on the brighter, less saturated pixels (walls / white cabinetry)
    sat=s.max(1)-s.min(1); m=(L>np.percentile(L,55))&(sat<np.percentile(sat,55))&(L<.98)
    if m.sum()>50:
        g=s[m].mean(0); k=(g.mean()/np.maximum(g,.05)); k=1+(np.clip(k,.72,1.35)-1)*.6; k*=np.array([1.012,1,.985]); a=a*k
    a=np.clip(a,0,1); L=(a[::8,::8]@np.array([.2126,.7152,.0722],np.float32)).ravel()
    lo,hi=np.percentile(L,.6),np.percentile(L,99.2); lo=min(lo,.08); hi=max(hi,.72)
    a=np.clip((a-lo)/(hi-lo),0,1); L=np.clip((L-lo)/(hi-lo),0,1); mean=L.mean()
    if mean<.52:
        gam=max(.52,np.log(.54)/np.log(max(mean,.05))); a=a**gam
    # soft shoulder + gentle desaturation
    Y=(a@np.array([.2126,.7152,.0722],np.float32))[...,None]; a=Y+(a-Y)*.86
    a=np.clip(a,0,1); return Image.fromarray((a*255+.5).astype(np.uint8))
