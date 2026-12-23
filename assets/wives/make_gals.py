"""Builds the two wives (1, 2) and the two little girls (3, 4), standing, from the same CC0 data as make_guys.py.  python make_gals.py [1|2|3|4]"""
import sys, os; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(HERE,"..",d) for d in ("guys","wives")]
import make_guys as g
from human import *
sm, V, T, X, both, has, comps, only, relax, texmap, posed, tint, near, hexc = g.sm, g.V, g.T, g.X, g.both, g.has, g.comps, g.only, g.relax, g.texmap, g.posed, g.tint, g.near, g.hexc
from make_guys import ndi, cKDTree, Hat, grid, tube, cloth_normal, position_map, face_marks, lap, frame, ik, noise3, CubicPts
A = 'female-young-averagemuscle-averageweight'
base = {'macrodetails/caucasian-female-young':1,'macrodetails/universal-'+A:1,'macrodetails/proportions/'+A+'-idealproportions':.7}
GAL = {
 1: dict(shape={**base, **both({'head/head-oval':.35,'head/head-round':.25,'cheek/*-cheek-volume-incr':.35,'cheek/*-cheek-bones-incr':.25,'chin/chin-width-decr':.1,'nose/nose-scale-vert-decr':.2,'nose/nose-point-width-incr':.2,'nose/nose-point-up':.2,'nose/nose-scale-depth-decr':.15,
        'mouth/mouth-scale-horiz-incr':.15,'eyes/*-eye-scale-incr':.5,'chin/chin-bones-decr':.4,'chin/chin-jaw-drop-decr':.3,'nose/nose-scale-horiz-decr':.2,'eyes/*-eye-bag-decr':.5,'mouth/mouth-lowerlip-volume-incr':.2,X+'mouth-corner-puller':.6,X+'mouth-open':.05,X+'mouth-elevation':.42,X+'mouth-part-later':.12,X+'mouth-retraction':.45,'mouth/mouth-angles-up':.6,'mouth/mouth-upperlip-volume-decr':.2,'eyebrows/eyebrows-trans-up':.25,X+'eye-left-slit':.18,X+'eye-right-slit':.18})},
        smile=1, eyes='eyes_darkbrown.png', brow='eyebrow001', browc='2a1a12', hair=('3d291d','7d5c42'), length=3.6, halfup=1, skin=(1.0,.90,.80), freckles=0, lip=(.70,.33,.30), lash=1., top='d9cfbf', legs='45474d', loose=1, neck=1),
 2: dict(shape={**base, **both({'head/head-oval':.45,'head/head-scale-vert-incr':.1,'cheek/*-cheek-volume-incr':.25,'cheek/*-cheek-bones-incr':.15,'chin/chin-width-incr':.05,'chin/chin-prominent-incr':.1,'nose/nose-scale-vert-incr':.02,'nose/nose-point-width-incr':.3,'nose/nose-point-up':.1,
        'eyes/*-eye-bag-decr':.4,'eyes/*-eye-scale-incr':.4,'chin/chin-bones-decr':.4,'nose/nose-scale-horiz-decr':.15,'cheek/*-cheek-inner-incr':.1,'mouth/mouth-upperlip-volume-decr':.1,'mouth/mouth-scale-horiz-incr':.1,X+'mouth-corner-puller':.75,X+'mouth-compression':.15,'mouth/mouth-lowerlip-middle-up':.9,'mouth/mouth-angles-up':.5,'mouth/mouth-lowerlip-height-decr':.3,'eyebrows/eyebrows-trans-up':.15,X+'eye-left-slit':.2,X+'eye-right-slit':.2})},
        smile=0, eyes='eyes_grey.png', brow='eyebrow001', browc='33231a', hair=('4a3426','97764f'), length=5.0, halfup=0, skin=(1.03,.96,.92), freckles=1, lip=(.80,.42,.42), lash=.7, top='2b2d33', legs='6b2d42', loose=0, neck=0),
}
def little(t, thin):                                   # toddler: mostly the youngest shape, a bit of the older child, on the slim side
    o = {}
    for a,w in (('baby',1-t),('child',t)):
        U = f'macrodetails/universal-female-{a}-averagemuscle-'; o.update({f'macrodetails/caucasian-female-{a}':w,U+'averageweight':w*(1-thin),U+'minweight':w*thin})
    return o
