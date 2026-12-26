import * as THREE from 'three'
import { stuff, type Stuff } from './look'

/** [night colour, day colour, roughness, metal, glow] */
const SLOT = {
  stone: [0x33463f, 0xe9e5d9, 0.95, 0, 0],
  dark: [0x1d2b27, 0xc3c4b6, 0.92, 0, 0],
  smooth: [0x2a3b35, 0xf3f1e8, 0.55, 0.05, 0],
  bone: [0xa9bbb0, 0xfbf9f2, 0.5, 0.05, 0],
  steel: [0x9aa8a3, 0x8fa39a, 0.36, 0.82, 0],
  iron: [0x35443f, 0x3c5a4e, 0.42, 0.85, 0],
  black: [0x141c1a, 0x22382f, 0.5, 0.7, 0],
  gold: [0xb18a45, 0xc0964a, 0.34, 0.95, 0],
  coin: [0xf0b84e, 0xe0a632, 0.28, 0.75, 0.3],
  sand: [0x857655, 0xe4cda0, 0.88, 0, 0],
  cloth: [0x2a9166, 0x0c6b45, 0.85, 0, 0],
  glow: [0x25e08a, 0x0a9b60, 0.4, 0, 1],
  warm: [0xe9b45c, 0xd08c1c, 0.4, 0, 0.75],
  red: [0xff5236, 0xcf3514, 0.4, 0, 0.9],
  ghost: [0xbfe9d3, 0x3f8f6c, 0.4, 0, 0.35],
} satisfies Record<string, [number, number, number, number, number]>
export type Slot = keyof typeof SLOT

const cache = new Map<string, THREE.BufferGeometry>()
/** A box with cut edges. The edges catch the light, which is most of what makes it look made by hand. */
function chamfer(w: number, h: number, d: number, c: number) {
  const key = `${w},${h},${d},${c}`
  const hit = cache.get(key)
  if (hit) return hit
  const pos: number[] = [], nor: number[] = []
  const X = w / 2, Y = h / 2, Z = d / 2
  const P = (s: number[], ax: number) =>
    new THREE.Vector3(s[0] * (ax === 0 ? X : X - c), s[1] * (ax === 1 ? Y : Y - c), s[2] * (ax === 2 ? Z : Z - c))
  const tri = (a: THREE.Vector3, b: THREE.Vector3, e: THREE.Vector3) => {
    const n = b.clone().sub(a).cross(e.clone().sub(a)).normalize()
    const out = n.dot(a.clone().add(b).add(e)) > 0
    if (!out) n.negate()
    for (const v of out ? [a, b, e] : [a, e, b]) { pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z) }
  }
  const quad = (a: THREE.Vector3, b: THREE.Vector3, e: THREE.Vector3, f: THREE.Vector3) => { tri(a, b, e); tri(a, e, f) }
  for (let ax = 0; ax < 3; ax++) {
    const u = (ax + 1) % 3, v = (ax + 2) % 3
    const s = (a: number, b: number, e: number) => { const r = [0, 0, 0]; r[ax] = a; r[u] = b; r[v] = e; return r }
    for (const q of [-1, 1]) quad(P(s(q, -1, -1), ax), P(s(q, 1, -1), ax), P(s(q, 1, 1), ax), P(s(q, -1, 1), ax))
    // edges that run along `ax`, between faces u and v
    for (const a of [-1, 1]) for (const b of [-1, 1])
      quad(P(s(-1, a, b), u), P(s(1, a, b), u), P(s(1, a, b), v), P(s(-1, a, b), v))
  }
  for (const a of [-1, 1]) for (const b of [-1, 1]) for (const e of [-1, 1]) tri(P([a, b, e], 0), P([a, b, e], 1), P([a, b, e], 2))
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  cache.set(key, g)
  return g
}

type At = [number, number, number]
type Opt = { r?: At; s?: At | number; shade?: number; flat?: boolean }

/** Collects simple shapes and bakes them into one mesh: one draw call per moving part. */
export class Kit {
  private pos: number[] = []; private nor: number[] = []; private n: number[] = []; private d: number[] = []
  private m: number[] = []; private idx: number[] = []
  private base = new THREE.Matrix4()

