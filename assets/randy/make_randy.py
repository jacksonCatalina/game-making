"""Builds Randy, who shows up selling a used snowmobile. Made-up person, same CC0 data as make_guys.py.  python make_randy.py"""
import sys, os; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(HERE,"..",d) for d in ("guys","wives")]
import make_guys as g, make_gals as w
from make_guys import *
A,B,C = 'male-young-averagemuscle-averageweight','male-old-averagemuscle-averageweight','male-old-averagemuscle-maxweight'
def art(W,H):
    c = Image.new('RGB',(W,H),(238,232,214)); D = ImageDraw.Draw(c); D.rectangle((14,14,W-14,H-14),outline=(30,32,36),width=16); f = lambda z: font(z,('DejaVuSans-Bold.ttf',))
    D.text((W/2,H*.27),"RANDY'S",font=f(200),fill=(170,30,24),anchor='mm'); D.text((W/2,H*.52),'SLEDS',font=f(230),fill=(30,32,36),anchor='mm'); D.text((W/2,H*.78),'"SHE RUNS"',font=f(125),fill=(30,32,36),anchor='mm'); return c
def extra(G,rig,M,hat,eye,my,u,put):                    # handlebar moustache and a gray mullet
    hd = M[rig.i['head']]; go = lambda p: p@hd[:3,:3].T+hd[:3,3]; r = np.random.default_rng(3); st = lambda a,b,s: w.strands(a,b,256,s)
    v = CUR['v']; body_ = np.unique(BF[BG=='body']); face = v[body_]; tree = cKDTree(face[:,:2]+0)
    def zf(x,y): d = np.hypot(face[:,0]-x,face[:,1]-y)+9*(face[:,2]<.6); return face[np.argsort(d)[:3],2].mean()
    P,W_,F = [],[],[]
    for s in (-1,1):
        for j in range(16):
            k = np.linspace(0,1,14); y0 = my+.27*u-.07*u*(j%4)/3; x = s*(.03+k*(.60+.05*r.random())*u); y = y0-.40*u*k**1.7+.10*u*(k>.8)*(k-.8)/.2-.02*(j%3); z = np.array([zf(a,b) for a,b in zip(x,y)]); z = ndi.gaussian_filter1d(np.maximum(z,z.max()-.32),2)+.05+.03*np.sin(np.pi*k)+.012*(j%3); P.append(go(np.c_[x,y,z])); W_.append(.085); F.append(hd[:3,:3]@V(s*.3,0,1.))
    p = w.locks(P,W_,F); G.part('moustache',p,G.material('moustache',.8,map=st('8d857a','b9b2a6',4),alpha='MASK',two=True,cutoff=.4,size=256),p.v*.1)
    P,W_,F = [],[],[]
    for l in range(3):
        for j in range(30):
            a = np.pi+(j/29-.5)*2.5; k = np.linspace(0,1,24); q = hat.at(np.full(24,a),np.interp(k,[0,.3,1],[.12,-.35,-.6]),.04+.04*l); out = V(np.sin(a),0,np.cos(a)); m = k>.3; q[m] = q[np.argmax(m)]+np.outer((k[m]-.3),V(0,-1.75*r.uniform(.8,1.05),0))+np.outer(.30*np.sin((k[m]-.3)*2.6),out)+np.outer(.05*np.sin(k[m]*9+a*3),[1,0,0]); P.append(go(q)); W_.append(.17); F.append(hd[:3,:3]@out)
    p = w.locks(P,W_,F); G.part('mullet',p,G.material('mullet',.75,map=st('6f675d','a59d91',6),alpha='MASK',two=True,cutoff=.4,size=512),p.v*.1); G.nodes[:] = [q for q in G.nodes if q['name']!='grip']
CUR = {}
g.GUY[3] = dict(shape={'macrodetails/caucasian-male-young':.55,'macrodetails/caucasian-male-old':.45,'macrodetails/universal-'+A:.45,'macrodetails/universal-'+B:.2,'macrodetails/universal-'+C:.35,
    **both({'head/head-fat-incr':.25,'nose/nose-scale-vert-incr':.25,'nose/nose-point-width-incr':.6,'nose/nose-volume-incr':.4,'eyes/*-eye-bag-incr':.3,'cheek/*-cheek-volume-incr':.3,'ears/*-ear-wing-incr':.4,X+'mouth-corner-puller':.8,X+'mouth-open':.10,X+'mouth-elevation':.2,X+'eye-left-slit':.3,X+'eye-right-slit':.1,X+'eyebrows-left-up':.6})},
    skinfile='skin_middleage_caucasian_male.jpg', coat='23262b', felt=(.86,.17,.012,1), tee=(.42,.05,.04,1), art=art, extra=extra, pose={}, shoes='shoes03', shoec=(.42,.36,.30,1), buck=0, hair=None, brow='eyebrow009', browc='8a8175', eyes='eyes_blue.png', beard=('8f877c',.5))
def seated(rig, spec): return w.stand(rig,spec['sole'],.40,True), None, None
g.seated = seated; shape0 = g.shape
def shape_(t): CUR['v'] = shape0(t); return CUR['v']
g.shape = shape_
if __name__=='__main__': g.build(3,os.path.join(os.path.dirname(os.path.abspath(__file__)),'randy.glb'))
