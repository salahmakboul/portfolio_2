import * as THREE from 'three'
import { get } from '@/lib/bus'
import { Kit, Spring, ease, kit, toward, type Place } from './kit'
import { beamMaterial, glowSprite, stuff } from './look'
import { regent } from './regent'

export const RING = 46
export const GATE_R = 96
const TAU = Math.PI * 2

/** The great machine: a core of light, wheels around it, and the rim that carries the places. */
export function core(): Place & { fire: () => void; turn: (p: number) => void } {
  const group = new THREE.Group()
  const power = stuff()
  group.add(kit((k) => {
    // the tower
    k.cyl('dark', 7.5, 11, 14, 0, -16, 0, 12).cyl('iron', 8.4, 8.4, 0.8, 0, -2, 0, 12)
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU, c = Math.cos(a), s = Math.sin(a)
      k.box('dark', 1.6, 27, 2.4, c * 6.2, -2, s * 6.2, { r: [0, -a, 0] })
      k.box('iron', 0.5, 24, 0.5, c * 7.6, 0, s * 7.6, { r: [0, -a, 0] })
      k.box('stone', 2.4, 1.6, 3.4, c * 6.4, 25, s * 6.4, { r: [0, -a, 0] })
      k.add(new THREE.ConeGeometry(0.9, 8, 4), 'iron', [c * 6.6, 30.6, s * 6.6], { flat: true })
    }
    for (const y of [4, 12, 20]) k.cyl('iron', 7.3, 7.3, 0.7, 0, y, 0, 24)
    // the rim: a toothed iron track under every place
    k.add(new THREE.TorusGeometry(RING, 0.7, 6, 120), 'iron', [0, -2.4, 0], { r: [Math.PI / 2, 0, 0], shade: 0 })
    k.add(new THREE.TorusGeometry(RING - 3.4, 0.35, 6, 120), 'gold', [0, -2.2, 0], { r: [Math.PI / 2, 0, 0], shade: 0 })
    for (let i = 0; i < 96; i++) {
      const a = (i / 96) * TAU
      k.box('iron', 2.2, 0.9, 1.1, Math.cos(a) * (RING - 1.2), -2.9, Math.sin(a) * (RING - 1.2), { r: [0, -a, 0] })
    }
    // spokes from the core to each place
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU
      k.at([0, 0, 0], a, () => {
        k.box('dark', 2.6, 0.7, RING - 14, 0, -3, RING / 2 - 1)
        k.box('glow', 0.16, 0.1, RING - 16, 0, -2.3, RING / 2 - 1)
        for (let z = 12; z < RING - 10; z += 6) k.box('iron', 3.4, 0.4, 0.6, 0, -2.6, z)
      })
    }
  }))
  group.add(kit((k) => {
    k.cyl('glow', 1.9, 1.9, 27, 0, -1, 0, 12)
    for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * TAU; k.box('glow', 0.18, 18, 0.18, Math.cos(a) * 6.9, 3, Math.sin(a) * 6.9) }
  }, power))
  const big = kit((k) => { k.gear('iron', 24, 0.9, 48, [0, 0, 0], { hole: 20.5, spokes: 0 }).ring('gold', 21.4, 0.16, [0, 0.62, 0], { r: [Math.PI / 2, 0, 0], seg: 90 }) })
  big.position.y = 7
  const mid = kit((k) => { k.gear('black', 16, 0.7, 36, [0, 0, 0], { hole: 13.4, spokes: 0 }).ring('glow', 14.6, 0.09, [0, 0.45, 0], { r: [Math.PI / 2, 0, 0], seg: 80 }) })
  mid.position.y = 15.5
  const top = kit((k) => { k.gear('gold', 10.6, 0.5, 28, [0, 0, 0], { hole: 9, spokes: 0 }) })
  top.position.y = 22.5
  group.add(big, mid, top)
  // small wheels that touch the big one, so the eye believes it drives them
  const cogs = [0.6, 2.4, 4.3].map((a) => {
    const g = kit((k) => { k.gear('gold', 4.2, 0.8, 14, [0, 0, 0], { hole: 2.4 }).cyl('iron', 0.7, 0.7, 26, 0, -25, 0, 10) })
    g.position.set(Math.cos(a) * 27.8, 7, Math.sin(a) * 27.8)
    group.add(g)
    return g
  })
  const mat = beamMaterial(0x2fe38f, 0x12a468, 0.8)
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 2.6, 95, 24, 1, true), mat)
  beam.position.y = 72
  const halo = glowSprite(66, 0x1fae6c, 0.5)
  halo.position.y = 16
  group.add(beam, halo)
  let boost = 0, travel = 0, spin = 0
  return {
    group,
    fire: () => { boost = 1 },
    turn: (p) => { travel = p },
    update(t, dt) {
      boost = Math.max(0, boost - dt / 9)
      const day = get().theme === 'day' ? 1 : 0
      spin += dt * (0.03 + boost * 1.2)
      const a = travel * 0.9 + spin
      big.rotation.y = a
      mid.rotation.y = -a * 1.5
      top.rotation.y = a * 2.3
      cogs.forEach((c, i) => { c.rotation.y = -a * (48 / 14) + i })
      power.power.value = 1 + Math.sin(t * 0.9) * 0.12 + boost * 2.5
      mat.k.value = 0.75 + Math.sin(t * 0.6) * 0.12 + boost * 2
      beam.scale.x = beam.scale.z = 1 + boost * 1.6
      halo.material.opacity = toward(halo.material.opacity, (day ? 0.04 : 0.26) + boost * 0.4, 3, dt)
    },
  }
}

