import * as THREE from 'three'
import { DESERT_LAST, desertGo, get } from '@/lib/bus'
import { Spring, ease, island, kit, toward, type Place } from './kit'
import { beamMaterial, stuff } from './look'

/** Sahariano Travel. The orb speaks; each answer moves the traveller one lamp closer to the payment stone. */
export default function desert(): Place {
  const group = new THREE.Group()
  const wave = (x: number, z: number) => Math.sin(x * 0.55 + z * 0.35) * 0.34 + Math.sin(x * 0.2 - z * 0.75 + 1.3) * 0.42
  const path = new THREE.CatmullRomCurve3([[-7, 5.6], [-3.2, 4.9], [0.2, 5.4], [2.5, 4.3], [3.1, 2]].map(([x, z]) => new THREE.Vector3(x, 0, z)))
  const flat = (x: number, z: number) => {
    let d = Infinity
    for (let i = 0; i <= 20; i++) { const p = path.getPoint(i / 20); d = Math.min(d, Math.hypot(p.x - x, p.z - z)) }
    return ease((d - 0.8) / 1.6) * ease((Math.hypot(x, (z + 3.4) * 1.1) - 3.2) / 2.5)
  }
  const height = (x: number, z: number) => 0.12 + (0.5 + wave(x, z)) * flat(x, z) * ease((11.2 - Math.hypot(x, z)) / 2.6)
  const lamps = stuff()
  group.add(kit((k) => {
    island(k, 11.4, 'sand')
    const dune = new THREE.CircleGeometry(11.1, 56).rotateX(-Math.PI / 2)
    // a circle has no inner points, so build the dunes from a ring with many steps
    const g = new THREE.RingGeometry(0.01, 11.1, 64, 22).rotateX(-Math.PI / 2)
    dune.dispose()
    const p = g.getAttribute('position')
    for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)))
    g.computeVertexNormals()
    k.add(g, 'sand', [0, 0, 0], { shade: 0 })
    // the horseshoe gate
    const R = 4.4, cy = 6.6
    for (let i = 0; i <= 18; i++) {
      const a = -0.62 + (i / 18) * (Math.PI + 1.24)
      k.box(i % 2 ? 'dark' : 'stone', 1.55, 1.42, 2.4, Math.cos(a) * R, cy + Math.sin(a) * R - 0.7, -3.4, { r: [0, 0, a - Math.PI / 2], c: 0.12 })
    }
    for (const s of [-1, 1]) {
      k.box('stone', 1.9, 4.3, 2.7, s * 3.75, 0, -3.4, { c: 0.2 }).box('dark', 2.2, 0.4, 3, s * 3.75, 3.9, -3.4)
      k.box('stone', 2.6, 11.6, 2.2, s * 6.3, 0, -3.7, { c: 0.25 }).box('dark', 3, 0.7, 2.6, s * 6.3, 11.6, -3.7)
      for (let j = -1; j <= 1; j++) k.add(new THREE.ConeGeometry(0.42, 0.95, 4), 'stone', [s * 6.3 + j * 0.9, 12.7, -3.7], { flat: true, r: [0, Math.PI / 4, 0] })
      // tents
      k.at([s * 7.4, 0.35, 1.4 + (s > 0 ? -1.6 : 0)], s * 0.5, () => {
        k.add(new THREE.ConeGeometry(1.7, 1.9, 4), 'cloth', [0, 0.95, 0], { flat: true, r: [0, Math.PI / 4, 0] }).cyl('gold', 0.05, 0.05, 0.8, 0, 1.6, 0, 6)
      })
    }
    k.box('stone', 15.4, 1.5, 2, 0, 11.7, -3.8, { c: 0.2 }).ring('gold', 3.62, 0.09, [0, cy, -2.15], { arc: Math.PI + 1.24, r: [0, 0, -0.62], seg: 50 })
    // the payment stone
    k.box('dark', 1.7, 0.4, 1.5, 4.2, 0.1, 0.9).box('smooth', 1.2, 1.5, 0.9, 4.2, 0.5, 0.9, { c: 0.12 }).box('iron', 1.4, 0.16, 1.1, 4.2, 2, 0.9, { r: [0.35, 0, 0] })
    for (let i = 0; i < 26; i++) { const q = path.getPoint(i / 25); k.box('stone', 0.8, 0.1, 0.42, q.x, 0.1, q.z, { r: [0, Math.sin(i * 3) * 0.4, 0] }) }
  }))
  // one lamp per step of the conversation
  const posts = Array.from({ length: DESERT_LAST }, (_, i) => {
    const p = path.getPoint((i + 1) / DESERT_LAST), lit = stuff({ power: 0.05 }), pole = new THREE.Group()
    pole.position.set(p.x + 0.35, 0.05, p.z - 1.15)
    pole.add(kit((k) => { k.cyl('iron', 0.08, 0.13, 1.7, 0, 0, 0, 6).box('iron', 0.6, 0.1, 0.6, 0, 2.3, 0).box('iron', 0.5, 0.08, 0.5, 0, 1.7, 0) }), kit((k) => { k.box('warm', 0.32, 0.5, 0.32, 0, 1.78, 0) }, lit))
    group.add(pole)
    return lit
  })
  const pay = stuff({ power: 0.05 })
  group.add(kit((k) => { k.box('glow', 0.9, 0.05, 0.62, 4.2, 2.17, 0.92, { r: [0.35, 0, 0] }) }, pay))
  // the orb: a core, two rings, and waves that leave it when it speaks
  const orb = new THREE.Group()
  orb.position.set(0, 6.2, -2.4)
  const ball = kit((k) => { k.ball('glow', 0.95, 0, 0, 0) }, lamps)
  const r1 = kit((k) => { k.ring('gold', 1.6, 0.07, [0, 0, 0], { seg: 56 }).ball('gold', 0.16, 1.6, 0, 0) })
  const r2 = kit((k) => { k.ring('iron', 2.1, 0.06, [0, 0, 0], { seg: 60 }).ball('gold', 0.13, -2.1, 0, 0) })
  orb.add(ball, r1, r2)
  const rings = [0, 1, 2].map(() => {
    const lit = stuff({ power: 0 })
    const m = kit((k) => { k.ring('glow', 1, 0.022, [0, 0, 0], { seg: 60 }) }, lit)
    m.castShadow = false
    orb.add(m)
    return { m, lit }
  })
  group.add(orb)
  const mat = beamMaterial(0x2fe38f, 0x0b8a56, 0)
  const ray = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1.2, 1, 20, 1, true), mat)
  group.add(ray)
  // the traveller and a camel that follows, a little late
  const man = kit((k) => { k.cyl('cloth', 0.12, 0.44, 1.15, 0, 0, 0, 12).ball('smooth', 0.23, 0, 1.3, 0).cyl('gold', 0.24, 0.27, 0.13, 0, 1.42, 0, 12).cyl('iron', 0.03, 0.03, 1.7, 0.45, 0, 0.1, 5) })
  const camel = kit((k) => {
    k.ball('sand', 0.55, 0, 1.25, 0, { s: [0.75, 0.7, 1.25] }).ball('sand', 0.34, 0, 1.65, -0.05).box('cloth', 0.86, 0.1, 0.62, 0, 1.55, -0.05)
    for (const x of [-0.24, 0.24]) for (const z of [-0.42, 0.42]) k.cyl('sand', 0.08, 0.06, 1, x, 0, z, 6)
    k.add(new THREE.CylinderGeometry(0.1, 0.16, 1, 8), 'sand', [0, 1.65, 0.85], { r: [0.5, 0, 0] }).box('sand', 0.2, 0.22, 0.46, 0, 2.02, 1.22)
  })
  group.add(man, camel)

  let step = get().desert.step, since = 9, u = 0, v = 0
  const speak = new Spring(0, 90, 7), P = new THREE.Vector3(), D = new THREE.Vector3()
  const walk = (o: THREE.Object3D, at: number, speed: number, t: number) => {
    path.getPoint(Math.max(0, at), P); path.getTangent(Math.max(0, at), D)
    o.position.set(P.x - D.x * Math.max(0, -at) * 14, 0.2 + Math.abs(Math.sin(t * 7)) * 0.1 * Math.min(1, speed * 12), P.z - D.z * Math.max(0, -at) * 14)
    o.rotation.y = Math.atan2(D.x, D.z)
  }
  return {
    group,
    hits: [{ o: orb, act: () => desertGo(get().desert.step === DESERT_LAST ? 0 : get().desert.step + 1) }],
    update(t, dt) {
      if (get().desert.step !== step) { step = get().desert.step; since = 0; speak.v = 5 }
      since += dt
      const goal = step / DESERT_LAST, a = u, b = v
      u = toward(u, goal, 1.7, dt); v = toward(v, goal - 0.14, 1.25, dt)
      walk(man, u, Math.abs(u - a) / dt, t); walk(camel, v, Math.abs(v - b) / dt, t + 0.4)
      posts.forEach((l, i) => { l.power.value = toward(l.power.value, i < step && u > (i + 0.6) / DESERT_LAST ? 1.4 : 0.05, 6, dt) })
      const done = step === DESERT_LAST && u > 0.93
      pay.power.value = toward(pay.power.value, done ? 1.2 + Math.sin(t * 3.5) * 0.35 : 0.05, 5, dt)
      const talking = since < 2.2 ? 1 - since / 2.2 : 0, k = speak.to(0, dt)
      ball.scale.setScalar(1 + k * 0.3 + Math.sin(t * 1.6) * 0.03 + talking * 0.1 * Math.sin(t * 24) * Math.sin(t * 7.3))
      orb.position.y = 6.2 + Math.sin(t * 0.9) * 0.18
      r1.rotation.set(t * 0.5, t * 0.8 + talking * 2, 0); r2.rotation.set(-t * 0.35, 0.4, t * 0.6)
      lamps.power.value = 0.85 + talking * 0.9
      rings.forEach(({ m, lit }, i) => {
        const x = (since * 0.75 - i * 0.28), on = x > 0 && x < 1
        m.visible = on
        m.scale.setScalar(1.2 + ease(x) * 3)
        lit.power.value = on ? (1 - x) * 0.9 : 0
      })
      // the orb looks at the traveller with a soft light
      const top = orb.position, foot = man.position
      ray.position.lerpVectors(top, foot, 0.5)
      ray.scale.y = top.distanceTo(foot)
      ray.quaternion.setFromUnitVectors(D.set(0, 1, 0), P.copy(top).sub(foot).normalize())
      mat.k.value = 0.08 + talking * 0.3
    },
  }
}
