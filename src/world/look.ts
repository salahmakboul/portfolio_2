import * as THREE from 'three'
import stoneFile from './stone-normal.jpg?url'

/** Shared by every material, so one number turns night into day everywhere at once. */
export const U = {
  uDay: { value: 0 },
  uTime: { value: 0 },
  uNoise: { value: null as THREE.Texture | null },
  /** Relief of a real scanned wall (Poly Haven, CC0). Flat until it has loaded. */
  uStone: { value: null as THREE.Texture | null },
  /** 1 on the ground, lower for the view from above, so the whole wheel can be seen. */
  uHaze: { value: 1 },
}

export function loadStone() {
  const flat = new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1)
  flat.needsUpdate = true
  U.uStone.value = flat
  return new THREE.TextureLoader().loadAsync(stoneFile).then((t) => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.anisotropy = 8
    U.uStone.value = t
  })
}

/** Tileable value noise, made once on the CPU. Replaces every texture download. */
export function makeNoise(size = 128) {
  const data = new Uint8Array(size * size * 4)
  const rnd = (x: number, y: number, s: number) => {
    const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453
    return v - Math.floor(v)
  }
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      for (let ch = 0; ch < 2; ch++) {
        let v = 0, a = 0.5
        for (let o = 0; o < 4; o++) {
          const f = (ch ? 8 : 4) << o, fx = (x / size) * f, fy = (y / size) * f
          const ix = Math.floor(fx), iy = Math.floor(fy), ux = fx - ix, uy = fy - iy
          const sx = ux * ux * (3 - 2 * ux), sy = uy * uy * (3 - 2 * uy)
          const c = (i: number, j: number) => rnd((ix + i) % f, (iy + j) % f, o + ch * 9)
          v += a * ((c(0, 0) * (1 - sx) + c(1, 0) * sx) * (1 - sy) + (c(0, 1) * (1 - sx) + c(1, 1) * sx) * sy)
          a *= 0.5
        }
        data[(y * size + x) * 4 + ch] = v * 270
      }
      data[(y * size + x) * 4 + 3] = 255
    }
  const t = new THREE.DataTexture(data, size, size)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.magFilter = THREE.LinearFilter
  t.minFilter = THREE.LinearMipmapLinearFilter
  t.generateMipmaps = true
  t.anisotropy = 4
  t.needsUpdate = true
  return t
}

const SKY = /* glsl */ `
uniform float uDay; uniform float uTime; uniform sampler2D uNoise; uniform float uHaze;
vec3 skyBase(vec3 d){
  float up = max(d.y, 0.), dn = max(-d.y, 0.);
  vec3 n = mix(vec3(.0085,.033,.028), vec3(.0022,.0068,.0085), 1.-exp(-up*4.2));
  n = mix(n, vec3(.004,.026,.019), 1.-exp(-dn*5.));
  vec3 y = mix(vec3(.83,.83,.74), vec3(.30,.50,.50), 1.-exp(-up*2.1));
  y = mix(y, vec3(.70,.76,.70), 1.-exp(-dn*5.));
  return mix(n, y, uDay);
}`

