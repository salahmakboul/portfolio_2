import * as THREE from 'three'
import { get } from '@/lib/bus'
import { Spring, ease, kit, toward } from './kit'
import { glowSprite, stuff } from './look'

/**
 * The Regent: the master of the fortress, and the figure that stands for Salah.
 * An original design, built here from simple shapes: iron mask, crowned hood, emerald cloak.
 */
export function regent() {
  const group = new THREE.Group(), body = new THREE.Group(), eyes = stuff(), cloth = stuff({ side: THREE.DoubleSide, wave: 1 }), hoodM = stuff({ side: THREE.DoubleSide })
  // the dais
  group.add(kit((k) => {
    k.cyl('dark', 3.3, 3.7, 0.55, 0, 0, 0, 10).cyl('stone', 2.7, 2.9, 0.55, 0, 0.55, 0, 10).ring('gold', 2.72, 0.07, [0, 1.12, 0], { r: [Math.PI / 2, 0, 0], seg: 40 })
  }))
  body.position.y = 1.1
  body.add(kit((k) => {
    for (const s of [-1, 1]) {
      k.box('black', 0.62, 0.5, 1.15, s * 0.5, 0, 0.16, { c: 0.12 }).cyl('steel', 0.36, 0.27, 1.5, s * 0.5, 0.4, 0, 8).box('gold', 0.5, 0.3, 0.3, s * 0.5, 1.75, 0.27, { c: 0.08 }).cyl('steel', 0.46, 0.36, 1.4, s * 0.46, 1.95, 0, 8)
      // shoulders: three plates over each other
      for (let i = 0; i < 3; i++) k.add(new THREE.SphereGeometry(0.86 - i * 0.12, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2), i === 1 ? 'black' : 'steel', [s * (1.22 + i * 0.16), 5.75 - i * 0.3, 0], { s: [1, 0.72, 0.95], r: [0, 0, -s * 0.34] })
      k.ring('gold', 0.8, 0.05, [s * 1.25, 5.76, 0], { r: [Math.PI / 2, -s * 0.34, 0], seg: 28, s: [1, 0.95, 1] })
      // chest plates
      k.box('steel', 0.86, 1.05, 0.5, s * 0.44, 4.85, 0.42, { c: 0.16, r: [-0.12, s * 0.2, 0] })
    }
    k.box('black', 1.75, 2.1, 1, 0, 3.85, 0, { c: 0.25 }).box('steel', 1.35, 0.3, 0.98, 0, 4.42, 0.1, { c: 0.08 }).box('steel', 1.25, 0.3, 0.98, 0, 4.05, 0.1, { c: 0.08 })
    k.box('gold', 1.66, 0.3, 1.16, 0, 3.6, 0, { c: 0.07 }).cyl('steel', 0.36, 0.46, 0.5, 0, 5.85, 0, 10)
    // the long tunic
    k.cyl('cloth', 0.86, 1.18, 1.9, 0, 1.75, 0, 9).box('cloth', 0.8, 2.6, 0.12, 0, 1, 1.02, { r: [-0.1, 0, 0] }).box('gold', 0.84, 0.1, 0.14, 0, 1.02, 1.16, { r: [-0.1, 0, 0] })
    // the buckle carries the wheel of the gate
    k.gear('gold', 0.36, 0.12, 12, [0, 3.76, 0.64], { r: [Math.PI / 2, 0, 0], hole: 0.2, spokes: 0 })
    // resting arm, hand closed on the belt
    k.cyl('steel', 0.27, 0.23, 1.25, -1.55, 4.35, 0.05, 8, { r: [0, 0, -0.12] }).ball('black', 0.3, -1.66, 4.3, 0.08)
    k.cyl('steel', 0.24, 0.32, 1.15, -1.32, 3.55, 0.45, 8, { r: [1.1, 0, 0.55] }).box('black', 0.42, 0.42, 0.46, -0.94, 3.6, 0.88, { c: 0.1 })
  }))
  const head = new THREE.Group()
  head.position.y = 6.75
  head.add(kit((k) => {
    // the mask: a brow, two cheeks that meet in a sharp ridge, a plain chin
    k.ball('black', 0.52, 0, 0, -0.04, { s: [0.92, 1.12, 0.95] })
    for (const s of [-1, 1]) {
      k.box('steel', 0.4, 0.62, 0.24, s * 0.19, -0.5, 0.37, { c: 0.07, r: [0.06, s * 0.46, s * 0.08] })
      k.box('steel', 0.44, 0.2, 0.26, s * 0.2, 0.2, 0.4, { c: 0.05, r: [-0.2, s * 0.4, s * 0.2] })
    }
    k.box('steel', 0.11, 0.86, 0.16, 0, -0.46, 0.53, { c: 0.04 }).box('steel', 0.36, 0.2, 0.26, 0, -0.68, 0.38, { c: 0.06 })
    // a low crown on the hood
    for (let i = -2; i <= 2; i++) k.add(new THREE.ConeGeometry(0.1, 0.62 - Math.abs(i) * 0.1, 4), 'gold', [Math.sin(i * 0.42) * 0.74, 0.74 + (0.62 - Math.abs(i) * 0.1) / 2 - Math.abs(i) * 0.1, Math.cos(i * 0.42) * 0.5], { flat: true, r: [0.1, 0, -i * 0.13] })
    k.ring('gold', 0.75, 0.055, [0, 0.66, -0.06], { r: [Math.PI / 2 + 0.06, 0, 0], seg: 32, s: [1, 0.86, 1] })
  }))
  head.add(kit((k) => { for (const s of [-1, 1]) k.box('glow', 0.23, 0.065, 0.1, s * 0.2, 0.09, 0.47, { r: [0, s * 0.35, s * 0.2] }) }, eyes))
  head.add(kit((k) => {
    // hood: a shell that is open at the face and falls to the shoulders
    const g = new THREE.SphereGeometry(0.86, 26, 16, Math.PI * 0.8, Math.PI * 1.4, 0, Math.PI * 0.82), p = g.getAttribute('position')
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i)
      if (y < 0) { p.setX(i, p.getX(i) * (1 - y * 0.75)); p.setY(i, y * 1.35) }
      p.setZ(i, p.getZ(i) * 1.02 + 0.06)
    }
    g.computeVertexNormals()
    k.add(g, 'cloth', [0, 0, 0], { shade: 0.3 })
  }, hoodM))
  // the cloak: folds around the back, wide at the foot, moving in the wind
  const cloak = kit((k) => {
    const W = 44, H = 18, pos: number[] = [], idx: number[] = []
    for (let j = 0; j <= H; j++) for (let i = 0; i <= W; i++) {
      const v = j / H, a = (i / W - 0.5) * Math.PI * 1.36
      const r = 1.02 + v * 1.35 + v * v * 0.6 + Math.sin(i * 1.15) * 0.14 * (0.25 + v) + Math.sin(i * 0.47 + 1) * 0.14 * v
      pos.push(Math.sin(a) * r * (1.42 - v * 0.3), 6.05 - v * 6.0 - Math.abs(Math.sin(a)) * 0.14, -Math.cos(a) * r * 0.92 - v * 0.35 + 0.1)
      if (i < W && j < H) { const n = j * (W + 1) + i; idx.push(n, n + W + 1, n + 1, n + 1, n + W + 1, n + W + 2) }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setIndex(idx)
    g.computeVertexNormals()
    k.add(g, 'cloth', [0, 0, 0], { shade: 0.5 })
  }, cloth)
  for (const s of [-1, 1]) body.add(kit((k) => { k.box('gold', 0.34, 0.34, 0.14, s * 0.8, 5.42, 0.7, { r: [0, s * 0.3, Math.PI / 4], c: 0.05 }) }))
  // the commanding arm, holding the light
  const arm = new THREE.Group(), fore = new THREE.Group()
  arm.position.set(1.5, 5.6, 0.05)
  arm.add(kit((k) => { k.cyl('steel', 0.23, 0.27, 1.3, 0, -1.3, 0, 8).ball('black', 0.3, 0, -1.3, 0) }))
  fore.position.y = -1.3
  fore.add(kit((k) => {
    k.cyl('steel', 0.33, 0.24, 1.15, 0, -1.2, 0, 8).ring('gold', 0.3, 0.05, [0, -0.2, 0], { r: [Math.PI / 2, 0, 0], seg: 18 }).box('black', 0.46, 0.4, 0.26, 0, -1.6, 0, { c: 0.08 })
    for (let i = 0; i < 4; i++) k.box('black', 0.1, 0.36, 0.13, -0.17 + i * 0.115, -1.92, 0.05, { r: [-0.35, 0, 0], c: 0.02 })
    k.box('black', 0.12, 0.3, 0.13, -0.3, -1.68, 0.06, { r: [-0.2, 0, -0.6], c: 0.02 })
  }))
  arm.add(fore)
  const spell = kit((k) => { k.gear('glow', 0.62, 0.05, 14, [0, 0, 0], { hole: 0.44, spokes: 0 }).ball('glow', 0.17, 0, 0, 0) }, eyes)
  spell.castShadow = false
  const halo = glowSprite(3.6, 0x2fe38f, 0)
  spell.add(halo)
  body.add(head, cloak, arm, spell)
  group.add(body)
  const lift = new Spring(0, 30, 7)
  const hand = new THREE.Vector3()
  return {
    group,
    /** x: how far the doors are open. mx, my: the pointer, which the mask follows. */
    update(t: number, dt: number, x: number, mx: number, my: number) {
      const up = lift.to(0.42 + ease(x * 3) * 0.58, dt)
      arm.rotation.set(-0.35 - up * 1.05, 0, 0.12 + up * 0.22)
      fore.rotation.x = -0.75 + up * 0.35 + Math.sin(t * 0.8) * 0.03
      // no walking: the figure glides aside as the way opens
      const side = ease((x - 0.12) / 0.5)
      group.position.x = side * 7.2
      group.rotation.y = -side * 0.75
      body.position.y = 1.1 + side * 0.5 + Math.sin(t * 0.9) * 0.03
      head.rotation.y = toward(head.rotation.y, THREE.MathUtils.clamp(mx * 0.5, -0.5, 0.5), 2.2, dt)
      head.rotation.x = toward(head.rotation.x, THREE.MathUtils.clamp(-my * 0.22, -0.2, 0.22), 2.2, dt)
      body.updateMatrixWorld(true)
      hand.set(0, -2.75, 0.35)
      body.worldToLocal(fore.localToWorld(hand))
      spell.position.lerp(hand, 1 - Math.exp(-9 * dt))
      spell.rotation.set(0.5, t * 1.2 + x * 9, 0.2)
      spell.scale.setScalar(0.85 + up * 0.5 + Math.sin(t * 3) * 0.04)
      eyes.power.value = 1.1 + Math.sin(t * 1.3) * 0.15 + x * 0.8
      halo.material.opacity = get().theme === 'day' ? 0 : 0.35 + x * 0.3
    },
  }
}
