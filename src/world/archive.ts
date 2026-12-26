import * as THREE from 'three'
import { ARCHIVE, type ArchiveId } from '@/lib/data'
import { get, pickArchive } from '@/lib/bus'
import { Spring, island, kit, toward, type Kit, type Place } from './kit'
import { beamMaterial, stuff } from './look'

/** Six small machines, one per project. Each object says what the project is. */
const THING: Record<ArchiveId, (k: Kit) => void> = {
  clubs: (k) => { // a phone with a calendar on it, and a pennant
    k.box('black', 1.15, 2.1, 0.18, 0, 0, 0, { r: [0, 0, 0], c: 0.07, shade: 0 }).box('bone', 0.98, 1.75, 0.04, 0, 0.18, 0.1, { shade: 0 })
    for (let i = 0; i < 12; i++) k.box(i === 5 ? 'glow' : 'iron', 0.18, 0.18, 0.05, -0.33 + (i % 4) * 0.22, 0.45 + Math.floor(i / 4) * 0.3, 0.13, { shade: 0 })
    k.box('gold', 0.8, 0.16, 0.05, 0, 1.55, 0.13).cyl('iron', 0.03, 0.03, 1.4, 0.75, 1.3, 0, 6).add(new THREE.ConeGeometry(0.3, 0.8, 3), 'cloth', [1.15, 2.4, 0], { flat: true, r: [0, 0, -Math.PI / 2], s: [1, 1, 0.2] })
  },
  fisho: (k) => { // a fish made of two speech bubbles
    k.ball('bone', 0.8, 0, 1.2, 0, { s: [1.25, 0.85, 0.5], shade: 0 }).add(new THREE.ConeGeometry(0.3, 0.6, 3), 'bone', [-0.3, 0.4, 0], { flat: true, r: [0, 0, Math.PI - 0.4], s: [1, 1, 0.4] })
    k.add(new THREE.ConeGeometry(0.62, 0.9, 3), 'cloth', [1.25, 1.2, 0], { flat: true, r: [0, 0, Math.PI / 2], s: [1, 1, 0.25] })
    for (let i = 0; i < 3; i++) k.ball('glow', 0.12, -0.42 + i * 0.36, 1.22, 0.39)
  },
  a2dp: (k) => { // headphones with a live wave between the cups
    k.ring('iron', 0.95, 0.1, [0, 1.25, 0], { arc: Math.PI, seg: 30 })
    for (const s of [-1, 1]) k.add(new THREE.CylinderGeometry(0.45, 0.45, 0.34, 20), 'black', [s * 0.92, 1, 0], { r: [0, 0, Math.PI / 2], shade: 0 }).ring('gold', 0.42, 0.06, [s * 1.1, 1, 0], { r: [0, Math.PI / 2, 0], seg: 24 })
    ;[0.3, 0.75, 1.1, 0.6, 0.25].forEach((h, i) => k.box('glow', 0.1, h, 0.1, -0.4 + i * 0.2, 1 - h / 2, 0))
  },
  medcare: (k) => { // a cross with a clock in it
    k.box('bone', 0.7, 2, 0.5, 0, 0.2, 0, { shade: 0 }).box('bone', 2, 0.7, 0.5, 0, 0.85, 0, { shade: 0 })
    k.ring('gold', 0.42, 0.06, [0, 1.2, 0.28], { seg: 26 }).box('glow', 0.07, 0.3, 0.06, 0, 1.2, 0.3).box('glow', 0.24, 0.07, 0.06, 0.1, 1.17, 0.3)
  },
  inventory: (k) => { // a stack of labelled crates
    for (const [x, y, z, r] of [[-0.48, 0, 0, 0.1], [0.5, 0, 0.05, -0.12], [0, 0.88, 0, 0.3]]) k.box('dark', 0.86, 0.86, 0.86, x, y, z, { r: [0, r, 0], c: 0.05 }).box('gold', 0.9, 0.1, 0.9, x, y + 0.38, z, { r: [0, r, 0] }).box('glow', 0.26, 0.14, 0.05, x + r * 0.4, y + 0.6, z + 0.45, { r: [0, r, 0] })
  },
  shopself: (k) => { // a small market stall
    for (const s of [-1, 1]) k.box('iron', 0.1, 1.7, 0.1, s * 0.8, 0, 0.3).box('iron', 0.1, 1.7, 0.1, s * 0.8, 0, -0.3)
    k.box('dark', 1.9, 0.6, 0.9, 0, 0.1, 0)
    for (let i = 0; i < 5; i++) k.box(i % 2 ? 'bone' : 'cloth', 0.4, 0.1, 1.2, -0.8 + i * 0.4, 1.75, 0.08, { r: [0.22, 0, 0], shade: 0 })
    for (let i = 0; i < 4; i++) k.ball(i === 1 ? 'glow' : 'coin', 0.15, -0.55 + i * 0.36, 0.84, 0.1)
  },
}

