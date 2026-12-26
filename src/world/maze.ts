import * as THREE from 'three'
import { VISITORS, get, setStrict, stopped } from '@/lib/bus'
import { Kit, Spring, ease, island, kit, toward, type Place } from './kit'
import { beamMaterial, stuff } from './look'

/** MockHeist. Visitors walk a path through three rooms. Each guard checks a third of them. */
export default function maze(): Place {
  const group = new THREE.Group()
  const lights = stuff()
  // walking line, seen from the front: in at the left back, snake through, out at the right front
  const path = new THREE.CatmullRomCurve3(
    [[-9.2, -5.4], [-4, -5.4], [2.5, -5.4], [6.6, -4.6], [6.6, -1.4], [2, -0.6], [-3, -0.6], [-6.8, 0.4], [-6.6, 3.6], [-2, 4.4], [4, 4.4], [9.4, 4.4]].map(([x, z]) => new THREE.Vector3(x, 0.02, z)),
    false, 'catmullrom', 0.35,
  )
  const CHECK = [0.2, 0.5, 0.8]
  const posts = CHECK.map((u) => ({ p: path.getPointAt(u), d: path.getTangentAt(u) }))
  group.add(kit((k) => {
    island(k, 11.4)
    const wall = (x: number, z: number, w: number, d: number, h = 2.3) => k.box('stone', w, h, d, x, 0, z, { c: 0.12 }).box('dark', w + 0.3, 0.28, d + 0.3, x, h, z)
    wall(0, -8, 13.6, 0.8, 4.2)
    wall(-1.6, -3, 12.4, 0.7); wall(1.6, 1.9, 12.4, 0.7, 1.7)
    wall(8.7, -3.6, 0.8, 6, 3); wall(-8.7, 1.2, 0.8, 5.4, 2.4)
    for (const x of [-6.8, 0, 6.8]) k.box('dark', 1.3, 5.6, 1.2, x, 0, -8.1).add(new THREE.ConeGeometry(0.9, 1.8, 4), 'iron', [x, 6.5, -8.1], { flat: true, r: [0, Math.PI / 4, 0] })
    // the gold everyone is walking toward (it is not real)
    k.box('dark', 2.4, 0.7, 2.4, 9.3, 0, 7)
    // floor line that shows the way
    for (let i = 1; i < 46; i++) { const p = path.getPointAt(i / 46), d = path.getTangentAt(i / 46); k.box('gold', 0.09, 0.03, 0.5, p.x, 0, p.z, { r: [0, Math.atan2(d.x, d.z), 0], shade: 0 }) }
    for (const { p, d } of posts) {
      const a = Math.atan2(d.x, d.z)
      k.at([p.x, 0, p.z], a, () => { for (const s of [-1, 1]) k.box('dark', 0.7, 3.3, 0.7, s * 1.35, 0, 0); k.box('iron', 3.6, 0.45, 0.9, 0, 3.3, 0) })
      k.ring('gold', 0.95, 0.06, [p.x + d.z * 2.2, 0.04, p.z - d.x * 2.2 + 0.6], { r: [Math.PI / 2, 0, 0], seg: 24 })
    }
  }))
  group.add(kit((k) => {
    for (const x of [-3.4, 3.4]) k.box('glow', 0.12, 2.4, 0.1, x, 1, -7.55)
    for (const { p, d } of posts) k.at([p.x, 0, p.z], Math.atan2(d.x, d.z), () => { k.box('glow', 2, 0.07, 0.08, 0, 3.2, 0.48) })
  }, lights))

  // the guards: tall iron heads on the arches, each with one lamp
  const guards = posts.map(({ p, d }, i) => {
    const g = new THREE.Group(), lamp = stuff()
    g.position.set(p.x, 3.75, p.z)
    g.rotation.y = Math.atan2(d.x, d.z)
    const head = new THREE.Group()
    head.position.y = 0.9
    head.add(kit((k) => {
      k.box('iron', 1.5, 1.35, 1.3, 0, -0.65, 0, { c: 0.28 }).box('black', 1.7, 0.4, 1.5, 0, 0.35, 0, { c: 0.1 })
      k.add(new THREE.ConeGeometry(0.34, 1.1, 4), 'gold', [0, 1.25, 0], { flat: true })
      for (const s of [-1, 1]) k.box('gold', 0.18, 0.9, 0.5, s * 0.84, -0.5, 0)
    }))
    head.add(kit((k) => { for (const z of [-0.68, 0.68]) k.box('warm', 0.9, 0.2, 0.08, 0, -0.1, z) }, lamp))
    g.add(kit((k) => { k.cyl('iron', 0.3, 0.45, 0.6, 0, 0, 0, 8) }), head)
    const mat = beamMaterial(0xe9b45c, 0xb87a14, 0.3)
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1, 3.8, 24, 1, true), mat)
    cone.position.y = -1.7
    g.add(cone)
    group.add(g)
    return { g, head, lamp, cone, mat, hit: new Spring(0, 120, 9), i }
  })

  // visitors: honest ones are round and pale, thieves are spiky and gold, so shape tells them apart too
  const mold = (fn: (k: Kit) => void) => kit(fn).geometry
  const honestG = mold((k) => { k.cyl('ghost', 0.12, 0.36, 0.85, 0, 0, 0, 12).ball('ghost', 0.25, 0, 1.05, 0) })
  const thiefG = mold((k) => {
    k.add(new THREE.OctahedronGeometry(0.42), 'red', [0, 0.52, 0], { flat: true, s: [1, 1.2, 1] }).add(new THREE.OctahedronGeometry(0.24), 'red', [0, 1.2, 0], { flat: true })
    k.add(new THREE.CylinderGeometry(0.3, 0.3, 0.12, 14), 'coin', [0.42, 0.62, 0.12], { r: [1.2, 0, 0.3], shade: 0 })
  })
  const N = VISITORS.length, look = stuff()
  const honest = new THREE.InstancedMesh(honestG, look, N), thief = new THREE.InstancedMesh(thiefG, look, N)
  for (const m of [honest, thief]) { m.castShadow = true; m.frustumCulled = false; group.add(m) }
  honest.count = VISITORS.filter((v) => !v.thief).length
  thief.count = N - honest.count
  let hi = 0, ti = 0
  const crowd = VISITORS.map((v, i) => ({ v, u: i / N, post: i % 3, out: 0, caught: false, slot: v.thief ? ti++ : hi++ }))
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), D = new THREE.Vector3(), S = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0)

  return {
    group,
    hits: guards.map((g) => ({ o: g.g, act: () => setStrict((get().maze.strict + 1) % 11) })),
    update(t, dt) {
      const strict = get().maze.strict, hard = strict / 10
      for (const c of crowd) {
        const check = CHECK[c.post], was = c.u
        if (!c.caught) {
          c.u += dt * 0.034
          if (was < check && c.u >= check && stopped(c.v, strict)) { c.caught = true; c.out = 0; c.u = check; guards[c.post].hit.v = 6 }
          if (c.u >= 1) c.u -= 1
        } else {
          c.out += dt * 0.36
          if (c.out > 1) { c.caught = false; c.u = 0; c.out = 0 }
        }
        path.getPointAt(Math.min(c.u, 1), P); path.getTangentAt(Math.min(c.u, 1), D)
        const lane = Math.sin(c.slot * 2.4 + c.post) * 0.34
        P.x += D.z * lane; P.z -= D.x * lane
        let s = Math.min(1, c.u * 22, (1 - c.u) * 22)
        if (c.caught) {
          // lifted out of the line and set down on the gold ring beside the gate
          const e = ease(c.out / 0.45)
          P.x += (posts[c.post].d.z * 2.2 - D.z * lane) * e
          P.z += (-posts[c.post].d.x * 2.2 + 0.6 + D.x * lane) * e
          P.y += Math.sin(e * Math.PI) * 1.6
          s = 1 - ease((c.out - 0.72) / 0.28)
        } else P.y += Math.abs(Math.sin(t * 5 + c.slot * 1.7)) * 0.09
        Q.setFromAxisAngle(Y, Math.atan2(D.x, D.z) + (c.caught ? c.out * 7 : 0))
        M.compose(P, Q, S.setScalar(Math.max(s, 0.001)))
        ;(c.v.thief ? thief : honest).setMatrixAt(c.slot, M)
      }
      honest.instanceMatrix.needsUpdate = thief.instanceMatrix.needsUpdate = true
      for (const g of guards) {
        const k = g.hit.to(0, dt), w = 0.55 + hard * 1.15
        g.head.rotation.y = Math.sin(t * (0.5 + hard * 1.6) + g.i * 2) * (0.7 - hard * 0.35)
        g.head.position.y = 0.9 - k * 0.25
        g.cone.scale.x = g.cone.scale.z = toward(g.cone.scale.x, w, 5, dt)
        g.mat.k.value = 0.16 + hard * 0.34 + Math.abs(k) * 0.6
        g.lamp.power.value = 0.6 + hard * 0.7 + Math.abs(k) * 2
      }
    },
  }
}
