import * as THREE from 'three'
import type { Lang } from '@/lib/data'
import { get, setRole } from '@/lib/bus'
import { ACADEMY, ACCESS, DOORS } from '@/lib/ui'
import { Spring, kit, plate, toward, type Place } from './kit'
import { stuff } from './look'

/** ESTL Academic Platform. The login decides which bridges reach out and which doors rise. */
export default function academy(lang: Lang): Place {
  const group = new THREE.Group()
  const SPOT: [number, number, number][] = [[-7.6, -1.6, 7], [-3.4, -6.4, 9.5], [3.4, -6.4, 9.5], [7.6, -1.6, 7]]
  const key = stuff()
  group.add(kit((k) => {
    // the central court; the towers stand on their own rocks, out of reach
    k.cyl('stone', 4.6, 4.3, 0.7, 0, -0.7, 2, 10, { shade: 0.1 }).cyl('iron', 4.85, 4.85, 0.3, 0, -1, 2, 10)
    k.cyl('dark', 4.2, 2.6, 2.4, 0, -3.4, 2, 10, { shade: 0.5 }).cyl('dark', 2.5, 0.5, 4.6, 0, -8, 2, 8, { shade: 0.6 })
    for (const s of [-1, 1]) k.box('dark', 0.5, 1.1, 0.5, s * 3.3, 0, 4.4).box('glow', 0.18, 0.18, 0.18, s * 3.3, 1.15, 4.4)
    // the login desk: three steps and a lens
    k.cyl('dark', 1.7, 1.9, 0.35, 0, 0, 2, 8).cyl('smooth', 1.2, 1.35, 0.35, 0, 0.35, 2, 8).cyl('iron', 0.34, 0.5, 1.3, 0, 0.7, 2, 8)
    SPOT.forEach(([x, z, h], i) => k.at([x, 0, z], Math.atan2(-x, 2 - z), () => {
      const tall = h
      k.cyl('dark', 2.7, 1.9, 2.6, 0, -2.6, 0, 8, { shade: 0.5 }).cyl('dark', 1.8, 0.3, 4.4, 0, -7, 0, 7, { shade: 0.6 }).cyl('iron', 2.85, 2.85, 0.28, 0, -0.35, 0, 8)
      k.cyl('stone', 1.75, 1.95, tall, 0, 0, 0, 8, { shade: 0.3 }).cyl('dark', 2.15, 1.85, 0.6, 0, tall, 0, 8)
      for (let j = 0; j < 8; j++) { const a = ((j + 0.5) / 8) * Math.PI * 2; k.box('stone', 0.5, 0.6, 0.4, Math.cos(a) * 1.8, tall + 0.6, Math.sin(a) * 1.8, { r: [0, -a, 0] }) }
      if (i % 2) k.add(new THREE.ConeGeometry(1.6, 3.6, 8), 'cloth', [0, tall + 2.4, 0], { flat: true }).ball('gold', 0.18, 0, tall + 4.3, 0)
      else k.add(new THREE.SphereGeometry(1.5, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), 'cloth', [0, tall + 0.6, 0]).cyl('gold', 0.05, 0.05, 1.2, 0, tall + 2, 0, 6)
      // door frame
      for (const s of [-1, 1]) k.box('dark', 0.36, 2.7, 0.7, s * 0.95, 0, 1.75)
      k.box('dark', 2.3, 0.45, 0.8, 0, 2.7, 1.75).box('gold', 1.7, 0.1, 0.85, 0, 2.82, 1.77)
    }))
  }))
  const lens = kit((k) => { k.ring('gold', 0.62, 0.09, [0, 0, 0], { seg: 32 }).ball('glow', 0.36, 0, 0, 0) }, key)
  lens.position.set(0, 2.9, 2)
  group.add(lens)

  const towers = SPOT.map(([x, z, h], i) => {
    const lit = stuff({ power: 0.05 }), g = new THREE.Group()
    const dx = -x, dz = 2 - z, len = Math.hypot(dx, dz), ang = Math.atan2(dx, dz)
    g.position.set(x, 0, z)
    g.rotation.y = ang
    g.add(kit((k) => {
      k.box('glow', 1.5, 2.6, 0.1, 0, 0, 1.72) // light behind the door
      for (let y = 3.6; y < h - 0.8; y += 1.5) for (const a of [-0.7, 0, 0.7]) k.box('glow', 0.24, 0.75, 0.16, Math.sin(a) * 1.8, y, Math.cos(a) * 1.8, { r: [0, a, 0] })
      k.ball('glow', 0.2, 0, h + 1.1, 0)
    }, lit))
    const door = kit((k) => {
      k.box('iron', 1.56, 2.6, 0.2, 0, 0, 1.92)
      for (const y of [0.4, 1.3, 2.1]) k.box('gold', 1.5, 0.12, 0.08, 0, y, 2.04)
      k.ring('gold', 0.24, 0.05, [0, 1.15, 2.08], { seg: 16 })
    })
    const no = stuff({ power: 0 })
    const bar = kit((k) => { k.box('red', 1.5, 0.14, 0.12, 0, 1.25, 2.14, { r: [0, 0, 0.5] }).box('red', 0.9, 0.16, 0.16, 0, 3.02, 2.2) }, no)
    g.add(bar)
    // the bridge slides out of the tower toward the court
    const span = len - 2.1 - 4.1
    const bridge = kit((k) => {
      const n = Math.max(3, Math.round(span / 0.75))
      for (let j = 0; j < n; j++) k.box('smooth', 1.7, 0.22, span / n - 0.06, 0, -0.28, (j + 0.5) * (span / n))
      for (const s of [-1, 1]) k.box('gold', 0.1, 0.1, span, s * 0.85, 0.28, span / 2).box('iron', 0.12, 0.14, span, s * 0.8, -0.42, span / 2)
    })
    bridge.position.z = 2.2
    g.add(door, bridge)
    group.add(g)
    const sign = plate(ACADEMY.doors[DOORS[i]][lang], 0.72)
    sign.position.set(x, h * 0.55 + 1.2, z)
    sign.position.addScaledVector(new THREE.Vector3(dx, 0, dz).normalize(), 2.6)
    group.add(sign)
    return { g, lit, no, bar, door, bridge, reach: new Spring(0, 42, 8), rise: new Spring(0, 50, 10), sign, wait: 0 }
  })
  // the visitor: one small figure that walks to the door it may open
  const who = kit((k) => { k.cyl('coin', 0.13, 0.38, 0.95, 0, 0, 0, 12).ball('coin', 0.27, 0, 1.15, 0) })
  group.add(who)

  let role = get().academy.role, since = 9
  const to = new THREE.Vector3(0, 0, 4.2)
  return {
    group,
    hits: [
      { o: lens, act: () => setRole(({ none: 'student', student: 'teacher', teacher: 'admin', admin: 'student' } as const)[get().academy.role]) },
    ],
    update(t, dt) {
      if (get().academy.role !== role) { role = get().academy.role; since = 0 }
      since += dt
      const open = ACCESS[role]
      towers.forEach((w, i) => {
        // doors answer one after another, left to right
        const on = open.includes(DOORS[i]) && since > i * 0.14
        const b = w.reach.to(on ? 1 : 0, dt), d = w.rise.to(on && since > 0.35 + i * 0.14 ? 1 : 0, dt)
        w.bridge.scale.z = Math.max(0.02, b)
        w.bridge.visible = b > 0.03
        // it folds up into its frame, so nothing sticks out above
        w.door.position.y = d * 2.5
        w.door.scale.y = Math.max(0.04, 1 - d * 0.95)
        w.lit.power.value = toward(w.lit.power.value, on ? 1.9 : 0.04, 5, dt)
        w.no.power.value = toward(w.no.power.value, role !== 'none' && !on ? 0.9 : 0, 6, dt)
        w.bar.visible = w.no.power.value > 0.2
        w.sign.material.opacity = toward(w.sign.material.opacity, on || role === 'none' ? 1 : 0.35, 6, dt)
      })
      // it visits its open doors in turn
      if (open.length) {
        const n = Math.floor(since / 4) % open.length, go = since % 4
        const [x, z] = SPOT[DOORS.indexOf(open[n])]
        if (go > 0.9 && go < 2.8) to.set(x * 0.62, 0, 2 + (z - 2) * 0.62); else to.set(0, 0, 4.2)
      } else to.set(0, 0, 4.2)
      const old = who.position.x
      who.position.x = toward(who.position.x, to.x, 2.6, dt)
      who.position.z = toward(who.position.z, to.z, 2.6, dt)
      const gait = Math.hypot(to.x - who.position.x, to.z - who.position.z)
      who.position.y = Math.abs(Math.sin(t * 9)) * 0.14 * Math.min(1, gait)
      who.rotation.z = toward(who.rotation.z, THREE.MathUtils.clamp((old - who.position.x) * 3, -0.2, 0.2), 8, dt)
      lens.rotation.y = t * 0.6 + Math.max(0, 1 - since) * 9
      lens.position.y = 2.9 + Math.sin(t * 1.4) * 0.07
      key.power.value = 0.9 + Math.max(0, 1 - since) * 2
    },
  }
}
