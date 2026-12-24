// Graphics settings. Ridiculous adds ultra.js and details.js on top: real snow and ice with a mirror, soft shadows, sky, breath, fires.
// Fast: for old phones. Good: the normal look. Fancy: soft corner shading, glow, sharper shadows, extra lights.
import * as THREE from 'three';
export const NAMES = ['Fast', 'Good', 'Fancy', 'Ridiculous']; export const g = {level: window.desk ? 2 : 1, faces: true}; export const label = () => NAMES[g.level]; try { const v = localStorage.getItem('bb2g_gfx'); if (v !== null) g.level = Math.min(3, Math.max(0, +v || 0)); } catch (e) {}
export let det = null;
let R, bloom, grade, C = null, busy = false, rt, rtA, qs, qc, aoM, comp, W_ = 0, H_ = 0, P_ = 0; const extra = [];
export const init = r => { R = r; };
export const maxRatio = small => [small ? 1 : 1, small ? 1.5 : 2, 2, 2][g.level];
export const pick = small => { const d = devicePixelRatio || 1; return g.level > 2 && !small && !window.NOSS ? Math.min(2, Math.max(d, 1.5)) : Math.min(d, maxRatio(small)); };   // the top setting draws extra pixels on plain screens
// how many pixels it is worth drawing: past this a laptop just gets hot
export const fit = (r, w, h) => g.level > 2 ? r : Math.min(r, Math.max(1, Math.sqrt([1.6e6, 2.8e6, 3.4e6][g.level] / (w * h))));
export const setLevel = (n, faces = g.faces) => { g.level = n; g.faces = faces; try { localStorage.setItem('bb2g_gfx', n); localStorage.setItem('bb2g_faces', faces ? 1 : 0); } catch (e) {} };
const GRADE = {uniforms: {tDiffuse: {value: null}}, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform sampler2D tDiffuse;varying vec2 v;void main(){vec4 c=texture2D(tDiffuse,v);vec2 d=v-.5;float l=dot(c.rgb,vec3(.3,.6,.1));c.rgb=mix(vec3(l),c.rgb,1.1);c.rgb+=vec3(-.012,0.,.022)*(1.-smoothstep(0.,.45,l))+vec3(.02,.008,-.012)*smoothstep(.55,1.,l);c.rgb*=1.-.36*dot(d,d);
#ifdef TOP
vec2 q=1./vec2(textureSize(tDiffuse,0));vec3 b=(texture2D(tDiffuse,v+vec2(q.x,0.)).rgb+texture2D(tDiffuse,v-vec2(q.x,0.)).rgb+texture2D(tDiffuse,v+vec2(0.,q.y)).rgb+texture2D(tDiffuse,v-vec2(0.,q.y)).rgb)*.25;c.rgb+=clamp((texture2D(tDiffuse,v).rgb-b)*.35,-.035,.035);
c.rgb=clamp(c.rgb,0.,1.);c.rgb=mix(c.rgb,c.rgb*c.rgb*(3.-2.*c.rgb),.13*smoothstep(.0,.3,l));l=dot(c.rgb,vec3(.3,.6,.1));c.rgb+=vec3(-.012,.002,.02)*(1.-smoothstep(0.,.4,l))+vec3(.018,.006,-.014)*smoothstep(.45,.9,l);
c.rgb+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/200.;
#endif
gl_FragColor=c;}`};
const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', AO = `uniform sampler2D d;uniform mat4 ip;uniform vec2 px;uniform float pr,hs;varying vec2 v;
vec3 P(vec2 u){float D=texture2D(d,u).r;if(hs>.5)u.x=fract(u.x*2.);vec4 q=ip*vec4(vec3(u,D)*2.-1.,1.);return q.xyz/q.w;}
void main(){vec3 p=P(v);if(p.z<-45.){gl_FragColor=vec4(1.);return;}vec3 r=P(v+vec2(px.x,0.))-p,l=p-P(v-vec2(px.x,0.)),t=P(v+vec2(0.,px.y))-p,b=p-P(v-vec2(0.,px.y));vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b));
float R=.34,o=0.,a=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00583))))*6.283;float s=min(.16,R*pr/-p.z*.5);for(int i=0;i<NS;i++){float k=(float(i)+.5)/float(NS),w=1.;a+=2.4;
#ifdef TOP
if(i%3==0){w=2.9;k*=2.9;}
#endif
vec2 u=v+vec2(cos(a)*px.x/px.y,sin(a))*s*k;vec3 q=P(u)-p;float m=length(q);o+=max(0.,dot(n,q)/(m+.001)-.12)*(1.-smoothstep(R*w*.5,R*w*1.5,m));}gl_FragColor=vec4(vec3(clamp(1.-o/float(NS)*2.3,0.,1.)),1.);}`,
  MIX = `uniform sampler2D c,a,d;uniform vec2 px,nf;varying vec2 v;
