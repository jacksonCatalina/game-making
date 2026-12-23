"""Reads the CC0 MakeHuman data (body shapes, skeleton, hair, clothes) and builds posed people from it."""
import gzip, json, os, struct
import numpy as np
from PIL import Image
# Data (not in this repo; both CC0): unzip the Python wheel "anny" to $HUMAN_DATA/anny_x, and unpack
# the npm package "ara3d-data" to $HUMAN_DATA/npm/ara3d-data/package. Then: python make_guys.py [1|2]
D = os.environ.get('HUMAN_DATA', 'human_data')
MP = D+'/anny_x/anny/data/mpfb2/'; AR = D+'/npm/ara3d-data/package/assets/'
norm = lambda v: v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)

def load_base():
    vs, uv, faces, fuv, grp, g = [], [], [], [], [], ''
    names = []
    for l in open(MP+'3dobjs/base.obj'):
        t = l.split()
        if not t: continue
        if t[0]=='v': vs.append(t[1:4])
        elif t[0]=='vt': uv.append(t[1:3])
        elif t[0]=='g': g = t[1]
        elif t[0]=='f':
            q = [tuple(map(int,s.split('/')[:2])) for s in t[1:]]
            faces.append([a-1 for a,_ in q]+[q[0][0]-1]*(4-len(q))); fuv.append([b-1 for _,b in q]+[q[0][1]-1]*(4-len(q))); names.append(g)
    return np.array(vs,float), np.array(uv,float), np.array(faces), np.array(fuv), np.array(names)
BV, BUV, BF, BFUV, BG = load_base()
GROUPS = json.load(open(MP+'mesh_metadata/basemesh_vertex_groups.json'))
CAT = json.load(open(AR+'catalog.json'))

def target(name):
    d = np.zeros_like(BV)
    for l in gzip.open(MP+'targets/'+name+'.target.gz','rt'):
        t = l.split()
        if len(t)==4 and t[0][0]!='#': d[int(t[0])] = [float(x) for x in t[1:]]
    return d
def shape(targets):
    v = BV.copy()
    for k,w in targets.items(): v += w*target(k)
    return v
def pack(f):
    b = gzip.decompress(open(AR+f,'rb').read()); n = struct.unpack('<I',b[4:8])[0]; h = json.loads(b[8:8+n]); o = (8+n+3)//4*4
    T = {'Uint32Array':'<u4','Float32Array':'<f4','Uint8Array':'u1','Uint16Array':'<u2','Int16Array':'<i2'}
    return h['meta'], {a['name']: np.frombuffer(b,T[a['type']],a['length'],o+a['offset']) for a in h['arrays']}

class Rig:
    def __init__(s, v):
        r = json.load(open(MP+'rigs/standard/rig.game_engine.json')); s.bones = r.get('bones',r); w = json.load(open(MP+'rigs/standard/weights.game_engine.json'))['weights']
        s.names = list(s.bones); s.i = {n:k for k,n in enumerate(s.names)}
        s.head = np.array([s.joint(v,s.bones[n]['head']) for n in s.names]); s.tail = np.array([s.joint(v,s.bones[n]['tail']) for n in s.names])
        s.par = [s.i.get(s.bones[n]['parent'],-1) for n in s.names]
        s.W = np.zeros((len(v),len(s.names)))
        for n,q in w.items():
            if not q: continue
            q = np.array(q); s.W[q[:,0].astype(int),s.i[n]] = q[:,1]
        s.W /= np.maximum(s.W.sum(1,keepdims=True),1e-9)
        s.order = []; todo = list(range(len(s.names)))
        while todo:
            for k in list(todo):
                if s.par[k]<0 or s.par[k] in s.order: s.order.append(k); todo.remove(k)
    def joint(s, v, j):
        if j['strategy']=='CUBE': return v[np.unique(BF[BG==j['cube_name']])].mean(0)
        if j['strategy']=='MEAN': return v[j['vertex_indices']].mean(0)
        if j['strategy']=='VERTEX': return v[j['vertex_index']]
        raise ValueError(j)
    def pose(s, rot, root=(0,0,0)):
        """rot: bone -> world-space 3x3 turn applied on top of its parent's. Returns one 3x4 matrix per bone."""
        M = [None]*len(s.names)
        for k in s.order:
            R = rot.get(s.names[k], np.eye(3)); h = s.head[k]
            A = np.eye(4); A[:3,:3] = R; A[:3,3] = h-R@h
            P = M[s.par[k]] if s.par[k]>=0 else np.array([[1,0,0,root[0]],[0,1,0,root[1]],[0,0,1,root[2]],[0,0,0,1.]])
            M[k] = P@A
        return np.array(M)
