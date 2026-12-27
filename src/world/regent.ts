import * as THREE from 'three'
import { get } from '@/lib/bus'
import { ease, kit, toward } from './kit'
import { glowSprite, stuff, type Stuff } from './look'
import file from './regent.bin?url'

/**
 * The Regent: the master of the fortress, and the figure that stands for Salah.
 * An original design, sculpted for this site: a mouthless mask, broken and repaired with gold, under a crown of
 * clock hands. Black obsidian at night, white porcelain by day. The model is made by scripts/regent/regent.py.
 */

type Rgb = [number, number, number]
/** Colour at night, colour by day, then roughness, metal and glow. */
const SKIN: Record<string, [Rgb, Rgb, number, number, number]> = {
  shell: [[0.24, 0.24, 0.27], [0.93, 0.91, 0.87], 0.2, 0, 0],
  seam: [[0.93, 0.7, 0.36], [0.74, 0.56, 0.3], 0.26, 1, 0],
  glow: [[1, 0.6, 0.22], [1, 0.62, 0.2], 0.4, 0, 1],
  under: [[0.11, 0.1, 0.1], [0.2, 0.19, 0.18], 0.8, 0, 0],
  cloak: [[0.2, 0.19, 0.22], [0.9, 0.87, 0.79], 0.82, 0, 0],
  lining: [[0.66, 0.36, 0.18], [0.8, 0.55, 0.34], 0.5, 0.3, 0],
  robe: [[0.23, 0.22, 0.24], [0.8, 0.75, 0.66], 0.78, 0, 0],
}
type Entry = { part: 'head' | 'body' | 'clock'; mat: string; verts: number; index: number; big: boolean }

/** The model is a short list of parts followed by raw numbers, so it needs no loader library. */
function unpack(buf: ArrayBuffer, make: (e: Entry, g: THREE.BufferGeometry) => void) {
  const n = new DataView(buf).getUint32(0, true), list = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))) as Entry[]
  let at = 4 + n
  for (const e of list) {
    const g = new THREE.BufferGeometry(), pos = new Float32Array(e.verts * 3), raw = new Int16Array(buf, at, e.verts * 4)
    for (let i = 0; i < e.verts; i++) for (let c = 0; c < 3; c++) pos[i * 3 + c] = raw[i * 4 + c] / 15000
    at += e.verts * 8
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('normal', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new Int8Array(buf, at, e.verts * 4), 4), 3, 0, true))
    at += e.verts * 4
    g.setIndex(new THREE.BufferAttribute(e.big ? new Uint32Array(buf, at, e.index) : new Uint16Array(buf, at, e.index), 1))
    // the robe is a single sheet, and its outside must face the visitor
    if (e.mat === 'robe') { const x = g.index!; for (let i = 0; i < e.index; i += 3) { const a = x.getX(i); x.setX(i, x.getX(i + 1)); x.setX(i + 1, a) } const n = g.getAttribute('normal'); for (let i = 0; i < e.verts; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)) }
    at += Math.ceil((e.index * (e.big ? 4 : 2)) / 4) * 4
    const [night, day, rough, metal, glow] = SKIN[e.mat]
    const fill = (name: string, v: number[]) => {
      const a = new Float32Array(e.verts * v.length)
      for (let i = 0; i < a.length; i++) a[i] = v[i % v.length]
      g.setAttribute(name, new THREE.BufferAttribute(a, v.length))
    }
    fill('aNight', night); fill('aDay', day); fill('aMat', [rough, metal, glow, 1])
    make(e, g)
  }
}

const NECK = 1.46, CLOCK = new THREE.Vector3(0, 1.03, 0.44)

export function regent() {
  const group = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(), clock = new THREE.Group()
  group.add(kit((k) => {
    k.cyl('dark', 3.3, 3.7, 0.55, 0, 0, 0, 10).cyl('stone', 2.7, 2.9, 0.55, 0, 0.55, 0, 10).ring('gold', 2.72, 0.07, [0, 1.12, 0], { r: [Math.PI / 2, 0, 0], seg: 40 })
  }))
  body.scale.setScalar(4.6)
  head.position.y = NECK
  head.scale.setScalar(1.14)
  clock.position.copy(CLOCK)
  const halo = glowSprite(0.42, 0xff9a3c, 0)
  clock.add(halo)
  // A plain shape for clicks: testing 110,000 triangles on every mouse move would be waste.
  const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.5, 1.85, 8).translate(0, 0.93, 0))
  hit.visible = false
  body.add(head, clock, hit)
  const mats: Record<string, Stuff> = { glow: stuff({ side: THREE.DoubleSide }), hard: stuff({ coat: true }), cloth: stuff({ sway: true }), gold: stuff({ sway: true }), plain: stuff() }
  const ready = fetch(file).then((r) => { if (!r.ok) throw new Error('model ' + r.status); return r.arrayBuffer() }).then((buf) => {
    unpack(buf, (e, g) => {
      const m = e.mat === 'glow' ? mats.glow : e.mat === 'shell' ? mats.hard : e.part !== 'body' ? mats.plain : e.mat === 'seam' ? mats.gold : mats.cloth
      if (e.part === 'head') g.translate(0, -NECK, 0)
      if (e.part === 'clock') g.translate(-CLOCK.x, -CLOCK.y, -CLOCK.z)
      const mesh = new THREE.Mesh(g, m)
      mesh.castShadow = e.mat !== 'glow'
      mesh.receiveShadow = true
      ;({ head, body, clock })[e.part].add(mesh)
    })
    group.add(body)
  })
  let spoke = -9, now = 0
  let other: ((t: number, dt: number, mx: number, my: number) => void) | null = null
  return {
    group, hit, ready,
    /** Another figure takes this place. It keeps the spot, the click and the way it steps aside. */
    replace(o: THREE.Object3D, move: typeof other) {
      for (const c of [...body.children]) if (c !== hit) body.remove(c)
      body.add(o)
      other = move
    },
    speak: () => { spoke = now },
    /** x: how far the doors are open. mx, my: the pointer, which the mask follows. */
    update(t: number, dt: number, x: number, mx: number, my: number) {
      now = t
      other?.(t, dt, mx, my)
      // no walking: the figure glides aside as the way opens
      const side = ease((x - 0.12) / 0.5), voice = Math.max(0, 1 - (t - spoke) / 3)
      group.position.x = side * 5.4
      group.rotation.y = -side * 0.75
      body.position.y = 1.1 + side * 0.5 + Math.sin(t * 0.9) * 0.03
      head.rotation.y = toward(head.rotation.y, THREE.MathUtils.clamp(mx * 0.45, -0.4, 0.4), 2.2, dt)
      head.rotation.x = toward(head.rotation.x, THREE.MathUtils.clamp(-my * 0.16, -0.12, 0.14), 2.2, dt)
      clock.rotation.z = -t * 0.25 - x * 7
      clock.position.y = CLOCK.y + Math.sin(t * 1.1) * 0.012
      mats.glow.power.value = 1.25 + Math.sin(t * 1.3) * 0.15 + x * 0.6 + voice * 2
      halo.material.opacity = get().theme === 'day' ? 0 : 0.2 + x * 0.2 + voice * 0.5
    },
  }
}