export default function archive(): Place {
  const group = new THREE.Group()
  const lights = stuff()
  group.add(kit((k) => {
    island(k, 11.4)
    // a round library wall, open to the front, full of drawers
    for (let i = 0; i < 9; i++) {
      const a = Math.PI + ((i + 0.5) / 9) * Math.PI, x = Math.cos(a) * 9.4, z = Math.sin(a) * 7.8, h = 8 + (i === 4 ? 2.4 : 0)
      const face = Math.atan2(-x, -z)
      k.at([x, 0, z], face, () => {
        k.box('dark', 3.3, h, 1.1, 0, 0, 0, { c: 0.15 }).box('stone', 3.6, 0.6, 1.5, 0, h, 0)
        for (let r = 0; r < Math.floor((h - 1) / 1.05); r++) for (let c = -1; c <= 1; c++) {
          k.box('iron', 0.88, 0.86, 0.14, c * 0.98, 0.7 + r * 1.05, 0.58, { c: 0.04 }).box('gold', 0.26, 0.09, 0.09, c * 0.98, 1.05 + r * 1.05, 0.68)
        }
      })
    }
    k.ring('gold', 3.2, 0.05, [0, 0.03, 1.4], { r: [Math.PI / 2, 0, 0], seg: 50 })
  }))
  group.add(kit((k) => { for (let i = 0; i < 8; i++) { const a = Math.PI + ((i + 1) / 9) * Math.PI; k.box('glow', 0.1, 5, 0.1, Math.cos(a) * 8.9, 1.2, Math.sin(a) * 7.3) } }, lights))

  const stands = ARCHIVE.map(({ id }, i) => {
    const a = Math.PI * (1.03 - i * 0.212), x = Math.cos(a) * 7, z = 3.6 - Math.sin(a) * 6.2
    const g = new THREE.Group(), top = new THREE.Group(), lit = stuff({ power: 0.3 })
    g.position.set(x, 0, z)
    g.add(kit((k) => { k.cyl('dark', 1.15, 1.3, 0.35, 0, 0, 0, 8).cyl('stone', 0.8, 0.95, 1.1, 0, 0.35, 0, 8).cyl('iron', 1.05, 0.85, 0.22, 0, 1.45, 0, 8) }))
    top.add(kit(THING[id], lit))
    top.position.y = 1.8
    top.scale.setScalar(0.8)
    const mat = beamMaterial(0xe9c987, 0xc0964a, 0)
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 2.9, 12, 24, 1, true), mat)
    beam.position.set(-x, 6.2, 3.4 - z)
    g.add(top, beam)
    group.add(g)
    return { id, g, top, lit, mat, up: new Spring(0, 60, 8), spin: 0, home: new THREE.Vector3(x, 0, z) }
  })
  const FRONT = new THREE.Vector3(0, 0, 3.4)
  return {
    group,
    hits: stands.map((s) => ({ o: s.g, act: () => pickArchive(s.id) })),
    update(t, dt) {
      const sel = get().archive.sel
      for (const s of stands) {
        const on = s.id === sel, e = s.up.to(on ? 1 : 0, dt)
        s.spin = on ? Math.sin(t * 0.55) * 0.55 : toward(s.spin, 0, 4, dt)
        s.top.rotation.y = toward(s.top.rotation.y, s.spin, 5, dt)
        // the chosen object leaves its stand and comes to the front of the room
        s.top.position.set((FRONT.x - s.home.x) * e, 1.8 + e * 1.5 + Math.sin(t * 1.4) * 0.08 * e + Math.sin(Math.min(1, Math.max(0, e)) * Math.PI) * 1.5, (FRONT.z - s.home.z) * e)
        s.top.scale.setScalar(0.8 + e * 1.25)
        s.lit.power.value = toward(s.lit.power.value, on ? 1.1 : 0.3, 6, dt)
        s.mat.k.value = Math.max(0, e) * 0.1
      }
    },
  }
}