def skin(v, W, M):
    T = np.einsum('vb,bij->vij', W, M); return np.einsum('vij,vj->vi', T[:,:3,:3], v)+T[:,:3,3]
def aim(a, b):                                        # shortest turn taking direction a to b
    a, b = norm(np.asarray(a,float)), norm(np.asarray(b,float)); c = np.cross(a,b); k = a@b; K = np.array([[0,-c[2],c[1]],[c[2],0,-c[0]],[-c[1],c[0],0]])
    return np.eye(3)+K+K@K/(1+k)
def turn(axis, deg):
    a = norm(np.asarray(axis,float)); t = np.radians(deg); K = np.array([[0,-a[2],a[1]],[a[2],0,-a[0]],[-a[1],a[0],0]]); return np.eye(3)+np.sin(t)*K+(1-np.cos(t))*K@K

class Part:                                           # mesh with a uv per corner
    def __init__(s, v, f, uv, fuv, W=None, dele=()): s.v, s.f, s.uv, s.fuv, s.W, s.dele = v, f, uv, fuv, W, dele
def fit(file, v, rig):
    m, a = pack(file); refs = a['refs'].reshape(-1,3).astype(int); w = a['weights'].reshape(-1,3); o = a['offsets'].reshape(-1,3)
    sc = np.array([abs(v[p][i]-v[q][i])/d for i,(p,q,d) in enumerate(m['scale'])]) if m.get('scale') else np.ones(3)
    n = len(a['faceSizes']); assert (a['faceSizes']==4).all() or True
    f, fu, k = [], [], 0
    for z in a['faceSizes'].tolist():
        q = list(range(k,k+z)); q += [q[0]]*(4-z); f.append(a['faceVerts'][q]); fu.append(a['faceUVs'][q]); k += z
    P = (v[refs]*w[...,None]).sum(1)+o*sc; W = (rig.W[refs]*np.abs(w[...,None])).sum(1); W /= np.maximum(W.sum(1,keepdims=True),1e-9)
    return Part(P, np.array(f).astype(int), a['uvs'].reshape(-1,2).astype(float), np.array(fu).astype(int), W, a['deleteVerts'])
def body(v, rig, hide=()):
    keep = BG=='body'
    if len(hide):
        h = np.zeros(len(v),bool); h[np.asarray(hide,int)] = True; keep &= ~h[BF].all(1)
    return Part(v, BF[keep], BUV, BFUV[keep], rig.W)
def tris(f): return np.concatenate([f[:,[0,1,2]], f[:,[0,2,3]]])[lambda t=None: slice(None)]  if False else (lambda t: t[(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2])])(np.concatenate([f[:,[0,1,2]],f[:,[0,2,3]]]))
def normals(v, t):
    n = np.zeros_like(v); c = np.cross(v[t[:,1]]-v[t[:,0]], v[t[:,2]]-v[t[:,0]])
    for i in range(3): np.add.at(n, t[:,i], c)
    return norm(n)