  /** Everything added inside `fn` is placed relative to this point. */
  at(p: At, ry: number, fn: () => void) {
    const old = this.base.clone()
    this.base.multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(...p))
    fn()
    this.base.copy(old)
    return this
  }
  add(geo: THREE.BufferGeometry, slot: Slot, p: At, o: Opt = {}) {
    let g = geo
    if (o.flat) { g = geo.index ? geo.toNonIndexed() : geo.clone(); g.computeVertexNormals() }
    const s = o.s === undefined ? [1, 1, 1] as At : typeof o.s === 'number' ? [o.s, o.s, o.s] as At : o.s
    const mat = new THREE.Matrix4().compose(
      new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.r ?? [0, 0, 0]))), new THREE.Vector3(...s),
    ).premultiply(this.base)
    const nm = new THREE.Matrix3().getNormalMatrix(mat)
    const [night, day, rough, metal, glow] = SLOT[slot]
    const P = g.getAttribute('position'), N = g.getAttribute('normal'), v = new THREE.Vector3()
    const start = this.pos.length / 3
    g.computeBoundingBox()
    const lo = g.boundingBox!.min.y, hi = g.boundingBox!.max.y, shade = o.shade ?? 0.42
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i)
      // Baked shade: darker near the foot of each piece, where dirt and shadow gather.
      const ao = glow ? 1 : 1 - shade * (1 - Math.min(1, ((v.y - lo) / Math.max(hi - lo, 1e-4)) * 1.6))
      v.applyMatrix4(mat); this.pos.push(v.x, v.y, v.z)
      v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.nor.push(v.x, v.y, v.z)
      this.n.push(night >> 16, (night >> 8) & 255, night & 255)
      this.d.push(day >> 16, (day >> 8) & 255, day & 255)
      this.m.push(rough * 255, metal * 255, glow * 255, ao * 255)
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.idx.push(start + g.index.getX(i))
    else for (let i = 0; i < P.count; i++) this.idx.push(start + i)
    return this
  }
  box(slot: Slot, w: number, h: number, d: number, x: number, y: number, z: number, o: Opt & { c?: number } = {}) {
    return this.add(chamfer(w, h, d, o.c ?? Math.min(0.09, Math.min(w, h, d) * 0.18)), slot, [x, y + h / 2, z], o)
  }
  /** Stands on y. */
  cyl(slot: Slot, rt: number, rb: number, h: number, x: number, y: number, z: number, seg = 16, o: Opt = {}) {
    return this.add(new THREE.CylinderGeometry(rt, rb, h, seg), slot, [x, y + h / 2, z], { flat: seg <= 10, ...o })
  }
  ring(slot: Slot, r: number, t: number, p: At, o: Opt & { seg?: number; arc?: number } = {}) {
    return this.add(new THREE.TorusGeometry(r, t, 6, o.seg ?? 40, o.arc ?? Math.PI * 2), slot, p, { shade: 0, ...o })
  }
  ball(slot: Slot, r: number, x: number, y: number, z: number, o: Opt = {}) {
    return this.add(new THREE.SphereGeometry(r, 16, 12), slot, [x, y, z], o)
  }
  /** A flat gear lying in the XZ plane. */
  gear(slot: Slot, r: number, h: number, teeth: number, p: At, o: { hole?: number; spokes?: number; r?: At } = {}) {
    const hole = o.hole ?? r * 0.55, s = new THREE.Shape(), step = (Math.PI * 2) / teeth, k = r * 0.1 + 0.05
    for (let i = 0; i < teeth; i++) {
      const a = i * step
      for (const [f, rad] of [[0, r - k], [0.22, r], [0.5, r], [0.72, r - k]] as const) {
        const x = Math.cos(a + f * step) * rad, y = Math.sin(a + f * step) * rad
        if (i === 0 && f === 0) s.moveTo(x, y); else s.lineTo(x, y)
      }
    }
    s.closePath()
    s.holes.push(new THREE.Path().absarc(0, 0, hole, 0, Math.PI * 2, true) as THREE.Path)
    const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: r > 0.8, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 1, curveSegments: 20 })
    g.translate(0, 0, -h / 2).rotateX(-Math.PI / 2)
    this.add(g, slot, p, { r: o.r, shade: 0 })
    const n = o.spokes ?? 5
    const bar = chamfer(hole * 2 + 0.1, h * 0.7, r * 0.12, 0.03)
    for (let i = 0; i < n; i++) {
      const e = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...(o.r ?? [0, 0, 0]))).multiply(new THREE.Matrix4().makeRotationY((i / n) * Math.PI))
      const q = new THREE.Euler().setFromRotationMatrix(e)
      this.add(bar, slot, p, { r: [q.x, q.y, q.z], shade: 0 })
    }
    return this
  }
  build(material: Stuff = SHARED(), shadow = true) {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3))
    g.setAttribute('normal', new THREE.Int8BufferAttribute(this.nor.map((v) => Math.round(v * 127)), 3, true))
    g.setAttribute('aNight', new THREE.Uint8BufferAttribute(this.n, 3, true))
    g.setAttribute('aDay', new THREE.Uint8BufferAttribute(this.d, 3, true))
    g.setAttribute('aMat', new THREE.Uint8BufferAttribute(this.m, 4, true))
    g.setIndex(this.idx)
    const mesh = new THREE.Mesh(g, material)
    mesh.castShadow = mesh.receiveShadow = shadow
    return mesh
  }
}
let shared: Stuff | null = null
export const SHARED = () => (shared ??= stuff())
export const kit = (fn: (k: Kit) => void, material?: Stuff) => { const k = new Kit(); fn(k); return k.build(material) }

