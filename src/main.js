import * as T from 'three'
import { createRoom, ROOM } from './room.js'
import { PIECES, FABRICS, FLOORS, ART } from './pieces.js'
import { DUO_DOC } from './duo.js'
import { readBrief, furnish, STYLES, TYPES, ASK_AI } from './designer.js'
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)], el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild }, V = (x, y, z) => new T.Vector3(x, y, z)
const cv = $('#room'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches, root = document.documentElement
const photo = f => window.ROOM_PHOTOS?.[f] || `photos/${f}.webp`
const SITE = window.SITE || {}, EX = SITE.examples || [], GAL = SITE.gallery || [], shot = t => { const b = readBrief(t, 1); return photo(`r_${b.type}_${b.style}`) }
let R; try { R = createRoom(cv, { maxDpr: innerWidth < 860 ? 1.6 : 1.25 }) } catch (e) { root.classList.add('ready'); $('#load').style.cssText = 'opacity:1;visibility:visible'; $('#load span').textContent = 'This browser cannot show 3D. Please try Chrome, Edge or Safari.' }
if (R) start()
function start() {
  const KEY = 'sunroom' + (SITE.scene ? ':' + SITE.scene : ''), keep = s => { try { localStorage[KEY] = s } catch { } }; let saved = null; try { saved = JSON.parse(localStorage[KEY]) } catch { }
  let app = false, sel = null, hist = [], at = -1, busy = false, seed = 1, baseDoc
  const say = t => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(say.t); say.t = setTimeout(() => e.classList.remove('on'), 3200) }
  const clean = d => { d = structuredClone(d); d.items.forEach(i => { for (const k in i) if (typeof i[k] == 'number') i[k] = +i[k].toFixed(3) }); return d }
  const log = () => { const s = JSON.stringify(clean(R.doc)); if (hist[at] === s) return; hist = hist.slice(0, at + 1); hist.push(s); if (hist.length > 60) hist.shift(); at = hist.length - 1; if (at) keep(s); btns() }
  const btns = () => { $('[data-undo]').disabled = at <= 0; $('[data-redo]').disabled = at >= hist.length - 1 }
  const go = async i => { if (i < 0 || i >= hist.length) return; at = i; choose(null); const w = !!R.doc?.wide; await R.setDoc(JSON.parse(hist[i])); keep(hist[i]); if (w != !!R.doc.wide) Object.assign(O, HOME(R.doc.wide)); $('#t').value = R.doc.time; clock(); lists(); btns() }
  const set = async (d, o) => { const w = !!R.doc?.wide, ok = await R.setDoc(d, o); if (ok) { if (w != !!R.doc.wide) { Object.assign(O, HOME(R.doc.wide)); cam = null } log(); if (app) { ring(); $('#t').value = R.doc.time; clock(); lists() } } return ok }
  /* ---- words become a room ---- */
  const validBrief = b => b && typeof b == 'object' && STYLES[b.style] && TYPES[b.type]
  async function ai(text) { // optional real AI on your own host: see functions/api/design.js
    if (!/^https?:/.test(location.protocol) || !window.SUNROOM_AI) return null
    try { const r = await fetch(window.SUNROOM_AI, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text }), signal: AbortSignal.timeout(20000) }); const b = r.ok && await r.json(); return validBrief(b) ? b : null } catch { return null }
  }
  async function design(text) {
    text = text.trim(); if (!text || busy) return; busy = true; $$('[data-ask] .sun').forEach(b => { b.disabled = true; b.textContent = 'Designing' }); seed++
    let b = null, by = ''; const m = text.replace(/[\u201c\u201d\u201e\u201f]/g, '"').replace(/"\s+#/g, '"#').match(/\{[\s\S]*\}/); if (m) try { const j = JSON.parse(m[0]); if (validBrief(j)) { b = j; by = 'Design pasted from Claude' } } catch { }
    if (!b) { b = await ai(text); if (b) by = 'Designed by AI' } if (!b) b = readBrief(text, seed)
    const d = furnish(b, seed), note = [by, TYPES[b.type], b.guess ? '' : STYLES[b.style].name].filter(Boolean).join(', ') + (b.guess && !by ? `. No style in your words, so I chose ${STYLES[b.style].name.toLowerCase()}.` : '')
    choose(null); await set(d); baseDoc = clean(R.doc); $('[data-made]').textContent = note; if (app) say(note); busy = false; $$('[data-ask] .sun').forEach(b => { b.disabled = false; b.textContent = 'Design it' })
  }
  $$('[data-ask]').forEach(f => f.onsubmit = e => { e.preventDefault(); const i = $('input', f); design(i.value); if (i.value.includes('{')) i.value = ''; i.blur() })
  EX.forEach(t => { const b = el('<button type="button"></button>'); b.textContent = t; b.onclick = () => { $('#q').value = t; design(t) }; $('#chips').append(b) })
  GAL.forEach(t => { const b = el(`<button type="button"><img src="${shot(t)}" alt="" loading="lazy" width="1280" height="720"><span></span></button>`); $('span', b).textContent = t; b.onclick = () => { open(); design(t) }; $('#grid').append(b) })
  /* ---- the camera follows the page ---- */
  const S = [ // where the camera stands in each chapter
    { p: V(1.3, 1.4, 4.5), t: V(.02, .98, -1.2), fov: 43, y: .17, x: 0 }, { p: V(2.35, 1.55, 3.1), t: V(-1.5, .72, -1.15), fov: 46, y: .1, x: 0 },
    { p: V(-.62, 1.12, -.62), t: V(.2, .56, -2.02), fov: 36, y: .1, x: 0 }, { p: V(2.2, 3.3, 3.7), t: V(-.15, .3, -.75), fov: 40, y: .03, x: 0 }]
  const M = [{ p: V(1.05, 1.42, 4.5), t: V(.2, 1, -1.4), fov: 40, y: .2, x: 0 }, { p: V(1.9, 1.6, 3.6), t: V(-1.2, .75, -1.3), fov: 44, y: .2, x: 0 }, { p: V(-.75, 1.15, -.3), t: V(-.05, .56, -2.05), fov: 36, y: .18, x: 0 }, { p: V(2, 3.9, 4.1), t: V(.1, .35, -.9), fov: 42, y: .2, x: 0 }]
  const WS = [{ p: V(1.02, 1.3, 5), t: V(1.02, .98, -2.8), fov: 39, y: .13, x: 0 }, { p: V(2.9, 1.5, 2.9), t: V(-1.35, .72, -1.5), fov: 45, y: .1, x: 0 }, { p: V(4.55, 1.55, .75), t: V(3.75, .52, -1.25), fov: 40, y: .1, x: 0 }, { p: V(2.6, 3.5, 4.8), t: V(1, .35, -1.1), fov: 42, y: .03, x: 0 }], WM = [{ p: V(3.1, 1.4, 4.1), t: V(3.45, 1.08, -2.4), fov: 42, y: .17, x: 0 }, { p: V(1.6, 1.5, 3.2), t: V(-1.1, .8, -2), fov: 44, y: .2, x: 0 }, { p: V(4.3, 1.5, .9), t: V(3.75, .52, -1.2), fov: 40, y: .18, x: 0 }, { p: V(4.6, 3.8, 4.4), t: V(2.6, .4, -1.5), fov: 44, y: .2, x: 0 }]
  const sm = x => x * x * (3 - 2 * x), cl = x => Math.min(1, Math.max(0, x)), mix = (a, b, k) => ({ p: a.p.clone().lerp(b.p, k), t: a.t.clone().lerp(b.t, k), fov: a.fov + (b.fov - a.fov) * k, x: 0, y: a.y + (b.y - a.y) * k })
  const swaps = [['ribbed_corduroy', '#7a3f26'], ['velour_velvet', '#1f5a50'], ['curly_teddy_natural', '#e6dccb'], ['fabric_leather_01', '#9a5a2e']]; let swap = 0, cam = null, off = false, lastT = -1
  const secs = ['#light', '#cloth', '#move'].map(s => $(s)); let tops = [], page = 0
  const measure = () => { tops = secs.map(s => s.offsetTop); page = $('#rooms').offsetTop }
  function story(now) {
    if (app) return orbit(now); const y = scrollY, h = innerHeight, set = baseDoc?.wide ? innerWidth < 860 ? WM : WS : innerWidth < 860 ? M : S; off = y > page + 10; if (off) return
    let c = set[0]; tops.forEach((t, i) => { const k = sm(cl((y - t + h * .85) / (h * .85))); if (k > 0) c = mix(set[i], set[i + 1], k) })
    c = { ...c, p: c.p.clone(), t: c.t.clone() }; if (!calm && y < h * .5) { c.p.x += px * .16; c.p.y -= py * .07 }
    if (!cam || calm) cam = c; else { const k = .14; cam.p.lerp(c.p, k); cam.t.lerp(c.t, k); for (const n of ['fov', 'x', 'y']) cam[n] += (c[n] - cam[n]) * k; if (cam.p.distanceTo(c.p) < 4e-4 && cam.t.distanceTo(c.t) < 4e-4) cam = c }
    R.look(cam)
    if (baseDoc && R.doc && !busy) { const a = cl((y - tops[0] + h * .2) / (h * 1.0)), z = cl((y - tops[1] + h * .8) / (h * .6)); let t = baseDoc.time; if (y > tops[0] - h * .2) { t = .04 + a * .68; t += (baseDoc.time > .6 ? .62 - t : .3 - t) * z } if (Math.abs(t - lastT) > .0015) { if (lastT >= 0 || y > 5) R.setTime(t); lastT = t }
      const q = (y - tops[1] + h * .25) / (h * 1.15), i = q > 0 && y < tops[2] - h * .35 ? 1 + Math.min(3, Math.floor(q * 4)) : 0; if (i != swap) { swap = i; const d = clean(R.doc), s = d.items.find(i => i.id == 'duo_bed2') || d.items.find(i => i.id == 'sofa' || i.id == 'bed' || i.id == 'SheenChair'), o = s && baseDoc.items.find(b => b.k == s.k); if (o) { if (i) { [s.fabric, s.color] = swaps[i - 1] } else { s.fabric = o.fabric; s.color = o.color } R.setDoc(d, { animate: false }) } } }
  }
  let px = 0, py = 0; addEventListener('pointermove', e => { if (e.pointerType == 'mouse') { px = e.clientX / innerWidth - .5; py = e.clientY / innerHeight - .5 } }, { passive: true })
  /* ---- designer camera ---- */
  const HOME = w => w ? innerWidth < 860 ? { yaw: -.12, pitch: .17, d: 7.6, t: V(3.3, .8, -.9) } : { yaw: .05, pitch: .19, d: 6.3, t: V(.95, .9, -.9) } : innerWidth < 860 ? { yaw: .1, pitch: .17, d: 7, t: V(.15, .8, -.9) } : { yaw: .27, pitch: .2, d: 5.6, t: V(0, .85, -.7) }, O = HOME(0), o = { ...O, t: O.t.clone() }
  function orbit() { for (const k of ['yaw', 'pitch', 'd']) o[k] += (O[k] - o[k]) * (calm ? 1 : .22); o.t.lerp(O.t, .22); if (Math.abs(O.yaw - o.yaw) + Math.abs(O.pitch - o.pitch) + Math.abs(O.d - o.d) < 6e-4) Object.assign(o, { yaw: O.yaw, pitch: O.pitch, d: O.d }); const c = Math.cos(o.pitch), m = innerWidth < 860; if (R.look({ p: V(o.t.x + Math.sin(o.yaw) * c * o.d, Math.max(.25, o.t.y + Math.sin(o.pitch) * o.d), o.t.z + Math.cos(o.yaw) * c * o.d), t: o.t, fov: R.doc?.wide && !m ? 51 : 40, x: m ? 0 : -.105, y: m ? .1 : .01 })) ring() }
  const lim = () => { O.yaw = Math.max(-1.2, Math.min(1.45, O.yaw)); O.pitch = Math.max(.02, Math.min(1.35, O.pitch)); O.d = Math.max(2.2, Math.min(10, O.d)) }
  /* ---- hands ---- */
  const P = new Map; let drag = null, pinch = 0
  const xy = e => [e.clientX, e.clientY]
  cv.addEventListener('pointerdown', e => { if (!app) return; cv.setPointerCapture(e.pointerId); P.set(e.pointerId, xy(e)); if (P.size == 2) { drag = null; pinch = 0; return } const k = R.pick(...xy(e)); drag = { k, x: e.clientX, y: e.clientY, moved: 0 }; if (k) { const it = R.obj(k).userData.it, s = R.spot(e.clientX, e.clientY, it, drag.g = R.grabY); drag.dx = s ? it.x - s.x : 0; drag.dz = s && s.z != null ? it.z - s.z : 0; drag.dy = s && s.y != null ? it.y - s.y : 0; if (PIECES[it.id].on != 'wall' && Math.hypot(drag.dx, drag.dz) > 1.4) drag.dx = drag.dz = 0 } cv.classList.add('hold') })
  cv.addEventListener('pointermove', e => {
    if (!app || !P.has(e.pointerId)) return; const l = P.get(e.pointerId), n = xy(e); P.set(e.pointerId, n)
    if (P.size == 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) O.d *= pinch / d; pinch = d; lim(); R.moving = 1; return }
    if (!drag) return; drag.moved += Math.abs(n[0] - l[0]) + Math.abs(n[1] - l[1]); if (drag.moved < 5) return; R.moving = 1
    if (drag.k) { if (sel != drag.k) choose(drag.k); const it = R.obj(drag.k).userData.it, s = R.spot(...n, it, drag.g); if (s) { if (s.w && s.w != (it.w || 'back')) drag.dx = drag.dy = 0; R.move(drag.k, s.w ? { w: s.w, x: s.x + drag.dx, y: s.y + drag.dy } : { x: s.x + drag.dx, z: s.z + drag.dz, up: s.up }); ring() } }
    else { O.yaw -= (n[0] - l[0]) * .005; O.pitch += (n[1] - l[1]) * .004; lim() }
  })
  const up = e => { if (!P.delete(e.pointerId)) return; cv.classList.remove('hold'); R.moving = 0; R.touch(); if (drag && app) { if (drag.moved < 5) choose(drag.k); else if (drag.k) log() } drag = null; pinch = 0 }
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up)
  cv.addEventListener('wheel', e => { if (!app) return; e.preventDefault(); O.d *= Math.exp(e.deltaY * .0011); lim() }, { passive: false })
  function ring() { const e = $('#ring'), b = sel && R.screen(sel); e.hidden = !b; if (b) Object.assign(e.style, { left: b.x0 - 6 + 'px', top: b.y0 - 6 + 'px', width: b.x1 - b.x0 + 12 + 'px', height: b.y1 - b.y0 + 12 + 'px' }) }
  const item = () => sel && R.obj(sel)?.userData.it
  async function edit(o) { const d = clean(R.doc), i = d.items.find(i => i.k == sel); if (!i) return; Object.assign(i, o); await set(d, { animate: false }); panel() }
  const act = { left: () => turn(Math.PI / 12), right: () => turn(-Math.PI / 12), copy: async () => { const d = clean(R.doc), i = { ...d.items.find(i => i.k == sel) }; delete i.k; i.x += .45; d.items.push(i); await set(d); choose(R.doc.items.at(-1).k) }, del: async () => { const d = clean(R.doc); d.items = d.items.filter(i => i.k != sel); choose(null); await set(d); say('Removed. Press Undo to bring it back.') } }
  const turn = a => { const i = item(); if (!i || PIECES[i.id].on == 'wall') return; R.move(sel, { r: (i.r || 0) + a }); ring(); log() }
  const DOT = ['#ece6da', '#cfc4b2', '#a39a8c', '#6d6a66', '#2f3133', '#7a3f26', '#a5642f', '#c48f2a', '#9c4a3a', '#d3a099', '#5f2230', '#1f5a50', '#6f7d58', '#a3ae95', '#3f668c', '#26364f'], WALLS = ['#ece8df', '#e3d8c6', '#d9bda8', '#bd9880', '#b9b6b0', '#8d8780', '#cfd6cf', '#a9b8ac', '#7d8f78', '#4b5a50', '#8ba3b5', '#4f6275', '#e4cd95', '#8c5043', '#8b7a93', '#3a3b3d']
  const dots = (list, cur, f) => { const w = el('<div class="dots"></div>'); list.forEach(c => { const b = el(`<button type="button" style="background:${c}" aria-label="Colour ${c}" aria-pressed="${c == cur}"></button>`); b.onclick = () => f(c); w.append(b) }); return w }
  function choose(k) { sel = k; panel(); ring() }
  function panel() {
    const i = item(), p = $('#pick'); p.hidden = !i || !app; if (!i) return; const d = PIECES[i.id], b = $('.body', p); $('b', p).textContent = d.name; b.innerHTML = ''
    const row = el(`<div class="row">${d.on == 'wall' ? '' : '<button data-a="left">Turn left</button><button data-a="right">Turn right</button>'}<button data-a="copy">Copy</button><button data-a="del">Remove</button></div>`); row.onclick = e => act[e.target.dataset.a]?.(); b.append(row)
    if (d.color) { b.append(el('<h4>Colour</h4>'), dots(d.tint ? ['#ffffff', ...DOT] : DOT, i.color || d.color, c => edit({ color: c }))) }
    if (d.fabric) { b.append(el('<h4>Fabric</h4>')); const w = el('<div class="fab"></div>'); for (const [f, n] of Object.entries(FABRICS)) { const x = el(`<button type="button" aria-pressed="${(i.fabric || d.fabric) == f}"><img src="${photo(`${f}`)}" alt="">${n}</button>`); x.onclick = () => edit({ fabric: f }); w.append(x) } b.append(w) }
    if (i.id == 'art') { b.append(el('<h4>Painting</h4>')); const w = el('<div class="fab art"></div>'); for (const [a, n] of Object.entries(ART)) { const x = el(`<button type="button" title="${n}" aria-label="${n}" aria-pressed="${i.art == a}"><img src="${photo(`art_${a}`)}" alt=""></button>`); x.onclick = () => edit({ art: a }); w.append(x) } b.append(w) }
  }
  /* ---- tray ---- */
  const CATS = [...new Set(Object.values(PIECES).map(p => p.group)), 'Room']; let cat = 'Seating'
  CATS.forEach(c => { const b = el(`<button type="button" aria-pressed="${c == cat}">${c}</button>`); b.onclick = () => { cat = c; $$('#cats button').forEach(x => x.setAttribute('aria-pressed', x == b)); $('#list').scrollTo(0, 0); lists() }; $('#cats').append(b) })
  function lists() {
    if (!app) return; const L = $('#list'); L.innerHTML = ''
    if (cat == 'Room') { const d = R.doc; L.append(el('<div class="sw">Floor</div>')); for (const [f, [n]] of Object.entries(FLOORS)) { const b = el(`<button type="button" class="tile" aria-pressed="${d.floor == f}"><img src="${photo(`${f}`)}" alt="">${n}</button>`); b.onclick = () => set({ ...clean(R.doc), floor: f }, { animate: false }); L.append(b) } for (const [k, n] of [['accent', 'Back wall'], ['wall', 'Other walls'], ['curtain', 'Curtains']]) L.append(el(`<div class="sw">${n}</div>`), dots(k == 'curtain' ? DOT : WALLS, d[k], c => set({ ...clean(R.doc), [k]: c }, { animate: false }))); return }
    for (const [id, p] of Object.entries(PIECES)) if (p.group == cat) { const b = el(`<button type="button"><img src="${photo(`p_${id}`)}" alt="" draggable="false">${p.name}</button>`); L.append(b); b.addEventListener('pointerdown', e => grab(e, id, b)); b.onclick = e => { if (e.detail == 0) add(id, ...free(id, innerWidth / 2 + 120, innerHeight * .62)) } }
  }
  // a tapped piece goes to the nearest bit of floor you can really see, not inside the bed
  const open_ = (x, y) => [[0, 0], [38, 0], [-38, 0], [0, -34], [24, -60], [-24, -60]].every(([a, b]) => { const k = R.pick(x + a, y + b); return !k || R.obj(k).userData.def.flat })
  const clear_ = q => R.doc.items.every(i => { const o = R.obj(i.k); if (!o || i.up || PIECES[i.id].on != 'floor' || PIECES[i.id].flat) return true; const z = o.userData.size, c = Math.abs(Math.cos(i.r || 0)), n = Math.abs(Math.sin(i.r || 0)); return Math.abs(q.x - i.x) > (z.x * c + z.z * n) / 2 + .42 || Math.abs(q.z - i.z) > (z.x * n + z.z * c) / 2 + .42 })
  function free(id, x, y) { const p = PIECES[id]; if (p.on != 'floor' || p.flat) return [x, y]; const low = innerHeight - (innerWidth < 860 ? 305 : 90), left = innerWidth < 860 ? 45 : 330, c = []; for (let v = 200; v <= low; v += 22) for (let u = left; u <= innerWidth - 45; u += 24) c.push([u, v, Math.hypot(u - x, (v - y) * 1.3)]); return c.sort((a, b) => a[2] - b[2]).find(([u, v]) => { const s = R.spot(u, v, { id }); return s && Math.abs(s.x) < 9 && clear_(s) && open_(u, v) }) || [x, y] }
  async function add(id, x, y) { const p = PIECES[id], s = R.spot(x, y, { id }) || (p.on == 'wall' ? { w: 'back', x: 1.6, y: 1.6 } : { x: 0, z: 0 }), d = clean(R.doc); d.items.push({ id, r: 0, ...s }); await set(d); choose(R.doc.items.at(-1).k); say(p.name + ' added') }
  function grab(e, id, b) {
    if (e.button) return; const x0 = e.clientX, y0 = e.clientY; let g = null, off = false; b.setPointerCapture?.(e.pointerId)
    const mv = e => { if (off) return; const dx = Math.abs(e.clientX - x0), dy = Math.abs(e.clientY - y0); if (!g && dx + dy > 8) { if (e.pointerType != 'mouse' && innerWidth < 860 && dx > dy) { off = true; return } g = el(`<img class="ghost" src="${photo(`p_${id}`)}" alt="">`); document.body.append(g) } if (g) { g.style.left = e.clientX + 'px'; g.style.top = e.clientY + 'px' } }
    const end = e => { b.removeEventListener('pointermove', mv); b.removeEventListener('pointerup', end); b.removeEventListener('pointercancel', end); if (g) { g.remove(); const t = $('#tray').getBoundingClientRect(); if (e.type == 'pointerup' && !(e.clientX > t.left && e.clientX < t.right && e.clientY > t.top)) add(id, e.clientX, e.clientY) } else if (e.type == 'pointerup' && !off) add(id, ...free(id, innerWidth < 860 ? innerWidth / 2 : innerWidth / 2 + 120, innerHeight * (innerWidth < 860 ? .56 : .66))) }
    b.addEventListener('pointermove', mv); b.addEventListener('pointerup', end); b.addEventListener('pointercancel', end)
  }
  /* ---- buttons ---- */
  const NM = t => t < .15 ? 'Morning' : t < .5 ? 'Daytime' : t < .8 ? 'Sunset' : 'Night'
  const clock = () => $('#tn').textContent = NM(+$('#t').value); $('#t').oninput = e => { R.setTime(+e.target.value); clock() }; $('#t').onchange = log
  let back = 0
  async function open() { if (app) return; back = scrollY; if (swap || Math.abs((R.doc?.time ?? 0) - (baseDoc?.time ?? 0)) > .01) { swap = 0; if (baseDoc) await R.setDoc(baseDoc, { animate: false }) } const old = saved && hist.length == 1 && saved.items && JSON.stringify(saved) != hist[0] ? saved : null; saved = null; if (old) await R.setDoc(old, { animate: false }).then(log); Object.assign(O, HOME(R.doc.wide)); app = true; off = false; $('#app').hidden = false; root.classList.add('app'); $('#t').value = R.doc.time; clock(); lists(); btns(); R.touch(); say(old ? 'Your last room is back. Drag furniture to move it.' : 'Drag furniture to move it. Drag the floor to look around.') }
  function close() { app = false; choose(null); baseDoc = clean(R.doc); lastT = -1; cam = null; $('#app').hidden = true; root.classList.remove('app'); scrollTo({ top: Math.min(back, innerHeight * .2), behavior: 'instant' }) }
  $$('[data-open]').forEach(b => b.onclick = open); $('[data-close]').onclick = close; $('[data-un]').onclick = () => choose(null); $('[data-undo]').onclick = () => go(at - 1); $('[data-redo]').onclick = () => go(at + 1)
  const enc = d => btoa(unescape(encodeURIComponent(JSON.stringify({ ...d, items: d.items.map(({ k, ...i }) => i) })))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), dec = s => JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/')))))
  $('[data-share]').onclick = async () => { const u = location.href.split('#')[0] + '#room=' + enc(clean(R.doc)); try { await navigator.clipboard.writeText(u); say('Link copied. It opens this exact room.') } catch { prompt('Copy this link', u) } }
  $('[data-claude]').onclick = async () => { const i = $('#q2'), t = i.value.trim(); if (!t) { i.focus(); return say('First describe your room in the box.') } try { await navigator.clipboard.writeText(ASK_AI(t)); say('Copied. Paste it into Claude, then paste the answer back into the box.'); i.value = ''; i.focus() } catch { prompt('Copy this into Claude', ASK_AI(t)) } }
  $('[data-photo]').onclick = async e => { const b = e.target; b.disabled = true; b.textContent = 'Developing'; const f = await R.photo(1920, 1080), a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = 'my-room.jpg'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5e3); b.disabled = false; b.textContent = 'Save photo'; ring(); say('Photo saved') }
  addEventListener('keydown', e => { if (!app || /INPUT/.test(document.activeElement?.tagName) && document.activeElement.type != 'range') return; const z = (e.ctrlKey || e.metaKey) && e.key.toLowerCase(); if (z == 'z') { e.preventDefault(); return go(at + (e.shiftKey ? 1 : -1)) } if (z == 'y') { e.preventDefault(); return go(at + 1) } if (e.key == 'Escape') return sel ? choose(null) : close(); const i = item(); if (!i || document.activeElement?.type == 'range') return; const s = e.shiftKey ? .3 : .06, w = PIECES[i.id].on == 'wall', mv = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[e.key]; if (mv) { e.preventDefault(); R.move(sel, w ? { x: i.x + mv[0], y: i.y - mv[1] } : { x: i.x + mv[0], z: i.z + mv[1] }); ring(); log() } else if (e.key == 'Delete' || e.key == 'Backspace') act.del(); else if (e.key.toLowerCase() == 'r') turn(Math.PI / 12) })
  const fit = () => { R.size(innerWidth, app ? innerHeight : cv.clientHeight); measure(); ring() }; let rw = 0; addEventListener('resize', () => { if (innerWidth == rw && innerWidth < 860 && !app) return measure(); rw = innerWidth; fit() }); addEventListener('load', measure)
  window.sunroom = { S, M, R, design, open, close, get sel() { return sel }, get hist() { return hist.length }, get busy() { return busy } }
  fit(); let d = null; try { const h = location.hash.match(/^#room=(.+)/); if (h) d = dec(h[1]) } catch { } const shared = !!d; if (shared) saved = null
  d ??= SITE.scene == 'two-bedrooms' ? structuredClone(DUO_DOC) : furnish(readBrief(SITE.start || 'warm mid-century living room at sunset', 1), 1)
  R.setDoc(d, { animate: false }).then(() => { baseDoc = clean(R.doc); log(); const t0 = performance.now(); const f = n => { story(n); if (!off || app) R.render(n); requestAnimationFrame(f) }; requestAnimationFrame(f); const w = setInterval(() => { if (R.stats.bakeN > 40 || performance.now() - t0 > 9000) { clearInterval(w); root.classList.add('ready'); if (shared) open() } }, 60) })
}
