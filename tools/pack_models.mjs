// Shrinks a .glb for phones and wraps it as a .js file: node pack_models.mjs out.js in.glb [ratio] [texture size]
// (needs @gltf-transform/core, functions, extensions, meshoptimizer, sharp)
import {NodeIO} from '@gltf-transform/core'; import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {weld, simplify, textureCompress, quantize, prune, dedup, joinPrimitives} from '@gltf-transform/functions'; import {MeshoptSimplifier} from 'meshoptimizer'; import sharp from 'sharp'; import fs from 'fs';
const [out, src, ratio = '.2', size = '1024'] = process.argv.slice(2), io = new NodeIO().registerExtensions(ALL_EXTENSIONS), doc = await io.read(src); await MeshoptSimplifier.ready;
const keep = /hair|mullet|moustache|lash|brow|eyes|patch|grip/, R = {skin: .22, teeth: .08, gums: .3, shoes: .16, coat: +ratio, cap: .3, beanie: .3, slipper: .3, fleece: .25};
for (const m of doc.getRoot().listMeshes()) { const n = (m.listParents().find(p => p.getName && p.propertyType === 'Node')?.getName() || m.getName() || ''); m._n = n; }
await doc.transform(dedup(), weld());
const {simplifyPrimitive} = await import('@gltf-transform/functions');
for (const m of doc.getRoot().listMeshes()) { if (keep.test(m._n)) continue; const k = Object.keys(R).find(k => m._n.startsWith(k)), q = k ? R[k] : +ratio * 1.6; for (const p of m.listPrimitives()) if (p.getIndices().getCount() > 900) simplifyPrimitive(p, {simplifier: MeshoptSimplifier, ratio: Math.min(1, q), error: .004, lockBorder: false}); }
for (const t of doc.getRoot().listTextures()) { const s = t.getSize(); const slots = t.listParents().flatMap(p => p.propertyType === 'Material' ? [p.getNormalTexture() === t ? 'n' : p.getBaseColorTexture() === t ? 'c' : 'o'] : []); const nm = t.listParents().filter(p => p.propertyType === 'Material').map(p => p.getName()).join(); const mx = slots.includes('n') ? 256 : /skin|patch|hoodie|jacket|jeans|bibs/.test(nm) ? +size : 512; const im = sharp(Buffer.from(t.getImage())).resize({width: Math.min(mx, s[0]), height: Math.min(mx, s[1]), fit: 'inside'}); t.setImage(new Uint8Array(await im.webp({quality: 80}).toBuffer())).setMimeType('image/webp'); }
const {EXTTextureWebP} = await import('@gltf-transform/extensions'); doc.createExtension(EXTTextureWebP).setRequired(true);
await doc.transform(prune(), quantize({quantizePosition: 14, quantizeNormal: 8, quantizeTexcoord: 12}));
const b = await io.writeBinary(doc); let tri = 0; for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) tri += p.getIndices().getCount() / 3;
fs.writeFileSync(out, 'export default "' + Buffer.from(b).toString('base64') + '";\n'); console.log(out.split('/').pop(), Math.round(b.length / 1024) + ' KB', tri + ' triangles');
