// Every model and photo is a small .js file, so the site also opens with a double-click.
import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
const wait = {}, done = {}
globalThis.ROOM_ASSET = (id, b64) => { const s = atob(b64), a = new Uint8Array(s.length); for (let i = 0; i < a.length; i++) a[i] = s.charCodeAt(i); wait[id]?.ok(a) }
export let base = 'assets/'; export const setBase = b => base = b
export const bin = id => bytes(id)
function bytes(id) {
  if (!wait[id]) { const w = wait[id] = {}; w.p = new Promise((ok, no) => { w.ok = ok; const inl = document.getElementById('a_' + id); if (inl) { ROOM_ASSET(id, inl.textContent); return } const s = document.createElement('script'); s.src = base + id + '.js'; s.onload = () => s.remove(); s.onerror = () => { delete wait[id]; no(new Error('Missing file: ' + id)) }; document.head.append(s) }) }
  return wait[id].p
}
const gltf = new GLTFLoader(); gltf.setMeshoptDecoder(MeshoptDecoder)
export const model = id => done[id] ??= bytes(id).then(a => gltf.parseAsync(a.buffer, '')).then(g => { g.scene.traverse(o => { if (o.isMesh) o.geometry.userData.shared = 1 }); return g.scene }).catch(e => { delete done[id]; throw e })
export const tex = (id, srgb) => done['t' + id] ??= bytes(id).then(a => createImageBitmap(new Blob([a], { type: 'image/webp' }), { imageOrientation: 'flipY' })).then(im => {
  const t = new T.Texture(im); t.flipY = false; t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; t.needsUpdate = true; return t
}).catch(e => { delete done['t' + id]; throw e })
