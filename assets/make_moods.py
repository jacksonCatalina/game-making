"""Extra poses for the cutscenes: the guys standing / cheering, the wives mad.  python make_moods.py OUT [names]"""
import sys, os, json; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(HERE,d) for d in ('guys','wives')]
OUT = sys.argv[1]; name = sys.argv[2]
X = 'expression/units/caucasian/'
if name.startswith('mad'):
    os.environ['MOD'] = json.dumps({'mouth-corner-puller':0,'mouth/mouth-angles-up':0,'mouth/mouth-angles-down':.9,'mouth-open':.62,'mouth-depression':.55,'mouth-retraction':.35,'mouth-part-later':.4,'eyebrows-left-down':1.,'eyebrows-right-down':1.,'eyebrows-left-extern-up':.8,'eyebrows-right-extern-up':.8,'eye-left-opened-up':.55,'eye-right-opened-up':.55,'eye-left-slit':0,'eye-right-slit':0,'nose-left-elevation':.5,'nose-right-elevation':.5,'mouth-compression':0,'mouth/mouth-lowerlip-middle-up':0,'mouth-elevation':.1})
import make_guys as g, make_gals as w
from make_guys import V, aim, turn
def arms(up, lo, up2=None, lo2=None):
    def f(W,H,i):
        for s,c,u,l in ((1,'l',up,lo),(-1,'r',up2 or up,lo2 or lo)):
            W['clavicle_'+c] = turn((0,0,1),s*(14 if u[1]>0 else -3))
            W['upperarm_'+c] = aim(H[i['lowerarm_'+c]]-H[i['upperarm_'+c]],V(s*u[0],u[1],u[2])); R = aim(H[i['hand_'+c]]-H[i['lowerarm_'+c]],V(s*l[0],l[1],l[2])); W['lowerarm_'+c] = R
            for k in list(W):
                if k.endswith('_'+c) and k.split('_')[0] in ('hand','index','middle','ring','pinky','thumb'): del W[k]
            d = {'hand_'+c:R}
            for n,a in zip(('index','middle','ring','pinky'),(1,1,1,1)):
                for j in (1,2,3): d[f'{n}_0{j}_{c}'] = R
            W.update(d)
    return f
if name.startswith('mad'):
    n = int(name[3]); w.TWEAK[0] = arms((.85,-1,-.35),(-.75,-.55,.5)) if n==1 else arms((.85,-1,-.35),(-.75,-.55,.5),(.35,-1,.5),(-.05,.75,1.)); w.build(n,os.path.join(OUT,name+'.glb'))
