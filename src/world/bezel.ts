import * as THREE from 'three'
import { get, listen, poke } from '@/lib/bus'
import { Spring, kit, toward } from './kit'
import { glowSprite, stuff } from './look'

/** Bezel, the guide: a small flying machine with one glass eye. Lives in front of the camera. */
export function bezel() {
  const body = new THREE.Group(), head = new THREE.Group(), glass = stuff()
  head.add(kit((k) => {
    k.ball('iron', 0.42, 0, 0, 0).add(new THREE.CylinderGeometry(0.37, 0.41, 0.2, 20), 'gold', [0, 0, 0.3], { r: [Math.PI / 2, 0, 0], shade: 0 })
    k.ring('black', 0.31, 0.055, [0, 0, 0.42], { seg: 24 })
    k.box('gold', 0.09, 0.24, 0.09, 0.12, 0.37, -0.05, { r: [0, 0, -0.35] }).ball('gold', 0.055, 0.2, 0.62, -0.05)
    k.box('iron', 0.16, 0.12, 0.3, 0, -0.52, -0.05)
  }))
  const eye = new THREE.Group()
  eye.position.z = 0.36
  eye.add(kit((k) => { k.ball('glow', 0.25, 0, 0, 0, { s: [1, 1, 0.45] }) }, glass))
  eye.add(kit((k) => { k.ball('black', 0.1, 0, 0, 0.1, { s: [1, 1, 0.4] }) }))
  const lid = kit((k) => { k.box('iron', 0.62, 0.3, 0.1, 0, -0.3, 0, { c: 0.04 }) })
  lid.position.set(0, 0.36, 0.5)
  head.add(eye, lid)
  const wheel = kit((k) => { k.gear('gold', 0.66, 0.06, 18, [0, 0, 0], { hole: 0.48, spokes: 0 }) })
  const wings = [-1, 1].map((s) => {
    const w = new THREE.Group()
    w.position.set(s * 0.44, 0.06, -0.12)
    w.add(kit((k) => {
      for (let i = 0; i < 3; i++) k.box('iron', 0.62 - i * 0.12, 0.03, 0.13, s * (0.36 - i * 0.05), 0, -i * 0.15, { r: [0, s * (0.16 + i * 0.2), 0] })
      k.box('gold', 0.14, 0.1, 0.42, s * 0.04, -0.03, -0.12)
    }))
    body.add(w)
    return w
  })
  const halo = glowSprite(1.7, 0x2fe38f, 0.35)
  halo.position.z = -0.4
  body.add(head, wheel, halo)
  body.traverse((o) => { o.castShadow = o.receiveShadow = false })

  const spin = new Spring(0, 40, 6), hop = new Spring(0, 120, 9)
  let blink = 0, next = 2, last = 0, glad = 0
  const look = new THREE.Vector2(), aim = new THREE.Vector2(), at = new THREE.Vector3(), old = new THREE.Vector3()
  let turns = 0
  const off = listen((e) => {
    if (e === 'poke') { turns += Math.PI * 2; blink = 1; hop.v = 7 }
    if (e === 'seal') { turns += Math.PI * 2; glad = 1; hop.v = 9 }
    if (e === 'crash') { blink = 1; hop.v = -8 }
    if (e === 'secret') { turns += Math.PI * 8; glad = 3 }
  })
  return {
    group: body, off, act: poke,
    moved: (t: number) => { last = t },
    /** x, y: where the pointer is, in camera space at Bezel's depth. home: where it waits. */
    update(t: number, dt: number, x: number, y: number, home: THREE.Vector3, touch: boolean) {
      const idle = t - last, bored = idle > 5 || touch, asleep = idle > 26 && !touch && !get().chat
      // Follows slowly and to one side, so it never hides what the visitor points at.
      if (bored) at.set(home.x + Math.sin(t * 0.31) * 0.8, home.y + Math.sin(t * 0.47) * 0.4, home.z)
      else at.set(x + (x > home.x + 1.2 ? -1.25 : 1.25), y + 0.75, home.z)
      const p = body.position
      old.copy(p)
      p.x = toward(p.x, at.x, 2.4, dt); p.y = toward(p.y, at.y, 2.4, dt); p.z = at.z
      p.y += Math.sin(t * 2.1) * 0.0022 + hop.to(0, dt) * 0.012
      const vx = (p.x - old.x) / Math.max(dt, 0.001), vy = (p.y - old.y) / Math.max(dt, 0.001)
      if (bored) aim.set(Math.sin(t * 0.9) * Math.sin(t * 0.37) * 1.1, Math.sin(t * 0.61) * 0.35)
      else aim.set((x - p.x) * 0.4, (y - p.y) * 0.4)
      if (asleep) aim.set(0, -0.5)
      look.x = toward(look.x, THREE.MathUtils.clamp(aim.x, -1, 1), 5, dt)
      look.y = toward(look.y, THREE.MathUtils.clamp(aim.y, -0.7, 0.7), 5, dt)
      head.rotation.y = look.x * 0.75 + spin.to(turns, dt)
      head.rotation.x = -look.y * 0.7
      eye.position.x = look.x * 0.07; eye.position.y = look.y * 0.07
      body.rotation.z = toward(body.rotation.z, THREE.MathUtils.clamp(-vx * 0.09, -0.5, 0.5), 6, dt)
      body.rotation.x = toward(body.rotation.x, THREE.MathUtils.clamp(-vy * 0.06, -0.3, 0.3), 6, dt)
      wheel.rotation.set(0.25, t * (1.4 + Math.abs(vx)), 0.2)
      wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * Math.sin(t * (asleep ? 5 : 19)) * (0.16 + Math.min(0.25, Math.hypot(vx, vy) * 0.05)) })
      next -= dt
      if (next < 0) { blink = 1; next = 2 + Math.random() * 4 }
      blink = Math.max(0, blink - dt * 5)
      glad = Math.max(0, glad - dt)
      const shut = Math.max(Math.sin(Math.min(1, blink) * Math.PI), asleep ? 0.85 : 0)
      lid.scale.y = 0.3 + shut * 1.95
      glass.power.value = (asleep ? 0.35 : 1.1) + glad * 1.2 + Math.sin(t * 3) * 0.08
      halo.material.opacity = get().theme === 'day' ? 0 : 0.22 + glad * 0.3
    },
  }
}