KID = dict(brow='eyebrow010', eyes='eyes_blue.png', skin=(1.03,.96,.93), freckles=0, lip=(.84,.46,.45), lash=.45, loose=1, halfup=0, smile=0, browc='a98a5e', hair=('b98f52','e9c587'))
GAL[3] = dict(KID, shape={**little(.16,.6), **both({'head/head-fat-decr':.6,'cheek/*-cheek-volume-decr':.1,'mouth/mouth-laugh-lines-out':.5,'eyes/*-eye-scale-incr':.25,X+'mouth-corner-puller':.22,'mouth/mouth-angles-up':.45})}, tall=.80, length=.42, tails=((0,1.42),), top='e9a9b8', legs='9aa0a8', shoe='d98ea3', arms=.62)
GAL[4] = dict(KID, shape={**little(.32,.6), **both({'head/head-fat-decr':.6,'cheek/*-cheek-volume-decr':.1,'mouth/mouth-laugh-lines-out':.5,'eyes/*-eye-scale-incr':.25,X+'mouth-corner-puller':.25,X+'mouth-open':.07,X+'mouth-elevation':.2,X+'mouth-retraction':.15,'mouth/mouth-angles-up':.55})}, tall=.91, length=.35, tails=((1.62,.50),(-1.62,.50)), top='a99bd0', legs='5d6472', shoe='8f82bd', arms=.36)
def gal_skin(n, v, N=2048):
    o = GAL[n]; im = np.asarray(Image.open(T+'skin_young_caucasian_female.jpg').convert('RGB').resize((N,N)),float)/255; ey,my = face_marks(v); u = ey-my
    c = v[BF].mean(1); sel = (BG=='body')&(c[:,1]>my-1.6*u)&(np.abs(c[:,0])<1.2); P = position_map(v,N,0,sel); ok = ~np.isnan(P[...,0]); q = (np.nan_to_num(P)-[0,my,0])/u; x,y,z = np.abs(q[...,0]),q[...,1],q[...,2]
    mix = lambda k,col: im*(1-k[...,None])+np.array(col)*k[...,None]
    d = np.hypot(x-.44,(y-1.0)*1.15); k = ok*sm(.62,.40,d)*(z>-.1); tone = im[ok&(x<.5)&(y>1.5)&(y<1.9)&(z>.4)].mean(0)*[1,.985,.97]; L = (im@[.3,.59,.11])[...,None]; im = im*(1-.88*k[...,None])+tone*np.clip(L/(tone@[.3,.59,.11]),0,1.15)**.6*.88*k[...,None]
    blush = ok*(z>.2)*(.30*sm(.42,0,np.hypot(x-.62,(y-.45)*1.1))+.14*sm(.24,0,np.hypot(x,y-.5))); im = mix(blush,[.86,.45,.40])
    lipm = ok*sm(1.12,.75,np.hypot(x/.44,(y+.03-.12*x)/.19))*(z>.5); im = mix(.55*lipm,o['lip'])
    if o['freckles']:
        r = np.random.default_rng(4); s = ndi.gaussian_filter(r.standard_normal((N,N)),1.7); s /= s.std(); f = ok*sm(2.1,2.7,s)*(z>.2)*np.maximum(sm(.75,.2,np.hypot(x-.45,(y-.55)*1.2)),.5*sm(1.2,.4,np.hypot(x,(y-1.6)))); im = mix(.7*f,[.52,.30,.20])
    return Image.fromarray((np.clip(im*np.array(o['skin']),0,1)*255).astype('u1')), (my,u)
