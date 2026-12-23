"""Sculpts Bean (beagle) from blended shapes and writes bean.glb.
Sculpted from photos: stocky, mostly white, black saddle, tan shoulder and head.
Units: 1 = 10 cm. Y is up, he faces +Z. Run: python make_bean.py
Needs: numpy scikit-image trimesh fast-simplification
"""
import os
import numpy as np, trimesh, fast_simplification
from skimage.measure import marching_cubes

V = lambda *a: np.array(a, np.float32)

# ---------- shapes (signed distance functions) ----------
def ell(p, c, r):
    q = p - V(*c); r = V(*r)
    a = np.linalg.norm(q / r, axis=-1); b = np.linalg.norm(q / (r * r), axis=-1)
    return a * (a - 1) / np.maximum(b, 1e-6)

def cone(p, a, b, ra, rb):
    a, b = V(*a), V(*b); d = b - a
    t = np.clip(((p - a) @ d) / (d @ d), 0, 1)
    return np.linalg.norm(p - a - t[..., None] * d, axis=-1) - (ra + (rb - ra) * t)

def add(a, b, k):
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.minimum(a, b) - h * h * k * .25

def cut(a, b, k):
    return -add(-a, b, k)

def curve(pts, n):
    """Catmull-Rom through rows of numbers."""
    P = np.array(pts, float); P = np.vstack([2*P[0]-P[1], P, 2*P[-1]-P[-2]])
    out = []
    for u in np.linspace(0, len(pts) - 1 - 1e-6, n):
        i = int(u); t = u - i; a, b, c, d = P[i:i+4]
        out.append(.5*(2*b + (c-a)*t + (2*a-5*b+4*c-d)*t*t + (3*b-a-3*c+d)*t**3))
    return np.array(out)

EYE = V(.295, 4.60, 2.735); EYE_R = .125
DROP = V(0,.45,0)          # body, head and tail are laid out .45 higher, then lowered onto short legs
TAIL = curve([(0,3.15,-1.85,.24),(0,3.32,-2.3,.19),(0,3.68,-2.66,.155),(0,4.12,-2.8,.12),(0,4.42,-2.76,.075)], 20)
# ear rows: x, y, z, half width (front to back), half thickness
EAR = curve([(.50,4.86,2.08,.20,.10),(.70,4.64,2.10,.33,.09),(.80,4.27,2.15,.43,.08),
             (.83,3.88,2.21,.45,.075),(.81,3.56,2.26,.33,.065)], 16)

def dog(w):
    w = w.copy(); w[..., 0] = np.abs(w[..., 0])      # left/right symmetric
    p = w + DROP
    # round barrel of a body with a low belly
    d = ell(p, (0,2.70,.80), (.93,1.0,1.08))
    d = add(d, ell(p, (0,2.60,-.25), (1.09,1.0,1.32)), .4)
    d = add(d, ell(p, (0,2.82,-1.2), (.86,.86,.86)), .4)
    d = add(d, cone(p, (0,3.0,1.15), (0,4.15,1.95), .80, .56), .45)
    # front legs
    f = cone(w, (.52,2.1,1.08), (.54,1.4,.95), .46, .29)
    f = add(f, cone(w, (.54,1.4,.95), (.52,.68,1.07), .28, .20), .15)
    f = add(f, cone(w, (.52,.68,1.07), (.52,.28,1.12), .20, .205), .1)
    # back legs
    b = ell(w, (.47,2.05,-1.18), (.46,.82,.72))
    b = add(b, cone(w, (.55,1.6,-1.0), (.53,.8,-1.66), .40, .185), .3)
    b = add(b, cone(w, (.53,.8,-1.66), (.53,.3,-1.52), .185, .19), .12)
    for z in (1.27, -1.38):                          # paws and toes
        q = ell(w, (.53,.2,z), (.265,.205,.33))
        for x, dz in ((.34,.18),(.465,.28),(.595,.28),(.72,.18)):
            q = add(q, ell(w, (x,.14,z+dz), (.083,.13,.15)), .035)
        if z > 0: f = add(f, q, .14)
        else: b = add(b, q, .14)
    d = add(add(d, f, .3), b, .3)
    for i in range(len(TAIL)-1):
        d = add(d, cone(p, TAIL[i][:3], TAIL[i+1][:3], TAIL[i][3], TAIL[i+1][3]), .12)
    # head
    h = ell(p, (0,4.60,2.15), (.66,.57,.72))
    h = add(h, ell(p, (.36,4.33,2.32), (.32,.34,.44)), .25)
    h = add(h, cone(p, (0,4.36,2.6), (0,4.27,3.20), .38, .275), .25)
    h = add(h, ell(p, (.14,4.12,3.03), (.18,.20,.38)), .12)     # lips
    h = add(h, cone(p, (0,3.98,2.5), (0,3.97,3.06), .22, .16), .1)  # jaw
    h = add(h, ell(p, (.27,4.765,2.63), (.18,.10,.17)), .18)     # brow
    h = cut(h, ell(p, (0,4.05,3.42), (.012,.16,.2)), .05)        # lip split
    e = np.linalg.norm(p - EYE, axis=-1)
    h = add(h, e - (EYE_R+.028), .07)                            # eyelids
    o = ell(p, tuple(EYE + V(.035,-.028,.13)), (.120,.070,.15))  # sleepy eye opening
    h = cut(h, o, .02)
    d = add(d, h, .25)
    ear = None
    for x, y, z, wd, t in EAR:
        k = ell(p, (x,y,z), (t,.18,wd))
        ear = k if ear is None else add(ear, k, .06)
    return add(d, ear, .06)