/** One material for all built things. Colour, roughness, metal, glow and baked shade travel in the vertices. */
export function stuff(opts: { power?: number; side?: THREE.Side; wave?: number; sway?: boolean; coat?: boolean } = {}) {
  const uPower = { value: opts.power ?? 1 }
  const m = new THREE.MeshStandardMaterial({ side: opts.side ?? THREE.FrontSide })
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, { uPower })
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
uniform float uTime; attribute vec3 aNight; attribute vec3 aDay; attribute vec4 aMat;
varying vec3 vNight; varying vec3 vDay2; varying vec4 vMat; varying vec3 vOP; varying vec3 vON; varying vec3 vWP;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
${opts.wave ? 'float low = pow(clamp(1. - position.y / 6., 0., 1.), 1.6); transformed.x += sin(uTime * 1.1 + position.y * .9 + position.z) * .22 * low; transformed.z -= (.25 + .25 * sin(uTime * 1.6 + position.x * 1.7 + position.y * .8)) * low;' : ''}
${opts.sway ? 'float sw = pow(clamp(1. - position.y / 1.15, 0., 1.), 1.5); transformed.x += sin(uTime * .9 + position.y * 3. + position.z * 4.) * .022 * sw; transformed.z += sin(uTime * .7 + position.x * 5.) * .02 * sw;' : ''}
vNight = pow(aNight, vec3(2.2)); vDay2 = pow(aDay, vec3(2.2)); vMat = aMat; vOP = position; vON = normal;
vec4 wp4 = vec4(transformed, 1.);
#ifdef USE_INSTANCING
wp4 = instanceMatrix * wp4;
#endif
vWP = (modelMatrix * wp4).xyz;`)
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
${SKY}
uniform float uPower; uniform sampler2D uStone;
varying vec3 vNight; varying vec3 vDay2; varying vec4 vMat; varying vec3 vOP; varying vec3 vON; varying vec3 vWP;
float gDirt;`)
      .replace('#include <color_fragment>', `
vec3 an = abs(vON);
vec2 q = an.y > .7 ? vOP.xz : vec2(an.x > an.z ? vOP.z : vOP.x, vOP.y);
gDirt = texture2D(uNoise, q * .13).r * .65 + texture2D(uNoise, q * .031).g * .45;
diffuseColor.rgb = mix(vNight, vDay2, uDay) * vMat.w * mix(.62, 1.3, gDirt);
if (vMat.x > .9) { // masonry: block courses cut into every stone face
  vec2 g = an.y > .7 ? q / vec2(2.6) : q / vec2(2.3, 1.05);
  g.x += .5 * mod(floor(g.y), 2.);
  vec2 f = abs(fract(g) - .5), w = fwidth(g);
  float seam = max(smoothstep(.5 - .022 - w.x, .5, f.x), smoothstep(.5 - .04 - w.y, .5, f.y));
  float id = fract(sin(dot(floor(g), vec2(12.98, 78.23))) * 43758.5);
  float far = clamp(1. - max(w.x, w.y) * 2., 0., 1.);
  diffuseColor.rgb *= mix(1., (.8 + .36 * id) * (1. - .55 * seam), far);
  // rain streaks down the walls, and moss where water stays
  float run = texture2D(uNoise, vec2(q.x * .21, q.y * .018)).r, moss = texture2D(uNoise, q * .07 + 3.1).g;
  if (an.y < .7) diffuseColor.rgb *= mix(1., .62 + .6 * run, .75);
  float grow = smoothstep(.5, .72, moss + (an.y > .7 ? .12 : .1 * seam) - clamp(vOP.y * .012, 0., .2));
  diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.018, .055, .03), vec3(.13, .20, .09), uDay) * (.6 + id * .6), grow * .55 * far);
} else if (vMat.y > .5) { // metal: worn bright here, dull there
  diffuseColor.rgb *= .8 + .45 * texture2D(uNoise, q * .6).r;
}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
if (vMat.x > .9) { // real chisel marks on every stone face
  vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition); vec2 ux = dFdx(q), uy = dFdy(q);
  float det = ux.x * uy.y - ux.y * uy.x;
  if (abs(det) > 1e-9 && max(length(ux), length(uy)) < .6) {
    vec3 T = normalize((px * uy.y - py * ux.y) * sign(det)), B = normalize((py * ux.x - px * uy.x) * sign(det));
    vec3 b = texture2D(uStone, q * .11).xyz * 2. - 1. + (texture2D(uStone, q * .37).xyz * 2. - 1.) * .5;
    normal = normalize(normal * b.z + (T * b.x + B * b.y) * 1.1);
  }
}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(vMat.x + (gDirt - .5) * .35, .12, 1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vMat.y;')
      .replace('#include <emissivemap_fragment>', `
// A small studio for the metal, written as light instead of baked into a texture: sky, ground, two soft cards.
vec3 rr = inverseTransformDirection(reflect(-normalize(vViewPosition), normal), viewMatrix);
vec3 side = normalize(cross(normalize(cameraPosition * vec3(1., 0., 1.)), vec3(0., 1., 0.)));
vec3 front = normalize(cameraPosition * vec3(1., 0., 1.));
float sharp = mix(38., 2.5, sqrt(roughnessFactor));
float c1 = pow(max(dot(rr, normalize(side * .7 + vec3(0., .75, 0.) + front * .55)), 0.), sharp);
float c2 = pow(max(dot(rr, normalize(-side * .9 + vec3(0., .15, 0.) + front * .3)), 0.), sharp);
vec3 envN = mix(vec3(.004, .012, .010), vec3(.05, .10, .085), smoothstep(-.4, .9, rr.y)) + vec3(1.05, 1.02, .92) * c1 + vec3(.40, .30, .13) * c2;
vec3 envD = mix(vec3(.30, .30, .25), vec3(.62, .70, .67), smoothstep(-.4, .7, rr.y)) + vec3(1.2, 1.1, .92) * c1 + vec3(.4, .45, .42) * c2;
totalEmissiveRadiance += mix(envN, envD, uDay) * mix(vec3(.035), diffuseColor.rgb, metalnessFactor) * mix(1.25, .45, roughnessFactor) * vMat.w;
${opts.coat ? 'float edge = pow(1. - clamp(dot(normalize(vViewPosition), normal), 0., 1.), 4.); totalEmissiveRadiance += mix(envN * vec3(.9) + vec3(.012, .013, .016), envD * .16, uDay) * (.4 + edge * 1.6);' : ''}
totalEmissiveRadiance += mix(vNight * 2.1, vDay2 * .35, uDay) * vMat.z * uPower * (.9 + .1 * sin(uTime * 1.7 + vWP.x * .3 + vWP.y * .2));`)
      .replace('#include <opaque_fragment>', `// cloth and stone never sparkle: light from behind must not leak along their edges
if (vMat.x > .7 && vMat.y < .5 && vMat.z < .01) outgoingLight = min(outgoingLight, diffuseColor.rgb * 2.2 + .004);
#include <opaque_fragment>
vec3 ray = vWP - cameraPosition; float dist = length(ray);
float fog = 1. - exp(-dist * dist * uHaze * mix(.000125, .000085, uDay));
fog = max(fog, smoothstep(-2.5, -15., vWP.y) * .95);
fog *= 1. - .5 * min(vMat.z * uPower, 1.);
gl_FragColor.rgb = mix(gl_FragColor.rgb, skyBase(ray / dist), fog);`)
  }
  m.customProgramCacheKey = () => `stuff${opts.wave ? '-wave' : ''}${opts.sway ? '-sway' : ''}${opts.coat ? '-coat' : ''}`
  return Object.assign(m, { power: uPower })
}
export type Stuff = ReturnType<typeof stuff>

const END = '#include <tonemapping_fragment>\n#include <colorspace_fragment>'

export const skyMaterial = () => new THREE.ShaderMaterial({
  uniforms: U, side: THREE.BackSide, depthWrite: false,
  vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position,1.); gl_Position = p.xyww; }',
  fragmentShader: `varying vec3 vD; ${SKY}
void main(){
  vec3 d = normalize(vD); vec3 c = skyBase(d);
  vec2 p = d.xz / (abs(d.y) + .32);
  float a = texture2D(uNoise, p * .10 + vec2(uTime * .0022, 0.)).r, b = texture2D(uNoise, p * .23 - vec2(0., uTime * .003)).g;
  float band = smoothstep(.02, .30, d.y) * smoothstep(1., .35, d.y);
  // Night: slow emerald curtains and stars. Day: long thin clouds.
  float cur = pow(smoothstep(.38, .78, a * .6 + b * .5), 2.);
  vec3 night = vec3(.010, .115, .066) * cur * band;
  vec2 sc = d.xz / (1. + abs(d.y)) * 120.; vec2 id = floor(sc);
  float r = fract(sin(dot(id, vec2(41.3, 289.1))) * 45758.5);
  float star = step(.984, r) * smoothstep(.32, .0, length(fract(sc) - .5)) * (.55 + .45 * sin(uTime * 1.4 + r * 900.));
  night += vec3(.55, .8, .68) * star * smoothstep(.06, .3, d.y);
  vec3 day = vec3(.5, .45, .40) * smoothstep(.46, .8, a * .55 + b * .5) * band;
  c += mix(night, day, uDay);
  gl_FragColor = vec4(c, 1.);
  ${END}
}`,
})

/** The sea of mist the machine stands in. */
export const mistMaterial = () => new THREE.ShaderMaterial({
  uniforms: U,
  vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `varying vec3 vW; ${SKY}
void main(){
  vec3 ray = vW - cameraPosition; float dist = length(ray); ray /= dist;
  vec2 p = vW.xz;
  float w = texture2D(uNoise, p * .006 + uTime * .0016).g;
  float a = texture2D(uNoise, p * .013 + w * .22 + vec2(uTime * .003, -uTime * .002)).r;
  float b = texture2D(uNoise, p * .034 - w * .3 - vec2(uTime * .004, 0.)).r;
  float h = smoothstep(.25, .8, a * .72 + b * .34);
  float core = exp(-length(p) * .035);
  vec3 n = mix(vec3(.0015, .009, .007), vec3(.012, .085, .056), h) + vec3(.02, .42, .22) * core * (.25 + h);
  vec3 y = mix(vec3(.48, .60, .55), vec3(.93, .93, .87), h) + vec3(.0, .10, .05) * core;
  vec3 c = mix(n, y, uDay);
  c = mix(c, skyBase(vec3(ray.x, 0., ray.z)), 1. - exp(-dist * dist * uHaze * .00005));
  gl_FragColor = vec4(c, 1.);
  ${END}
}`,
})

/** Soft light in the air: adds at night, tints by day. */
export function beamMaterial(night = 0x2fe38f, day = 0x0b8a56, strength = 1) {
  const u = { uA: { value: new THREE.Color(night) }, uB: { value: new THREE.Color(day) }, uK: { value: strength } }
  return Object.assign(new THREE.ShaderMaterial({
    uniforms: { ...U, ...u }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vec4 m = modelViewMatrix * vec4(position,1.); vN = normalMatrix * normal; vV = -m.xyz; gl_Position = projectionMatrix * m; }',
    fragmentShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV; uniform vec3 uA; uniform vec3 uB; uniform float uK; uniform float uDay; uniform float uTime; uniform sampler2D uNoise;
void main(){
  float edge = pow(abs(dot(normalize(vN), normalize(vV))), 2.2);
  float n = .6 + .7 * texture2D(uNoise, vec2(vUv.x * 2., vUv.y * .5 - uTime * .03)).r;
  float a = clamp(edge * n * uK * smoothstep(1., .55, vUv.y) , 0., 1.);
  gl_FragColor = vec4(mix(uA * a, uB * a * .45, uDay), a * uDay * .45);
  ${END}
}`,
  }), { k: u.uK })
}