TWEAK = [None]                                         # optional pose change: f(W, H, i), world turn per bone
def stand(rig, sole, arms=.27, thumb=False):
    H,i = rig.head,rig.i; W = {'head':turn((0,0,1),-3)@turn((1,0,0),2)}
    def world(root):
        L = {}; done = {}
        for k in rig.order: n = rig.names[k]; P = done[rig.par[k]] if rig.par[k]>=0 else np.eye(3); R = W.get(n,P); L[n] = P.T@R; done[k] = R
        return rig.pose(L,root)
    for s,c in ((1,'l'),(-1,'r')):
        th,ca,fo = 'thigh_'+c,'calf_'+c,'foot_'+c; W[th] = aim(H[i[ca]]-H[i[th]],V(s*.05,-1,.02)); W[ca] = aim(H[i[fo]]-H[i[ca]],V(s*.05,-1,-.05)); W[fo] = turn((0,1,0),s*9); W['ball_'+c] = W[fo]
        W['clavicle_'+c] = turn((0,0,1),-s*4); W['upperarm_'+c] = aim(H[i['lowerarm_'+c]]-H[i['upperarm_'+c]],V(s*arms,-1,-.08)); d = V(s*(arms-.17),-1,.24); W['lowerarm_'+c] = aim(H[i['hand_'+c]]-H[i['lowerarm_'+c]],d)
        d0 = H[i['middle_01_'+c]]-H[i['hand_'+c]]; n0 = np.cross(H[i['index_01_'+c]]-H[i['hand_'+c]],H[i['pinky_01_'+c]]-H[i['hand_'+c]]); n0 = n0 if n0[1]>0 else -n0; W['hand_'+c] = frame(V(s*.02,-1,.16),V(s*1.,.0,.35))@frame(d0,n0).T
        ax = np.cross(V(0,-1,.16),V(-s*1.,0,-.35))
        for f,a in zip(('index','middle','ring','pinky'),(14,19,23,26)):
            for j in (1,2,3): W[f'{f}_0{j}_{c}'] = turn(ax,a*j*.8)@W['hand_'+c]
    if thumb:                                          # his left forearm up, thumbs up
        c = 'l'; W['upperarm_l'] = aim(H[i['lowerarm_l']]-H[i['upperarm_l']],V(.38,-1,.25)); W['lowerarm_l'] = aim(H[i['hand_l']]-H[i['lowerarm_l']],V(-.05,.55,1)); d0 = H[i['middle_01_l']]-H[i['hand_l']]; n0 = np.cross(H[i['index_01_l']]-H[i['hand_l']],H[i['pinky_01_l']]-H[i['hand_l']]); n0 = n0 if n0[1]>0 else -n0
        d1 = norm(V(-.45,.35,1)); n1 = norm(np.cross(np.cross(d1,V(1,0,.45)),d1)); W['hand_l'] = frame(d1,n1)@frame(d0,n0).T; ax = np.cross(d1,-n1)
        for f in ('index','middle','ring','pinky'):
            for j,a in ((1,75),(2,95),(3,60)): W[f'{f}_0{j}_l'] = turn(ax,sum((75,95,60)[:j]))@W['hand_l']
        t0 = H[i['thumb_03_l']]-H[i['thumb_01_l']]; R = aim(W['hand_l']@t0,V(-.05,1,.1))@W['hand_l']
        for j in (1,2,3): W[f'thumb_0{j}_l'] = R
    if TWEAK[0]: TWEAK[0](W,H,i)
    M = world(V(0,0,0)); f = (M[i['foot_l']]@np.r_[H[i['foot_l']],1])[1]-(H[i['foot_l']][1]-sole); return world(V(0,-f,0))
