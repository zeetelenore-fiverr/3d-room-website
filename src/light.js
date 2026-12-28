// Real light transport on a small budget: sky light is sampled through the window hole, and bounce light from the room itself.
import * as T from 'three'
export const U = { envD: { value: 1 }, spec: { value: 1 }, ao: { value: 1 }, bmin: { value: new T.Vector3 }, bmax: { value: new T.Vector3 }, probe: { value: new T.Vector3 } }
const C = T.ShaderChunk
const env = 'uniform float envD,uAo;uniform vec3 bmin,bmax,probe;\nvec3 wPos(){return cameraPosition-vViewPosition*mat3(viewMatrix);}\n' + C.envmap_physical_pars_fragment
  .replace('return PI * envMapColor.rgb * envMapIntensity;', 'float hy=wPos().y;float o=mix(1.,mix(.42,1.,smoothstep(0.,.65,hy+worldNormal.y*.18)),uAo);return PI*envMapColor.rgb*envMapIntensity*envD*o;')
  .replace('reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );', `reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );
  {vec3 p=wPos(),m=max((bmax-p)/reflectVec,(bmin-p)/reflectVec);float d=min(min(m.x,m.y),m.z);if(d>0.)reflectVec=normalize(p+reflectVec*d-probe);}`)
const skip = (k, a) => k.replace('getPointLightInfo( pointLight, geometryPosition, directLight );', 'if(dot(pointLight.color,vec3(1.))>0.){\n\t\tgetPointLightInfo( pointLight, geometryPosition, directLight );').replace('getDirectionalLightInfo( directionalLight, directLight );', 'if(dot(directionalLight.color,vec3(1.))>0.){\n\t\tgetDirectionalLightInfo( directionalLight, directLight );')
const dirs = skip(C.lights_fragment_begin).replace(/(#if \( NUM_POINT_LIGHTS > 0 \) && defined\( RE_Direct \)[\s\S]*?RE_Direct\( directLight[^;]*;)/, '$1}').replace(/(#if \( NUM_DIR_LIGHTS > 0 \) && defined\( RE_Direct \)[\s\S]*?RE_Direct\( directLight[^;]*;)/, '$1}')
const px = (r, g, b, srgb) => { const t = new T.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1); t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; t.needsUpdate = true; return t }, WHITE = px(255, 255, 255, 1), ONE = px(255, 255, 255), FLAT = px(128, 128, 255)
const cut = C.lights_fragment_begin.replace(/#if \( NUM_POINT_LIGHTS > 0 \) && defined\( RE_Direct \)[\s\S]*?(?=#if defined\( RE_IndirectDiffuse \))/, '')
export function patch(m, shell) {
  if (m.userData.p) return m; m.userData.p = 1
  m.map ??= WHITE; m.normalMap ??= FLAT; m.roughnessMap ??= ONE; m.metalnessMap ??= ONE; m.aoMap = null; m.normalMapType = T.TangentSpaceNormalMap; if (!shell) m.emissiveMap ??= WHITE
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { envD: shell ? { value: 0 } : U.envD, uSpec: U.spec, uAo: U.ao, bmin: U.bmin, bmax: U.bmax, probe: U.probe })
    s.fragmentShader = s.fragmentShader.replace('#include <envmap_physical_pars_fragment>', env).replace('void main() {', 'uniform float uSpec;\nvoid main() {')
      .replace('vec3 totalDiffuse =', 'reflectedLight.directSpecular*=uSpec;\nvec3 totalDiffuse =')
    s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_begin>', shell ? cut : dirs)
  }
  m.customProgramCacheKey = () => shell ? 'shell' : 'item'; return m
}
export const r2 = n => [(.5 + n * .7548776662466927) % 1, (.5 + n * .5698402909980532) % 1]
// time of day: 0 early morning, .35 noon, .7 golden hour, 1 night
const L = (a, b, k) => a + (b - a) * k, S = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x) }
export function sky(t) {
  const el = t < .4 ? L(20, 46, S(0, .4, t)) : L(46, 5, S(.4, .8, t)), az = L(-34, 40, S(0, .72, t)), e = el * Math.PI / 180, a = az * Math.PI / 180
  const day = 1 - S(.74, .92, t), gold = S(.5, .72, t) + (1 - S(0, .22, t)) * .55, sun = new T.Color(1, .93, .82).lerp(new T.Color(1, .55, .24), Math.min(1, gold))
  const sk = new T.Color(.84, .93, 1).lerp(new T.Color(1, .74, .55), S(.5, .74, t) * .75).lerp(new T.Color(.2, .34, .8), 1 - day)
  return { dir: new T.Vector3(-Math.cos(e) * Math.cos(a), Math.sin(e), Math.cos(e) * Math.sin(a)), sun, sunI: 17 * day * L(1, .8, Math.min(1, gold)), sky: sk, skyI: L(.16, 4.6, Math.pow(day, 1.6)) * L(1, .6, S(.5, .74, t)), lamp: S(.6, .8, t), day }
}
