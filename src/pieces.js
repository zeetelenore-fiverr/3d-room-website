import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { model, tex } from './assets.js'
import { patch } from './light.js'
import { DUO } from './duo.js'
// id: name, group, on (floor|top|wall|ceiling), and what may change
export const P = (name, group, o = {}) => ({ name, group, on: 'floor', ...o })
export const PIECES = {
  sofa: P('Deep sofa', 'Seating', { build: sofa, fabric: 'rough_linen', color: '#cfc4b2' }),
  loveseat: P('Two-seat sofa', 'Seating', { build: g => sofa(g, 1.75, 2), fabric: 'ribbed_corduroy', color: '#8a4b2d' }),
  GlamVelvetSofa: P('Velvet sofa', 'Seating', { tint: /fabric/, color: '#c98f86' }),
  sofa_02: P('Chesterfield', 'Seating'),
  SheenChair: P('Velvet chair', 'Seating', { tint: /Mango|Peacock/, color: '#d9a56a' }),
  mid_century_lounge_chair: P('Leather lounge chair', 'Seating'),
  modern_arm_chair_01: P('Oak armchair', 'Seating'),
  ArmChair_01: P('French armchair', 'Seating'),
  dining_chair_02: P('Dining chair', 'Seating'),
  Ottoman_01: P('Leather ottoman', 'Seating', { top: 1 }),
  bed: P('Upholstered bed', 'Beds', { build: bed, fabric: 'rough_linen', color: '#b9b2a4' }),
  coffee_table_round_01: P('Marble coffee table', 'Tables', { top: 1 }),
  modern_coffee_table_01: P('Inlaid coffee table', 'Tables', { top: 1, turn: 1 }),
  industrial_coffee_table: P('Iron cube table', 'Tables', { top: 1 }),
  side_table_01: P('Oak side table', 'Tables', { top: 1 }),
  side_table_tall_01: P('Tall side table', 'Tables', { top: 1 }),
  round_wooden_table_01: P('Round dining table', 'Tables', { top: 1 }),
  modern_wooden_cabinet: P('Slatted sideboard', 'Storage', { top: 1 }),
  drawer_cabinet: P('Drawer shelf', 'Storage', { top: 1 }),
  steel_frame_shelves_03: P('Steel and wood shelves', 'Storage', { top: 1 }),
  wooden_display_shelves_01: P('Cube shelves', 'Storage', { top: 1 }),
  floorlamp: P('Linen floor lamp', 'Lights', { build: floorlamp, lamp: [0, 1.5, 0, 5.5, '#ffc48c'] }),
  tablelamp: P('Linen table lamp', 'Lights', { build: tablelamp, on: 'top', lamp: [0, .42, 0, 3, '#ffc48c'] }),
  industrial_pipe_lamp: P('Pipe desk lamp', 'Lights', { on: 'top', lamp: [0, .3, .06, 2, '#ffa04d'] }),
  desk_lamp_arm_01: P('Arm desk lamp', 'Lights', { on: 'top', lamp: [-.3, .7, 0, 2.4, '#ffc080'] }),
  modern_ceiling_lamp_01: P('Globe pendant', 'Lights', { on: 'ceiling', lamp: [0, .2, 0, 7, '#ffc48a'] }),
  hanging_industrial_lamp: P('Factory pendant', 'Lights', { on: 'ceiling', lamp: [0, .02, 0, 6, '#ffb873'] }),
  Chandelier_02: P('Brass chandelier', 'Lights', { on: 'ceiling', lamp: [0, .32, 0, 7, '#ffbd80'] }),
  pachira_aquatica_01: P('Money tree', 'Plants', { build: moneytree }),
  potted_plant_01: P('Tall potted plant', 'Plants'), potted_plant_02: P('Caladium', 'Plants', { on: 'any' }), potted_plant_04: P('Small succulent', 'Plants', { on: 'top' }),
  rug: P('Woven rug', 'Rugs', { build: g => rug(g, 2.9, 2), fabric: 'hessian_230', color: '#d9cdb8', flat: 1 }),
  bigrug: P('Large soft rug', 'Rugs', { build: g => rug(g, 3.7, 2.6), fabric: 'curly_teddy_natural', color: '#e4dccd', flat: 1 }),
  runner: P('Runner', 'Rugs', { build: g => rug(g, 2.4, .8), fabric: 'knitted_fleece', color: '#8d5a43', flat: 1 }),
  art: P('Framed painting', 'Walls', { build: art, on: 'wall', art: '87088' }),
  ornate_mirror_01: P('Arched mirror', 'Walls', { on: 'wall' }),
  ceramic_vase_01: P('Bottle vase', 'Small things', { on: 'top' }), ceramic_vase_02: P('Wide vase', 'Small things', { on: 'top' }), ceramic_vase_04: P('Handled vase', 'Small things', { on: 'top' }),
  brass_vase_01: P('Brass vase', 'Small things', { on: 'any' }), antique_ceramic_vase_01: P('Painted vase', 'Small things', { on: 'any' }),
  marble_bust_01: P('Marble bust', 'Small things', { on: 'any' }), book_encyclopedia_set_01: P('Old books', 'Small things', { on: 'top' }),
  wooden_bowl_01: P('Olive-wood bowl', 'Small things', { on: 'top' }), wicker_basket_02: P('Wicker basket', 'Small things', { on: 'any' }), standing_picture_frame_01: P('Photo in a frame', 'Small things', { on: 'top', turn: 2 }),
}
for (const k in DUO) PIECES[k] = DUO[k]()
export const FABRICS = { rough_linen: 'Linen', ribbed_corduroy: 'Corduroy', velour_velvet: 'Velvet', curly_teddy_natural: 'Teddy', knitted_fleece: 'Fleece', hessian_230: 'Hessian', polar_fleece: 'Thick fleece', waffle_pique_cotton: 'Waffle cotton', cotton_jersey: 'Soft cotton', fabric_leather_01: 'Leather' }
export const FLOORS = { pale_oak: ['White-washed oak', 2.4], laminate_floor_02: ['Pale oak planks', 2.2], herringbone_parquet: ['Oak herringbone', 1.9], oak_wood_planks: ['Warm oak boards', 2.2], wood_floor: ['Walnut boards', 2.2], plank_flooring_04: ['Dark mahogany', 2.4], marble_01: ['Stone tiles', 2.6] }
export const ART = { 87088: 'Claude Monet, Water Lily Pond', 64818: 'Claude Monet, Stacks of Wheat', 65920: 'Marsden Hartley, Provincetown', 24645: 'Katsushika Hokusai, Under the Wave off Kanagawa', 8987: 'Vasily Kandinsky, Painting with Green Center', 16568: 'Claude Monet, Water Lilies', 56905: 'James McNeill Whistler, Nocturne: Blue and Gold', 8980: 'Vasily Kandinsky, Landscape with Two Poplars' }

