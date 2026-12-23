"""Builds Grandpa: red-sleeved hoodie, plaid pajama pants, a fistful of cash.  python make_grandpa.py OUT.glb   (same CC0 data as make_guys.py)"""
import sys, os; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(HERE,"..",d) for d in ("guys","wives")]
import make_guys as g, make_gals as w
from make_guys import *
from PIL import ImageFilter
A,B,C = 'male-young-averagemuscle-averageweight','male-old-averagemuscle-averageweight','male-old-averagemuscle-maxweight'
CUR = {}
def rig4(N=640):                                       # the print on the front: a made-up red 4x4 on a washed-out blue sky
    c = Image.new('RGB',(N,N),(203,204,208)); D = ImageDraw.Draw(c); s = N/100; R = lambda a,b,x,y,f,o=None,r=2: D.rounded_rectangle((a*s,b*s,x*s,y*s),r*s,f,o,int(.8*s))
    for i in range(26,0,-1): k = i/26; D.ellipse(((50-46*k)*s,(48-44*k)*s,(50+46*k)*s,(48+44*k)*s),fill=tuple(int(a*(k)+b*(1-k)) for a,b in zip((203,204,208),(140,176,208))))
    red,dk,bl = (186,34,36),(110,18,22),(28,30,34)
    R(28,22,72,46,(60,84,104),dk,3); R(31,25,69,43,(150,180,200)); D.ellipse((38*s,29*s,48*s,42*s),fill=(70,56,50)); D.ellipse((53*s,29*s,63*s,42*s),fill=(70,56,50)); D.line((74*s,2*s,70*s,46*s),fill=(90,96,104),width=int(1.4*s))
    R(20,45,80,70,red,dk,3); R(34,49,66,67,dk,None,2)
    for k in range(7): R(36.5+k*4.1,50.5,38.8+k*4.1,65.5,bl,None,1)
    for x in (22,69): D.ellipse((x*s,51*s,(x+9)*s,60*s),fill=(245,240,214),outline=bl,width=int(s))
    R(12,69,88,76,bl,None,2); R(10,60,24,96,bl,None,4); R(76,60,90,96,bl,None,4)
    for x in (10,76):
        for y in range(64,95,6): D.line((x*s+3,y*s,(x+14)*s-3,y*s),fill=(76,78,84),width=int(1.3*s))
    return np.asarray(c.filter(ImageFilter.GaussianBlur(1.2)),float)/255
def fleece(p, rig, N=1536):
    P = texmap(p,N); q = np.nan_to_num(P); x,y,z = np.abs(q[...,0]),q[...,1],q[...,2]; r = np.random.default_rng(8); H,i = rig.head,rig.i
    n = ndi.gaussian_filter(r.standard_normal((N,N)),(.6,2.2)); n /= n.std(); o = hexc('c9c9cc')*(1+.05*n[...,None]); art = rig4(); K = len(art)
    u,v = (q[...,0]+1.02)/2.04,(5.35-y)/2.2; k = (z>.2)&(u>0)&(u<1)&(v>0)&(v<1); t = art[(v[k]*(K-1)).astype(int),(u[k]*(K-1)).astype(int)]; o[k] = t*(.95+.05*n[k][:,None])
    red = hexc('b81f2b')*(1+.05*n[...,None]); slv = x>.62+(6.15-y)*.92; o[slv] = red[slv]
    a,b,c = (np.abs(H[i[k+'_l']][0])*V(1,0,0)+H[i[k+'_l']]*V(0,1,1) for k in ('upperarm','lowerarm','hand')); Q = np.stack([x,y,z],-1); t1 = ((Q-a)@(b-a))/((b-a)@(b-a)); t2 = ((Q-b)@(c-b))/((c-b)@(c-b))
    for m in (.70,.86): o[slv&(np.abs(t1-m)<.034)] = hexc('f1efec')
    o[slv&(t2>.86)] = (hexc('c9c9cc')*(1+.05*n[...,None]))[slv&(t2>.86)]; return Image.fromarray((np.clip(o,0,1)*255).astype('u1'))
def plaid(p, N=1536):
    P = texmap(p,N); q = np.nan_to_num(P); s = np.sign(q[...,0]+1e-6); a = np.arctan2(q[...,2]-.1,np.abs(q[...,0])-1.05)*1.05; U,Y = a+s*.2,q[...,1]; r = np.random.default_rng(3).standard_normal((N,N,1))*.05
    W_ = lambda t,c,w_,per: (np.abs((t-c+per/2)%per-per/2)<w_).astype(float)[...,None]; o = np.ones((N,N,3))*hexc('24355f')
    for t in (U,Y): m = W_(t,0,.25,1.05); o = o*(1-.62*m)+hexc('0d1016')*.62*m
    for t in (U,Y): m = W_(t,.52,.035,1.05); o = o*(1-.6*m)+hexc('5a78b4')*.6*m
    return Image.fromarray((np.clip(o*(1+r),0,1)*255).astype('u1'))