/** The stone island each place stands on. */
export function island(k: Kit, r: number, top: Slot = 'stone') {
  k.cyl(top, r, r - 0.25, 0.7, 0, -0.7, 0, 10, { shade: 0.1 })
  k.cyl('iron', r + 0.28, r + 0.28, 0.32, 0, -1.05, 0, 10)
  k.cyl('dark', r - 0.6, r * 0.72, 2.2, 0, -3.2, 0, 10, { shade: 0.5 })
  k.cyl('dark', r * 0.7, r * 0.2, 5.5, 0, -8.6, 0, 8, { shade: 0.6 })
  k.cyl('glow', 0.25, 0.02, 3, 0, -11.4, 0, 6)
  for (let i = 0; i < 10; i++) {
    const a = ((i + 0.5) / 10) * Math.PI * 2, x = Math.cos(a) * (r - 0.35), z = Math.sin(a) * (r - 0.35)
    if (z > r * 0.45) continue // keep the front open for the eye
    k.box('dark', 0.5, 1.15, 0.5, x, 0, z, { r: [0, -a, 0] }).box('glow', 0.2, 0.2, 0.2, x, 1.2, z, { r: [0, -a, 0] })
  }
}

export const ease = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t) }
/** Frame-rate independent approach. */
export const toward = (a: number, b: number, rate: number, dt: number) => b + (a - b) * Math.exp(-rate * dt)
/** A heavy thing on a spring: overshoots a little, then settles. */
export class Spring {
  v = 0
  x: number; k: number; c: number
  constructor(x = 0, k = 90, c = 13) { this.x = x; this.k = k; this.c = c }
  to(t: number, dt: number) {
    for (let left = Math.min(dt, 0.1); left > 0; left -= 1 / 120) {
      const h = Math.min(left, 1 / 120)
      this.v += (this.k * (t - this.x) - this.c * this.v) * h
      this.x += this.v * h
    }
    return this.x
  }
}

/** A small engraved name plate that always faces the visitor. */
export function plate(text: string, h = 0.62) {
  const c = document.createElement('canvas'), x = c.getContext('2d')!
  const font = '600 52px Familjen, sans-serif'
  x.font = font
  c.width = Math.ceil(x.measureText(text).width) + 56
  c.height = 84
  x.fillStyle = '#07130e'; x.fillRect(0, 0, c.width, 84)
  x.fillStyle = '#d3b06a'; x.fillRect(0, 78, c.width, 6)
  x.font = font; x.fillStyle = '#eef6f0'; x.textBaseline = 'middle'; x.fillText(text, 28, 41)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.generateMipmaps = false; t.minFilter = THREE.LinearFilter
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }))
  s.scale.set((h * c.width) / 84, h, 1)
  return s
}

export type Place = {
  group: THREE.Group
  update: (t: number, dt: number) => void
  /** Things that answer to a click or a touch. */
  hits?: { o: THREE.Object3D; act: () => void }[]
}