def strands(col, tip, N=512, seed=2):                  # one lock: fine strands, ragged at the end, lighter toward the tip
    r = np.random.default_rng(seed); h = ndi.gaussian_filter1d(r.standard_normal((N,N)),38,axis=0); h = ndi.gaussian_filter1d(h,1.0,axis=1); h /= h.std(); b = ndi.gaussian_filter1d(ndi.gaussian_filter1d(r.standard_normal((N,N)),90,axis=0),11,axis=1); b /= b.std()
    yy,xx = np.mgrid[0:N,0:N]/N; t = yy[...,None]; c = hexc(col)*(1-sm(.15,.95,t))+hexc(tip)*sm(.15,.95,t); o = c*np.clip(1+.30*h+.22*b,.35,2)[...,None]
    e = np.abs(xx-.5)*2; end = ndi.gaussian_filter1d(r.uniform(0,1,N),1.2); end = (end-end.min())/(end.max()-end.min()); a = sm(1.0,.72,e+.16*h)*sm(-.01,.012,yy)*sm(1.0,.9,yy+.30*end[None]*1.0+.05*h-.05)
    return Image.fromarray((np.clip(np.dstack([o,a]),0,1)*255).astype('u1'))
def locks(paths, widths, face, ctr=None):                        # ribbons following paths, flat side turned toward `face` direction
    Vs,Fs,Us,Ks = [],[],[],[]; b = 0; C = 5
    for p,w,fn in zip(paths,widths,face):
        n = len(p); t = norm(np.gradient(p,axis=0)); fn = np.broadcast_to(fn,p.shape) if ctr is None else norm(norm(p-ctr)*sm(13,6,np.arange(n))[:,None]+fn*sm(6,13,np.arange(n))[:,None]); s = norm(np.cross(t,fn)); nn = norm(np.cross(s,t)); k = np.linspace(-1,1,C); prof = w*(.55+.45*np.sin(np.pi*np.linspace(.12,.95,n)))[:,None,None]
        q = p[:,None]+s[:,None]*k[None,:,None]*prof-nn[:,None]*(k[None,:,None]**2)*prof*.45; Vs.append(q.reshape(-1,3)); i = np.arange(n*C).reshape(n,C)+b; Fs.append(np.stack([i[:-1,:-1],i[1:,:-1],i[1:,1:],i[:-1,1:]],-1).reshape(-1,4)); b += n*C
        Us.append(np.stack(np.meshgrid(np.linspace(0,1,C),1-np.linspace(.006,.985,n)),-1).reshape(-1,2))
    f = np.concatenate(Fs); return Part(np.concatenate(Vs),f,np.concatenate(Us),f)