# ---------- colours ----------
def srgb(h):
    c = np.array([int(h[i:i+2],16) for i in (0,2,4)])/255
    return np.where(c <= .04045, c/12.92, ((c+.055)/1.055)**2.4)
TAN, RUST, DARK, WHITE, GREY = map(srgb, ('a2673a','83472a','1b1716','f1ebe3','6f6865'))

rng = np.random.default_rng(7)
WAVES = [(rng.normal(size=3)*f, rng.uniform(0,6.28), 1/f**.6) for f in (1.5,2.5,4,6,9,14,20) for _ in range(4)]
def noise(p):
    return sum(a*np.sin(p@k+o) for k,o,a in WAVES)/3
def sm(a, b, x):
    t = np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)

def paint(w, n):
    """Bean's markings. +x is his left side."""
    p = w + DROP; N = noise(p); j = N*.10
    X, y, z = p.T; x = np.abs(X)
    c = np.tile(WHITE, (len(p),1))
    mix = lambda col, m: c.__setitem__(slice(None), c + (col-c)*np.clip(m,0,1)[:,None])
    blob = lambda cx, cz, rx, rz: 1-sm(.88,1.12, np.hypot((X-cx)/rx,(z-cz)/rz) + j*1.3)
    earD = np.min([np.hypot(y-e[1], z-e[2])/max(e[3],.2) for e in EAR],0)
    ear = (x > .62) & (z > 1.5) & (z < 2.8) & (y > 3.3) & (earD < 1.12) & ((x > .72) | (y < 4.0)) & (w[:,1] > 2.7)
    head = sm(4.12,4.26, y + (z-2.0)*.5 + j) * (z>1.1) * ~ear
    body = (~ear) * (1-head) * (z < 1.75)
    # saddle: shoulder to ribs on both sides, running further back on his left
    front = 1.02 + .34*(3.3-y)
    back = -.52 - np.where(X>0, .75, .12)*sm(3.45,2.5,y)
    low = np.where(z>.55, 2.22, 2.36 + .22*np.sin(z*4.5+1))
    s = np.minimum(np.minimum(front-z, z-back), (y-low)*.9) + j
    sad = body*sm(-.035,.035,s)
    mix(DARK, sad)
    tan = sm(.0,.4, z-.62 - (y-2.55)*.75 + j*1.4)
    mix(RUST, sad*np.maximum(tan, .75*sm(.16,.02,s)*(y<2.7)))
    mix(TAN, sad*sm(.25,.7, z-.62-(y-2.55)*.75+j))
    # white breaks along the spine, then the rump patch and the small spot
    top = body*(y>3.0)
    mix(WHITE, top*np.maximum(blob(-.02,.28,.13,.26), 1-sm(.03,.07,np.abs(X-.03*np.sin(z*6))+j*.3))*(z<.62))
    rump = top*sm(-.1,.25,n[:,1])*blob(.16,-1.42,.50,.66)
    mix(DARK, rump); mix(TAN, rump*sm(.40,.60,X+j*2)*(z<-1.1))
    mix(DARK, top*blob(-.16,-.55,.23,.21))
    mix(DARK, (~ear)*(1-head)*(z<1.75)*(z>1.05)*(y>3.5)*blob(-.24,1.42,.15,.15))      # nape
    t = (z < -1.98) & (x < .3) & (y > 2.98)
    mix(DARK, t*(1-sm(3.38,3.55,y+j))*(n[:,1]>-.2)); mix(TAN, t*sm(3.3,3.42,y+j)*(1-sm(3.52,3.66,y+j)))
    mix(GREY, body*(z<-.5)*(y<3.3)*.22*sm(1.15,1.5,noise(p*3.1+9)))                    # faint ticking
    # head
    mix(TAN, head); mix(RUST, head*.75*sm(4.62,4.95,y+j)); mix(RUST, head*.5*sm(.42,.6,x))
    H = (~ear)*(z>1.7)*(y>3.6)
    blaze = .012 + .055*sm(4.72,4.93,y)*(1-sm(5.0,5.12,y)) + .30*sm(4.64,4.34,y)
    mix(WHITE, H*sm(-.025,.025, blaze - x + j*.12)*sm(2.2,2.4,z)*(1-sm(5.03,5.12,y)))
    mix(WHITE, H*sm(2.90,3.02, z + (4.42-y)*.75 + j*.5 - x*.38))                          # muzzle
    mix(WHITE, H*(1-sm(4.08,4.2,y+j*.5)))                                               # cheeks and throat
    e = np.linalg.norm(np.c_[x,y,z]-EYE,axis=1)
    ei = np.linalg.norm(np.c_[x,y,z]-EYE-V(-.05,-.05,.03),axis=1)
    mix(DARK, H*.62*sm(.27,.15,ei)); mix(DARK, H*sm(.17,.145,e))                        # dark eye rims
    mix(GREY, H*.85*sm(.30,.10,np.linalg.norm(np.c_[x*1.1,y-4.50,(z-3.24)*.8],axis=1)))   # nose smudge
    # ears: red-brown, darker at the back edge and fold
    c[ear] = TAN*.35+RUST*.65
    mix(DARK, ear*.45*sm(.12,.42,2.12-z+j*.5)); mix(DARK, ear*.35*sm(4.55,4.8,y))
    g = noise(p*[6,2.5,6]+3)                                                          # short coat variation
    c *= (1+.10*np.clip(g,-1.5,1.5)*np.where(c.mean(1)>.6,.3,1))[:,None]
    return np.clip(c,0,1)

