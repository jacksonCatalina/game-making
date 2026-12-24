# ex.py in.glb out.npz : normalise mesh (y up, front +z, height 1)
import bpy,sys,numpy as np
a=sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=a[0])
ob=[o for o in bpy.data.objects if o.type=='MESH']
V=[];T=[];U=[];n=0
for o in ob:
  if len(o.data.polygons)>30000:
    bpy.context.view_layer.objects.active=o;import bmesh;bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5);bm.to_mesh(o.data);bm.free()
    q=o.modifiers.new('d','DECIMATE');q.ratio=24000/len(o.data.polygons);q.use_collapse_triangulate=True;bpy.ops.object.modifier_apply(modifier='d')
  m=o.data;m.calc_loop_triangles();M=np.array(o.matrix_world)
  v=np.empty(len(m.vertices)*3);m.vertices.foreach_get('co',v);v=v.reshape(-1,3)@M[:3,:3].T+M[:3,3]
  t=np.empty(len(m.loop_triangles)*3,int);m.loop_triangles.foreach_get('vertices',t);l=np.empty_like(t);m.loop_triangles.foreach_get('loops',l)
  uv=np.empty(len(m.loops)*2);m.uv_layers[0].data.foreach_get('uv',uv);uv=uv.reshape(-1,2)[l].reshape(-1,3,2)
  V.append(v);T.append(t.reshape(-1,3)+n);U.append(uv);n+=len(v)
V=np.concatenate(V);V=np.stack([V[:,0],V[:,2],-V[:,1]],1);T=np.concatenate(T);U=np.concatenate(U)
# weld by position
k=np.round(V*1e5).astype(int);_,i,inv=np.unique(k,axis=0,return_index=True,return_inverse=True);inv=inv.ravel();V=V[i];T=inv[T]
g=(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2]);T=T[g];U=U[g]
if len(a)>2 and a[2]!='0':
  r=np.radians(float(a[2]));c,s=np.cos(r),np.sin(r);V=V@np.array([[c,0,-s],[0,1,0],[s,0,c]])
lo,hi=V.min(0),V.max(0);V=(V-[(lo[0]+hi[0])/2,lo[1],(lo[2]+hi[2])/2])/(hi[1]-lo[1])
im=[i for i in bpy.data.images if i.size[0]>0][0];w,h=im.size;px=np.empty(w*h*4,'f');im.pixels.foreach_get(px)
np.savez(a[1],V=V,T=T,U=U,img=(px.reshape(h,w,4)[::-1,:,:3]*255).astype('u1'));print('OK',len(V),len(T),w,h,V.min(0),V.max(0))