/** Outside: the fortress wall, a causeway and two very heavy doors. */
export function gate(): Place & { open: (x: number) => void; watch: (x: number, y: number) => void; lord: ReturnType<typeof regent> } {
  const group = new THREE.Group()
  const lamps = stuff()
  group.add(kit((k) => {
    // causeway toward the visitor
    k.box('stone', 11, 1.6, 62, 0, -1.7, 32, { shade: 0 })
    for (let z = 5; z < 62; z += 8)
      for (const s of [-1, 1]) {
        k.box('dark', 1.3, 2.4, 1.3, s * 5.6, -0.4, z).box('stone', 1.6, 0.3, 1.6, s * 5.6, 2, z)
        k.box('dark', 1, 15, 1.4, s * 4.4, -17, z)
      }
    for (const s of [-1, 1]) {
      // gate towers: stepped, buttressed, with a crown of teeth
      k.at([s * 13.4, 0, 0], 0, () => {
        k.box('dark', 11, 3, 11, 0, -2, 0).box('stone', 9.4, 25, 9.4, 0, 1, 0, { c: 0.5 }).box('dark', 10.6, 1.5, 10.6, 0, 26, 0)
        k.box('stone', 8, 8, 8, 0, 27.5, 0, { c: 0.5 }).box('iron', 9, 0.8, 9, 0, 35.5, 0)
        for (const [x, z] of [[-3.5, 3.5], [0, 3.8], [3.5, 3.5], [-3.5, -3.5], [3.5, -3.5]]) k.box('dark', 1.7, 2.2, 1.7, x, 36.3, z)
        k.add(new THREE.ConeGeometry(3.4, 12, 4), 'iron', [0, 42, 0], { flat: true, r: [0, Math.PI / 4, 0] })
        for (const x of [-4.4, 4.4]) k.box('dark', 1.5, 20, 2, x, -1, 4.6, { c: 0.3 }).box('dark', 1.1, 5, 1.3, x, 19, 4.5, { c: 0.3 })
        k.box('iron', 1.5, 12, 0.4, 0, 8, 4.72)
        for (let y = 9; y < 20; y += 2.6) k.box('gold', 2.1, 0.28, 0.6, 0, y, 4.75)
      })
      // curtain walls falling back into the fog
      k.at([s * 18, 0, -1], s * 0.42, () => {
        for (let i = 0; i < 4; i++) {
          const x = s * (7 + i * 15)
          k.box('stone', 15, 19 - i, 5, x, -2, 0, { c: 0.3 }).box('dark', 15.2, 1, 6, x, 17 - i, 0)
          for (let j = -2; j <= 2; j++) k.box('dark', 1.6, 1.7, 1.4, x + j * 3, 18 - i, 2)
          k.box('dark', 3.4, 25 - i, 7, x + s * 7, -2, 0.4, { c: 0.4 }).add(new THREE.ConeGeometry(2.8, 6, 4), 'iron', [x + s * 7, 26 - i, 0.4], { flat: true, r: [0, Math.PI / 4, 0] })
          k.box('dark', 22, 16, 5, x, -18, 0, { shade: 0.7 })
        }
      })
    }
    // the arch over the doors
    for (let i = 0; i <= 12; i++) {
      const a = (i / 12) * Math.PI
      k.box(i % 2 ? 'dark' : 'stone', 2.6, 2.5, 5.5, Math.cos(a) * 9.1, 14.6 + Math.sin(a) * 8.6, 0, { r: [0, 0, a - Math.PI / 2], c: 0.22 })
    }
    for (const s of [-1, 1]) k.box('dark', 2.2, 17, 5.4, s * 9, -1, 0, { c: 0.25 })
    k.box('stone', 18, 5, 4, 0, 25.4, -0.6, { c: 0.3 }).box('dark', 19, 1, 5, 0, 30, -0.6)
    k.box('dark', 60, 18, 6, 0, -20, -3, { shade: 0.7 })
  }))
  group.add(kit((k) => {
    for (let z = 5; z < 62; z += 8) for (const s of [-1, 1]) k.box('glow', 0.34, 0.7, 0.34, s * 5.6, 2.5, z)
    for (const s of [-1, 1]) {
      for (const y of [12, 18]) k.box('glow', 0.22, 3.2, 0.3, s * 13.4 - 2.4, y, 4.7).box('glow', 0.34, 3.2, 0.3, s * 13.4 + 2.4, y, 4.7)
      k.box('glow', 0.8, 2.6, 0.3, s * 13.4, 29.6, 4.05)
    }
  }, lamps))
  // The doors. Together they carry one great wheel with an eye in it.
  const leaf = (s: 1 | -1) => {
    const hinge = new THREE.Group()
    hinge.position.set(s * 8, 0, 0.4)
    const shape = new THREE.Shape()
    shape.moveTo(0, 0); shape.lineTo(-s * 7.97, 0); shape.lineTo(-s * 7.97, 22.4)
    for (let i = 0; i <= 10; i++) { const a = Math.PI / 2 - (i / 10) * (Math.PI / 2); shape.lineTo(-s * (8 - Math.sin(Math.PI / 2 - a) * 8), 14.4 + Math.sin(a) * 8) }
    const slab = new THREE.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false })
    hinge.add(kit((k) => {
      k.add(slab, 'black', [0, 0, -0.5], { shade: 0.3 })
      for (const y of [1.2, 5.2, 16.4]) k.box('iron', 7.3, 0.9, 0.5, -s * 4, y, 0.6)
      for (const x of [0.7, 7.4]) k.box('iron', 0.8, 15.5, 0.5, -s * x, 0.4, 0.62)
      for (const y of [1.2, 5.2, 16.4]) for (let i = 0; i < 5; i++) k.ball('gold', 0.2, -s * (1.2 + i * 1.5), y + 0.45, 0.88)
      for (const x of [2.6, 4.2, 5.8]) k.box('iron', 0.35, 3, 0.3, -s * x, 2.2, 0.6)
      // half wheel, centred on the seam
      const from = s > 0 ? -Math.PI / 2 : Math.PI / 2
      const half = (slot: 'gold' | 'glow' | 'iron', r: number, w: number, z: number) =>
        k.add(new THREE.TorusGeometry(r, w, 6, 30, Math.PI), slot, [-s * 8, 11, z], { r: [0, 0, from], shade: 0 })
      half('gold', 4.7, 0.34, 0.75); half('glow', 3.9, 0.11, 0.7); half('iron', 3.1, 0.3, 0.8); half('gold', 1.5, 0.22, 0.9)
      for (let i = 0; i < 8; i++) {
        const a = from + ((i + 0.5) / 8) * Math.PI
        k.box('gold', 0.9, 0.62, 0.55, -s * 8 + Math.cos(a) * 5.2, 11 + Math.sin(a) * 5.2 - 0.31, 0.7, { r: [0, 0, a] })
        if (i % 2 === 0) k.box('iron', 1.7, 0.26, 0.3, -s * 8 + Math.cos(a) * 2.3, 11 + Math.sin(a) * 2.3 - 0.13, 0.75, { r: [0, 0, a] })
      }
      k.add(new THREE.SphereGeometry(1.15, 20, 14, s > 0 ? Math.PI / 2 : -Math.PI / 2, Math.PI), 'glow', [-s * 8, 11, 0.55])
    }, lamps))
    group.add(hinge)
    return hinge
  }
  const L = leaf(-1), R = leaf(1)
  // light that escapes through the gap
  const ray = beamMaterial(0x2fe38f, 0x2aa870, 0)
  const spill = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), ray)
  spill.visible = false
  const flood = glowSprite(46, 0x2fe38f, 0)
  flood.position.set(0, 10, -3)
  group.add(spill, flood)
  const cogs = [-1, 1].map((s) => {
    const g = kit((k) => { k.gear('gold', 2.7, 0.5, 14, [0, 0, 0], { r: [Math.PI / 2, 0, 0], hole: 1.6 }) })
    g.position.set(s * 13.4, 23, 5)
    group.add(g)
    return g
  })
  const lord = regent(), stand = new THREE.Group()
  stand.position.set(0, -0.1, 21)
  stand.scale.setScalar(1.62)
  stand.add(lord.group)
  group.add(stand)
  const swing = new Spring(0, 14, 5.4)
  let want = 0, mx = 0, my = 0
  return {
    group, lord,
    open: (x) => { want = x },
    watch: (x, y) => { mx = x; my = y },
    update(t, dt) {
      // A crack of light first, on its own, then the scroll does the rest.
      const x = swing.to(Math.max(want, 0.075 * ease((t - 0.8) / 2.2)), dt)
      L.rotation.y = x * 1.75
      R.rotation.y = -x * 1.75
      lord.update(t, dt, want, mx, my)
      cogs.forEach((c, i) => { c.rotation.z = (i ? 1 : -1) * (x * 9 + t * 0.07) })
      flood.material.opacity = (get().theme === 'day' ? 0 : 0.55) * Math.min(1, x * 5) * (1 - 0.8 * Math.min(1, x))
      lamps.power.value = 0.95 + 0.15 * Math.sin(t * 1.1) + Math.min(x, 0.4)
    },
  }
}

/** Far towers in the fog. Cheap, and they make the kingdom feel large. */
export function horizon() {
  const k = new Kit()
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * TAU + Math.sin(i * 7.3) * 0.08, r = 150 + Math.sin(i * 3.1) * 28, h = 26 + Math.abs(Math.sin(i * 5.7)) * 46
    const gateSide = Math.abs(Math.atan2(Math.sin(a - 2.094), Math.cos(a - 2.094))) < 0.5
    if (gateSide) continue
    k.at([Math.cos(a) * r, -16, Math.sin(a) * r], -a, () => {
      k.box('dark', 9, h, 9, 0, 0, 0, { c: 0.5 }).box('dark', 11, 2, 11, 0, h, 0).add(new THREE.ConeGeometry(6, 14, 4), 'dark', [0, h + 9, 0], { flat: true, r: [0, Math.PI / 4, 0] })
      k.box('dark', 6, h * 0.62, 13, 0, 0, 9).box('glow', 0.8, 3, 0.8, -4.4, h * 0.8, 0)
    })
  }
  const m = k.build()
  m.castShadow = m.receiveShadow = false
  return m
}
