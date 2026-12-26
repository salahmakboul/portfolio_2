import * as THREE from 'three'
import { NO_PROOF, ask, get } from '@/lib/bus'
import { Kit, Spring, ease, island, kit, toward, type Place } from './kit'
import { beamMaterial, stuff } from './look'

/** Madina. Four districts. A question lights the one that holds the proof, or none at all. */
export default function city(): Place {
  const group = new THREE.Group()
  const rnd = (n: number) => { const v = Math.sin(n * 91.7) * 43758.5453; return v - Math.floor(v) }
  const CENTRE: [number, number][] = [[-4.7, -3.7], [4.7, -3.7], [-4.7, 3.9], [4.7, 3.9]]
  group.add(kit((k) => {
    island(k, 11.4)
    // streets: a light cross and a ring, cut into the stone
    k.box('smooth', 1.5, 0.06, 20, 0, 0, 0, { shade: 0 }).box('smooth', 20, 0.06, 1.5, 0, 0, 0.1, { shade: 0 })
    // the old gate in the middle of town, where the streets meet
    for (const s of [-1, 1]) k.box('dark', 0.7, 3, 1.1, s * 1.15, 0, 0.1)
    k.box('stone', 3.4, 1, 1.4, 0, 2.7, 0.1).box('gold', 3.6, 0.16, 1.6, 0, 3.7, 0.1)
  }))
  const districts = CENTRE.map(([cx, cz], q) => {
    const lit = stuff({ power: 0.25 }), g = new THREE.Group()
    g.position.set(cx, 0, cz)
    const walls = new Kit(), glass = new Kit()
    const windows = (x: number, y: number, z: number, w: number, h: number, d: number, s: number) => {
      const rows = Math.floor(h / 0.72), cols = Math.max(1, Math.floor(w / 0.55)), deep = Math.max(1, Math.floor(d / 0.55))
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) if (rnd(s + r * 7 + c * 3) > 0.3) glass.box('glow', 0.2, 0.32, 0.05, x + (c - (cols - 1) / 2) * 0.55, y + 0.3 + r * 0.72, z + d / 2)
        for (let c = 0; c < deep; c++) if (rnd(s + r * 5 + c * 11) > 0.45) glass.box('glow', 0.05, 0.32, 0.2, x - Math.sign(cx) * (w / 2), y + 0.3 + r * 0.72, z + (c - (deep - 1) / 2) * 0.55)
      }
    }
    const house = (x: number, z: number, w: number, d: number, h: number, s: number) => {
      walls.box(s % 3 ? 'stone' : 'dark', w, h, d, x, 0, z, { c: 0.06 })
      for (const [px, pz, pw, pd] of [[0, d / 2, w + 0.1, 0.14], [0, -d / 2, w + 0.1, 0.14], [w / 2, 0, 0.14, d], [-w / 2, 0, 0.14, d]]) walls.box('dark', pw, 0.26, pd, x + px, h - 0.02, z + pz)
      if (s % 2) walls.box('stone', w * 0.45, 0.6, d * 0.45, x - w * 0.15, h, z - d * 0.15)
      windows(x, 0, z, w, h, d, s)
    }
    // homes on a loose grid, taller toward the back so every district can be read from the front
    for (let i = 0; i < 9; i++) {
      const gx = (i % 3) - 1, gz = Math.floor(i / 3) - 1, s = q * 20 + i
      if (gx === 0 && gz === 0) continue
      if (q === 1 && gz === 1) continue // the garden stays open
      house(gx * 2.15 + (rnd(s) - 0.5) * 0.3, gz * 2.15 + (rnd(s + 1) - 0.5) * 0.3, 1.45 + rnd(s + 2) * 0.4, 1.45 + rnd(s + 3) * 0.4, (1.1 + rnd(s + 4) * 1.5) * (cz < 0 ? 1.35 : 0.8) + (gz < 0 ? 0.7 : 0), s)
    }
    // one landmark each: market hall, garden pavilion, clock tower, tram station
    if (q === 0) {
      walls.box('stone', 2, 3.4, 2, 0, 0, 0).box('gold', 2.2, 0.2, 2.2, 0, 3.4, 0).add(new THREE.SphereGeometry(0.95, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), 'cloth', [0, 3.6, 0]).cyl('gold', 0.04, 0.04, 0.8, 0, 4.5, 0, 6)
      windows(0, 0, 0, 2, 3.4, 2, 5)
    } else if (q === 1) {
      walls.cyl('stone', 1.3, 1.5, 0.4, 0, 0, 0, 8)
      for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; walls.cyl('stone', 0.1, 0.12, 2, Math.cos(a) * 1.1, 0.4, Math.sin(a) * 1.1, 6) }
      walls.add(new THREE.ConeGeometry(1.6, 1.3, 8), 'cloth', [0, 3, 0], { flat: true })
      for (let i = 0; i < 7; i++) { const x = (i - 3) * 0.95, z = 2.2 + rnd(i) * 0.7; walls.cyl('dark', 0.06, 0.08, 0.7, x, 0, z, 6).add(new THREE.IcosahedronGeometry(0.42 + rnd(i + 5) * 0.2), 'cloth', [x, 1.05, z], { flat: true }) }
      glass.ball('glow', 0.3, 0, 1.5, 0)
    } else if (q === 2) {
      walls.box('stone', 1.3, 5, 1.3, 0, 0, 0).box('dark', 1.6, 0.3, 1.6, 0, 5, 0).box('stone', 0.8, 1.1, 0.8, 0, 5.3, 0).add(new THREE.ConeGeometry(0.7, 1, 4), 'cloth', [0, 6.9, 0], { flat: true, r: [0, 0.785, 0] })
      glass.add(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 20), 'glow', [0, 4.2, 0.67], { r: [Math.PI / 2, 0, 0], shade: 0 })
      windows(0, 0, 0, 1.3, 3, 1.3, 9)
    } else {
      walls.box('dark', 3, 0.3, 1.8, 0, 0, 0).add(new THREE.CylinderGeometry(1, 1, 2.8, 16, 1, false, 0, Math.PI), 'iron', [0, 0.7, 0], { r: [0, 0, Math.PI / 2] })
      glass.box('glow', 2.6, 0.08, 0.08, 0, 0.6, 0.95)
    }
    g.add(walls.build(), glass.build(lit))
    const mat = beamMaterial(0x2fe38f, 0x0b8a56, 0)
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.1, 15, 28, 1, true), mat)
    beam.position.y = 7.4
    g.add(beam)
    group.add(g)
    return { g, lit, mat, beam, up: new Spring(0, 60, 9) }
  })
  // the page that proves the answer, lifted out of the district
  const page = kit((k) => {
    k.box('bone', 2.2, 2.9, 0.12, 0, -1.45, 0, { shade: 0, c: 0.04 }).box('gold', 2.3, 0.14, 0.16, 0, 1.42, 0)
    for (let i = 0; i < 6; i++) k.box(i === 3 ? 'glow' : 'black', i % 2 ? 1.6 : 1.3, 0.12, 0.05, i % 2 ? 0 : -0.15, 0.85 - i * 0.36, 0.07)
  })
  group.add(page)
  // the search ring that sweeps the whole town when there is no proof
  const scanLight = stuff()
  const scan = kit((k) => { k.ring('red', 1, 0.012, [0, 0, 0], { r: [Math.PI / 2, 0, 0], seg: 72 }) }, scanLight)
  scan.castShadow = false
  group.add(scan)
  // small lights that drive the streets: the town is alive before anybody asks
  const cars = new THREE.InstancedMesh(kit((k) => { k.box('iron', 0.3, 0.26, 0.62, 0, 0.05, 0).box('warm', 0.24, 0.08, 0.05, 0, 0.14, 0.32) }).geometry, stuff(), 14)
  cars.frustumCulled = false
  group.add(cars)
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), Y = new THREE.Vector3(0, 1, 0)

  let q = get().city.q, since = 9
  const lift = new Spring(0, 40, 8)
  return {
    group,
    hits: districts.map((d, i) => ({ o: d.g, act: () => ask(i) })),
    update(t, dt) {
      if (get().city.q !== q) { q = get().city.q; since = 0; lift.x = 0; lift.v = 0 }
      since += dt
      const none = q === NO_PROOF
      districts.forEach((d, i) => {
        const on = q === i && !none
        const e = d.up.to(on ? 1 : 0, dt)
        // while it searches, the ring lights each district for a moment, then lets it go dark
        const pass = none ? Math.max(0, 1 - Math.abs(since * 5.5 - Math.hypot(d.g.position.x, d.g.position.z)) / 2.5) : 0
        d.lit.power.value = toward(d.lit.power.value, on ? 1.5 : pass > 0.1 ? 0.9 : q < 0 ? 0.42 + 0.14 * Math.sin(t * 0.8 + i * 1.6) : 0.07, on ? 5 : 7, dt)
        d.mat.k.value = Math.max(0, e) * 0.34
        d.beam.scale.y = Math.max(0.01, e)
        d.beam.position.y = 7.4 * Math.max(0.01, e)
        d.g.position.y = e * 0.35
      })
      const has = q >= 0 && !none
      const l = lift.to(has && since > 0.35 ? 1 : 0, dt)
      page.visible = has && l > 0.02
      if (has) {
        const [x, z] = CENTRE[q]
        page.position.set(x * 0.9, 1 + l * 6.6 + Math.sin(t * 1.3) * 0.12, z + 0.6)
        page.scale.setScalar(Math.max(0.01, l))
        page.rotation.y = Math.sin(t * 0.7) * 0.25 + (1 - Math.min(1, l)) * 5
      }
      const r = since * 5.5
      scan.visible = none && r < 12.5
      scan.position.y = 0.4
      scan.scale.set(Math.max(0.01, r), 6, Math.max(0.01, r))
      scanLight.power.value = 1 - ease((r - 9) / 3)
      for (let i = 0; i < 14; i++) {
        const way = i % 2, dir2 = i % 4 < 2 ? 1 : -1, u = ((t * (0.045 + rnd(i) * 0.03) + rnd(i + 9)) % 1) * 2 - 1, s = u * dir2 * 9.6
        P.set(way ? s : dir2 * 0.38, 0.06, way ? 0.1 - dir2 * 0.38 : s)
        Q.setFromAxisAngle(Y, way ? (dir2 * Math.PI) / 2 : dir2 > 0 ? 0 : Math.PI)
        cars.setMatrixAt(i, M.compose(P, Q, ONE))
      }
      cars.instanceMatrix.needsUpdate = true
    },
  }
}
