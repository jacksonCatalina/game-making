import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from human import *
from scipy import ndimage as ndi
T = AR+'textures/'
sm = lambda a,b,x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
hexc = lambda h: np.array([int(h[i:i+2],16) for i in (0,2,4)])/255.
def both(d): return {k2:w for k,w in d.items() for k2 in ((k.replace('*','l'),k.replace('*','r')) if '*' in k else (k,))}
def macro(muscle, ideal):                              # muscle 0.5 average .. 1 max
    a, b = 'male-young-averagemuscle-averageweight', 'male-young-maxmuscle-averageweight'; t = (muscle-.5)*2
    return {'macrodetails/caucasian-male-young':1,'macrodetails/universal-'+a:1-t,'macrodetails/universal-'+b:t,'macrodetails/proportions/'+a+'-idealproportions':(1-t)*ideal,'macrodetails/proportions/'+b+'-idealproportions':t*ideal}
X = 'expression/units/caucasian/'
GUY = {
 1: dict(shape={**macro(.9,.8), **both({'head/head-oval':.2,'head/head-square':.22,'head/head-scale-horiz-decr':.05,'chin/chin-width-incr':.15,'chin/chin-prominent-incr':.1,
        'nose/nose-scale-vert-decr':.22,'nose/nose-scale-depth-decr':.12,'nose/nose-point-width-incr':.3,'nose/nose-point-up':.12,'mouth/mouth-scale-horiz-decr':.05,'mouth/mouth-upperlip-volume-decr':.15,
        'eyebrows/eyebrows-trans-down':.35,'eyebrows/eyebrows-trans-forward':.15,'eyes/*-eye-bag-decr':.4,'cheek/*-cheek-bones-incr':.2,'cheek/*-cheek-volume-incr':.15,'ears/*-ear-wing-incr':.35,'neck/neck-scale-horiz-incr':.25,
        X+'mouth-corner-puller':.6,X+'eye-left-slit':.2,X+'eye-right-slit':.2,'torso/torso-vshape-incr':.4,'torso/torso-muscle-pectoral-incr':.7,'arms/*-upperarm-muscle-incr':.7,'arms/*-upperarm-shoulder-muscle-incr':.5})},
        pose=dict(pelvis=-14,back=2,chest=6,neck=6,look=0,nod=2,splay=9,tuck=.03,shrug=-3,wrist=np.array([1.55,6.75,1.75]),pole=np.array([1.,-.5,-.9]),hand=np.array([-.25,-.28,1.]),palm=np.array([-.1,1.,.3])), shoes='shoes03', shoec=(.5,.5,.5,1), buck=0, hair=None, brow='eyebrow009', browc='54402f', eyes='eyes_grey.png', beard=('3a2d22',.74)),
 2: dict(shape={**macro(.62,.6), **both({'head/head-rectangular':.5,'head/head-scale-vert-incr':.22,'chin/chin-width-incr':.25,'chin/chin-cleft-incr':.3,'chin/chin-bones-incr':.3,'nose/nose-scale-vert-incr':.15,
        'nose/nose-width2-incr':.1,'mouth/mouth-lowerlip-volume-incr':.3,'mouth/mouth-scale-horiz-incr':.15,'eyes/*-eye-height2-decr':.15,'cheek/*-cheek-bones-incr':.2,
        X+'mouth-corner-puller':.9,X+'mouth-open':.17,X+'mouth-elevation':.22,X+'mouth-part-later':.25,X+'eye-left-slit':.1,X+'eye-right-slit':.1})},
        pose=dict(pelvis=-14,back=2,chest=6,neck=6,look=0,nod=2,splay=9,tuck=.03,shrug=-3,wrist=np.array([1.55,6.75,1.75]),pole=np.array([1.,-.5,-.9]),hand=np.array([-.25,-.28,1.]),palm=np.array([-.1,1.,.3])), shoes='shoes02', shoec=(.8,.8,.85,1), buck=1, hair='short04', hairc='33241a', brow='eyebrow009', browc='241a13', eyes='eyes_grey.png', beard=('2e231c',.50)),
}
def has(k): return os.path.exists(MP+'targets/'+k+'.target.gz')

def position_map(v, N, lo, sel): return position_map_of(v,BF[sel],BUV,BFUV[sel],N)
def position_map_of(v, f, uv, fu, N):                  # 3-D position of every texel of these faces
    P = np.full((N,N,3), np.nan)
    for t in ((0,1,2),(0,2,3)):
        A = v[f[:,t]]; U = uv[fu[:,t]]*[1,-1]*N+[0,N]
        for a,u in zip(A,U):
            x0,y0 = np.floor(u.min(0)).astype(int)-1; x1,y1 = np.ceil(u.max(0)).astype(int)+2; x0,y0 = max(x0,0),max(y0,0)
            d = (u[1]-u[0]); e = (u[2]-u[0]); q = d[0]*e[1]-d[1]*e[0]
            if abs(q)<1e-9: continue
            yy,xx = np.mgrid[y0:min(y1,N),x0:min(x1,N)]; px, py = xx+.5-u[0,0], yy+.5-u[0,1]
            b = (px*e[1]-py*e[0])/q; c = (d[0]*py-d[1]*px)/q; k = (b>-.06)&(c>-.06)&(b+c<1.06)
            P[yy[k],xx[k]] = (a[0]+b[...,None]*(a[1]-a[0])+c[...,None]*(a[2]-a[0]))[k]
    return P
def face_marks(v):
    eye = v[np.unique(BF[BG=='helper-l-eye'])].mean(0); lip = v[np.unique(BF[np.isin(BG,['helper-upper-teeth','helper-lower-teeth'])])]
    my = v[np.unique(BF[BG=='helper-upper-teeth'])][:,1].min(); return eye[1], my+.03
