// Graphics settings. Fast: for old phones. Good: the normal look. Fancy: soft corner shading, glow, sharper shadows, extra lights.
import * as THREE from 'three';
export const NAMES = ['Fast', 'Good', 'Fancy', 'Ridiculous']; export const g = {level: 1}; try { const v = localStorage.getItem('hoiw_gfx'); if (v !== null) g.level = Math.min(3, Math.max(0, +v || 0)); } catch (e) {}
export let det = null;
let R, C = null, busy = false, rt, rtA, qs, qc, aoM, comp, W_ = 0, H_ = 0, P_ = 0; const extra = [];
export const init = r => { R = r; };
export const maxRatio = small => [small ? 1 : 1, small ? 1.5 : 2, 2, 2][g.level];
export const setLevel = n => { g.level = n; try { localStorage.setItem('hoiw_gfx', n); } catch (e) {} };
const GRADE = {uniforms: {tDiffuse: {value: null}}, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform sampler2D tDiffuse;varying vec2 v;void main(){vec4 c=texture2D(tDiffuse,v);vec2 d=v-.5;float l=dot(c.rgb,vec3(.3,.6,.1));c.rgb=mix(vec3(l),c.rgb,1.1);c.rgb+=vec3(-.012,0.,.022)*(1.-smoothstep(0.,.45,l))+vec3(.02,.008,-.012)*smoothstep(.55,1.,l);c.rgb*=1.-.36*dot(d,d);gl_FragColor=c;}'};
const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', AO = `uniform sampler2D d;uniform mat4 ip;uniform vec2 px;uniform float pr;varying vec2 v;
vec3 P(vec2 u){vec4 q=ip*vec4(vec3(u,texture2D(d,u).r)*2.-1.,1.);return q.xyz/q.w;}
void main(){vec3 p=P(v);if(p.z<-45.){gl_FragColor=vec4(1.);return;}vec3 r=P(v+vec2(px.x,0.))-p,l=p-P(v-vec2(px.x,0.)),t=P(v+vec2(0.,px.y))-p,b=p-P(v-vec2(0.,px.y));vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b));
float R=.34,o=0.,a=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00583))))*6.283;float s=min(.16,R*pr/-p.z*.5);for(int i=0;i<NS;i++){float k=(float(i)+.5)/float(NS);a+=2.4;vec2 u=v+vec2(cos(a)*px.x/px.y,sin(a))*s*k;vec3 q=P(u)-p;float m=length(q);o+=max(0.,dot(n,q)/(m+.001)-.12)*(1.-smoothstep(R*.5,R*1.5,m));}gl_FragColor=vec4(vec3(clamp(1.-o/float(NS)*2.3,0.,1.)),1.);}`,
  MIX = `uniform sampler2D c,a;uniform vec2 px;varying vec2 v;void main(){float o=0.;for(int x=-2;x<2;x++)for(int y=-2;y<2;y++)o+=texture2D(a,v+(vec2(float(x),float(y))+.5)*px).r;vec4 k=texture2D(c,v);o/=16.;float l=dot(k.rgb,vec3(.33));gl_FragColor=vec4(k.rgb*mix(vec3(o),vec3(1.),smoothstep(1.1,2.2,l)),1.);}`;
async function make() {                              // only fetched when somebody asks for it
  busy = true; try { const at = n => import(`three/addons/postprocessing/${n}.js`), [{EffectComposer}, {ShaderPass}, {UnrealBloomPass}, {OutputPass}, {FullScreenQuad}] = await Promise.all(['EffectComposer', 'ShaderPass', 'UnrealBloomPass', 'OutputPass', 'Pass'].map(at));
    rt = new THREE.WebGLRenderTarget(4, 4, {type: THREE.HalfFloatType, samples: 4}); rt.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); rtA = new THREE.WebGLRenderTarget(4, 4); aoM = new THREE.ShaderMaterial({uniforms: {d: {value: rt.depthTexture}, ip: {value: new THREE.Matrix4()}, px: {value: new THREE.Vector2()}, pr: {value: 1}}, vertexShader: VS, fragmentShader: AO, defines: {NS: 14}, depthTest: false}); qs = new FullScreenQuad(aoM);
    const c = new EffectComposer(R, new THREE.WebGLRenderTarget(4, 4, {type: THREE.HalfFloatType})); comp = new ShaderPass(new THREE.ShaderMaterial({uniforms: {c: {value: rt.texture}, a: {value: rtA.texture}, px: {value: new THREE.Vector2()}}, vertexShader: VS, fragmentShader: MIX, depthTest: false})); c.addPass(comp); c.addPass(new UnrealBloomPass(new THREE.Vector2(4, 4), .3, .5, 1)); c.addPass(new OutputPass()); c.addPass(new ShaderPass(GRADE)); C = c; W_ = 0;
  } catch (e) { g.level = 1; } busy = false; }
export function fancy(scene, cam) {                  // draws one frame with the good stuff on
  if (!C) { if (!busy) make(); return R.render(scene, cam); } const s = R.getSize(new THREE.Vector2()), p = R.getPixelRatio();
  if (W_ !== s.x || H_ !== s.y || P_ !== p) { W_ = s.x; H_ = s.y; P_ = p; const w = s.x * p | 0, h = s.y * p | 0; rt.setSize(w, h); rtA.setSize(w >> 1, h >> 1); C.setPixelRatio(p); C.setSize(s.x, s.y); aoM.uniforms.px.value.set(1 / w, 1 / h); comp.uniforms.px.value.set(2 / w, 2 / h); }
  { const n = g.level > 2 ? 32 : 14; if (aoM.defines.NS !== n) { aoM.defines.NS = n; aoM.needsUpdate = true; } } aoM.uniforms.ip.value.copy(cam.projectionMatrixInverse); aoM.uniforms.pr.value = cam.projectionMatrix.elements[5]; R.setRenderTarget(rt); R.clear(); R.render(scene, cam); R.setRenderTarget(rtA); qs.render(R); R.setRenderTarget(null); C.render();
}
export const addExtra = l => { extra.push(l); l.visible = g.level > 1; return l; };
export function apply(scenes) {                      // shadows and extra lights for this level
  const seen = new Set(); for (const s of Object.values(scenes)) s.traverse(o => { if (!o.isLight || seen.has(o)) return; seen.add(o); if (o.shadow && (o.castShadow || o.userData.sh)) { o.userData.sh = 1; const n = o.isPointLight ? [512, 1024, 2048, 2048][g.level] : [512, 1024, 2048, 4096][g.level]; if (o.shadow.mapSize.x !== n) { o.shadow.mapSize.set(n, n); o.shadow.map?.dispose(); o.shadow.map = null; } o.shadow.radius = g.level > 1 ? 3 : 1; o.shadow.needsUpdate = true; } }); for (const l of extra) l.visible = g.level > 1; if (det) for (const k in det.groups) det.groups[k].visible = g.level > 2, det.setEnv(scenes, g.level > 2), det.lights(g.level > 2); else if (g.level > 2) import('./details.js').then(m => { det = m; m.build(scenes, R); apply(scenes); }).catch(() => {});
}
