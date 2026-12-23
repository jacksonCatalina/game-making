"""Extra bodies for the wives' night out: them sitting, cheering and drinking, and Grandma.  python make_wives.py OUT name   (sit cheer hold gun fall + 1|2, grandma, grandma_mad)"""
import sys, os, json; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(HERE,d) for d in ('guys','wives')]
OUT, name = sys.argv[1:3]; mad = name.endswith('_mad')
MOD = {}
if name.startswith('cheer'): MOD = {'mouth-open':.75,'mouth-corner-puller':.9,'mouth-elevation':.5,'mouth-compression':0,'eyebrows-left-up':.6,'eyebrows-right-up':.6}
if name.startswith('hold'): MOD = {'mouth-open':.3,'mouth-corner-puller':1.,'mouth-elevation':.5,'mouth-compression':0,'eyebrows-left-up':.4,'eyebrows-right-up':.4}
if name.startswith('gun'): MOD = {'mouth-open':.5,'mouth-corner-puller':0,'mouth-elevation':0,'mouth-retraction':0,'mouth-compression':0,'eyebrows-left-up':.7,'eyebrows-right-up':.7}
if name.startswith('fall'): MOD = {'mouth-open':1.,'mouth-depression':.7,'mouth-corner-puller':0,'mouth-elevation':.5,'mouth-retraction':0,'mouth-compression':0,'eye-left-slit':.3,'eye-right-slit':.3}
if mad: MOD = {'mouth-corner-puller':0,'mouth/mouth-angles-up':0,'mouth/mouth-angles-down':.9,'mouth-open':.45,'mouth-depression':.5,'mouth-retraction':.3,'eyebrows-left-down':1.,'eyebrows-right-down':1.,'nose-left-elevation':.4,'nose-right-elevation':.4,'mouth-elevation':0}
os.environ['MOD'] = json.dumps(MOD)
import make_guys as g, make_gals as w
from make_guys import V, aim, turn, both
A,B = 'female-young-averagemuscle-averageweight','female-old-averagemuscle-averageweight'
X = 'expression/units/caucasian/'
w.GAL[5] = dict(shape={'macrodetails/caucasian-female-young':.22,'macrodetails/caucasian-female-old':.78,'macrodetails/universal-'+A:.4,'macrodetails/universal-'+B:.6,**both({'head/head-round':.4,'cheek/*-cheek-volume-incr':.3,'nose/nose-scale-vert-decr':.1,'nose/nose-point-width-incr':.3,'eyes/*-eye-scale-incr':.3,'mouth/mouth-angles-up':.5,X+'mouth-corner-puller':.6,X+'mouth-elevation':.2})},
    smile=0, eyes='eyes_blue.png', brow='eyebrow001', browc='a39c93', hair=('8f8a85','d9d5cf'), length=1.7, halfup=0, skin=(1.03,.95,.91), freckles=0, lip=(.76,.36,.38), lash=.4, top='7d4a78', legs='4a5166', loose=1, neck=1, shoe='c98aa0')
def hand(W,H,i,c,up,lo,s):
    W['upperarm_'+c] = aim(H[i['lowerarm_'+c]]-H[i['upperarm_'+c]],V(s*up[0],up[1],up[2])); R = aim(H[i['hand_'+c]]-H[i['lowerarm_'+c]],V(s*lo[0],lo[1],lo[2])); W['lowerarm_'+c] = R
    for f in ('hand','index','middle','ring','pinky','thumb'):
        for k in [k for k in W if k.startswith(f) and k.endswith('_'+c)]: del W[k]
    W['hand_'+c] = R
    for f in ('index','middle','ring','pinky'):
        for j in (1,2,3): W[f'{f}_0{j}_{c}'] = R