def beard_mask(q):                                     # q: face units, mouth at y=0, eyes at y=1
    x, y, z = np.abs(q[...,0]), q[...,1], q[...,2]
    line = -.02+.12*sm(.40,.70,x)+1.05*sm(.80,1.10,x)
    m = sm(.10,-.10,y-line)*sm(-1.35,-1.0,y+.35*sm(.9,-.4,z)*0+.0)*sm(-1.2,-.7,y-.55*(z-.1)*(z<.1))
    must = sm(.60,.46,x)*sm(.42,.33,y+.30*x)*(z>.5)
    m = np.maximum(m,must*sm(-.4,-.2,y))
    m = m*sm(-.10,.06,y+.80-.66*sm(1.25,.15,z)); ear = sm(1.04,1.10,x)*(y>-.15)*(z<.45); m = m*(1-ear)*sm(-.02,.16,z)
    lips = sm(1.10,.90,np.hypot(x/.40,(y+.04-.10*x)/.17))*(z>.5)
    soul = 1-.45*sm(1.2,.6,np.hypot((x-.17)/.09,(y+.27)/.09))
    return m*(1-lips)*soul*sm(-.55,-.2,z+.35*(y>-.1))
def skin_texture(n, v, N=2048):
    g = GUY[n]; im = np.asarray(Image.open(T+g.get('skinfile','skin_young_caucasian_male.jpg')).convert('RGB').resize((N,N)),float)/255
    ey, my = face_marks(v); u = ey-my; sel = (BG=='body')&(v[BF].mean(1)[:,1]>my-1.6*u)&(np.abs(v[BF].mean(1)[:,0])<1.2)
    P = position_map(v,N,0,sel); ok = ~np.isnan(P[...,0]); q = (np.nan_to_num(P)-[0,my,0])/u; r = np.random.default_rng(n)
    q[...,2] -= .3/u
    b = np.where(ok,beard_mask(q),0)
    if n==1:
        ax, y = np.abs(q[...,0]), q[...,1]; must = sm(.66,.50,ax)*sm(.42,.32,y+.32*ax)*sm(-.02,.06,y+.16*ax)*(q[...,2]>.5); low = sm(-.18,-.50,y+.30*sm(.5,1.0,ax)); chin = sm(.55,.25,ax)*sm(-.22,-.38,y); burn = sm(.80,.98,ax)
        b = b*np.clip(.66+.40*np.maximum.reduce([low,chin,burn*.75]),0,1.05)
        b = b*(1-sm(.0,.35,y)*(1-sm(.90,1.06,ax))*(1-must))*(1-.15*sm(.2,.9,y)*(1-must)); b = np.maximum(np.minimum(b,1),ok*must*.80)
        # calm the red eyelids
        d = np.hypot(ax-.44,(y-1.0)*1.15); k = ok*sm(.42,.24,d)*(q[...,2]>.2); tone = im[ok&(d>.40)&(d<.55)&(q[...,2]>.4)].mean(0); L = (im@[.3,.59,.11])[...,None]; im = im*(1-.72*k[...,None])+(tone*np.clip(L/(tone@[.3,.59,.11]),0,1.15)**.8)*.72*k[...,None]
    # hairs: streaky noise running along the texture
    h = ndi.gaussian_filter(r.standard_normal((N,N)),(.7,1.3)); h /= h.std(); h2 = ndi.gaussian_filter(r.standard_normal((N,N)),9); h2 /= h2.std()
    col, amt = hexc(g['beard'][0]), g['beard'][1]
    if n==2: b = b*(.62+.55*np.maximum(sm(.75,.5,np.abs(q[...,0]))*sm(.02,.12,q[...,1]), sm(.22,.10,np.hypot(np.abs(q[...,0]),(q[...,1]+.30)*1.2))))
    if n==1:                                           # short faded sides under the beanie, painted on
        ax, y, z = np.abs(q[...,0]), q[...,1], q[...,2]; side = sm(.34,.22,z)*sm(.66,.80,ax)*sm(.62,.85,y); back = sm(-.02,-.22,z)*sm(.12,.50,y); ears = (ax>1.06)&(z>-.12)&(z<.36)&(y<1.42); b = np.maximum(b,1.25*ok*np.maximum(side,back)*~ears)
    a = np.clip(b*amt*(.76+(.14 if n==1 else .20)*h+.06*h2),0,.95)[...,None]; im = im*(1-a)+col*(1+(.12 if n==1 else .22)*h[...,None])*a
    # a little colour in cheeks, nose and ears; tidy, warm skin
    x, y = np.abs(q[...,0]), q[...,1]; lipm = ok*sm(1.1,.7,np.hypot(x/.42,(y+.04)/.20))*(q[...,2]>.5)*(1-b); w = .7 if n==1 else .45; im = im*(1-w*lipm[...,None])+np.array([.66,.42,.35])*w*lipm[...,None]
    blush = ok*(.20*sm(.42,.0,np.hypot(x-.62,(y-.42)*1.1))+.14*sm(.25,.0,np.hypot(x,y-.48)))*(q[...,2]>.2)*(1-b)
    im = im*(1-blush[...,None])+np.array([.80,.40,.33])*blush[...,None]
    return Image.fromarray((np.clip(im*np.array([.97,.90,.86]),0,1)*255).astype('u1')), (my,u)
def eye_picture(file):                                  # deeper iris with a dark rim, cleaner whites
    im = np.asarray(Image.open(T+file).convert('RGB'),float)/255; N = len(im); yy,xx = np.mgrid[0:N,0:N]/N; d = np.minimum(np.hypot(xx-.293,yy-.702),np.hypot(xx-.706,yy-.297)); iris = sm(.120,.110,d)[...,None]; rim = (sm(.085,.112,d)*sm(.128,.114,d))[...,None]
    g = im.mean(2,keepdims=True); o = (im*.35+g*.65*np.array([1.0,.985,.96]))*(1-iris)+im*np.array([.50,.60,.70])*iris; return Image.fromarray((np.clip(o*(1-.55*rim),0,1)*255).astype('u1'))
def tint(file, col, gain=1.):                          # recolour a hair picture, keeping its strands
    im = np.asarray(Image.open(T+file).convert('RGBA'),float)/255; l = im[...,:3]@[.3,.59,.11]; w = im[...,3]>.3; l = l/max(np.median(l[w]),.02)
    o = np.clip(hexc(col)*(np.clip(l,0,2.6)**.8)[...,None]*gain,0,1); return Image.fromarray((np.dstack([o,im[...,3]])*255).astype('u1'))