_e = g.emit; emit0 = lambda G,name,p,M,m,k=0,sub=0,bump=None: _e(G,name,p,M,m,k,sub,bump)
def emit(G,name,p,M,m,k=0,sub=0,bump=None):
    if name in ('cap','patch','brim','button','eyelet','tee'): return
    if name=='jacket':
        rig,v = CUR['rig'],CUR['v']; s = fit(item('outfits','male_casualsuit02')['file'],v,rig); l = comps(s); s = only(s,l==l[np.argmax(s.v[:,0])]); relax(s,4); N = normals(s.v,tris(s.f)); arm = sm(1.9,2.7,np.abs(s.v[:,0])); s.v = s.v+N*(.16-.06*arm+.17*sm(2.9,1.6,s.v[:,1])*(1-arm))[:,None]
        m = G.material('hoodie',.93,map=fleece(s,rig),normal=cloth_normal(),two=True,nscale=.5,size=1536); nk = np.hypot(s.v[:,0],s.v[:,2]-.1); CUR['s'] = s; s = only(s,~((s.v[:,1]>5.95)&(nk<1.12))); emit0(G,'hoodie',s,M,m,8,1,dict(amp=.06,f=1.3)); return
    if name=='hood':
        s = CUR['s']; p = hood(s,.50,.60); emit0(G,'hood',p,M,G.material('hood',.93,color=(*[c**2.2 for c in hexc('c3c3c7')],1),normal=cloth_normal(),two=True,nscale=.22)); cd = G.material('cord',.8,color=(.62,.62,.64,1))
        for sx in (-1,1):
            pts = []
            for j in range(5): x,y = sx*(.30-.02*j),5.98-.24*j; d = np.hypot(s.v[:,0]-x,s.v[:,1]-y)+9*(s.v[:,2]<.4); pts.append(V(x,y,s.v[np.argsort(d)[:4],2].max()+.09))
            t = tube(CubicPts(pts,24),.026); near(t,s); emit0(G,'cord%d'%sx,t,M,cd)
        return
    if name=='jeans':
        N = normals(p.v,tris(p.f)); p.v = p.v+N*(.10+.10*sm(-2,-6,p.v[:,1]))[:,None]; m = G.material('jeans',.95,map=plaid(p),normal=cloth_normal(seed=5),two=True,nscale=.7,size=1536)
    return emit0(G,name,p,M,m,k,sub,bump)
g.emit = emit
def extra(G,rig,M,hat,eye,my,u,put):
    hd = M[rig.i['head']]; go = lambda p: p@hd[:3,:3].T+hd[:3,3]; v = CUR['v']; st = lambda a,b,s: w.strands(a,b,256,s); r = np.random.default_rng(6)
    hr = fit(item('hair','short04')['file'],v,rig); c = hat.c; d = hr.v-c; rr = np.linalg.norm(d,axis=1); lim = hat.r(d/rr[:,None])+.035; hr.v = c+d*(np.where(rr>lim,lim+(rr-lim)*.35,rr)/rr)[:,None]; k = hr.v[:,1]>eye-.72; f = k[hr.f].all(1); hr.f,hr.fuv = hr.f[f],hr.fuv[f]; put('hair',hr,G.material('hair',.7,map=tint('hair_short04.png','a9a7a4'),alpha='MASK',two=True,cutoff=.4))
    # short whiskers standing off the painted beard: gray, darker over the lip
    body_ = np.unique(BF[BG=='body']); F = v[body_]; Nn = normals(v,tris(BF[BG=='body']))[body_]; q = (F-[0,my,0])/u; q[:,2] -= .3/u; m = beard_mask(q[None])[0]; k = np.where((m>.5)&(F[:,2]>-.1)&(q[:,1]<.42-.25*(np.abs(q[:,0])>.85)))[0]; T_ = np.abs(q[:,0]); T3 = cKDTree(F)
    for nm,sel,col in (('moustache',(F[k][:,1]>my+.10*u)&(T_[k]<.62),('3f3a35','6b655e',4)),('beardhair',~((F[k][:,1]>my+.10*u)&(T_[k]<.62)),('a5a19b','d9d6d1',5))):
        P,W_,Fc = [],[],[]; kk = k[sel]
        for j in kk:
            for _ in range(4 if nm=='beardhair' else 2):
                b = F[j]+r.normal(0,.05,3); n = norm(Nn[j]); dn = V(np.sign(b[0])*(.35 if nm=='moustache' else .08),-1,.12); dn = norm(dn-(dn@n)*n*.75); t = np.linspace(0,1,5)[:,None]; L = r.uniform(.09,.14)
                P.append(go(b-n*.012+dn*L*t+n*(.028*np.sin(np.pi*.6*t)))); W_.append(.05); Fc.append(hd[:3,:3]@n)
        if P: p = w.locks(P,W_,Fc); G.part(nm,p,G.material(nm,.85,map=st(*col),alpha='MASK',two=True,cutoff=.4,size=256),p.v*.1)
    # the cash
    i = rig.i; at = lambda n: (M[i[n]]@np.r_[rig.head[i[n]],1])[:3]; h0,h1 = at('hand_r'),at('middle_03_r'); cc = h0*.25+h1*.75
    bill = Image.new('RGB',(320,136),(196,204,170)); D = ImageDraw.Draw(bill); D.rectangle((6,6,313,129),outline=(70,104,72),width=6); D.ellipse((120,18,200,118),fill=(150,170,132),outline=(60,92,62),width=4); D.ellipse((143,36,177,80),fill=(92,112,86)); D.pieslice((130,72,190,140),180,360,fill=(92,112,86))
    for x,y in ((34,30),(286,30),(34,106),(286,106)): D.text((x,y),'20',font=font(30,('DejaVuSerif-Bold.ttf',)),fill=(48,84,54),anchor='mm')
    bm = G.material('cash',.8,map=bill,two=True,size=320); piv = cc+V(0,-.05,.12)
    for j in range(17):
        a = np.radians(-62+j*7.4); ax = norm(V(np.sin(a),np.cos(a),.10)); up = V(np.cos(a),-np.sin(a),0); X_ = np.linspace(-.15,1.5,7); Y_ = np.linspace(-.33,.33,3)
        p = grid(np.array([[piv+ax*x+up*y+V(0,0,.013*j+.05*np.sin(x*2+j)) for x in X_] for y in Y_]),1,1,False); G.part('cash%d'%j,p,bm,p.v*.1)
    G.nodes[:] = [q for q in G.nodes if q['name']!='grip']