def tweak(W,H,i):
    if name.startswith('sit'):
        for s,c in ((1,'l'),(-1,'r')):
            W['thigh_'+c] = aim(H[i['calf_'+c]]-H[i['thigh_'+c]],V(s*.16,-.10,1)); W['calf_'+c] = aim(H[i['foot_'+c]]-H[i['calf_'+c]],V(s*.03,-1,-.12)); W['foot_'+c] = turn((0,1,0),s*9); W['ball_'+c] = W['foot_'+c]
            hand(W,H,i,c,(.22,-1,.18),(-.02,-.42,1.),s)
    if name.startswith('cheer'):
        for s,c in ((1,'l'),(-1,'r')): W['clavicle_'+c] = turn((0,0,1),s*14); hand(W,H,i,c,(.55,1,.12),(.12,1,.18),s)
    if name.startswith('hold'):
        for s,c in ((1,'l'),(-1,'r')): hand(W,H,i,c,(.42,-1,.30),(-.02,.12,1.),s)
    if mad:
        for s,c in ((1,'l'),(-1,'r')): hand(W,H,i,c,(.85,-1,-.35),(-.75,-.55,.5),s)
w.TWEAK[0] = tweak
if name[:3] in ('gun','fal'):                          # same can-to-mouth pose as the guys; print where the can and mouth end up
    import textwrap, struct, numpy as np; from make_guys import frame, norm, ik; fall = name.startswith('fall'); INFO = {}; MOUTH = (0,.26,1.22)
    src = open(os.path.join(HERE,'make_moods.py')).read(); exec(textwrap.dedent(src[src.index('    def drink('):src.index('    MOUTH =')])); w.TWEAK[0] = drink; save0 = g.GLB.save
    def s3(G,path):
        q = next((z for z in G.nodes if z.get('name')=='teeth'),None); sh = V(0,0,0)
        if q: a = G.acc[G.meshes[q['mesh']]['primitives'][0]['attributes']['POSITION']]; t = (np.array(a['min'])+np.array(a['max']))/2; sh = t*10-(INFO['m']-INFO['f']*.14); sh[0] = sh[2] = 0
        print('CAN',name,((INFO['c']+sh)/10).round(4).tolist(),INFO['A'].round(3).tolist(),((INFO['m']+sh)/10).round(4).tolist(),'shift',sh.round(3).tolist()); save0(G,path)
    g.GLB.save = s3
if name.startswith('grandma'):                         # older skin, and glasses sitting on the nose
    import numpy as np; op = w.Image.open; old = g.T+'skin_old_caucasian_female.jpg'
    if os.path.exists(old): w.Image.open = lambda f,*a: op(old if str(f).endswith('skin_young_caucasian_female.jpg') else f,*a)
    save = g.GLB.save
    def s2(G,path):
        q = next(z for z in G.nodes if z.get('name')=='eyes'); a = G.acc[G.meshes[q['mesh']]['primitives'][0]['attributes']['POSITION']]; lo,hi = np.array(a['min'])*10,np.array(a['max'])*10; y = (lo[1]+hi[1])/2-.03; z = hi[2]+.16; r = .20; x = hi[0]-(hi[1]-lo[1])/2; t = np.linspace(0,2*np.pi,33); m = G.material('frames',.35,color=(.45,.05,.10,1))
        P = [np.stack([s*x+r*1.15*np.cos(t),y+r*.92*np.sin(t),z+0*t],-1) for s in (1,-1)]+[np.stack([np.linspace(-(x-r*1.1),x-r*1.1,8),np.full(8,y+.05),np.full(8,z+.02)],-1)]+[np.stack([np.linspace(s*(x+r*1.12),s*(x+r*1.12+.17),10),np.full(10,y+.04),np.linspace(z,z-1.0,10)],-1) for s in (1,-1)]
        for k,p in enumerate(P): p = g.tube(p,.026,10); G.part('brows_glasses%d'%k,p,m,p.v*.1)
        save(G,path)
    g.GLB.save = s2
w.build(5 if name.startswith('grandma') else int(name[-1]),os.path.join(OUT,name+'.glb'))
