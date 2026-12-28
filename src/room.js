import * as T from 'three'
import { U, patch, r2, sky } from './light.js'
import { make, PIECES, FLOORS, cloth } from './pieces.js'
import { tex } from './assets.js'
const X0 = -3.3
const W = 6.6, D = 5.6, H = 2.85, WIN = { z0: -1.75, z1: 1.55, y0: .32, y1: 2.5 }, BAKE = 200, REST = 96
export const ROOM = { W, D, H }
const V = (x, y, z) => new T.Vector3(x, y, z), ease = x => 1 - (1 - x) ** 3
export function createRoom(canvas, opt = {}) {
  const R = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!opt.keep })
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.toneMapping = T.AgXToneMapping; R.autoClear = true
  const scene = new T.Scene, cam = new T.PerspectiveCamera(38, 1, .05, 60), items = new T.Group; scene.add(items)
  U.bmin.value.set(-W / 2, 0, -D / 2); U.bmax.value.set(W / 2, H, D / 2); U.probe.value.set(0, 1.25, 0)
  let doc = null, SK = sky(.3), bakeN = 0, bakeI = 0, restN = 0, restI = 0, seq = 0, live = true, dead = false, W0 = 1, H0 = 1, dpr = 1, expo = 1, wantExpo = 1, moving = 0
  /* ---- shell: every wall has its own light map, baked by this same page ---- */
  const AW = 1024, AH = 736, SLOT = { floor: [0, 0, 640, 543], ceiling: [648, 0, 256, 217], right: [648, 225, 300, 155], left: [648, 388, 300, 155], back: [0, 552, 400, 173], front: [408, 552, 200, 86] }
  const atlas = new T.WebGLRenderTarget(AW, AH, { type: T.HalfFloatType, depthBuffer: false }); atlas.texture.channel = 1
  const lamb = new T.MeshLambertMaterial({ color: '#fff', transparent: true, depthTest: false, depthWrite: false }); lamb.onBeforeCompile = s => { s.vertexShader = 'attribute vec2 slot;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\ngl_Position=vec4(slot*2.-1.,0.,1.);') }
  let X1 = W / 2; const right = [], shell = [], bk = { p: [], n: [], s: [], i: [] }, add = (name, w, h, pos, rot, geo) => {
    const g = geo || new T.PlaneGeometry(w, h), S = SLOT[name], u = g.attributes.uv, u1 = new Float32Array(u.count * 2); for (let i = 0; i < u.count; i++) { u1[i * 2] = (S[0] + .5 + u.getX(i) * (S[2] - 1)) / AW; u1[i * 2 + 1] = (S[1] + .5 + u.getY(i) * (S[3] - 1)) / AH } g.setAttribute('uv1', new T.BufferAttribute(u1, 2))
    const m = new T.Mesh(g, patch(new T.MeshStandardMaterial({ color: '#fff', roughness: .9, lightMap: atlas.texture, lightMapIntensity: Math.PI }), 1)); m.position.copy(pos); m.rotation.set(...rot); m.name = name; scene.add(m); m.updateMatrixWorld()
    const n = new T.Vector3(0, 0, 1).applyQuaternion(m.quaternion), f = bk.p.length / 3; for (const [x, y] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const v = new T.Vector3((x - .5) * w, (y - .5) * h, 0).applyMatrix4(m.matrixWorld); bk.p.push(v.x, v.y, v.z); bk.n.push(n.x, n.y, n.z); bk.s.push((S[0] + x * S[2]) / AW, (S[1] + y * S[3]) / AH) } bk.i.push(f, f + 1, f + 2, f, f + 2, f + 3)
    shell.push({ name, m, w, h }); return m
  }
  const q = Math.PI / 2
  add('floor', W, D, V(0), [-q, 0, 0], 0, 640); add('ceiling', W, D, V(0, H, 0), [q, 0, 0]); add('back', W, H, V(0, H / 2, -D / 2), [0, 0, 0]); add('front', W, H, V(0, H / 2, D / 2), [0, Math.PI, 0]); add('right', D, H, V(W / 2, H / 2, 0), [0, -q, 0])
  { const s = new T.Shape([[-D / 2, -H / 2], [D / 2, -H / 2], [D / 2, H / 2], [-D / 2, H / 2]].map(p => new T.Vector2(...p))), x0 = -WIN.z1, x1 = -WIN.z0, y0 = WIN.y0 - H / 2, y1 = WIN.y1 - H / 2; s.holes.push(new T.Path([[x0, y0], [x0, y1], [x1, y1], [x1, y0]].map(p => new T.Vector2(...p))))
    const g = new T.ShapeGeometry(s), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / D + .5, p.getY(i) / H + .5); add('left', D, H, V(-W / 2, H / 2, 0), [0, q, 0], g) }
  const bakeG = new T.BufferGeometry; bakeG.setAttribute('position', new T.Float32BufferAttribute(bk.p, 3)); bakeG.setAttribute('normal', new T.Float32BufferAttribute(bk.n, 3)); bakeG.setAttribute('slot', new T.Float32BufferAttribute(bk.s, 2)); bakeG.setIndex(bk.i)
  const bakeM = new T.Mesh(bakeG, lamb), bakeC = new T.OrthographicCamera(-.01, .01, .01, -.01, .1, .2); lamb.side = T.DoubleSide; bakeM.frustumCulled = false; bakeM.receiveShadow = true; bakeM.visible = false; scene.add(bakeM); bakeC.position.set(0, -400, 0); bakeC.updateMatrixWorld()
  // solid outside of the house: only blocks light, and only for light that comes from outside
  const amb = [], blockMat = new T.MeshDepthMaterial({ side: T.DoubleSide }), noCol = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false })
  const wall = (w, h, d, x, y, z) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), noCol); m.position.set(x, y, z); m.castShadow = true; m.frustumCulled = false; m.customDepthMaterial = blockMat; m.customDistanceMaterial = new T.MeshDistanceMaterial; m.onBeforeShadow = (r, o, c, sc) => { blockMat.depthWrite = !amb.includes(sc) }; m.onAfterShadow = () => { blockMat.depthWrite = true }; scene.add(m) }
  const k = .22; wall(W + 2 * k, k, D + 2 * k, 0, H + k / 2, 0); wall(W + 2 * k, H, k, 0, H / 2, -D / 2 - k / 2); wall(W + 2 * k, H, k, 0, H / 2, D / 2 + k / 2); wall(k, H, D, W / 2 + k / 2, H / 2, 0); right.push(scene.children.at(-1)); wall(2, k, D + 2 * k, W / 2 + 1.2, H + k / 2, 0); wall(2, H, k, W / 2 + 1.2, H / 2, -D / 2 - k / 2); wall(2, H, k, W / 2 + 1.2, H / 2, D / 2 + k / 2)
  wall(k, WIN.y0, D, -W / 2 - k / 2, WIN.y0 / 2, 0); wall(k, H - WIN.y1, D, -W / 2 - k / 2, (H + WIN.y1) / 2, 0); wall(k, H, WIN.z0 + D / 2, -W / 2 - k / 2, H / 2, (WIN.z0 - D / 2) / 2); wall(k, H, D / 2 - WIN.z1, -W / 2 - k / 2, H / 2, (WIN.z1 + D / 2) / 2)
  /* ---- window, skirting, curtains, view ---- */
  const trim = patch(new T.MeshStandardMaterial({ color: '#efece5', roughness: .5 })), fit = new T.Group; scene.add(fit)
  const bar = (w, h, d, x, y, z, m = trim) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; fit.add(o); return o }
  { const X = -W / 2 - .1; setTimeout(() => { bar(.21, .03, wl + .06, X, WIN.y1 + .014, wz); for (const z of [WIN.z0 - .014, WIN.z1 + .014]) bar(.21, wh + .06, .03, X, wy, z) }) }
  const wz = (WIN.z0 + WIN.z1) / 2, wl = WIN.z1 - WIN.z0, wy = (WIN.y0 + WIN.y1) / 2, wh = WIN.y1 - WIN.y0, fx = -W / 2 - .12
  bar(.2, .03, wl + .1, -W / 2 - .07, WIN.y0 + .004, wz); for (const y of [WIN.y0 + .045, WIN.y1 - .03]) bar(.055, .06, wl, fx, y, wz); for (let i = 0; i <= 3; i++) bar(.055, wh, i % 3 ? .045 : .06, fx, wy, WIN.z0 + wl * i / 3)
  for (const [w, d, x, z] of [[W, .014, 0, -D / 2 + .007], [.014, D, W / 2 - .007, 0], [.014, D, -W / 2 + .007, 0]]) { const o = bar(w, .1, d, x, .05, z); if (x > 0) right.push(o); if (w == W) right.back = o }
  const viewMat = new T.MeshBasicMaterial({ color: '#fff' }), view = new T.Mesh(new T.PlaneGeometry(27, 13.8), viewMat); view.position.set(-11.5, 2.5, -5); view.rotation.y = q; scene.add(view)
  tex('view_garden', 1).then(t => { t = t.clone(); t.wrapS = T.ClampToEdgeWrapping; t.needsUpdate = true; viewMat.map = t; viewMat.needsUpdate = true; touch() })
  let curtainM; const curtains = new T.Group; fit.add(curtains)
  async function curtain(color) {
    const m = await cloth('rough_linen', color, 1); m.side = T.DoubleSide; m.emissive.set(color); m.emissiveMap = m.map; curtainM = m; m.emissiveIntensity = SK.skyI * .07; curtains.children.forEach(o => { o.geometry.dispose(); o.material.dispose() }); curtains.clear()
    for (const [z, w] of [[WIN.z0 - .16, .52], [WIN.z1 + .16, .52]]) { const g = new T.PlaneGeometry(w, H - .14, 90, 14), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i) / H + .5; p.setZ(i, .05 * Math.sin(x * 62) * (.72 + .35 * (1 - y)) + .012 * Math.sin(x * 23 + y * 4)); p.setX(i, x * (1 + .1 * (1 - y))) } g.computeVertexNormals(); const o = new T.Mesh(g, m); o.rotation.y = q; o.position.set(-W / 2 + .1, (H - .14) / 2 + .025, z); o.castShadow = o.receiveShadow = true; curtains.add(o) }
    const rail = new T.Mesh(new T.CylinderGeometry(.012, .012, wl + 1.15, 16), patch(new T.MeshStandardMaterial({ color: '#8b6d43', metalness: 1, roughness: .35 }))); rail.rotation.x = q; rail.position.set(-W / 2 + .1, H - .1, wz); curtains.add(rail)
  }
  /* ---- lights: one sun, one patch of sky, two of bounce light, one lamp ---- */
  const dl = (n = 1024, s = 4.6) => { const l = new T.DirectionalLight('#fff', 0); l.castShadow = true; l.shadow.mapSize.set(n, n); const c = l.shadow.camera; c.left = c.bottom = -s; c.right = c.top = s; c.near = .1; c.far = 24; l.shadow.normalBias = .018; l.shadow.bias = -.0006; l.shadow.autoUpdate = false; scene.add(l, l.target); l.target.position.set(0, 1.2, 0); return l }
  function setWide(x) { if (x === X1) return; const f = (x - X0) / W, c = (x + X0) / 2; right[0].position.x += x - X1; right[1].position.x += x - X1; right.back.scale.x = f; right.back.position.x = c; for (const s of shell) if (s.name == 'right') s.m.position.x = x; else if (s.name != 'left') { s.m.scale.x = f; s.m.position.x = c } const p = bakeG.attributes.position; for (let i = 0; i < p.count; i++) if (p.getX(i) > 0) p.setX(i, x); p.needsUpdate = true; X1 = x; U.bmax.value.x = x; U.probe.value.x = c; cc.position.x = c; const e = x > 4 ? 5.7 : 4.6; for (const l of [sun, sk, ...am]) { l.target.position.x = c; l.target.updateMatrixWorld(); const q = l.shadow.camera; q.left = q.bottom = -e; q.right = q.top = e; q.updateProjectionMatrix() } first = true; wide = true }
  let wide = false
  const sun = dl(2048), sk = dl(), am = [dl(768)]; amb.push(...am.map(l => l.shadow.camera))
  const pt = new T.PointLight('#fff', 0, 0, 2); pt.castShadow = true; pt.shadow.mapSize.set(512, 512); pt.shadow.bias = -.004; pt.shadow.camera.near = .05; pt.shadow.autoUpdate = false; scene.add(pt)
  const extra = [0].map(() => { const l = new T.PointLight('#fff', 0, 0, 2); scene.add(l); return l })
  const aim = (l, dir) => { l.position.copy(l.target.position).addScaledVector(dir, 11); l.updateMatrixWorld() }
  const radiance = (() => { const f = Array.from({ length: 6 }, () => new T.Color(.6, .58, .55)); return Object.assign(d => { const c = new T.Color(0, 0, 0), a = [d.x, d.y, d.z]; a.forEach((v, i) => { const s = f[i * 2 + (v < 0)], w = v * v; c.r += s.r * w; c.g += s.g * w; c.b += s.b * w }); return c }, { f }) })()
  const lamps = () => { const out = []; for (const o of items.children) { const l = o.userData.lamp; if (l) { const p = l.p.clone().applyEuler(o.rotation).add(o.userData.at || o.position); out.push({ p, I: l.I, col: l.col, o }) } } return out }
  let sig = ''
  let shDirty = true, lastCap = 0
  function setLights(sample, i) {
    if (sample) shDirty = true
    const LL = lamps(), on = doc?.lamps == null ? SK.lamp : doc.lamps ? Math.max(.25, SK.lamp) : 0; for (const o of items.children) for (const m of o.userData.glow || []) m.emissiveIntensity = m.userData.glow * on
    const all = [sun, sk, ...am]
    if (!sample) { sun.color.copy(SK.sun); sun.intensity = SK.sunI; aim(sun, SK.dir); sk.intensity = am[0].intensity = 0; const a = [pt, ...extra]; a.forEach((l, j) => { const s = LL[j]; l.intensity = s ? s.I * on : 0; if (s) { l.position.copy(s.p); l.color.copy(s.col) } l.updateMatrixWorld() }); if (shDirty) { sun.shadow.needsUpdate = true; pt.shadow.needsUpdate = on > 0; shDirty = false } return }
    const [a, b] = r2(i), [c, d] = r2(i + 17), s = .013 * Math.sqrt(a), th = b * 6.283, up = V(0, 1, 0), t1 = V().crossVectors(SK.dir, up).normalize(), t2 = V().crossVectors(SK.dir, t1)
    aim(sun, SK.dir.clone().addScaledVector(t1, s * Math.cos(th)).addScaledVector(t2, s * Math.sin(th)).normalize()); sun.color.copy(SK.sun); sun.intensity = SK.sunI
    const r = Math.sqrt(a * .955), cs = Math.sqrt(1 - r * r); aim(sk, V(-cs, r * Math.sin(th), r * Math.cos(th))); const low = r * Math.sin(th) < -.05; sk.color.copy(SK.sky); if (low) sk.color.multiply(new T.Color(.42, .46, .3)); sk.intensity = SK.skyI * Math.PI * .955
    const y = 1 - 2 * c, rr = Math.sqrt(1 - y * y), ph = d * 6.283, dir = V(rr * Math.cos(ph), y, rr * Math.sin(ph)); aim(am[0], dir); am[0].color.copy(radiance(dir)); am[0].intensity = 4 * Math.PI
    for (const l of all) l.shadow.needsUpdate = l.intensity > 0
    const lp = LL.length && on ? LL[i % LL.length] : null; pt.intensity = lp ? lp.I * on * LL.length : 0; if (lp) { pt.position.copy(lp.p).add(V((a - .5) * .1, (c - .5) * .1, (d - .5) * .1)); pt.color.copy(lp.col); pt.updateMatrixWorld(); pt.shadow.needsUpdate = true } extra.forEach(l => l.intensity = 0)
  }
  const modeRest = v => { U.envD.value = v ? 0 : 1; U.spec.value = v ? 0 : 1; U.ao.value = v ? 0 : 1 }
  function bake(n) {
    scene.background = null; bakeM.visible = true; const bg = R.autoClear; R.autoClear = false; R.setRenderTarget(atlas)
    for (let i = 0; i < n; i++) { setLights(true, ++bakeI); bakeN++; lamb.opacity = 1 / bakeN; R.render(scene, bakeC) }
    bakeM.visible = false; R.autoClear = bg; R.setRenderTarget(null)
  }
  /* ---- the room lights itself: a small picture of the room becomes the bounce light ---- */
  const cube = new T.WebGLCubeRenderTarget(96, { type: T.HalfFloatType, generateMipmaps: false }), cc = new T.CubeCamera(.05, 40, cube), pm = new T.PMREMGenerator(R); cc.position.copy(U.probe.value); let envRT = null; const px = new Uint16Array(96 * 96 * 4), hf = T.DataUtils.fromHalfFloat
  const voidC = new T.Color
  function capture() {
    scene.background = null
    setLights(false); modeRest(false); cc.update(R, scene); let lum = 0
    for (let f = 0; f < 6; f++) { R.readRenderTargetPixels(cube, 0, 0, 96, 96, px, f); let r = 0, g = 0, b = 0, n = 0; for (let i = 0; i < px.length; i += 52) { r += Math.min(20, hf(px[i])); g += Math.min(20, hf(px[i + 1])); b += Math.min(20, hf(px[i + 2])); n++ } radiance.f[f].setRGB(r / n, g / n, b / n); if (f != 1) lum += (r * .25 + g * .65 + b * .1) / n / 5 }
    const c = radiance.f, nx = c[1]; radiance.win = nx.clone(); // sky through the window is sampled on its own, so the wall itself counts here
    c[1] = c[0].clone().multiplyScalar(.6)
    const old = envRT; envRT = pm.fromCubemap(cube.texture); scene.environment = envRT.texture; old?.dispose(); { let a = [0, 0, 0]; radiance.f.forEach(c => { a[0] += c.r; a[1] += c.g; a[2] += c.b }); const g = a[1]; wantWB = a.map(v => Math.pow(g / Math.max(v, 1e-4), doc?.wide ? .78 : .5)) } wantExpo = Math.min(3.2, Math.max(.4, .5 / Math.pow(lum + .02, .8))) * (1 + ((doc?.bright || 1) - 1) * (.25 + .75 * SK.day)); if (first) { expo = wantExpo; wb.set(...wantWB); first = false }
  }
  let first = true, wantWB = [1, 1, 1]; const wb = V(1, 1, 1)
  /* ---- picture: live while moving, then it settles into a clean photo ---- */
  let A, B, C; const quadCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(new T.PlaneGeometry(2, 2)), qs = new T.Scene; quad.frustumCulled = false; qs.add(quad)
  const vs = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}'
  const mixM = new T.ShaderMaterial({ vertexShader: vs, fragmentShader: 'uniform sampler2D t;uniform float a;varying vec2 v;void main(){gl_FragColor=vec4(min(texture2D(t,v).rgb,vec3(60.)),a);}', uniforms: { t: { value: null }, a: { value: 1 } }, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })
  const outM = new T.ShaderMaterial({ vertexShader: vs, depthTest: false, depthWrite: false, uniforms: { a: { value: null }, b: { value: null }, k: { value: 0 }, e: { value: 1 }, ct: { value: 0 }, w: { value: wb }, px: { value: new T.Vector2 } }, fragmentShader: `uniform sampler2D a,b;uniform float k,e,ct;uniform vec2 px;uniform vec3 w;varying vec2 v;
    vec3 g(float l,vec2 o){return textureLod(a,v+o*px*exp2(l),l).rgb;}
    vec3 T1(vec2 o){vec3 c=textureLod(a,v+o*px,0.).rgb;return c/(1.+max(c.r,max(c.g,c.b)));} float Y(vec3 c){return dot(c,vec3(.3,.59,.11));}
    vec3 fx(){vec3 m=T1(vec2(0.));float M=Y(m),a1=Y(T1(vec2(-.5,-.5))),b1=Y(T1(vec2(.5,-.5))),c1=Y(T1(vec2(-.5,.5))),d1=Y(T1(vec2(.5,.5))),lo=min(M,min(min(a1,b1),min(c1,d1))),hi=max(M,max(max(a1,b1),max(c1,d1)));if(hi-lo>max(.02,hi*.08)){vec2 d=vec2(-((a1+b1)-(c1+d1)),(a1+c1)-(b1+d1));d=clamp(d/(min(abs(d.x),abs(d.y))+max((a1+b1+c1+d1)*.03,.008)),-6.,6.);vec3 A1=.5*(T1(d*-.1667)+T1(d*.1667)),B1=A1*.5+.25*(T1(d*-.5)+T1(d*.5));float l=Y(B1);m=(l<lo||l>hi)?A1:B1;}return m/max(1e-3,1.-max(m.r,max(m.g,m.b)));}
    void main(){vec3 c=k<1.?fx():vec3(0.);if(k>0.)c=mix(c,texture2D(b,v).rgb,k);vec3 h=vec3(0.);for(int i=0;i<4;i++){float f=float(i)*1.5708+.6;h+=g(5.,vec2(cos(f),sin(f))*.8);}c=mix(c,h/4.,.055)*e*w;
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    vec3 q=gl_FragColor.rgb;q=mix(q,q*q*(3.-2.*q),.74);q=pow(max(vec3(0.),(q-.03*ct)/(1.-.03*ct)),vec3(1.+.42*ct));q=min(q*(1.+.1*ct),1.);float l=dot(q,vec3(.25,.65,.1));q=max(vec3(0.),mix(vec3(l),q,1.04));gl_FragColor.rgb=q;
    #include <colorspace_fragment>
    gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5)-.5)/255.;}` })
  const pass = (m, rt) => { quad.material = m; const c = R.autoClear; R.autoClear = false; R.setRenderTarget(rt); R.render(qs, quadCam); R.setRenderTarget(null); R.autoClear = c }
  let scale = 1, slow = 0, lastF = 0
  function pace(now) { const d = now - lastF; lastF = now; if (opt.noAdapt || d > 400) return; slow = d > 30 ? slow + 1 : Math.max(0, slow - .34); if (slow > 14 && scale > .62) { scale = scale > .9 ? .8 : .62; slow = -20; A.setSize(Math.round(W0 * dpr * scale), Math.round(H0 * dpr * scale)); outM.uniforms.px.value.set(1 / A.width, 1 / A.height); touch() } }
  function size(w, h, d = Math.min(devicePixelRatio || 1, opt.maxDpr || 1.5)) {
    W0 = w; H0 = h; dpr = d; R.setPixelRatio(d); R.setSize(w, h, false); const x = Math.round(w * d), y = Math.round(h * d);[A, B, C].forEach(t => t?.dispose())
    A = new T.WebGLRenderTarget(Math.round(x * scale), Math.round(y * scale), { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }); B = new T.WebGLRenderTarget(x, y, { type: T.HalfFloatType }); C = new T.WebGLRenderTarget(x, y, { type: T.HalfFloatType, depthBuffer: false }); outM.uniforms.px.value.set(1 / A.width, 1 / A.height); frame(); touch()
  }
  const V0 = { p: V(1.35, 1.38, 4.25), t: V(-.12, .98, -1.2), fov: 41, x: 0, y: 0 }, cur = { p: V0.p.clone(), t: V0.t.clone(), fov: 38, x: 0, y: 0 }
  function frame() { cam.aspect = W0 / H0; cam.fov = cur.fov; const k = cam.aspect < 1 ? 1.24 : cam.aspect < 1.45 ? 1.1 : 1; cam.fov = 2 * Math.atan(Math.tan(cam.fov * Math.PI / 360) * k) * 180 / Math.PI; cam.position.copy(cur.p); cam.setViewOffset(W0, H0, cur.x * W0, cur.y * H0, W0, H0); cam.lookAt(cur.t); cam.updateMatrixWorld(); cam.updateProjectionMatrix() }
  const touch = (light) => { live = true; if (light) { shDirty = true; lastTouch = performance.now() } restN = 0; if (light) { bakeN = Math.min(bakeN, light === 2 ? 0 : 14); stage = 0 } }
  let stage = 0, frames = 0, lastTouch = 0; const tick = new Set, anims = new Set
  const back = () => { const f = radiance.f; voidC.setRGB((f[2].r + f[4].r) * .4, (f[2].g + f[4].g) * .4, (f[2].b + f[4].b) * .4); scene.background = voidC }
  function render(now) {
    if (dead) return; pace(now); frames++; for (const f of tick) f(now); for (const a of anims) { const k = Math.min(1, (now - a.t0) / a.ms); if (k >= 0) a.f(k); if (k >= 1) { anims.delete(a); a.end?.() } touch(1) }
    if (!doc) return; const goal = opt.fast ? 48 : BAKE
    if (Math.abs(wantExpo - expo) > .004) { expo += (wantExpo - expo) * .14; wb.lerp(V(...wantWB), .14); if (restN > 8) restN = 8 } else expo = wantExpo
    if (bakeN < goal) { modeRest(false); { const busy = live || moving || anims.size; if (!busy || frames % 2) bake(opt.fast ? 8 : busy ? 1 : 3) } const calm = !moving && !anims.size && now - lastTouch > 220; if (stage == 0 && bakeN >= 14 && (first || calm || now - lastCap > 900)) { lastCap = now; capture(); stage = 1 } else if (stage == 1 && bakeN >= 42 && calm) { capture(); stage = 2; bakeN = 12 } else if (stage == 2 && bakeN >= goal - 4 && calm) { capture(); stage = 3 } live = true; restN = 0 }
    if (live) { back(); modeRest(false); setLights(false); R.setRenderTarget(A); R.render(scene, cam); outM.uniforms.a.value = A.texture; live = false; draw(); return }
    if (moving || opt.noRest || restN >= REST) { if (expo !== wantExpo) draw(); return }
    back(); modeRest(true); for (let i = 0; i < (opt.fast ? 6 : 1); i++) { setLights(true, ++restI + 900); const [a, b] = r2(restI); cam.setViewOffset(W0, H0, cur.x * W0 + (a - .5) / dpr, cur.y * H0 + (b - .5) / dpr, W0, H0); restN++; R.setRenderTarget(B); R.render(scene, cam); mixM.uniforms.t.value = B.texture; mixM.uniforms.a.value = 1 / restN; pass(mixM, C) } modeRest(false); frame(); draw(); if (restN >= REST) opt.onRest?.()
  }
  function photo(w = 1920, h = 1080) { return new Promise(ok => { const a = [W0, H0, dpr], of = opt.fast; const box = { w: W0, h: H0 }; size(w, h, 1); opt.fast = true; const f = () => { if (restN >= REST) { tick.delete(f); draw(); canvas.toBlob(b => { opt.fast = of; size(...a); ok(b) }, 'image/jpeg', .93) } }; tick.add(f); void box }) }
  const draw = () => { const u = outM.uniforms; u.b.value = C.texture; u.k.value = T.MathUtils.smoothstep(restN, 10, 34); u.e.value = expo; u.ct.value = doc?.contrast || 0; pass(outM, null) }
  /* ---- the document ---- */
  const floorM = shell[0].m.material, wallsM = ['back', 'front', 'right', 'left'].map(n => shell.find(s => s.name == n))
  async function surfaces(d) {
    const f = FLOORS[d.floor] ? d.floor : 'laminate_floor_02', [, sz] = FLOORS[f], [a, b, c, wn, wd] = await Promise.all([tex(f + '.d', 1), tex(f + '.n'), tex(f + '.r'), tex('white_stucco.n'), tex('white_stucco.d', 1)]), W = d.wide ? 5.1 - X0 : 6.6, conc = d.paint?.some(p => p[2] == 'concrete') && (await tex('concrete_wall_008.d', 1)).image, rep = (t, x, y) => { t = t.clone(); t.repeat.set(x, y); t.needsUpdate = true; return t }
    Object.assign(floorM, { map: rep(a, W / sz, D / sz), normalMap: rep(b, W / sz, D / sz), roughnessMap: rep(c, W / sz, D / sz), roughness: f == 'marble_01' ? .55 : .8 }); floorM.normalScale.set(.6, .6); floorM.needsUpdate = true
    for (const s of wallsM) { const m = s.m.material; m.color.set(d.wall); m.normalMap = rep(wn, (s.w == 6.6 ? W : s.w) / 1.1, s.h / 1.1); m.normalScale.set(.35, .35); m.needsUpdate = true } { const m = wallsM[0].m.material; m.color.set(d.accent || d.wall); if (m.map?.isCanvasTexture) m.map.dispose(); m.map = d.paint ? paint(d.paint, W, conc) : wallsM[1].m.material.map; m.needsUpdate = true } shell[1].m.material.color.set('#f6f4ef'); trim.color.set(d.trim || '#efece5'); await curtain(d.curtain || '#e9e1d2')
  }
  function paint(bands, W, conc) { const c = document.createElement('canvas'), h = 720; c.width = 2048; c.height = h; const x = c.getContext('2d'), k = 2048 / W; for (const [a, b, col] of bands) { const l = (a - X0) * k, w = (b - a) * k + 1; if (col == 'concrete') { x.save(); x.beginPath(); x.rect(l, 0, w, h); x.clip(); for (let i = 0; i < w; i += h) x.drawImage(conc, l + i, 0, h, h); x.globalCompositeOperation = 'color'; x.fillStyle = '#878d92'; x.fillRect(l, 0, w, h); x.globalCompositeOperation = 'multiply'; x.fillStyle = '#c3c8cc'; x.fillRect(l, 0, w, h); x.restore() } else { x.fillStyle = col; x.fillRect(l, 0, w, h) } } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t }
  const ray = new T.Raycaster, tops = () => items.children.filter(o => o.userData.def.top)
  function place(o, it) {
    const on = o.userData.def.on, s = o.userData.size, hw = s.x / 2, hd = s.z / 2; let y = 0
    if (on == 'wall') { const w = it.w || 'back', bk = w == 'back', a = T.MathUtils.clamp(it.x, (bk ? X0 : -D / 2) + hw + .05, (bk ? X1 : D / 2) - hw - .05); it.x = a; it.y = T.MathUtils.clamp(it.y ?? 1.62, s.y / 2 + .12, H - s.y / 2 - .05); w == 'back' ? (o.position.set(a, it.y, -D / 2 + .004), o.rotation.y = 0) : (o.position.set(X1 - .004, it.y, a), o.rotation.y = -q); return }
    const c = Math.abs(Math.cos(it.r || 0)), n = Math.abs(Math.sin(it.r || 0)), ex = hw * c + hd * n, ez = hw * n + hd * c; it.x = T.MathUtils.clamp(it.x, X0 + ex + .03, X1 - ex - .03); it.z = T.MathUtils.clamp(it.z, -D / 2 + ez + .03, D / 2 - ez - .03)
    if (on == 'ceiling') y = H; else if (on == 'top' || on == 'any') { ray.set(V(it.x, it.up ?? 2.6, it.z), V(0, -1, 0)); const h = ray.intersectObjects(tops().filter(t => t !== o), true)[0]; y = h ? h.point.y : 0 }
    if (!o.userData.def.flat && on == 'floor') { for (const t of items.children) if (t.userData.def.flat && t !== o) { const e = t.userData.size, dx = it.x - t.position.x, dz = it.z - t.position.z; if (Math.abs(dx) < e.x / 2 && Math.abs(dz) < e.z / 2) y = Math.max(y, .017) } }
    o.position.set(it.x, y, it.z); o.rotation.y = it.r || 0
  }
  const settle = () => { const g = o => ({ flat: 0 }[o] ?? 1); void g; for (const o of [...items.children].sort((a, b) => (a.userData.def.on == 'top' || a.userData.def.on == 'any') - (b.userData.def.on == 'top' || b.userData.def.on == 'any'))) if (!o.userData.busy) { place(o, o.userData.it); o.updateMatrixWorld(true) } }
  const free = o => o.traverse(m => { if (!m.isMesh) return; if (!m.geometry.userData.shared) m.geometry.dispose(); [m.material].flat().forEach(k => k.dispose()) })
  const key = it => [it.id, it.color, it.fabric, it.art, it.dark].join()
  async function setDoc(d, { animate = true } = {}) {
    const me = ++seq; d = structuredClone(d); d.items.forEach((it, i) => it.k ??= 'k' + i + Math.random().toString(36).slice(2, 7))
    const old = new Map(items.children.map(o => [o.userData.it.k, o])), next = await Promise.all(d.items.map(async it => { const o = old.get(it.k); if (o && o.userData.sig == key(it)) return [o, it]; if (!PIECES[it.id]) return null; try { const n = await make(it, H); n.userData.sig = key(it); n.userData.isNew = !o; return [n, it] } catch (e) { console.warn(e.message); return null } })); await surfaces(d); if (me != seq || dead) return false
    doc = d; setWide(d.wide ? 5.1 : 3.3); SK = sky(d.time); viewTone(); const keep = new Set(next.map(p => p?.[0])), gone = items.children.filter(o => !keep.has(o)); items.clear(); setTimeout(() => gone.forEach(free), 50); const t0 = performance.now(); let n = 0
    for (const p of next) if (p) { p[0].userData.it = p[1]; items.add(p[0]) } settle()
    if (animate) for (const p of next) if (p?.[0].userData.isNew) { const o = p[0], up = o.userData.def.on, y = o.position.y; o.userData.at = o.position.clone(); o.userData.busy = 1; const f = x => { const e = ease(x); o.position.y = y + (up == 'ceiling' ? .5 : up == 'wall' ? 0 : .28) * (1 - e); o.scale.setScalar(Math.max(.001, up == 'wall' ? e : .82 + .18 * e)); o.visible = x > 0 }; f(0); anims.add({ t0: t0 + 60 * n++, ms: 560, f, end() { o.userData.busy = 0; o.userData.at = null } }) }
    items.children.forEach(o => o.userData.isNew = 0); touch(first || wide ? 2 : 1); wide = false; return true
  }
  const viewTone = () => { const g = SK.sky; viewMat.color.copy(g).multiplyScalar(Math.max(.16, SK.skyI * .95)); if (curtainM) curtainM.emissiveIntensity = SK.skyI * .07 }
  function setTime(t) { if (!doc) return; doc.time = t; SK = sky(t); viewTone(); touch(1) }
  /* ---- hands ---- */
  const nd = (x, y) => new T.Vector2(x / W0 * 2 - 1, 1 - y / H0 * 2)
  const pick = (x, y) => { let f = null; for (const [a, b] of [[0, 0], [9, 0], [-9, 0], [0, 9], [0, -9], [18, 0], [-18, 0]]) { const k = pick1(x + a, y + b); if (k && !obj(k).userData.def.flat) { if (!a && !b || obj(k).userData.size.x * obj(k).userData.size.z < .6) return k } else if (!a && !b) f = k } return f }
  let hitY = 0; const pick1 = (x, y) => { ray.setFromCamera(nd(x, y), cam); const h = ray.intersectObjects(items.children, true).filter(h => h.object.visible); if (!h.length) return null; let i = h[0]; const flat = o => { while (o.parent !== items) o = o.parent; return o }; let o = flat(i.object); if (o.userData.def.flat) { const a = h.map(h => flat(h.object)).find(o => !o.userData.def.flat); if (a && h.find(q => flat(q.object) == a).distance < i.distance + .02) o = a } hitY = i.point.y; return o.userData.it.k }
  const obj = k => items.children.find(o => o.userData.it.k == k)
  function spot(x, y, it, grab = 0) { ray.setFromCamera(nd(x, y), cam); const on = PIECES[it.id].on, p = V(); if (on == 'wall') { let best; for (const [w, n, d] of [['back', V(0, 0, 1), D / 2], ['right', V(-1, 0, 0), X1]]) { const h = ray.ray.intersectPlane(new T.Plane(n, d), V()); if (h && h.y > 0 && h.y < H && h.x >= X0 - .02 && h.x <= X1 + .02 && Math.abs(h.z) <= D / 2 + .02) best = { w, x: w == 'back' ? h.x : h.z, y: h.y } } return best } if (on == 'top' || on == 'any') { const h = ray.intersectObjects(tops(), true)[0]; if (h && h.point.y > .1) return { x: h.point.x, z: h.point.z, up: +(h.point.y + .06).toFixed(2) } } return ray.ray.intersectPlane(new T.Plane(V(0, 1, 0), on == 'ceiling' ? -H + .4 : -grab), p) ? { x: p.x, z: p.z, up: undefined } : null }
  function move(k, to) { const o = obj(k); if (!o) return; Object.assign(o.userData.it, to); place(o, o.userData.it); o.updateMatrixWorld(true); if (o.userData.def.top) settle(); touch(1) }
  function screen(k) { const o = obj(k); if (!o) return null; const b = new T.Box3().setFromObject(o), a = []; for (let i = 0; i < 8; i++) { const v = V(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).project(cam); a.push([(v.x + 1) / 2 * W0, (1 - v.y) / 2 * H0]) } const X = a.map(p => p[0]), Y = a.map(p => p[1]); return { x0: Math.min(...X), x1: Math.max(...X), y0: Math.min(...Y), y1: Math.max(...Y) } }
  const look = v => { let c = 0; for (const n of ['p', 't']) if (v[n] && cur[n].distanceToSquared(v[n]) > 1e-9) { cur[n].copy(v[n]); c = 1 } for (const n of ['fov', 'x', 'y']) if (v[n] != null && Math.abs(cur[n] - v[n]) > 1e-5) { cur[n] = v[n]; c = 1 } if (c) { frame(); touch() } return c }
  const parts = { live() { modeRest(false); setLights(false); R.setRenderTarget(A); R.render(scene, cam); R.setRenderTarget(null) }, liveNoShadowUpd() { modeRest(false); setLights(false); sun.shadow.needsUpdate = pt.shadow.needsUpdate = false; R.setRenderTarget(A); R.render(scene, cam); R.setRenderTarget(null) }, nomsaa() { sun.shadow.needsUpdate = pt.shadow.needsUpdate = false; R.setRenderTarget(B); R.render(scene, cam); R.setRenderTarget(null) }, out() { draw() }, bake1() { bake(1) }, capture }
  return { get grabY() { return Math.max(0, Math.min(hitY, cam.position.y - .6)) }, parts, photo, R, scene, cam, cur, setDoc, setTime, look, size, render, pick, spot, move, obj, screen, tick, touch, place, get x1() { return X1 }, get doc() { return doc }, get settled() { return bakeN >= (opt.fast ? 48 : BAKE) && restN >= REST }, get stats() { return { bakeN, restN, stage, expo, tris: R.info.render.triangles, calls: R.info.render.calls, prog: R.info.programs.length, rad: radiance.f.map(c => c.toArray().map(v => +v.toFixed(2))) } }, set moving(v) { moving = v }, destroy() { dead = true; R.dispose() } }
}