// one broken pixel turns into a black box once the glow smears it: use a good neighbor instead
bool ok(vec3 k){return !any(isnan(k))&&!any(isinf(k))&&all(greaterThanEqual(k,vec3(-1.)))&&all(lessThan(k,vec3(400.)));}vec3 K(vec2 u){vec3 k=texture2D(c,u).rgb;if(ok(k))return max(k,0.);for(int i=0;i<8;i++){float a=float(i)*2.4,r=1.+float(i);k=texture2D(c,u+vec2(cos(a),sin(a))*r*px).rgb;if(ok(k))return max(k,0.);}return vec3(.3);}
float Z(vec2 u){return nf.x*nf.y/(nf.y-texture2D(d,u).r*(nf.y-nf.x));}void main(){float o=0.;
#ifdef TOP
float z=Z(v),W=1e-4;for(int x=-2;x<2;x++)for(int y=-2;y<2;y++){vec2 u=v+(vec2(float(x),float(y))+.5)*px;float w=1./(1.+abs(Z(u)-z)*90./z);o+=texture2D(a,u).r*w;W+=w;}o=o/W;
#else
for(int x=-2;x<2;x++)for(int y=-2;y<2;y++)o+=texture2D(a,v+(vec2(float(x),float(y))+.5)*px).r;o/=16.;
#endif
vec4 k=vec4(K(v),1.);if(isnan(o)||isinf(o)||o<0.||o>1.)o=1.;float l=dot(k.rgb,vec3(.33));
#ifdef TOP
l*=.5;
#endif
gl_FragColor=vec4(k.rgb*mix(
#ifdef TOP
mix(vec3(.05,.07,.16),vec3(1.),o)
#else
vec3(o)
#endif
,vec3(1.),smoothstep(1.1,2.2,l)),1.);}`;
async function make() {                              // only fetched when somebody asks for it
  busy = true; try { const at = n => import(`three/addons/postprocessing/${n}.js`), [{EffectComposer}, {ShaderPass}, {UnrealBloomPass}, {OutputPass}, {FullScreenQuad}] = await Promise.all(['EffectComposer', 'ShaderPass', 'UnrealBloomPass', 'OutputPass', 'Pass'].map(at));
    rt = new THREE.WebGLRenderTarget(4, 4, {type: THREE.HalfFloatType, samples: 4}); rt.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); rtA = new THREE.WebGLRenderTarget(4, 4); aoM = new THREE.ShaderMaterial({uniforms: {d: {value: rt.depthTexture}, ip: {value: new THREE.Matrix4()}, px: {value: new THREE.Vector2()}, pr: {value: 1}, hs: {value: 0}}, vertexShader: VS, fragmentShader: AO, defines: {NS: 14}, depthTest: false}); qs = new FullScreenQuad(aoM);
    const c = new EffectComposer(R, new THREE.WebGLRenderTarget(4, 4, {type: THREE.HalfFloatType})); comp = new ShaderPass(new THREE.ShaderMaterial({uniforms: {c: {value: rt.texture}, a: {value: rtA.texture}, d: {value: rt.depthTexture}, nf: {value: new THREE.Vector2(.05, 400)}, px: {value: new THREE.Vector2()}}, vertexShader: VS, fragmentShader: MIX, depthTest: false})); c.addPass(comp); c.addPass(bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .3, .5, 1)); c.addPass(new OutputPass()); c.addPass(grade = new ShaderPass(GRADE)); C = c; W_ = 0;
  } catch (e) { g.level = 1; } busy = false; }
const sz = new THREE.Vector2(); let wasTop = null;
function ready() {                                    // targets the right size, shaders for the right level
  if (!C) { if (!busy) make(); return false; } const s = R.getSize(sz), p = R.getPixelRatio(), top = g.level > 2;
  if (W_ !== s.x || H_ !== s.y || P_ !== p) { W_ = s.x; H_ = s.y; P_ = p; const w = s.x * p | 0, h = s.y * p | 0; rt.setSize(w, h); rtA.setSize(w >> 1, h >> 1); C.setPixelRatio(p); C.setSize(s.x, s.y); aoM.uniforms.px.value.set(1 / w, 1 / h); comp.uniforms.px.value.set(2 / w, 2 / h); }
  if (wasTop !== top) { wasTop = top; aoM.defines.NS = top ? 27 : 14; for (const m of [aoM, comp.material, grade.material]) { if (top) m.defines.TOP = ''; else delete m.defines.TOP; m.needsUpdate = true; } bloom.strength = .3; bloom.radius = top ? .62 : .5; bloom.threshold = 1; } return true;
}
function finish(cam, hs) { aoM.uniforms.hs.value = hs; aoM.uniforms.ip.value.copy(cam.projectionMatrixInverse); aoM.uniforms.pr.value = cam.projectionMatrix.elements[5]; comp.uniforms.nf.value.set(cam.near, cam.far); R.setRenderTarget(rtA); qs.render(R); R.setRenderTarget(null); C.render(); }
export function fancy(scene, cam) {                  // draws one frame with the good stuff on
  if (!ready()) return R.render(scene, cam); let m = false; if (g.level > 2 && det) m = det.ultra.pre(R, scene, cam, rt.width, rt.height); if (m) R.shadowMap.autoUpdate = false;   // the mirror already drew this frame's shadows
  { const b = g.level > 2 && det?.ultra.bright(scene.name); const o = /^(ice|out)$/.test(scene.name); bloom.strength = b ? .1 : o ? .17 : .28; bloom.threshold = b ? 1.7 : o ? 1.45 : 1.1; } R.setRenderTarget(rt); R.clear(); R.render(scene, cam); if (m) R.shadowMap.autoUpdate = true; finish(cam, 0);
}
export function half(i, scene, cam) {                // two people, one screen: same treatment for each side
  if (g.level < 3 || !ready()) return false; const w = rt.width >> 1; rt.viewport.set(i * w, 0, w, rt.height); rt.scissor.copy(rt.viewport); rt.scissorTest = true; R.setRenderTarget(rt); R.clear(); R.render(scene, cam); rt.viewport.set(0, 0, rt.width, rt.height); rt.scissor.copy(rt.viewport); rt.scissorTest = false;
  if (i) { R.setScissorTest(false); R.setViewport(0, 0, W_, H_); finish(cam, 1); } else R.setRenderTarget(null); return true;
}
// soft shadows for the top setting: crisp where things touch, wider the farther they fall. Only used by PCFShadowMap, which nothing else here picks.
{ const c = THREE.ShaderChunk.shadowmap_pars_fragment, a = c.indexOf('#if defined( SHADOWMAP_TYPE_PCF )'), b = c.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )'); if (a > 0 && b > a) THREE.ShaderChunk.shadowmap_pars_fragment = c.slice(0, a) + `#if defined( SHADOWMAP_TYPE_PCF )
  vec2 ts=1./shadowMapSize;float an=6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),bl=0.,bn=0.;
  for(int i=0;i<10;i++){float t=float(i)*2.4+an;vec2 o=vec2(cos(t),sin(t))*sqrt((float(i)+.5)/10.)*22.*ts;float D=unpackRGBAToDepth(texture2D(shadowMap,shadowCoord.xy+o));if(D<shadowCoord.z){bl+=D;bn+=1.;}}
  if(bn>0.){float w=clamp((shadowCoord.z-bl/bn)*shadowRadius,1.6,20.);shadow=0.;for(int i=0;i<20;i++){float t=float(i)*2.4+an;vec2 o=vec2(cos(t),sin(t))*sqrt((float(i)+.5)/20.)*w*ts;shadow+=texture2DCompare(shadowMap,shadowCoord.xy+o,shadowCoord.z);}shadow/=20.;}