import scipy.sparse as sp, scipy.sparse.csgraph as cg
from scipy.spatial import cKDTree, ConvexHull
from PIL import ImageDraw, ImageFont
def edges(p): e = np.concatenate([p.f[:,[a,b]] for a,b in ((0,1),(1,2),(2,3),(3,0))]); return e[e[:,0]!=e[:,1]]
def comps(p): e = edges(p); return cg.connected_components(sp.coo_matrix((np.ones(len(e)),e.T),(len(p.v),)*2),False)[1]
def only(p, keep):                                     # keep: bool per vertex
    k = keep[p.f].all(1); return Part(p.v.copy(), p.f[k], p.uv, p.fuv[k], p.W, p.dele)
def lap(p):
    e = edges(p); A = sp.csr_matrix((np.ones(2*len(e)),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(len(p.v),)*2); A.data[:] = 1; d = np.asarray(A.sum(1)).ravel()
    L = sp.diags(1/np.maximum(d,1))@A; return L+sp.diags((d==0).astype(float))
def relax(p, n, w=.5):
    L = lap(p)
    for _ in range(n): p.v = (1-w)*p.v+w*(L@p.v)
    return p
def posed(p, M, n=0):                                  # skinning, with folds kept smooth at the joints
    q = skin(p.v,p.W,M)
    if not n: return q
    L = lap(p); a, b = p.v, q
    for _ in range(n): a, b = .5*a+.5*(L@a), .5*b+.5*(L@b)
    R = np.einsum('vb,bij->vij',p.W,M[:,:3,:3]); return b+np.einsum('vij,vj->vi',R,p.v-a)
def noise3(p, seed=0):                                 # smooth value noise
    r = np.random.default_rng(seed).standard_normal((32,32,32)); return ndi.map_coordinates(r,(p%32).T,order=3,mode='wrap')
def texmap(p, N): return position_map_of(p.v,p.f,p.uv,p.fuv,N)
def ik(a, target, l1, l2, pole):                       # elbow position for a two-bone reach
    d = target-a; L = min(np.linalg.norm(d),(l1+l2)*.999); d = norm(d); x = (l1*l1-l2*l2+L*L)/(2*L); h = np.sqrt(max(l1*l1-x*x,0)); q = norm(pole-(pole@d)*d); return a+d*x+q*h, a+d*L
V = lambda *a: np.array(a,float)
frame = lambda d,n: np.stack([norm(d),norm(np.cross(np.cross(d,n),d)),norm(np.cross(d,n))],1)

def seated(rig, spec):
    """World turns per bone for sitting in the chair, hands on the thighs."""
    H, i = rig.head, rig.i; W = {'pelvis':turn((1,0,0),spec['pelvis']),'spine_01':turn((1,0,0),spec['back']),'spine_02':turn((1,0,0),spec['back']),'spine_03':turn((1,0,0),spec['chest']),'neck_01':turn((1,0,0),spec['neck']),'head':turn((0,1,0),spec['look'])@turn((1,0,0),spec['nod'])}
    def world(root):
        L = {}; done = {}
        for k in rig.order:
            n = rig.names[k]; P = done[rig.par[k]] if rig.par[k]>=0 else np.eye(3); R = W.get(n,P); L[n] = P.T@R; done[k] = R
        return rig.pose(L,root)
    root = V(0,0,0); hip = H[i['thigh_l']]
    for s,c in ((1,'l'),(-1,'r')):
        th, ca, fo = 'thigh_'+c, 'calf_'+c, 'foot_'+c; m = V(s,1,1)
        W[th] = turn((0,1,0),s*spec['splay'])@turn((1,0,0),0)@aim(H[i[ca]]-H[i[th]],V(0,-.02,1)); W[ca] = turn((0,1,0),s*spec['splay']*.6)@aim(H[i[fo]]-H[i[ca]],V(0,-1,spec['tuck'])); W[fo] = turn((0,1,0),s*8); W['ball_'+c] = W[fo]
    M = world(root); foot = M[i['foot_l']]@np.r_[H[i['foot_l']],1]; up = H[i['foot_l']][1]-spec['sole']
    root = V(0,up-foot[1],-1.25-(M[i['thigh_l']]@np.r_[hip,1])[2]); M = world(root)
    at = lambda n: (M[i[n]]@np.r_[H[i[n]],1])[:3]
    for s,c in ((1,'l'),(-1,'r')):
        m = V(s,1,1); W['clavicle_'+c] = W['spine_03']@turn((0,0,1),s*spec['shrug']); M = world(root)
        sh = at('upperarm_'+c); l1 = np.linalg.norm(H[i['lowerarm_'+c]]-H[i['upperarm_'+c]]); l2 = np.linalg.norm(H[i['hand_'+c]]-H[i['lowerarm_'+c]])
        el, wr = ik(sh, spec['wrist']*m, l1, l2, spec['pole']*m); W['upperarm_'+c] = aim(H[i['lowerarm_'+c]]-H[i['upperarm_'+c]],el-sh); W['lowerarm_'+c] = aim(H[i['hand_'+c]]-H[i['lowerarm_'+c]],wr-el)
        d0 = H[i['middle_01_'+c]]-H[i['hand_'+c]]; n0 = np.cross(H[i['index_01_'+c]]-H[i['hand_'+c]],H[i['pinky_01_'+c]]-H[i['hand_'+c]])*-s
        n0 = n0 if n0[1]>0 else -n0
        W['hand_'+c] = frame(spec['hand']*m,spec['palm']*m)@frame(d0,n0).T
    # left hand: a fist round the rod, thumb along the top
    c, tip = ROD; ax = norm(tip-c); b = V(.80,.60,0); b = norm(b-(b@ax)*ax); d = turn(b,DROP)@ax; d = d if d[1]<0 else turn(b,-DROP)@ax; back = b
    rest = lambda n: H[i[n]]; d0 = rest('middle_01_l')-rest('hand_l'); n0 = np.cross(rest('index_01_l')-rest('hand_l'),rest('pinky_01_l')-rest('hand_l')); n0 = n0 if n0[1]>0 else -n0
    Wh = frame(d,back)@frame(d0,n0).T; knuckle = .5*(rest('middle_01_l')+rest('ring_01_l'))-rest('hand_l')
    wr = c+back*PALM[0]-d*PALM[1]-Wh@knuckle; el, wr = ik(at('upperarm_l'),wr,*[np.linalg.norm(rest(q)-rest(p)) for p,q in (('upperarm_l','lowerarm_l'),('lowerarm_l','hand_l'))],V(.75,-1,-.3))
    W['upperarm_l'] = aim(rest('lowerarm_l')-rest('upperarm_l'),el-at('upperarm_l')); fa = aim(rest('hand_l')-rest('lowerarm_l'),wr-el)
    W['hand_l'] = Wh; f = norm(wr-el); up0 = fa@norm(n0); flat = lambda q: norm(q-(q@f)*f); w = np.degrees(np.arctan2(np.cross(flat(up0),flat(back))@f,flat(up0)@flat(back))); W['lowerarm_l'] = turn(f,w*.55)@fa
    k = norm(np.cross(d,-back)); mix = norm(k*np.sign(k@ax)*.75+ax*.25)*np.sign(k@ax)
    for j,fg in enumerate(('index','middle','ring','pinky')):
        a = 0
        for p,q in zip(('01','02','03'),CURL[j]): a += q; W[f'{fg}_{p}_l'] = turn(mix,a)@Wh
    for p,(x,y,z) in zip(('01','02','03'),THUMB):
        n = f'thumb_{p}_l'; e = rest(f'thumb_0{int(p)+1}_l') if p!='03' else 2*rest(n)-rest('thumb_02_l'); v0 = Wh@(e-rest(n)); W[n] = aim(v0,ax*x+d*y+back*z)@Wh
    return world(root), at, W
ROD = V(1.85,6.95,3.9), V(0,7.05,8.37)                  # where the left hand holds the rod, and the rod tip over the hole
DROP, PALM = 48, (.27,-.17)                             # hand hangs below the rod; rod sits this far off the knuckles
CURL = ((56,66,34),(66,86,48),(72,86,48),(76,84,48))
THUMB = ((.55,.75,-.45),(.82,.50,-.30),(.95,.25,.05))

class Hat:                                             # surface wrapped round the head, by angle and height
    def __init__(s, v, eye, rim, noear=False):
        k = v[np.unique(BF[BG=='body'])]; k = k[(k[:,1]>eye-.75)]; k = k[~((np.abs(k[:,0])>.74)&(k[:,1]<eye+.5))] if noear else k; h = ConvexHull(k); s.eq = h.equations; s.c = V(0,eye+.30,.35); s.rim = rim; s.eye = eye
    def r(s, d):
        q = d@s.eq[:,:3].T; b = -(s.eq[:,:3]@s.c+s.eq[:,3]); return np.min(np.where(q>1e-3,b/np.maximum(q,1e-3),99),-1)
    def phi0(s, a):
        y = s.rim(a)+s.eye-s.c[1]; ph = np.zeros_like(a)
        for _ in range(12): ph = np.arctan2(y, s.r(s.dir(a,ph))*np.cos(ph))
        return ph
    def dir(s, a, ph): return np.stack([np.sin(a)*np.cos(ph),np.sin(ph),np.cos(a)*np.cos(ph)],-1)
    def at(s, a, ph, off): d = s.dir(a,ph); return s.c+d*(s.r(d)+off)[...,None]
    def above(s, p, m=0): q = p-s.c; a = np.arctan2(q[:,0],q[:,2]); return np.arctan2(q[:,1],np.hypot(q[:,0],q[:,2]))>s.phi0(a)+m
def grid(P, ru=1, rv=1, close=True):                   # P[row][col] -> quads with uv
    R, C = P.shape[:2]; i = np.arange(R*C).reshape(R,C); n = C if close else C-1; j = (np.arange(C)+1)%C; f = np.stack([i[:-1,:n],i[:-1,j[:n]],i[1:,j[:n]],i[1:,:n]],-1).reshape(-1,4)
    U = np.stack(np.meshgrid(np.linspace(0,ru,C+1),np.linspace(0,rv,R)),-1).reshape(-1,2); k = np.arange(R*(C+1)).reshape(R,C+1); fu = np.stack([k[:-1,:n],k[:-1,1:n+1],k[1:,1:n+1],k[1:,:n]],-1).reshape(-1,4)
    return Part(P.reshape(-1,3),f,U,fu)
def rib_normal(N=128, rows=8):                         # one knitted rib
    x = np.linspace(0,1,N,endpoint=False); y = np.linspace(0,rows,N,endpoint=False)[:,None]; h = np.abs(np.sin(np.pi*x))**.6*1.0+.16*np.sin(2*np.pi*(y+.35*np.abs(x-.5)*2))
    gx = (np.roll(h,-1,1)-np.roll(h,1,1))*N/40; gy = (np.roll(h,-1,0)-np.roll(h,1,0))*N/60; n = norm(np.dstack([-gx,gy,np.ones_like(h)])); return Image.fromarray(((n*.5+.5)*255).astype('u1'))
def cloth_normal(N=512, seed=1):                       # soft wrinkles plus weave
    r = np.random.default_rng(seed); f = lambda s: (lambda q: q/q.std())(ndi.gaussian_filter(r.standard_normal((N,N)),s,mode='wrap'))
    h = np.abs(f((9,22)))**.8*1.1+.5*np.abs(f((20,8)))+.05*f(.8); gx = (np.roll(h,-1,1)-np.roll(h,1,1))*2.2; gy = (np.roll(h,-1,0)-np.roll(h,1,0))*2.2; n = norm(np.dstack([-gx,gy,np.ones_like(h)])); return Image.fromarray(((n*.5+.5)*255).astype('u1'))
def font(z, names=('DejaVuSerif-BoldItalic.ttf','DejaVuSerif-Bold.ttf','DejaVuSans-Bold.ttf')):
    for q in names:
        try: return ImageFont.truetype(q,z)
        except OSError: pass
    return ImageFont.load_default(z)
def tube(pts, r, k=10):
    pts = np.asarray(pts,float); t = norm(np.gradient(pts,axis=0)); a = norm(np.cross(t,V(.3,.2,1))); b = np.cross(t,a); u = np.linspace(0,2*np.pi,k,endpoint=False)
    return grid(pts[:,None]+r*(np.cos(u)[None,:,None]*a[:,None]+np.sin(u)[None,:,None]*b[:,None]))
def hood(shirt, front, back, c=V(0,6.45,.12), gap=0):         # hood lying down round the neck and over the back
    a = np.linspace(gap,2*np.pi-gap,72,endpoint=gap>0); f = sm(-.2,1,np.cos(a)); b = sm(-.3,1,-np.cos(a)); top = .50+.22*b-front*f
    pr = [(.66,top-1.0),(.76,top-.40),(.86,top-.06),(1.02,top+.03),(1.20+.22*b,top-.10-.05*b),(1.32+.50*b,top-.38-.25*b),(1.30+back*b,top-.70-.70*b),(1.12+.35*b,top-.92-1.05*b)]
    K = np.array([np.stack([r*np.sin(a)*(1.06+.10*b),y*np.ones_like(a),r*np.cos(a)*(.98-.0*f)],-1) for r,y in [(np.broadcast_to(r,a.shape),y) for r,y in pr]])
    from scipy.interpolate import CubicSpline
    P = CubicSpline(np.arange(len(pr)),K)(np.linspace(0,len(pr)-1,30))+c
    n = noise3(P.reshape(-1,3)*V(1.6,2.6,1.6),4).reshape(P.shape[:2]); d = norm(P-c*V(1,0,1)-V(0,1,0)*P[...,1:2]); P = P+d*(.035*n)[...,None]
    p = grid(P,6,2,not gap); _,k = cKDTree(shirt.v).query(p.v); p.W = shirt.W[k]*0; p.W[:] = shirt.W[k]; p.W = .5*p.W+.5*p.W.mean(0); return p

def build(n, path):
    g = GUY[n]; sh = {k:w for k,w in g['shape'].items() if has(k)}
    for k in g['shape']:
        if k not in sh: print('no such shape',k)
    v = shape(sh); rig = Rig(v); G = GLB(); im,(my,u) = skin_texture(n,v); eye = my+u; I = lambda f: Image.open(T+f).convert('RGBA')
    fitf = lambda kind,id: fit(item(kind,id)['file'],v,rig)
    shoes = fitf('shoes',g['shoes']); sole = shoes.v[:,1].min()
    M, at, W = seated(rig, dict(g['pose'],sole=sole)); put = lambda name,p,m,k=0,sub=0,bump=None: emit(G,name,p,M,m,k,sub,bump)
    hide = [shoes.dele]
    # ---- clothes ----
    if n==1:
        w = fitf('outfits','male_worksuit01'); l = comps(w); shirt_l = l[np.argmax(w.v[:,0])]; hide.append(w.dele); bib = only(w,l!=shirt_l)
        s = fitf('outfits','male_casualsuit02'); l = comps(s); s0 = s; hide.append(s.dele); s = only(s,l==l[np.argmax(s.v[:,0])])
        relax(s,3); N = normals(s.v,tris(s.f)); used = np.unique(bib.f); d,_ = cKDTree(bib.v[used]).query(s.v); press = sm(.42,.75,d); arm = sm(2.1,2.9,np.abs(s.v[:,0])); s.v = s.v+N*(-.10+press*(.24-.05*arm))[:,None]
        used_n = normals(bib.v,tris(bib.f)); bu = np.zeros(len(bib.v),bool); fu = bib.uv[bib.fuv].mean(1); bu[bib.f[(fu[:,0]<.28)&(fu[:,1]>.81)]] = True
        for sx in (-1,1): k = bu&(bib.v[:,0]*sx>0); mid = bib.v[k].mean(0); bib.v[k] = mid+(bib.v[k]-mid)*[.72,.85,.6]
        small = np.isin(comps(bib),[k for k in np.unique(comps(bib)) if (comps(bib)==k).sum()<100]); keep = ~small; bib = only(bib,keep); bib.v = bib.v+used_n*.13
        # bibs: gray cloth, black knees, straps and buckles
        Z = 2048; t = np.asarray(I('outfit_male_worksuit01.jpg'),float)[...,:3]/255; lum = t@[.3,.59,.11]; yy,xx = np.mgrid[0:Z,0:Z]/Z; P = texmap(bib,Z); q = np.nan_to_num(P); fin = ~np.isnan(P[...,0]); weave = np.random.default_rng(3).standard_normal((Z,Z))*.03
        o = hexc('77726a')*np.clip(lum/.55,.35,1.4)[...,None]
        x,y,z = np.abs(q[...,0]),q[...,1],q[...,2]; H = rig.head; kx = np.interp(y,[-7.5,-3,1],[1.96,1.48,1.1]); zc = .2; ang = np.abs(np.arctan2(x-kx,z-zc)); pad = sm(1.18,1.14,ang)*sm(-6.3,-6.22,y)*sm(-1.55,-1.63,y+.25*(x-kx)); edge = ((ang>1.10)&(ang<1.20)&(y>-6.3)&(y<-1.55))*fin
        o = o*(1-pad[...,None])+hexc('1c1c1e')*(.75+.5*lum[...,None])*pad[...,None]; o[edge>0] = hexc('b9b6ad')*.8
        hem = sm(-6.95,-7.02,y)*fin; o = o*(1-hem[...,None])+hexc('1c1c1e')*hem[...,None]
        zipc = fin&(z>.3)&(np.abs(q[...,0])<.045)&(y>1.2); o[zipc] = hexc('1a1a1b'); 
        for sx in (-.62,.62): o[fin&(z>.3)&(np.abs(q[...,0]-sx-.05*(y-3))<.035)&(y>2.55)&(y<3.75)] = hexc('19191a')
        belt = fin&(np.abs(y-1.55)<.05)&(z>.2); o[belt] *= .55
        st = (xx>.405)&(xx<.535)&(yy>.47)&(yy<.83); o[st] = hexc('1b1b1d')*(.7+.7*lum[st])[:,None]; bk = (xx<.28)&(yy<.19); blue = bk&(t[...,2]-t[...,0]>.12); o[bk&~blue] = hexc('303236')*(.7+lum[bk&~blue]*2)[:,None]; o[blue] = hexc('1b1b1d')
        o = np.clip(o*(1+weave[...,None]),0,1); put('bibs',bib,G.material('bibs',.82,map=Image.fromarray((o*255).astype('u1')),normal=T+'outfit_male_worksuit01_normal.jpg',two=True,nscale=1.3,size=1536),6,1,dict(amp=.05,f=1.5,ymax=3.7))
        # hoodie: navy, small chest logo
        Z = 1024; P = texmap(s,Z); q = np.nan_to_num(P); o = np.ones((Z,Z,3))*hexc('22232e')*(1+.06*np.random.default_rng(5).standard_normal((Z,Z,1))); cuff = ~np.isnan(P[...,0]); hd = hexc('22232e')
        X0,Y0 = .33,5.30; lx,ly = (q[...,0]-X0)/.17,(q[...,1]-Y0)/.24; fr = cuff&(q[...,2]>.4); o[fr&(np.abs(lx)<1)&(np.abs(ly)<1)&(lx*.9+ly<.75)] = hexc('dfe3ea'); o[fr&(np.abs(lx+.1*ly)<.62)&(np.abs(ly+.12)<.62)] = hexc('2f5fb4'); o[fr&(np.abs(lx-.3*ly)<.13)&(np.abs(ly+.12)<.5)] = hexc('eef1f6')
        cn = cloth_normal(); m = G.material('hoodie',.92,map=Image.fromarray((np.clip(o,0,1)*255).astype('u1')),normal=cn,two=True,nscale=.55); nk = np.hypot(s.v[:,0],s.v[:,2]-.1); s = only(s,~((s.v[:,1]>5.95)&(nk<1.12))); put('hoodie',s,m,8,1,dict(amp=.055,f=1.35))
        m2 = G.material('hood',.92,color=(*[c**2.2 for c in hd],1),normal=cn,two=True,nscale=.22); hd_p = hood(s,.50,.55); put('hood',hd_p,m2)
        cord = G.material('cord',.8,color=(.012,.012,.016,1)); steel = G.material('steel',.28,1,color=(.75,.76,.78,1))
        def chest(x,y,src): d = np.hypot(src.v[:,0]-x,src.v[:,1]-y)+9*(src.v[:,2]<.4); k = np.argsort(d)[:4]; return V(x,y,src.v[k,2].max())
        for sx in (-1,1):
            pts = [V(sx*.30,6.12,1.20)]+[chest(sx*(.30-.02*k),5.95-.27*k,s)+V(0,0,.09) for k in range(1,5)]; from_ = CubicPts(pts,26); p = tube(from_,.026); near(p,s); put('cord%d'%sx,p,cord)
        a = np.linspace(0,2*np.pi,28,endpoint=False); c0 = chest(0,4.05,bib)+V(0,0,.12); p = tube(np.array([c0+V(.10*np.cos(t),.11*np.sin(t),0) for t in np.r_[a,a[:1]]]),.018); near(p,bib); put('ring_d',p,steel)
    else:
        w = fitf('outfits','male_casualsuit05'); l = comps(w); hide.append(w.dele); jl = l[np.argmax(w.v[:,0])]; jeans = only(w,l==l[np.argmin(w.v[:,1])]); jac = only(w,l==jl); N = normals(jac.v,tris(jac.f)); jac.v = jac.v+N*.10
        d = lambda: np.asarray(I('outfit_male_casualsuit05_dye.jpg').resize((2048,2048)),float)[...,:3].mean(-1)/255; t = d(); src = np.asarray(I('outfit_male_casualsuit05.jpg'),float)[...,:3]/255; ls = src@[.3,.59,.11]
        o = hexc(g.get('coat','9a6f3d'))*np.clip(t/.80,.80,1.15)[...,None]**1.2
        yy,xx = np.mgrid[0:2048,0:2048]/2048; jr = (yy>.55)&(xx<.6); o[jr] = (hexc('9fb4c4')*np.clip(.50+1.05*ls,.45,1.35)[...,None])[jr]
        tx = Image.fromarray((np.clip(o,0,1)*255).astype('u1')); nm = T+'outfit_male_casualsuit05_normal.jpg'; m = G.material('jacket',.75,map=tx,normal=nm,two=True,nscale=1.2); put('jacket',jac,m,8,1,dict(amp=.03,f=1.4)); put('jeans',jeans,m,6,1,dict(amp=.05,f=1.6))
        tee = fitf('outfits','male_casualsuit04'); l = comps(tee); tee = only(tee,l==l[np.argmax(tee.v[:,0])]); hide.append(tee.dele); N = normals(tee.v,tris(tee.f)); dj,_ = cKDTree(jac.v[np.unique(jac.f)]).query(tee.v); tee.v = tee.v+N*(-.06*sm(.45,.2,dj))[:,None]; tee = only(tee,np.abs(tee.v[:,0])<2.3)
        put('tee',tee,G.material('tee',.9,color=g.get('tee',(.10,.22,.18,1)),normal=cloth_normal(),nscale=.4,two=True),4,1)
        cn = cloth_normal(); hd_p = hood(jac,.60,.62,gap=.52); C = np.where((np.arange(len(hd_p.v))//72<11)[:,None],hexc('3a3944')**2.2,hexc(g.get('coat','9a6f3d'))**2.2); hd_p.v += V(0,.02,0); put('hood',hd_p,G.material('hood',.8,normal=cn,nscale=.22,two=True),bump=dict(col=C))
    put('shoes',shoes,G.material('shoes',.65,map=T+item('shoes',g['shoes'])['material']['diffuse'],color=g['shoec']),0,1)
    # ---- hat and hair ----
    a = np.linspace(0,2*np.pi,96,endpoint=False); fr = lambda a: sm(-.1,1,np.cos(a)); bk = lambda a: sm(0,1,-np.cos(a))
    head = lambda p: setattr(p,'W',np.eye(len(rig.names))[[rig.i['head']]].repeat(len(p.v),0)) or p
    if n==1:
        hat = Hat(v,eye,lambda a: -.50+.78*sm(.10,.98,np.cos(a))+.08*bk(a),True); over = lambda a: .06*np.exp(-((np.abs(np.arctan2(np.sin(a),np.cos(a)))-1.62)/.42)**2); ph = hat.phi0(a); rn = rib_normal(); m = G.material('beanie',.95,color=(.013,.013,.015,1),normal=rn,nscale=1.0,two=True)
        rows = []
        for t in np.linspace(0,1,34): p = ph+(np.pi/2-ph)*t; rows.append(hat.at(a,p,over(a)*(1-sm(.2,.6,t))+.10+.05*sm(.05,.5,t)+.06*np.sin(np.pi*t)*bk(a)+.09*np.sin(np.pi*np.clip(t,0,1))**1.2*sm(0,.5,t)+.03*sm(.4,.9,t)))
        P = np.array(rows); P += (.02*noise3(P.reshape(-1,3)*2.2,7).reshape(P.shape[:2])*sm(1,.7,np.linspace(0,1,34))[:,None])[...,None]*norm(P-hat.c); put('beanie',head(grid(P,110,6)),m)
        prof = [(-.02,.03),(-.05,.10),(-.03,.17),(.06,.215),(.20,.235),(.34,.235),(.42,.20),(.45,.14),(.43,.08)]; put('cuff',head(grid(np.array([hat.at(a,ph+h/1.0,o+over(a)) for h,o in prof]),110,4)),m)
    else:
        # black flat-brim cap with the red M&J patch, traced from the photo
        hat = Hat(v,eye,lambda a: .03+.40*sm(.1,.85,np.cos(a))-.10*bk(a)); ph = hat.phi0(a); felt = g.get('felt',(.017,.019,.025,1))
        off = lambda a,t: .085+.12*sm(.05,.55,t)*(.35+.65*fr(a))-.05*sm(.6,1,t)*fr(a)+.03*np.sin(np.pi*t)
        crown = lambda a,t,o=0: hat.at(a,hat.phi0(a)+(np.pi/2-hat.phi0(a))*t,off(a,t)+o)
        c = Image.new('RGB',(2048,512),(255,255,255)); D = ImageDraw.Draw(c); w = np.asarray(c)*(1-.10*np.random.default_rng(2).random((512,2048,1))); c = Image.fromarray(w.astype('u1')); D = ImageDraw.Draw(c)
        for deg in (62,120,180,240,298): x = deg/360*2048; D.line((x,0,x,512),fill=(90,90,90),width=3); D.line((x-9,0,x-9,512),fill=(190,190,190),width=2); D.line((x+9,0,x+9,512),fill=(190,190,190),width=2)
        put('cap',head(grid(np.array([crown(a,np.full_like(a,t)) for t in np.linspace(0,1,34)]),1,1)),G.material('cap',.8,map=c,color=felt,size=2048,two=True))
        A = [(1070,235),(1780,150),(1795,705),(985,745)]; B = [(0,0),(1,0),(1,1),(0,1)]   # patch corners in the photo -> unit square
        L = []
        for (x,y),(X,Y) in zip(A,B): L += [[x,y,1,0,0,0,-X*x,-X*y,X],[0,0,0,x,y,1,-Y*x,-Y*y,Y]]
        L = np.array(L,float); h = np.r_[np.linalg.solve(L[:,:8],L[:,8]),1].reshape(3,3); pw,ph2 = 1024,880
        def m2(pts): q = np.c_[np.array(pts,float),np.ones(len(pts))]@h.T; return [(x/z*pw,y/z*ph2) for x,y,z in q]
        c = Image.new('RGB',(pw,ph2),(168,24,40)); D = ImageDraw.Draw(c); cream = (226,216,188); el = m2([(1395+332*np.cos(t),405-258*np.sin(t+.10)) for t in np.linspace(0,2*np.pi,120)]); D.polygon(el,fill=(24,27,34))
        D.polygon(m2([(1138,532),(1165,530),(1213,380),(1288,502),(1306,498),(1421,325),(1430,485),(1497,483),(1468,243),(1438,241),(1325,435),(1235,298),(1205,295)]),fill=cream)
        D.polygon(m2([(1537,322),(1590,320),(1592,500),(1586,535),(1570,562),(1545,581),(1510,592),(1432,592),(1430,552),(1490,550),(1520,543),(1534,525),(1538,498)]),fill=cream)
        ax,ay = m2([(1578,258)])[0]; D.text((ax,ay),'&',font=font(185,('DejaVuSerif-Bold.ttf','DejaVuSans-Bold.ttf')),fill=cream,anchor='mm')
        px = np.asarray(c,float); yy,xx = np.mgrid[0:ph2,0:pw]; c = Image.fromarray(np.clip(px*(.93+.10*np.sin((xx*.35+yy)*.9))[...,None],0,255).astype('u1'))   # stitching
        if 'art' in g: c = g['art'](pw,ph2)
        PW,PH = .80,.66; xs = np.linspace(-PW/2,PW/2,25); ts = np.linspace(.0,.75,200); lin = crown(np.zeros(200),ts); arc = np.r_[0,np.cumsum(np.linalg.norm(np.diff(lin,axis=0),axis=1))]
        rows = []
        for y in np.linspace(.035,.035+PH,22): t = np.interp(y,arc,ts); r0 = np.hypot(*(crown(np.zeros(1),np.full(1,t))[0]-hat.c)[[0,2]]); aa = xs/max(r0,.6); rows.append(crown(aa,np.full_like(aa,t),.016))
        put('patch',head(grid(np.array(rows),1,1,False)),G.material('patch',.75,map=c,two=True))
        m = G.material('brim',.8,color=felt,two=True); b = np.radians(np.linspace(-69,69,61)); rim = crown(b,np.full_like(b,.012)); LL = .80*np.clip(1-np.abs(b/np.radians(69.5))**2.2,0,1)**.75; rb = []
        for ts_,dy in ((np.linspace(0,1,12),.024),(np.linspace(1,0,12),-.024)):
            for t in ts_: x = rim[:,0]*(1+.10*t); rb.append(np.stack([x,rim[:,1]*(1-t)+(rim[30,1]-.02)*t-.13*(x/.9)**2*t+dy*(1-.5*(t>.97)),rim[:,2]+LL*t],-1))
        put('brim',head(grid(np.array(rb),1,1,False)),m)
        top = crown(np.zeros(1),np.ones(1))[0]; k = np.linspace(0,np.pi/2,6); put('button',head(grid(np.array([top+np.stack([.075*np.cos(q)*np.sin(a),.045*np.sin(q)+0*a-.005,.075*np.cos(q)*np.cos(a)],-1) for q in k]))),m)
        for deg in (31,-31,92,-92,150,-150):
            o = np.radians(deg); u = np.linspace(0,2*np.pi,17); put('eyelet',head(tube(np.array([crown(np.array([o+.045*np.cos(t)]),np.array([.60+.028*np.sin(t)]),.004)[0] for t in u]),.009,6)),m)
    if g['hair']:                                      # what shows under the hat; the rest tucks inside it
        hr = fitf('hair',g['hair']); up = hat.above(hr.v,.0); k = ~up[hr.f].all(1); hr.f, hr.fuv = hr.f[k], hr.fuv[k]; q = hr.v-hat.c; rr = np.linalg.norm(q,axis=1); rr2 = np.where(up,np.minimum(rr,hat.r(q/rr[:,None])+.02),rr); hr.v = hat.c+q*(rr2/rr)[:,None]
        put('hair',hr,G.material('hair',.6,map=tint('hair_'+g['hair']+'.png',g['hairc']),alpha='MASK',two=True,cutoff=.4))
    # ---- skin, eyes, teeth ----
    if n==1:                                           # ears tuck under the beanie
        k = np.unique(BF[BG=='body']); k = k[v[k,1]>eye-1.0]; q = v[k]-hat.c; rr = np.linalg.norm(q,axis=1); up = hat.above(v[k],-.04); v[k] = hat.c+q*np.where(up,np.minimum(rr,hat.r(q/rr[:,None])+.03)/rr,1)[:,None]
    b = body(v,rig,np.unique(np.concatenate(hide))); cy = v[b.f].mean(1); ok = (cy[:,1]>5.6)|(np.abs(cy[:,0])>4.2); b.f, b.fuv = b.f[ok], b.fuv[ok]; put('skin',b,G.material('skin',.52,map=im,size=2048),0,1)
    e = fit(CAT['eyeMesh'],v,rig); l = comps(e); white = np.zeros(len(e.v),bool)
    for c in np.unique(l): white[l==c] = (l==c).sum()>260
    put('eyes',only(e,white),G.material('eyes',.12,map=eye_picture(g['eyes']),color=(.82,.81,.80,1)))
    t = fit('proxies/teeth_teeth_base.pack',v,rig); l = comps(t); size = np.bincount(l); big = np.argmax(size); gum = only(t,(l==big)&(t.v[:,1]>my+.03)); put('gums',gum,G.material('gums',.35,map=I('teeth_teeth_base.png').convert('RGB'),size=512,color=(.8,.7,.7,1)))
    order = [c for c in dict.fromkeys(l.tolist()) if size[c]==63]; upper = order[16:]; tv = t.v.copy(); keep = np.isin(l,upper)
    for c in upper:
        k = l==c; mid = tv[k].mean(0); x = abs(mid[0]); s = g['buck']*sm(.13,.05,x); s2 = g['buck']*sm(.20,.10,x)*(x>.09)*.35; f = s+s2; top = tv[k][:,1].max(); tv[k] = np.c_[mid[0]+(tv[k][:,0]-mid[0])*(1+.16*s), top+(tv[k][:,1]-top)*(1+.42*f), tv[k][:,2]+f*(.035+.32*(top-tv[k][:,1]))]
    t.v = tv; put('teeth',only(t,keep),G.material('teeth',.22,color=(.80,.76,.66,1)),0,1)
    put('lashes',fitf('eyelashes','eyelashes02'),G.material('lash',.8,map=I('eyelashes_eyelashes02.png'),color=(1,1,1,.45),alpha='BLEND',two=True,size=512)); put('brows',fitf('eyebrows',g['brow']),G.material('brow',.8,map=tint('eyebrows_'+g['brow']+'.png',g['browc']),alpha='BLEND',two=True,size=512))
    ax = norm(ROD[1]-ROD[0]); a = np.cross(V(0,0,1),ax); G.nodes.append({'name':'grip','translation':(ROD[0]*.1).tolist(),'rotation':norm(np.r_[a,1+ax[2]]).tolist()})   # rod goes here, pointing along +z
    if 'extra' in g: g['extra'](G,rig,M,hat,eye,my,eye-my,put)
    G.save(path); tri = sum(G.acc[m['primitives'][0]['indices']]['count'] for m in G.meshes)//3; print('guy',n,round(os.path.getsize(path)/1e6,1),'MB',tri,'triangles')
def cy_(v,p): return v[p.f].mean(1)
def CubicPts(p, n):
    from scipy.interpolate import CubicSpline
    p = np.array(p); return CubicSpline(np.arange(len(p)),p)(np.linspace(0,len(p)-1,n))
def near(p, src): p.W = src.W[cKDTree(src.v).query(p.v)[1]]
def emit(G, name, p, M, mat, k, sub, bump):
    used = np.unique(p.f); r = np.full(len(p.v),-1); r[used] = np.arange(len(used)); p = Part(p.v[used],r[p.f],p.uv,p.fuv,p.W[used],p.dele); col = None
    if bump and 'col' in bump: col = bump['col'][used]
    rest = p
    v = posed(p,M,k); q = Part(v,p.f,p.uv,p.fuv,p.W)
    if sub: q = subdivide(q)
    if bump and 'amp' in bump:                         # folds, strongest where the cloth bends
        r0 = subdivide(Part(p.v,p.f,p.uv,p.fuv,p.W)).v if sub else p.v; w = np.sort(q.W,1)[:,-1]; bend = (.35+1.3*sm(.95,.6,w))*(r0[:,1]<bump.get('ymax',99)); z = noise3(r0*bump['f']*V(1,1.5,1),2); z = 1-2*np.abs(np.tanh(z)); q.v = q.v+normals(q.v,tris(q.f))*(bump['amp']*bend*z)[:,None]
    G.part(name,q,mat,q.v*.1,col)
if __name__=='__main__':
    for n in map(int,sys.argv[1:] or (1,2)): build(n,os.path.join(os.path.dirname(os.path.abspath(__file__)),'guy%d.glb'%n))