elif name[:3] in ('gun','fal'):                         # shotgunning (can to the mouth) and waterfalling (can poured from above); right hand on the can
    import numpy as np; from make_guys import frame, norm, ik
    n = int(name[-1]); fall = name.startswith('fall'); o = g.GUY[n]; b = lambda k,x: o['shape'].__setitem__(X+k,x); INFO = {}
    for k,x in ((('mouth-open',1.),('mouth-depression',.7),('mouth-elevation',.5),('mouth-corner-puller',0),('eye-left-slit',.3),('eye-right-slit',.3)) if fall else (('mouth-open',.55),('mouth-corner-puller',0),('mouth-compression',0),('eyebrows-left-up',.8),('eyebrows-right-up',.8))): b(k,x)
    def drink(W,H,i):
        back = 46 if fall else 17; Rn, Rh = turn((1,0,0),-back*.35), turn((1,0,0),-back); W['neck_01'] = Rn; W['head'] = Rh
        hp = H[i['neck_01']]+Rn@(H[i['head']]-H[i['neck_01']]); m = hp+Rh@V(*MOUTH); fw = Rh@V(0,0,1)
        A = norm(V(.30,-.80,-.52)) if fall else norm(V(0,.93,.36)); c = m+(V(-.45,2.3,.75) if fall else fw*.36+V(0,.32,0)); face = norm(V(-.15,.55,.8)-(V(-.15,.55,.8)@A)*A) if fall else norm(V(-.35,-.2,1)-(V(-.35,-.2,1)@A)*A)
        nrm = -face; d = norm(np.cross(A,face)); d = d if d[0]>0 else -d; palm = c+face*.46; INFO.update(m=m,c=c,A=A,f=fw); s, q = -1, 'r'; rest = lambda k: H[i[k+'_'+q]]
        d0 = rest('middle_01')-rest('hand'); n0 = np.cross(rest('index_01')-rest('hand'),rest('pinky_01')-rest('hand')); n0 = n0 if n0[1]<0 else -n0
        Wh = frame(d,nrm)@frame(d0,n0).T; wr = palm-Wh@(d0*.72); W['clavicle_r'] = turn((0,0,1),-(16 if fall else 5)); sh = rest('clavicle')+W['clavicle_r']@(rest('upperarm')-rest('clavicle'))
        el, wr = ik(sh,wr,np.linalg.norm(rest('lowerarm')-rest('upperarm')),np.linalg.norm(rest('hand')-rest('lowerarm')),V(-1,-.35 if fall else -.9,.25)); W['upperarm_r'] = aim(rest('lowerarm')-rest('upperarm'),el-sh); W['lowerarm_r'] = aim(rest('hand')-rest('lowerarm'),wr-el); W['hand_r'] = Wh; ax = np.cross(d,nrm)
        for f in ('index','middle','ring','pinky'):
            for j,a in ((1,38),(2,98),(3,140)): W[f'{f}_0{j}_r'] = turn(ax,a)@Wh
        t0 = rest('thumb_03')-rest('thumb_01'); R = aim(Wh@t0,norm(d*.35+nrm*.9+A*(-.15 if fall else .15)))@Wh
        for j in (1,2,3): W[f'thumb_0{j}_r'] = R
        if fall: W['spine_03'] = turn((1,0,0),-5)
    MOUTH = (0,.26,1.30); w.TWEAK[0] = drink
    g.seated = lambda rig,spec: (w.stand(rig,spec['sole'],.38 if n==1 else .32),None,None); save = g.GLB.save
    def s2(G,path):
        G.nodes[:] = [q for q in G.nodes if q.get('name')!='grip']; save(G,path)
        import struct; B = open(path,'rb').read(); L = struct.unpack('<I',B[12:16])[0]; J = json.loads(B[20:20+L]); q = next(z for z in J['nodes'] if z.get('name')=='teeth'); P = J['meshes'][q['mesh']]['primitives'][0]['attributes']['POSITION']; a = J['accessors'][P]; t = (np.array(a['min'])+np.array(a['max']))/2
        sh = t*10-(INFO['m']-INFO['f']*.14); sh[0] = sh[2] = 0; print('CAN',name,((INFO['c']+sh)/10).round(4).tolist(),'MOUTH',((INFO['m']+sh)/10).round(4).tolist(),INFO['A'].round(3).tolist(),end=' '); print(name,'teeth',t.round(3).tolist(),'mouth',INFO['m'].round(3).tolist(),'can',INFO['c'].round(3).tolist(),'axis',INFO['A'].round(3).tolist())
    g.GLB.save = s2; g.build(n,os.path.join(OUT,name+'.glb'))
else:
    n = int(name[-1]); cheer = name.startswith('cheer'); o = g.GUY[n]; b = lambda k,x: o['shape'].__setitem__(X+k,x)
    if cheer:
        w.TWEAK[0] = arms((.55,1,.12),(.12,1,.18)); b('mouth-open',1.); b('mouth-corner-puller',.8); b('mouth-elevation',.4); b('mouth-depression',.5); b('eyebrows-left-up',.8); b('eyebrows-right-up',.8)
    if name.startswith('hold'):                          # grip and grin: both forearms out, fish across the hands
        w.TWEAK[0] = arms((.42,-1,.30),(-.02,.12,1.)); b('mouth-corner-puller',1.); b('mouth-open',.35); b('mouth-elevation',.5); b('eyebrows-left-up',.5); b('eyebrows-right-up',.5)
    g.seated = lambda rig,spec: (w.stand(rig,spec['sole'],.38 if n==1 else .32),None,None)
    save = g.GLB.save
    def s2(G,path): G.nodes[:] = [q for q in G.nodes if q.get('name')!='grip']; save(G,path)
    g.GLB.save = s2; g.build(n,os.path.join(OUT,name+'.glb'))