# ---------- build ----------
def mesh_from(f, lo, hi, s):
    ax = [np.arange(l,h,s,dtype=np.float32) for l,h in zip(lo,hi)]
    vol = np.stack([f(np.stack(np.meshgrid([x],ax[1],ax[2],indexing='ij'),-1))[0] for x in ax[0]])
    v,F,_,_ = marching_cubes(vol,0,spacing=(s,)*3)
    return v+np.array(lo), F[:,::-1]

def normals(f, v, e=.012):
    v = v.astype(np.float32); g = np.stack([f(v+d)-f(v-d) for d in np.eye(3,dtype=np.float32)*e],1)
    return g/np.linalg.norm(g,axis=1,keepdims=True)

def material(name, rough, col=(255,255,255,255)):
    return trimesh.visual.material.PBRMaterial(name=name, baseColorFactor=col, roughnessFactor=rough, metallicFactor=0)

def outward(m):
    if m.volume < 0: m.invert()
    return m

def main():
    v,F = mesh_from(dog,(-1.3,-.08,-3.1),(1.3,5.0,3.7),.026)
    v,F = fast_simplification.simplify(v.astype(np.float32),F.astype(np.int32),target_count=90000)
    n = normals(dog,v)
    fn = np.cross(v[F[:,1]]-v[F[:,0]], v[F[:,2]]-v[F[:,0]])
    if (fn*n[F[:,0]]).sum() < 0: F = F[:,::-1]
    col = np.c_[paint(v,n), np.ones(len(v))]
    coat = trimesh.Trimesh(v,F,vertex_normals=n,process=False)
    coat.visual = trimesh.visual.TextureVisuals(material=material('coat',.82))
    coat.vertex_attributes['COLOR_0'] = col.astype(np.float32)
    sc = trimesh.Scene(); put = lambda m,nm: sc.add_geometry(m,geom_name=nm,node_name=nm)
    put(coat,'coat')
    def solid(m, nm, mat):
        m = outward(m); m.vertex_normals; m.visual = trimesh.visual.TextureVisuals(material=mat); put(m,nm)
    for s,k in ((1,'L'),(-1,'R')):
        c = (EYE-DROP)*[s,1,1]
        m = trimesh.creation.icosphere(4,EYE_R); m.apply_translation(c); solid(m,'eye'+k,material('iris',.08,(44,19,8,255)))
        look = V(s*.16,-.03,1); look /= np.linalg.norm(look)
        m = trimesh.creation.icosphere(3,.066); m.apply_scale((1,1,.35))
        m.apply_transform(trimesh.geometry.align_vectors([0,0,1],look)); m.apply_translation(c+look*(EYE_R-.013))
        solid(m,'pupil'+k,material('pupil',.05,(6,4,4,255)))
    # nose leather with nostrils
    def nose(p):
        p = p.copy(); p[...,0]=np.abs(p[...,0])
        d = add(ell(p,(0,4.375,3.42),(.195,.135,.15)), ell(p,(.105,4.35,3.42),(.115,.105,.125)),.06)
        d = add(d, ell(p,(0,4.27,3.45),(.06,.08,.07)),.06)
        d = cut(d, ell(p,(.10,4.35,3.565),(.04,.033,.07)),.03)
        return cut(d, ell(p,(0,4.27,3.575),(.008,.10,.06)),.02)
    nv,nF = mesh_from(nose,(-.32,4.08,3.1),(.32,4.65,3.75),.012); nn = normals(nose,nv,.006)
    solid(trimesh.Trimesh(nv-DROP,nF,vertex_normals=nn),'nose',material('nose',.55,(13,11,12,255)))
    # brown collar: hugs the neck by following the body surface
    A,B = V(0,3.0,1.15)-DROP, V(0,4.15,1.95)-DROP; ax=(B-A)/np.linalg.norm(B-A); C=A+(B-A)*.62
    X=V(1,0,0); Y=np.cross(ax,X); M=96; ring=[]
    for u in np.linspace(0,2*np.pi,M,endpoint=False):
        q=X*np.cos(u)+Y*np.sin(u); r=np.arange(.4,1.5,.004,dtype=np.float32)
        def hit(o): 
            dd=dog((C+o*ax+r[:,None]*q).astype(np.float32)); i=np.argmax(dd>0); return r[i]
        ro=max(hit(-.1),hit(.1),hit(0))
        ring.append((q,ro))
    R=np.array([r for _,r in ring]); R=sum(np.roll(R,i) for i in range(-3,4))/7
    prof=[(-.105,-.05),(-.105,.03),(-.09,.045),(.09,.045),(.105,.03),(.105,-.05)]
    cv=np.array([C+o*ax+(R[i]+t)*ring[i][0] for i in range(M) for o,t in prof]); K=len(prof)
    cf=[]
    for i in range(M):
        for a in range(K):
            p0,p1=i*K+a,i*K+(a+1)%K; q0,q1=((i+1)%M)*K+a,((i+1)%M)*K+(a+1)%K
            cf+=[(p0,q0,p1),(p1,q0,q1)]
    solid(trimesh.Trimesh(cv,cf),'collar',material('leather',.65,(46,28,18,255)))
    i=max(range(M),key=lambda i:ring[i][0][2]); q=ring[i][0]
    P=C+q*(R[i]+.06)
    m=trimesh.creation.torus(.085,.016,48,12); m.apply_transform(trimesh.geometry.align_vectors([0,0,1],[0,.25,1])); m.apply_translation(P+V(0,-.10,.03))
    steel=trimesh.visual.material.PBRMaterial(name='steel',baseColorFactor=(150,150,155,255),roughnessFactor=.3,metallicFactor=.9)
    solid(m,'collar_ring',steel)
    # red tag
    tag=trimesh.creation.cylinder(1,.025,sections=40); tag.apply_scale((.085,.15,1)); tag.apply_translation(P+V(0,-.32,.05)); solid(tag,'tag',material('tag',.35,(190,28,38,255)))
    out=os.path.join(os.path.dirname(os.path.abspath(__file__)),'bean.glb')
    data=sc.export(file_type='glb',include_normals=True)
    # trimesh writes custom attributes with a leading underscore; same-length rename
    data=data.replace(b'"_COLOR_0"',b'"COLOR_0" '); assert b'"COLOR_0"' in data
    open(out,'wb').write(data); print(len(v),len(F),os.path.getsize(out))
if __name__=='__main__': main()
