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
def print_blouse():                                    # tan print: loose brush lines, maroon leaves, white flowers with red middles
    from PIL import Image, ImageDraw; r = np.random.default_rng(11); N = 768; im = Image.new('RGB',(N,N),(192,140,102)); D = ImageDraw.Draw(im)
    def wrap(fn):
        for ox in (-N,0,N):
            for oy in (-N,0,N): fn(ox,oy)
    for k in range(38):
        x,y,a,R = *r.uniform(0,N,2),r.uniform(0,360),r.uniform(50,130); c = [(38,26,30),(238,205,128),(38,26,30),(120,34,36)][k%4]; n = 16 if k%4==3 else 7
        wrap(lambda ox,oy: (D.arc((x-R+ox,y-R+oy,x+R+ox,y+R+oy),a,a+130,(238,205,128),n+10),D.arc((x-R+ox,y-R+oy,x+R+ox,y+R+oy),a,a+130,c,n)))
    for k in range(9):
        x,y = (k%3+.5+r.uniform(-.2,.2))*N/3,(k//3+.5+r.uniform(-.2,.2))*N/3; t0 = r.uniform(0,6)
        def fl(ox,oy):
            for p in range(6): t = t0+p*1.047; px,py = x+ox+34*np.cos(t),y+oy+34*np.sin(t); D.ellipse((px-22,py-22,px+22,py+22),(246,238,226),(45,30,35),4)
            D.ellipse((x+ox-17,y+oy-17,x+ox+17,y+oy+17),(190,40,44),(60,20,24),3)
        wrap(fl)
    return np.asarray(im,float)/255
def paint(c,q,hipy):                                   # worn open over a navy top
    t = print_blouse(); N = len(t); x,y,z = q[...,0],q[...,1],q[...,2]; u = ((x+z*.8)/2.6*N).astype(int)%N; v = ((y+z*.35)/2.6*N).astype(int)%N; o = t[v,u]*(c/c.mean((0,1)))
    k = (z>0)&(np.abs(x)<.30+.05*np.sin(y*3)); e = (z>0)&(np.abs(np.abs(x)-.34-.05*np.sin(y*3))<.035); o[k] = np.array([.16,.21,.31]); o[e] = np.array([.93,.80,.52]); return o
def streak(i):                                         # gray coming in
    from PIL import Image; a = np.asarray(i,float).copy(); N = a.shape[1]; r = np.random.default_rng(4); m = np.repeat(r.random(N//6+1),6)[:N]; m = np.clip((np.convolve(m,np.ones(5)/5,'same')-.60)*5,0,1)*.6; g = a[...,:3].mean(2,keepdims=True)*1.5+14; a[...,:3] = a[...,:3]*(1-m[None,:,None])+g*np.array([1.,.98,.95])*m[None,:,None]; return Image.fromarray(np.clip(a,0,255).astype('u1'))
import numpy as np
w.GAL[5] = dict(shape={'macrodetails/caucasian-female-young':.62,'macrodetails/caucasian-female-old':.38,'macrodetails/universal-'+A:.7,'macrodetails/universal-'+B:.3,**both({'head/head-oval':.4,'cheek/*-cheek-volume-incr':.2,'cheek/*-cheek-bones-incr':.3,'chin/chin-width-decr':.1,'eyes/*-eye-scale-incr':.1,'mouth/mouth-scale-horiz-incr':.35,'mouth/mouth-angles-up':.6,X+'mouth-corner-puller':.9,X+'mouth-elevation':.4,X+'mouth-open':.12})},
    smile=0, eyes='eyes_blue.png', brow='eyebrow001', browc='5b4636', hair=('5e3f28','a07848'), length=3.3, halfup=1, skin=(1.04,.95,.89), freckles=.4, lip=(.78,.38,.38), lash=.8, top='cda07a', legs='38435c', loose=0, neck=0, shoe='c98aa0', paint=paint, streak=streak)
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
if name.startswith('grandma'):                         # a little older skin, sunglasses pushed up in her hair, gold hoops
    op = w.Image.open; old = g.T+'skin_old_caucasian_female.jpg'
    if os.path.exists(old): w.Image.open = lambda f,*a: w.Image.blend(op(f).convert('RGB'),op(old).convert('RGB').resize(op(f).size),.4) if str(f).endswith('skin_young_caucasian_female.jpg') else op(f,*a)
    save = g.GLB.save
    def s2(G,path):
        q = next(z for z in G.nodes if z.get('name')=='eyes'); a = G.acc[G.meshes[q['mesh']]['primitives'][0]['attributes']['POSITION']]; lo,hi = np.array(a['min'])*10,np.array(a['max'])*10; E = np.array([0,(lo[1]+hi[1])/2,hi[2]]); x = hi[0]-(hi[1]-lo[1])/2; t = np.linspace(0,2*np.pi,33); m = G.material('frames',.3,color=(.10,.05,.04,1)); gold = G.material('gold',.25,color=(.80,.52,.16,1))
        C = E+np.array([0,1.08,-.18]); th = np.radians(52); R = np.array([[1,0,0],[0,np.cos(th),np.sin(th)],[0,-np.sin(th),np.cos(th)]]); at = lambda p: np.asarray(p)@R.T+C   # leaned back on top of the head
        rx,ry,cx = .29,.23,.36; P = [np.stack([s*cx+rx*np.cos(t),ry*np.sin(t),0*t],-1) for s in (1,-1)]+[np.stack([np.linspace(-.08,.08,8),np.full(8,.06),np.full(8,.02)],-1)]
        for k,p in enumerate(P): p = g.tube(at(p),.032,10); G.part('brows_glasses%d'%k,p,m,p.v*.1)
        lens = G.material('lens',.12,color=(.035,.022,.02,1),two=True)
        for k,s in enumerate((1,-1)):
            rr = np.linspace(.02,1,6); p = g.grid(np.array([at(np.stack([s*cx+rx*f*np.cos(t),ry*f*np.sin(t),.03*(1-f*f)+0*t],-1)) for f in rr]),1,1); G.part('brows_lens%d'%k,p,lens,p.v*.1)
            a0,a1 = at([[s*(cx+rx),.08,0]])[0],E+np.array([s*.80,.05,-1.05]); u = np.linspace(0,1,14)[:,None]; p = g.tube(a0*(1-u)+a1*u+np.sin(np.pi*u)*np.array([s*.10,.10,0]),.028,8); G.part('brows_arm%d'%k,p,m,p.v*.1)
            h = E+np.array([s*.93,-.78,-.62]); p = g.tube(np.stack([h[0]+s*.14*np.cos(t),h[1]+.27*np.sin(t),h[2]+.17*np.cos(t)],-1),.026,8); G.part('brows_hoop%d'%k,p,gold,p.v*.1)
        save(G,path)
    g.GLB.save = s2
w.build(5 if name.startswith('grandma') else int(name[-1]),os.path.join(OUT,name+'.glb'))