export const std = o => patch(new T.MeshStandardMaterial(o))
export async function cloth(id, color, rep = 2.2, n = 1) {
  const [d, nr] = await Promise.all([tex(id + '.d', 1), tex(id + '.n')]), a = d.clone(), b = nr.clone(); for (const t of [a, b]) { t.repeat.set(rep, rep); t.needsUpdate = true }
  const lea = id == 'fabric_leather_01', m = patch(new T.MeshStandardMaterial({ map: a, normalMap: b, normalScale: new T.Vector2(n, n), color: new T.Color(color).multiplyScalar(1.5), roughness: lea ? .5 : .94 })); m.name = 'cloth'; return m
}
export async function wood(id, color = '#fff') { const [d, n, r] = await Promise.all([tex(id + '.d', 1), tex(id + '.n'), tex(id + '.r')]); return std({ map: d, normalMap: n, roughnessMap: r, color }) }
// texture size in metres on every side, whatever the shape
export function boxUV(g) {
  const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv
  for (let i = 0; i < p.count; i++) { const x = Math.abs(n.getX(i)), y = Math.abs(n.getY(i)), z = Math.abs(n.getZ(i)); y > x && y > z ? u.setXY(i, p.getX(i), p.getZ(i)) : x > z ? u.setXY(i, p.getZ(i), p.getY(i)) : u.setXY(i, p.getX(i), p.getY(i)) }
  return g
}
export const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o }
export const box = (w, h, d, r = .02) => boxUV(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)))
// a stuffed cushion: bulges in the middle, pinched at the edges, never perfectly even
function cushion(w, h, d, puff = .05, seed = 1, r = .07) {
  const g = new T.BoxGeometry(w, h, d, 18, 6, 18), e = (v, H) => H * Math.sin(Math.PI / 2 * Math.max(-1, Math.min(1, v / H))) * .55 + v * .45, p = g.attributes.position, v = new T.Vector3, q = new T.Vector3, hw = w / 2, hh = h / 2, hd = d / 2; r = Math.min(r, hh * .98)
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); v.set(e(v.x, hw), e(v.y, hh), e(v.z, hd)); q.set(T.MathUtils.clamp(v.x, -hw + r, hw - r), T.MathUtils.clamp(v.y, -hh + r, hh - r), T.MathUtils.clamp(v.z, -hd + r, hd - r))
    v.sub(q); if (v.lengthSq() > 1e-9) v.setLength(r); v.add(q)
    const a = v.x / hw, b = v.y / hh, c = v.z / hd, k = (1 - a ** 4) * (1 - c ** 4), wob = .012 * Math.sin(v.x * 9 + seed * 2.1) * Math.cos(v.z * 7 + seed) + .006 * Math.sin(v.x * 23 + v.z * 17 + seed * 5)
    v.y += Math.sign(b) * Math.abs(b) * (puff * k + wob * k); v.x += a * .018 * (1 - b * b) * (1 - c * c); v.z += c * .022 * (1 - b * b) * (1 - a * a); p.setXYZ(i, v.x, v.y, v.z)
  }
  g.computeVertexNormals(); weldNormals(g); return boxUV(g)
}
function weldNormals(g) { const p = g.attributes.position, n = g.attributes.normal, m = {}, key = i => [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.round(v * 2e3)).join(); for (let i = 0; i < p.count; i++) { const k = key(i), a = m[k] ??= [0, 0, 0]; a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i) } for (let i = 0; i < p.count; i++) { const a = m[key(i)], l = Math.hypot(...a) || 1; n.setXYZ(i, a[0] / l, a[1] / l, a[2] / l) } }
const pillow = (m, w, x, y, z, rx, rz, seed) => { const p = mesh(cushion(w, .1, w, .085, seed, .045), m, x, y, z); p.rotation.set(rx, 0, rz, 'ZXY'); return p }
async function sofa(it, W = 2.35, seats = 3) {
  const g = new T.Group, m = await cloth(it.fabric, it.color, 2.6, 2.4), pm = await cloth('rough_linen', it.pillow || '#a4552f', 3, 1.4), pm2 = await cloth('curly_teddy_natural', '#efe8da', 3, 1.4), leg = await wood('smoked_walnut_veneer', '#7a5a42'), D = 1, arm = .17, iw = W - arm * 2
  g.add(mesh(box(W - .02, .17, D - .02, .025), m, 0, .225, 0))
  for (const s of [-1, 1]) g.add(mesh(cushion(arm, .47, D, .004, s + 3, .035), m, s * (W / 2 - arm / 2), .385, 0))
  g.add(mesh(cushion(iw + .02, .56, .17, .004, 9, .035), m, 0, .55, -D / 2 + .085))
  for (let i = 0; i < seats; i++) { const w = iw / seats, x = -iw / 2 + w * (i + .5); g.add(mesh(cushion(w - .008, .17, D - .2, .022, i + 1, .045), m, x, .4, .1)); const b = mesh(cushion(w - .014, .17, .42, .05, i + 5, .05), m, x, .68, -.235); b.rotation.x = Math.PI / 2 - .2; g.add(b) }
  g.add(pillow(pm, .46, -iw / 2 + .26, .7, -.06, Math.PI / 2 - .42, .22, 3), pillow(pm2, .42, iw / 2 - .25, .68, -.05, Math.PI / 2 - .45, -.2, 6))
  for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(mesh(new T.CylinderGeometry(.02, .014, .14, 16), leg, x * (W / 2 - .1), .07, z * (D / 2 - .1)))
  return g
}
async function bed(it) {
  const g = new T.Group, m = await cloth(it.fabric, it.color, 2.4), w = await cloth('rough_linen', '#f3efe8', 2), th = await cloth('knitted_fleece', it.accent || '#8b6a4f', 2.5), W = 1.72, D = 2.1
  g.add(mesh(box(W, .28, D, .04), m, 0, .2, 0)); g.add(mesh(cushion(W + .1, 1.06, .13, .01, 2, .06), m, 0, .55, -D / 2 - .03)); g.add(mesh(cushion(W - .06, .22, D - .08, .015, 3, .08), w, 0, .44, .02))
  const dv = mesh(cushion(W + .1, .15, 1.45, .045, 7, .07), w, 0, .56, .36); g.add(dv); g.add(mesh(cushion(W + .13, .15, .52, .05, 4, .07), th, 0, .575, .72))
  for (const x of [-.42, .42]) { const p = mesh(cushion(.68, .17, .44, .07, x * 9, .08), w, x, .68, -.72); p.rotation.x = .5; g.add(p); const q = mesh(cushion(.5, .15, .4, .07, x * 5, .07), m, x * .95, .73, -.5); q.rotation.x = .85; g.add(q) }
  return g
}
async function rug(it, w, d) { const g = new T.Group, m = await cloth(it.fabric, it.color, 1.5, 1.6), s = new T.Shape, r = .03, x = -w / 2, y = -d / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d); s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); const e = new T.ExtrudeGeometry(s, { depth: .008, bevelSize: .004, bevelThickness: .005, bevelSegments: 2 }); e.rotateX(-Math.PI / 2); g.add(mesh(boxUV(e), m, 0, .008, 0)); return g }
export const metal = c => std({ color: c, metalness: 1, roughness: .32 })
async function shade(r1, r2, h) { const m = await cloth('rough_linen', '#efe3cf', 3); m.side = T.DoubleSide; m.emissive = new T.Color('#ffb876'); m.emissiveMap = m.map; m.emissiveIntensity = 0; m.userData.glow = 2.6; const o = mesh(new T.CylinderGeometry(r1, r2, h, 48, 1, true), m); o.castShadow = false; return o }
async function floorlamp() { const g = new T.Group, b = metal('#9b7a48'); g.add(mesh(new T.CylinderGeometry(.15, .15, .022, 48), b, 0, .011, 0), mesh(new T.CylinderGeometry(.009, .009, 1.5, 16), b, 0, .76, 0)); const s = await shade(.17, .23, .3); s.position.y = 1.5; g.add(s); return g }
async function tablelamp() { const g = new T.Group, c = std({ color: '#d8d0c2', roughness: .55 }), pts = [[0, 0], [.07, 0], [.085, .03], [.1, .11], [.075, .2], [.03, .25], [.018, .28], [0, .28]].map(p => new T.Vector2(...p)); g.add(mesh(new T.LatheGeometry(new T.SplineCurve(pts.slice(1, -1)).getPoints(30), 48), c), mesh(new T.CylinderGeometry(.006, .006, .12, 12), metal('#9b7a48'), 0, .32, 0)); const s = await shade(.12, .17, .2); s.position.y = .42; g.add(s); return g }
async function moneytree() {
  const g = new T.Group, s = (await model('pachira_aquatica_01')).clone(true), b = new T.Box3().setFromObject(s), c = b.getCenter(new T.Vector3); s.position.set(-c.x, .3 - b.min.y, -c.z); g.add(s); s.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; { const c = o.material; o.material = new T.MeshStandardMaterial().copy(c); o.material.userData = {}; patch(o.material) } if (/leaves/.test(o.material.name)) { o.material.side = T.DoubleSide; o.material.color.setRGB(2, 2.1, 1.7) } } })
  const pts = [[.001, 0], [.15, 0], [.17, .015], [.2, .2], [.215, .37], [.21, .385], [.195, .38], [.185, .33], [.001, .32]].map(p => new T.Vector2(...p)), m = await wood('white_oak_veneer', '#fff'); void m
  g.add(mesh(new T.LatheGeometry(pts.slice(0, 8), 56), std({ color: '#cfc8bc', roughness: .75 })), mesh(new T.CylinderGeometry(.19, .19, .02, 40), std({ color: '#3a2a1e', roughness: 1 }), 0, .325, 0)); return g
}
async function art(it) {
  const g = new T.Group, t = await tex('art_' + it.art, 1), k = t.image.width / t.image.height, h = k > 1.15 ? .72 : .92, w = h * k, mt = .07, f = await wood(it.dark ? 'smoked_walnut_veneer' : 'white_oak_veneer', it.dark ? '#5b4636' : '#c9a77c'), W = w + mt * 2, H = h + mt * 2
  for (const [a, b, x, y] of [[W + .05, .028, 0, H / 2 + .011], [W + .05, .028, 0, -H / 2 - .011], [.028, H, W / 2 + .011, 0], [.028, H, -W / 2 - .011, 0]]) g.add(mesh(box(a, b, .035, .004), f, x, y, .018))
  g.add(mesh(new T.PlaneGeometry(W, H), std({ color: '#f4f0e8', roughness: .9 }), 0, 0, .012), mesh(new T.PlaneGeometry(w, h), std({ map: t, roughness: .75 }), 0, 0, .014)); return g
}
export async function make(it, H) {
  const d = PIECES[it.id], spec = { ...d, ...it, fabric: it.fabric || d.fabric, color: it.color || d.color, art: it.art || d.art }
  let o; if (d.build) o = await d.build(spec); else {
    o = (await model(it.id)).clone(true)
    o.traverse(m => { if (!m.isMesh) return; m.castShadow = m.receiveShadow = true; const c = m.material; m.material = Array.isArray(c) ? c.map(fix) : fix(c) })
  }
  function fix(c) {
    const m = new T.MeshStandardMaterial; T.MeshStandardMaterial.prototype.copy.call(m, c); m.name = c.name; m.userData = { ...c.userData, p: 0 }; m.envMapIntensity = 1; m.vertexColors = false
    if (d.tint?.test(c.name)) m.color.set(spec.color)
    if (/glass$/i.test(c.name) && !/lamp_01_glass/.test(c.name)) { m.transparent = true; m.opacity = .12; m.roughness = .05 }
    if (/leaves/.test(c.name)) { m.side = T.DoubleSide; m.alphaTest = .45; m.transparent = false }
    if (d.lamp && (m.emissive.getHex() || /globe|bulb/.test(c.name))) { m.userData.glow = /globe/.test(c.name) ? 5 : 6; m.emissive.set(d.lamp[4]); m.emissiveIntensity = 0 }
    if (it.id == 'ornate_mirror_01') m.roughness = Math.min(m.roughness, .9)
    return patch(m)
  }
  if (d.turn) { const h = new T.Group; h.add(o); o.rotation.y += d.turn * Math.PI / 2; o = h }
  o.updateMatrixWorld(true); const b = new T.Box3().setFromObject(o), c = b.getCenter(new T.Vector3), g = new T.Group, wall = d.on == 'wall'
  o.position.x -= c.x; o.position.z -= wall ? b.min.z : c.z; o.position.y -= wall ? c.y : d.on == 'ceiling' ? b.max.y : b.min.y; g.add(o)
  const s = b.getSize(new T.Vector3); g.userData = { size: s, def: d, id: it.id }
  if (d.lamp) { const [x, y, z, I, col] = d.lamp; g.userData.lamp = { p: new T.Vector3(x, d.on == 'ceiling' ? y - s.y : y, z), I, col: new T.Color(col) } }
  g.userData.glow = []; g.traverse(m => m.isMesh && [m.material].flat().forEach(k => k.userData.glow && g.userData.glow.push(k)))
  return g
}