def subdivide(p):                                     # Catmull-Clark, keeps uvs and weights
    f, fu = p.f, p.fuv; nv, nu = len(p.v), len(p.uv); tri = f[:,3]==f[:,0]; cnt = np.where(tri,3,4)[:,None]; mask = np.ones((len(f),4)); mask[tri,3] = 0
    def split(A, F, smooth):
        fc = (A[F]*mask[...,None]).sum(1)/cnt
        a = F; b = np.roll(F,-1,1).copy(); b[tri,2] = F[tri,0]
        e = np.sort(np.stack([a,b],-1),-1).reshape(-1,2); ok = mask.reshape(-1)>0; E, inv = np.unique(e[ok],axis=0,return_inverse=True); inv = inv.reshape(-1)
        ei = np.full(len(e),0); ei[ok] = inv; ei = ei.reshape(-1,4); fi = np.repeat(np.arange(len(F)),4)[ok]
        mid = A[E].mean(1); c = np.bincount(inv,minlength=len(E)); out = A
        if smooth:
            s = np.zeros_like(mid); np.add.at(s,inv,fc[fi]); inn = c==2; em = mid.copy(); em[inn] = (A[E[inn]].sum(1)+s[inn])/4
            n = np.zeros(len(A)); Q = np.zeros_like(A); R = np.zeros_like(A); ne = np.zeros(len(A)); r, cc = np.nonzero(mask); np.add.at(Q,F[r,cc],fc[r]); np.add.at(n,F[r,cc],1)
            for k in (0,1): np.add.at(R,E[:,k],mid); np.add.at(ne,E[:,k],1)
            out = A.copy(); g = (n>0); out[g] = ((Q/np.maximum(n,1)[:,None])+2*R/np.maximum(ne,1)[:,None]+(n-3)[:,None]*A)[g]/n[g,None]
            bd = np.zeros(len(A),bool); bd[E[~inn].ravel()] = True; B = np.zeros_like(A); nb = np.zeros(len(A))
            for k in (0,1): np.add.at(B,E[~inn][:,k],mid[~inn]); np.add.at(nb,E[~inn][:,k],1)
            out[bd] = .5*A[bd]+.5*B[bd]/np.maximum(nb[bd],1)[:,None]; mid = em
        return np.vstack([out,mid,fc]), ei
    k = 0 if p.W is None else p.W.shape[1]; 
    V, ei = split(p.v,f,True); U, eu = split(p.uv,fu,False); W = None
    if k: W, _ = split(p.W,f,False)
    def quads(F, ei, n0, ne):
        o = []; fi = np.arange(len(F))+n0+ne; pr = np.roll(ei,1,1).copy(); pr[tri,0] = ei[tri,2]
        for c in range(4):
            m = mask[:,c]>0; o.append(np.stack([F[m,c], ei[m,c]+n0, fi[m], pr[m,c]+n0],1))
        return np.vstack(o)
    q = Part(V, quads(f,ei,nv,len(V)-nv-len(f)), U, quads(fu,eu,nu,len(U)-nu-len(f)), W, p.dele); return q