` + c.slice(b); }
let soft = false; const fine = (o, top) => {         // sun and moon: a wider net and a blur that fits it
  const s = o.shadow, c = s.camera; if (!o.isDirectionalLight) return; const k = o.userData.net ??= [c.left, c.right, c.top, c.bottom], q = top && k[1] >= 8 && k[1] < 13 ? 1.35 : 1; [c.left, c.right, c.top, c.bottom] = k.map(v => v * q); c.updateProjectionMatrix(); if (top) s.radius = (c.far - c.near) * .07 * s.mapSize.x / (c.right - c.left);
};
export const addExtra = l => { extra.push(l); l.visible = g.level > 1; return l; };
export function apply(scenes) {                      // shadows and extra lights for this level
  const an = [2, 8, 16, 16][g.level]; for (const s of Object.values(scenes)) s.traverse(o => { if (o.material) for (const m of [].concat(o.material)) for (const t of [m.map, m.roughnessMap, m.normalMap, m.bumpMap]) if (t && t.image && !t.isVideoTexture && !t.isRenderTargetTexture && t.anisotropy !== an) { t.anisotropy = an; if (t.version) t.needsUpdate = true; } });
  const seen = new Set(), top = g.level > 2; if (soft !== top) { soft = top; R.shadowMap.type = top ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap; for (const s of Object.values(scenes)) s.traverse(o => { if (o.material) for (const m of [].concat(o.material)) { m.needsUpdate = true; if (top) for (const t of [m.map, m.bumpMap, m.normalMap]) if (t && t.anisotropy < 16 && t.image && !t.isVideoTexture) { t.anisotropy = 16; t.needsUpdate = true; } } }); } for (const s of Object.values(scenes)) s.traverse(o => { if (!o.isLight || seen.has(o)) return; seen.add(o); if (o.shadow && (o.castShadow || o.userData.sh)) { o.userData.sh = 1; const n = o.isPointLight ? [512, 1024, 2048, 2048][g.level] : [512, 1024, 2048, 4096][g.level]; if (o.shadow.mapSize.x !== n) { o.shadow.mapSize.set(n, n); o.shadow.map?.dispose(); o.shadow.map = null; } o.shadow.radius = g.level > 1 ? 3 : 1; fine(o, g.level > 2); o.shadow.needsUpdate = true; } }); for (const l of extra) l.visible = g.level > 1; if (det) for (const k in det.groups) det.groups[k].visible = g.level > 2, det.setEnv(scenes, g.level > 2), det.lights(g.level > 2), det.ultra.on(g.level > 2); else if (g.level > 2) import('./details.js').then(m => { det = m; m.build(scenes, R); apply(scenes); }).catch(() => {});
}