g.GUY[4] = dict(shape={'macrodetails/caucasian-male-young':.45,'macrodetails/caucasian-male-old':.55,'macrodetails/universal-'+A:.40,'macrodetails/universal-'+B:.25,'macrodetails/universal-'+C:.35,
    **both({'head/head-rectangular':.35,'head/head-square':.2,'head/head-fat-incr':.3,'cheek/*-cheek-volume-incr':.3,'chin/chin-width-incr':.25,'nose/nose-scale-vert-incr':.1,'nose/nose-point-width-incr':.15,'eyes/*-eye-bag-incr':.1,'cheek/*-cheek-bones-incr':.2,'neck/neck-scale-horiz-incr':.25,'mouth/mouth-angles-up':.3,X+'mouth-corner-puller':1.,X+'mouth-open':.18,X+'mouth-elevation':.35,X+'eye-left-slit':.2,X+'eye-right-slit':.2,X+'eyebrows-left-up':.45,X+'eyebrows-right-up':.45})},
    skinfile='skin_middleage_caucasian_male.jpg', coat='c9c9cc', extra=extra, pose={}, shoes='shoes03', shoec=(.62,.48,.38,1), buck=0, hair=None, brow='eyebrow009', browc='4a423b', eyes='eyes_brown.png' if os.path.exists(g.T+'eyes_brown.png') else 'eyes_grey.png', beard=('b4b0a9',.95))
def seated(rig, spec): CUR['rig'] = rig; return w.stand(rig,spec['sole'],.42), None, None
g.seated = seated; shape0 = g.shape
def shape_(t): CUR['v'] = shape0(t); return CUR['v']
g.shape = shape_
def cashy(W,H,i):                                      # right forearm up, showing off the money
    s,c = -1,'r'; W['upperarm_r'] = aim(H[i['lowerarm_r']]-H[i['upperarm_r']],V(s*.36,-1,.10)); D = aim(H[i['hand_r']]-H[i['lowerarm_r']],V(s*.30,.42,1.)); W['lowerarm_r'] = D
    for f in ('hand','index','middle','ring','pinky','thumb'):
        for k in [k for k in W if k.startswith(f) and k.endswith('_r')]: del W[k]
    W['hand_r'] = D; ax = norm(D@V(0,.3,1))
    for f in ('index','middle','ring','pinky'):
        for j,a in ((1,35),(2,75),(3,105)): W[f'{f}_0{j}_r'] = turn(norm(np.cross(D@(H[i['middle_01_r']]-H[i['hand_r']]),V(-1,0,.2))),a)@D
w.TWEAK[0] = cashy
if __name__=='__main__': g.build(4,sys.argv[1])