def build(n, path):
    o = GAL[n]; o['brow'] = os.environ.get('BROW',o['brow']); sh = {k:w for k,w in o['shape'].items() if has(k)}; [print('no such shape',k) for k in o['shape'] if k not in sh]
    sh.update({(X+k if '/' not in k else k):w for k,w in both(__import__('json').loads(os.environ.get('MOD','{}'))).items()}); v = shape(sh); kid = 'tall' in o; bod = np.unique(BF[BG=='body'])
    if kid: ey,m0 = face_marks(v); hw = np.ptp(v[bod][v[bod][:,1]>m0-.3][:,0]); v *= 1.62/hw      # worked on at grown-up head size, shrunk at the end
    rig = Rig(v); hx = abs(rig.head[rig.i['hand_l']][0]); q0 = hx/3.75; G = GLB(); im,(my,u) = gal_skin(n,v); eye = my+u; I = lambda f: Image.open(T+f).convert('RGBA'); fitf = lambda kind,id: fit(item(kind,id)['file'],v,rig)
    sh0 = fitf('shoes','shoes02'); hide = [sh0.dele]; sole = sh0.v[:,1].min()-.12; M = stand(rig,sole,o.get('arms',.27)); print('hand x',round(hx,2)); put = lambda name,p,m,k=0,sub=0,bump=None: g.emit(G,name,p,M,m,k,sub,bump); cn = cloth_normal()
    # ---- sweatshirt, pants ----
    w = fitf('outfits','male_casualsuit02'); l = comps(w); hide.append(w.dele); top = only(w,l==l[np.argmax(w.v[:,0])]); hipy = top.v[np.unique(top.f)][:,1].min()
    relax(top,9); N = normals(top.v,tris(top.f)); arm = sm(1.5*q0,2.3*q0,np.abs(top.v[:,0])); top.v = top.v+N*((.05 if kid else .10)-.03*arm)[:,None]; relax(top,3); ends = np.maximum(sm(hipy+.55,hipy+.1,top.v[:,1])*(np.abs(top.v[:,0])<2*q0),0); top.v = top.v-normals(top.v,tris(top.f))*(.06*ends)[:,None]
    P = texmap(top,1024); q = np.nan_to_num(P); ay = np.linalg.norm(q-rig.head[rig.i['hand_l']]*np.stack([np.sign(q[...,0]),1+0*q[...,0],1+0*q[...,0]],-1),axis=-1); c = np.ones((1024,1024,3))*hexc(o['top'])*(1+.05*np.random.default_rng(5).standard_normal((1024,1024,1)))
    if o.get('paint'): c = o['paint'](c,q,hipy)
    rib = ((q[...,1]<hipy+.42)&(np.abs(q[...,0])<2*q0))|(ay<.75*q0); ang = np.arctan2(q[...,0],q[...,2])*np.where(ay<.75*q0,0,1)+np.where(ay<.75*q0,q[...,2]*4,0); c = np.where(rib[...,None],c*(.86+.10*np.sin(ang*70))[...,None],c)
    put('sweatshirt',top,G.material('sweatshirt',.95,map=Image.fromarray((np.clip(c,0,1)*255).astype('u1')),normal=cn,nscale=.5,two=True),8,1,dict(amp=.05,f=1.3))
    if o['loose']: legs = only(w,l==l[np.argmin(w.v[:,1])])
    else: w2 = fitf('outfits','female_casualsuit01'); l2 = comps(w2); hide.append(w2.dele); legs = only(w2,l2==l2[np.argmin(w2.v[:,1])])
    N = normals(legs.v,tris(legs.f)); legs.v = legs.v+N*(.035 if kid else .09 if o['loose'] else .025); 
    if o['loose']:                                     # jogger cuffs, gathered above the slippers
        by = legs.v[:,1].min(); g1 = (hipy-by)/7.6
        for s1 in (-1,1):
            k = (legs.v[:,0]*s1>0)&(legs.v[:,1]<by+2.6*g1); y = legs.v[k,1]; low = legs.v[k][y<by+1.2*g1]; c = low.mean(0); t = sm(by+1.9*g1,by+.45*g1,y)*.36; legs.v[k,0] += (c[0]-legs.v[k,0])*t; legs.v[k,2] += (c[2]-legs.v[k,2])*t
        legs.v[:,1] += (.32 if not kid else .05)*sm(by+3*g1,by,legs.v[:,1])
    tuck = sm(hipy+.0,hipy+.5,legs.v[:,1]); legs.v -= N*(.14 if o['loose'] else .06)*tuck[:,None]
    put('pants',legs,G.material('pants',.92 if o['loose'] else .7,color=(*hexc(o['legs'])**2.2,1),normal=cn,nscale=.45 if o['loose'] else .15,two=True),6,1,dict(amp=.06 if o['loose'] else .012,f=1.5))
    # ---- fuzzy slippers: rounded suede, pale sole, sheepskin collar ----
    r = np.random.default_rng(8); H = rig.head
    for s,cc in ((1,'l'),(-1,'r')):
        a = np.linspace(0,2*np.pi,40,endpoint=False); fo = v[np.unique(BF[BG=='body'])]; fo = fo[(fo[:,0]*s>0)&(fo[:,1]<v[:,1][np.unique(BF[BG=='body'])].min()+.55)]; x0,x1,z0,z1,y0 = fo[:,0].min(),fo[:,0].max(),fo[:,2].min(),fo[:,2].max(),fo[:,1].min(); fs = .62 if kid else 1.; cx,cz = (x0+x1)/2,(z0+z1)/2; rx,rz = (x1-x0)/2+.13,(z1-z0)/2+.17
        dx = np.polyfit(fo[:,2],fo[:,0],1)[0]; out = lambda k,y,back=0: np.stack([cx+dx*(np.cos(a)*rz*k)+np.sign(np.sin(a))*np.abs(np.sin(a))**.8*rx*k*(1+.10*np.cos(a)), 0*a+y, cz+np.sign(np.cos(a))*np.abs(np.cos(a))**.85*rz*k],-1)
        W1 = lambda p: setattr(p,'W',np.eye(len(rig.names))[[rig.i['foot_'+cc]]].repeat(len(p.v),0)) or p
        put('slipper_sole',W1(grid(np.array([out(.2,y0-.14),out(.96,y0-.14),out(1.03,y0-.10),out(1.03,y0+.02),out(.98,y0+.05)]))),G.material('sole',.8,color=(.62,.50,.36,1)),0,1)
        hz = cz-.30*rz; rows = []                                        # upper: from the sole in and up to the ankle opening
        for t in np.linspace(0,1,12):
            e = out(1.0-.02*t,y0); open_ = np.stack([cx+dx*(hz-cz)+np.sin(a)*rx*.80,0*a,hz+np.cos(a)*rz*.52],-1); k = t**1.5; front = sm(-.2,1,np.cos(a)); p = e*(1-k)[...]+open_*k; p[:,1] = y0+fs*(.98+.05*front)*np.sin(t*np.pi/2)**(.7+.75*front)+.02; rows.append(p)
        put('slipper',W1(grid(np.array(rows))),G.material('suede',.95,color=(*hexc(o.get('shoe','a8713f'))**2.2,1),normal=cn,nscale=.25,two=True),0,1)
        ring = rows[-1]; cp = np.vstack([ring,ring[:1]]); p = tube(cp,.16*(fs+.1 if kid else 1),12); p.v = p.v+normals(p.v,tris(p.f))*(.05*r.standard_normal(len(p.v)))[:,None]; put('fleece',W1(p),G.material('fleece',1,color=(.80,.70,.56,1),normal=cn,nscale=1),0,1)
    # ---- skin and face ----
    b = body(v,rig,np.unique(np.concatenate(hide))); cy = v[b.f].mean(1); ok = ((cy[:,1]>my-1.23)&((np.abs(cy[:,0])<.62)|(cy[:,1]>my-.55)))|(np.abs(cy[:,0])>hx-.35*q0); b.f,b.fuv = b.f[ok],b.fuv[ok]; put('skin',b,G.material('skin',.5,map=im,size=2048),0,1)
    e = fit(CAT['eyeMesh'],v,rig); l = comps(e); white = np.zeros(len(e.v),bool)
    for c in np.unique(l): white[l==c] = (l==c).sum()>260
    put('eyes',only(e,white),G.material('eyes',.1,map=g.eye_picture(o['eyes']) if n==2 else I(o['eyes']).convert('RGB'),color=(.86,.85,.84,1)))
    t = fit('proxies/teeth_teeth_base.pack',v,rig); l = comps(t); size = np.bincount(l); order = [c for c in dict.fromkeys(l.tolist()) if size[c]==63]; put('gums',only(t,l==np.argmax(size)),G.material('gums',.5,color=(.10,.03,.03,1))); 
    for c in order[16:]: k = l==c; tp = t.v[k][:,1].max(); t.v[k] = np.c_[t.v[k][:,0],tp-.03+(t.v[k][:,1]-tp)*1.45,t.v[k][:,2]+.03]
    put('teeth',only(t,np.isin(l,order[16:])),G.material('teeth',.2,color=(.88,.85,.78,1)),0,1)
    put('lashes',fitf('eyelashes','eyelashes01'),G.material('lash',.8,map=I('eyelashes_eyelashes01.png'),color=(.4,.4,.4,o['lash']),alpha='BLEND',two=True,size=512)); put('brows',fitf('eyebrows',o['brow']),G.material('brow',.8,map=tint('eyebrows_'+o['brow']+'.png',o['browc']),alpha='BLEND',two=True,size=512))
    # ---- hair: a smooth cap plus long wavy locks, laid over the posed shoulders ----
    hd = M[rig.i['head']]; hat = Hat(v,eye,lambda a: 0*a,True); r = np.random.default_rng(20+n); ts = posed(top,M,8); tn = normals(ts,tris(top.f)); us = np.unique(top.f); tree = cKDTree(ts[us]); go = lambda p: p@hd[:3,:3].T+hd[:3,3]
    sc = lambda a,ph,off: hat.at(np.atleast_1d(a),np.atleast_1d(ph),off)[0]; paths,wid,fac = [],[],[]
    def lock(a, start, hang, off, w, L, amp, drift=0, e=1.):
        k9 = np.linspace(0,1,9); ph = start+(hang-start)*k9**(1/e if e<1 else 1); aa = a[0]+(a[1]-a[0])*k9**e; q = np.array([sc(x,y,off) for x,y in zip(aa,ph)]); out = V(np.sin(a[1]),0,np.cos(a[1])); m = 26; s = np.linspace(0,1,m+1)[1:]; amp = amp*(.3 if kid else 1); h0 = 2.6*a[1]+r.uniform(-.5,.5); d = q[-1]
        down = d+np.outer(s*L,[0,-1,0])+np.outer(np.sin(s*1.4)*(-.02 if kid else .16),out)+np.outer(s*drift,[np.sign(a[1])*-.25,0,1]); q = np.vstack([q,down]); q = go(q); k = np.r_[np.linspace(0,.25,9),.25+.75*s]; side = np.cross(out,[0,1,0]); f = L*2.5*k
        q = q+np.outer(amp*sm(.15,.5,k)*np.sin(f*2.1+h0),side)+np.outer(amp*.7*sm(.15,.5,k)*np.cos(f*2.1+h0),out)
        for _ in range(3):                                              # rest on the sweatshirt instead of passing through
            dd,j = tree.query(q); j = us[j]; dep = ((q-ts[j])*tn[j]).sum(1); push = np.where((dd<.9)&(np.arange(len(q))>8),np.maximum(.10+.12*off-dep,0),0); q = q+tn[j]*push[:,None]
        q[9:] = ndi.gaussian_filter1d(q,1.0,axis=0,mode='nearest')[9:]; paths.append(q); wid.append(w); fac.append(out)
    Lh = o['length']
    for ta,tp in o.get('tails',()):                    # pigtails, or one sprout on top
        root = sc(ta,tp,.12); out = norm(root-hat.c); up = V(0,1,0); fall = 1. if len(o['tails'])>1 else .62
        for j in range(26):
            a = r.uniform(0,6.28); sd = norm(np.cross(out,[0,0,1.]) if abs(out[2])<.9 else V(1,0,0)); sp = np.cos(a)*sd+np.sin(a)*np.cross(out,sd); k = np.linspace(0,1,35); m = r.uniform(.35,1); pig = len(o['tails'])>1
            if pig: q = root+np.outer(np.sin(np.minimum(k*2.6,1.57))*.62*(.55+.45*m),out)+np.outer(.06+.24*np.sin(k*2.75)*m,sp)-np.outer(1.45*r.uniform(.85,1.05)*k**1.35,up)+np.outer(.05*np.sin(k*9+a*.3),[0,0,1])
            else: q = root+np.outer(.62*np.sin(k*1.9)*r.uniform(.8,1.1),out)+np.outer(.05+.50*m*k**1.5,sp)-np.outer(.35*m*k**2.5,up)
            paths.append(go(q)); wid.append(.13); fac.append(hd[:3,:3]@sp)
        cyc = np.linspace(0,2*np.pi,25); sd = norm(np.cross(out,[0,0,1.]) if abs(out[2])<.9 else V(1,0,0)); q = tube(go(root+out*.13+.14*(np.outer(np.cos(cyc),sd)+np.outer(np.sin(cyc),np.cross(out,sd)))),.045,8); G.part('hair_tie%d'%len(paths),q,G.material('tie',.6,color=(*hexc(o['shoe'])**2.2,1)),q.v*.1)
    for layer,(cnt,off) in enumerate(((46,.07),(46,.13),(40,.19))):
        for j in range(cnt):
            s = 1 if j%2 else -1; f = (j//2+.5+r.uniform(-.3,.3))/(cnt/2); a1 = s*((1.98+f*1.16) if kid else (1.42+f*1.72)); a0 = s*(.25+f*2.6)
            fr = f<.5; st = (.76+1.5*f+.05*r.random()) if fr else 1.55; a0 = s*.02 if fr else s*(.4+f*2.4)
            lock((a0,a1),st,-.05-.25*f,off+.03*r.random(),.30+.10*r.random(),Lh*(.82+.2*r.random())*(1-.10*layer),.24+.07*r.random(),(1.1 if f<.38 else 0)*(1-f),(.75 if kid else .62) if fr else 1.)
    for s in (-1,1):                                   # hair over the temples, framing the face
        for j in range(0 if kid else 12): lock((s*.02,s*(1.12+.045*j)),.70+.04*j,.05,.10+.012*j,.20,Lh*(.7+.25*r.random()),.22,1.0,.55)
        if o['halfup']:
            for j in range(3): lock((s*.55,s*(1.02+.05*j)),.95,.15,.16,.055,1.7+.5*j,.12,.5)
    hm = G.material('hair',.48,map=o.get('streak',lambda i:i)(strands(*o['hair'])),alpha='MASK',two=True,cutoff=.42,size=512); p = locks(paths,wid,fac,go(hat.c[None])[0]); G.part('hair',p,hm,p.v*.1)
    a = np.linspace(0,2*np.pi,72,endpoint=False); rim = lambda a: .97*sm(-.05,.72,np.cos(a))-.10+.08*sm(.93,1,np.cos(a)); hat2 = Hat(v,eye,rim,True); ph = hat2.phi0(a); rows = [hat2.at(a,ph+(np.pi/2-ph)*t,.06*sm(0,.12,t)+.015) for t in np.linspace(0,1,22)]; cap = grid(np.array(rows),16,1); cap.v = go(cap.v); ca = np.asarray(strands(o['hair'][0],o['hair'][0],512,5)).copy(); ca[...,3] = 255; G.part('hair_cap',cap,G.material('hair_cap',.85,map=Image.fromarray(ca[...,:3]),two=True,size=512),cap.v*.1)
    if o['halfup']:                                    # upper hair swept back into a loose twist
        for s in (-1,1):
            for j in range(7): x = np.linspace(0,1,24); aa = s*(.04+.13*j+x*(np.pi-.16-.13*j)); pp = .85-.065*j+.22*np.sin(np.pi*x)*(1-.1*j)-x*(.45-.09*j); paths2 = go(np.array([sc(y,z,.15+.05*np.sin(np.pi*q)+.02*(j%2)) for y,z,q in zip(aa,pp,x)])); q = locks([paths2],[.24],[V(0,.5,0)+norm(paths2[12]-go(hat.c[None])[0])]); G.part('hair_back%d%d'%(s,j),q,hm,q.v*.1)
        k = np.linspace(0,1,40); c0 = go(sc(np.pi,.62,.24)[None])[0]; q = tube(c0+np.stack([.20*np.cos(k*12.5)*(1-.4*k),.17*np.sin(k*12.5)*(1-.4*k),-.16*k],-1),.10,10); G.part('twist',q,hm,q.v*.1)
    if kid:
        k = o['tall']/(np.ptp(v[bod][:,1])*.1)
        for nd in G.nodes: nd['scale'] = [k]*3
    G.save(path); tri = sum(G.acc[m['primitives'][0]['indices']]['count'] for m in G.meshes)//3; print(os.path.basename(path),round(os.path.getsize(path)/1e6,1),'MB',tri,'triangles')
if __name__=='__main__':
    for n in map(int,sys.argv[1:] or (1,2,3,4)): build(n,os.path.join(os.path.dirname(os.path.abspath(__file__)),'%s%d%s.glb'%('wife' if n<3 else 'girl',n if n<3 else n-2,os.environ.get('TAG',''))))