class GLB:
    def __init__(s): s.bin = b''; s.acc, s.views, s.mats, s.tex, s.img, s.prims, s.nodes, s.meshes, s.cache = [],[],[],[],[],[],[],[],{}
    def view(s, b, target=None):
        s.bin += b'\0'*(-len(s.bin)%4); v = {'buffer':0,'byteOffset':len(s.bin),'byteLength':len(b)}; s.bin += b
        if target: v['target'] = target
        s.views.append(v); return len(s.views)-1
    def access(s, a, kind, comp, target, mm=False, **k):
        d = {'bufferView':s.view(a.tobytes(),target),'componentType':comp,'count':len(a),'type':kind,**k}
        if mm: d['min'], d['max'] = a.min(0).tolist(), a.max(0).tolist()
        s.acc.append(d); return len(s.acc)-1
    def image(s, im, size=None, q=85):
        if isinstance(im,str): im = Image.open(im)
        if size and max(im.size)>size: im = im.resize((size*im.width//max(im.size), size*im.height//max(im.size)), Image.LANCZOS)
        import io; b = io.BytesIO(); al = im.mode in ('RGBA','LA')
        if al: im.save(b,'PNG',optimize=True)
        else: im.convert('RGB').save(b,'JPEG',quality=q)
        s.img.append({'bufferView':s.view(b.getvalue()),'mimeType':'image/png' if al else 'image/jpeg'}); s.tex.append({'source':len(s.img)-1,'sampler':0}); return len(s.tex)-1
    def material(s, name, rough=.6, metal=0, color=(1,1,1,1), map=None, normal=None, size=1024, alpha=None, two=False, nscale=1, cutoff=.5):
        p = {'roughnessFactor':rough,'metallicFactor':metal,'baseColorFactor':list(color)}; m = {'name':name,'pbrMetallicRoughness':p}
        if map is not None: p['baseColorTexture'] = {'index':s.image(map,size)}
        if normal is not None: m['normalTexture'] = {'index':s.image(normal,size),'scale':nscale}
        if alpha: m['alphaMode'] = alpha
        if alpha=='MASK': m['alphaCutoff'] = cutoff
        if two: m['doubleSided'] = True
        s.mats.append(m); return len(s.mats)-1
    def add(s, name, v, t, mat, uv=None, n=None, col=None):
        if n is None: n = normals(v,t)
        u = np.unique(t); r = np.full(len(v),0); r[u] = np.arange(len(u)); t = r[t]
        at = {'POSITION':s.access(v[u].astype('<f4'),'VEC3',5126,34962,True),'NORMAL':s.access(n[u].astype('<f4'),'VEC3',5126,34962)}
        if uv is not None: at['TEXCOORD_0'] = s.access(np.c_[uv[u,0],1-uv[u,1]].astype('<f4'),'VEC2',5126,34962)
        if col is not None: c = np.clip(col[u]*255+.5,0,255).astype('u1'); at['COLOR_0'] = s.access(np.c_[c,np.full(len(c),255,'u1')],'VEC4',5121,34962,normalized=True)
        big = len(u)>65535; i = s.access(t.ravel().astype('<u4' if big else '<u2'),'SCALAR',5125 if big else 5123,34963)
        s.meshes.append({'name':name,'primitives':[{'attributes':at,'indices':i,'material':mat}]}); s.nodes.append({'mesh':len(s.meshes)-1,'name':name})
    def part(s, name, p, mat, v=None, col=None):       # split at uv seams, normals stay smooth
        v = p.v if v is None else v; n = normals(v,tris(p.f)); k = np.stack([p.f,p.fuv],-1).reshape(-1,2); u, inv = np.unique(k,axis=0,return_inverse=True)
        s.add(name, v[u[:,0]], tris(inv.reshape(-1,4)), mat, p.uv[u[:,1]], n[u[:,0]], None if col is None else col[u[:,0]])
    def save(s, path):
        s.bin += b'\0'*(-len(s.bin)%4)
        g = {'asset':{'version':'2.0'},'scene':0,'scenes':[{'nodes':list(range(len(s.nodes)))}],'nodes':s.nodes,'meshes':s.meshes,'materials':s.mats,'accessors':s.acc,'bufferViews':s.views,'buffers':[{'byteLength':len(s.bin)}],'samplers':[{'magFilter':9729,'minFilter':9987}]}
        if s.img: g['images'], g['textures'] = s.img, s.tex
        j = json.dumps(g).encode(); j += b' '*(-len(j)%4)
        open(path,'wb').write(struct.pack('<III',0x46546C67,2,28+len(j)+len(s.bin))+struct.pack('<II',len(j),0x4E4F534A)+j+struct.pack('<II',len(s.bin),0x4E4942)+s.bin)
def item(kind, id): return next(o for o in CAT[kind] if o['id']==id)