let halo: THREE.Texture | null = null
export function glowSprite(size: number, night = 0x2fe38f, k = 1) {
  if (!halo) {
    const c = document.createElement('canvas')
    c.width = c.height = 64
    const x = c.getContext('2d')!, g = x.createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)')
    x.fillStyle = g; x.fillRect(0, 0, 64, 64)
    halo = new THREE.CanvasTexture(c)
  }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color: night, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: k }))
  s.scale.setScalar(size)
  return s
}

/** Slow embers, so the air is never empty. All motion happens on the GPU. */
export function embers(n: number, spread: THREE.Vector3) {
  const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3)
  for (let i = 0; i < n * 3; i++) p[i] = Math.random()
  g.setAttribute('position', new THREE.BufferAttribute(p, 3))
  const m = new THREE.ShaderMaterial({
    uniforms: { ...U, uS: { value: spread }, uC: { value: new THREE.Vector3() }, uPx: { value: 1 } },
    transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `uniform vec3 uS; uniform vec3 uC; uniform float uTime; uniform float uPx; varying float vA;
void main(){
  vec3 s = position; vec3 w = s * uS + vec3(sin(uTime * .3 + s.y * 40.) * .8, uTime * (.25 + s.x * .4), cos(uTime * .23 + s.x * 50.) * .8);
  w = mod(w - uC + uS * .5, uS) - uS * .5 + uC; // the box follows the camera, wrapped, so it never runs out
  vec4 m = viewMatrix * vec4(w, 1.);
  vA = (.4 + .6 * sin(uTime * 1.3 + s.z * 60.)) * smoothstep(1., 6., -m.z) * smoothstep(uS.x * .5, uS.x * .3, -m.z);
  gl_PointSize = uPx * (30. + s.z * 50.) / -m.z; gl_Position = projectionMatrix * m;
}`,
    fragmentShader: `uniform float uDay; varying float vA;
void main(){ float a = smoothstep(.5, .1, length(gl_PointCoord - .5)) * max(vA, 0.);
  gl_FragColor = vec4(mix(vec3(.25, 1.5, .8) * a, vec3(.62, .52, .25) * a * .6, uDay), a * uDay * .6);
  ${END} }`,
  })
  const pts = new THREE.Points(g, m)
  pts.frustumCulled = false
  return Object.assign(pts, { u: m.uniforms })
}
