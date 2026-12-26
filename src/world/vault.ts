import * as THREE from 'three'
import { get, vaultCrash, vaultReset, vaultSend } from '@/lib/bus'
import { Spring, ease, island, kit, toward, type Place } from './kit'
import { beamMaterial, stuff } from './look'

/** Call4Agents. One coin was approved. After a crash the machine tries to pay again. */
export default function vault(): Place {
  const group = new THREE.Group()
  const lights = stuff()
  group.add(kit((k) => {
    island(k, 11)
    // strong house
    k.box('dark', 15, 1, 6, 0, 0, -5.4).box('stone', 13.6, 11.5, 4.6, 0, 1, -5.8, { c: 0.35 })
    k.box('dark', 14.8, 1.1, 5.6, 0, 12.4, -5.8).box('iron', 12, 0.5, 5, 0, 13.4, -5.8)
    for (const s of [-1, 1]) {
      k.box('dark', 1.9, 13, 1.6, s * 6.4, 0, -3.4, { c: 0.25 }).box('gold', 2.1, 0.35, 1.8, s * 6.4, 10.6, -3.4)
      k.add(new THREE.ConeGeometry(1.2, 3.4, 4), 'iron', [s * 6.4, 15.4, -5], { flat: true, r: [0, Math.PI / 4, 0] })
    }
    // round frame
    k.ring('iron', 4.7, 0.62, [0, 6.6, -3.4], { seg: 48 }).ring('gold', 5.25, 0.14, [0, 6.6, -3.1], { seg: 56 })
    k.add(new THREE.CylinderGeometry(4.5, 4.5, 0.6, 40), 'black', [0, 6.6, -3.7], { r: [Math.PI / 2, 0, 0], shade: 0 })
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; k.ball('gold', 0.17, Math.cos(a) * 4.7, 6.6 + Math.sin(a) * 4.7, -2.8) }
    // the ledger table: what was really paid lies here for everyone to see
    k.box('dark', 6.6, 1.5, 2.6, 0, 0, 1.7).box('smooth', 7, 0.25, 3, 0, 1.5, 1.7)
    for (const s of [-1, 1]) k.ring('gold', 1.16, 0.07, [s * 1.65, 1.78, 1.7], { r: [Math.PI / 2, 0, 0], seg: 30 })
    k.box('iron', 1.6, 1.5, 0.7, 0, 1.6, -2.4)
  }))
  group.add(kit((k) => {
    k.ring('glow', 4.05, 0.05, [0, 6.6, -2.95], { seg: 48 })
    for (const s of [-1, 1]) k.box('glow', 0.12, 6.5, 0.2, s * 6.4, 2.2, -2.55)
  }, lights))

  // the wheel on the vault door
  const door = kit((k) => {
    k.gear('iron', 3.5, 0.5, 18, [0, 0, 0], { r: [Math.PI / 2, 0, 0], hole: 2.5, spokes: 4 })
    k.add(new THREE.CylinderGeometry(0.95, 1.1, 0.9, 20), 'gold', [0, 0, 0.3], { r: [Math.PI / 2, 0, 0], shade: 0 })
    k.ball('glow', 0.3, 0, 0, 0.8)
  }, lights)
  door.position.set(0, 6.6, -2.9)
  group.add(door)

  // the agent: a small worker machine with a throwing arm
  const agentLight = stuff()
  const agent = new THREE.Group()
  agent.position.set(-5.9, 0, 3.4)
  agent.rotation.y = 0.85
  agent.add(kit((k) => {
    k.box('dark', 2.6, 0.5, 2.6, 0, 0, 0).cyl('iron', 0.85, 1.1, 1.5, 0, 0.5, 0, 10).box('iron', 1.7, 1.3, 1.5, 0, 2, 0, { c: 0.25 })
    k.box('gold', 1.8, 0.16, 1.6, 0, 2.35, 0).cyl('iron', 0.08, 0.08, 0.8, 0.5, 3.3, 0, 6)
  }))
  agent.add(kit((k) => { k.ball('glow', 0.36, 0, 2.75, 0.72).ball('glow', 0.14, 0.5, 4.15, 0) }, agentLight))
  const arm = new THREE.Group()
  arm.position.set(1.05, 2.7, 0)
  arm.add(kit((k) => { k.box('iron', 0.35, 0.35, 2, 0, -0.17, 0.9).cyl('gold', 0.6, 0.45, 0.22, 0, 0.1, 2, 12) }))
  agent.add(arm)
  group.add(agent)

  const coin = () => {
    const c = kit((k) => {
      k.cyl('coin', 1.04, 1.04, 0.26, 0, -0.13, 0, 28, { shade: 0 }).ring('gold', 0.98, 0.09, [0, 0, 0], { r: [Math.PI / 2, 0, 0], seg: 28 })
      k.box('gold', 0.66, 0.34, 0.66, 0, -0.17, 0, { r: [0, Math.PI / 4, 0], shade: 0 })
    })
    group.add(c)
    return c
  }
  const coins = [coin(), coin()]
  const HAND = new THREE.Vector3(-3.6, 3.1, 4.6), SLOT = new THREE.Vector3(0, 6.6, -1.8)
  const REST = [new THREE.Vector3(-1.65, 1.92, 1.7), new THREE.Vector3(1.65, 1.92, 1.7)]
  const WAIT = new THREE.Vector3(-4.3, 0.12, 6.2)

  // the second place at the table turns red when a payment that nobody approved lands on it
  const alarm = stuff({ power: 0 })
  const ring = kit((k) => { k.ring('red', 1.34, 0.07, [1.65, 1.8, 1.7], { r: [Math.PI / 2, 0, 0], seg: 36 }) }, alarm)
  group.add(ring)

  // the protection: a ring of emerald light that rises in front of the vault
  const shield = kit((k) => { k.gear('glow', 4.1, 0.12, 30, [0, 0, 0], { r: [Math.PI / 2, 0, 0], hole: 3.45, spokes: 0 }).ring('gold', 3.3, 0.07, [0, 0, 0], { seg: 48 }) })
  const veil = beamMaterial(0x2fe38f, 0x0a8f58, 0)
  const pane = new THREE.Mesh(new THREE.CircleGeometry(3.3, 40), veil)
  pane.scale.y = -1
  shield.add(pane)
  group.add(shield)

  let since = 0, phase = get().vault.phase, crash = 0, hit = 0
  const rise = new Spring(0, 70, 11), kick = new Spring(0, 160, 10)
  const p = new THREE.Vector3()
  const fly = (c: THREE.Object3D, from: THREE.Vector3, to: THREE.Vector3, x: number, h: number) => {
    const e = Math.min(1, Math.max(0, x))
    c.position.lerpVectors(from, to, e).y += Math.sin(e * Math.PI) * h
  }
  return {
    group,
    hits: [
      { o: agent, act: () => { const s = get().vault.phase; if (s === 'idle') vaultSend(); else if (s === 'sent') vaultCrash(); else if (s === 'done') vaultReset() } },
      { o: door, act: () => { const s = get().vault.phase; if (s === 'idle') vaultSend(); else if (s === 'done') vaultReset() } },
      { o: shield, act: () => vaultReset(!get().vault.guard) },
    ],
    update(t, dt) {
      const v = get().vault
      if (v.phase !== phase) { phase = v.phase; since = 0; if (phase === 'crashed') crash = 1; if (phase === 'done' && v.guard) hit = 0 }
      since += dt
      // first coin: hand, vault, ledger
      const [a, b] = coins
      a.visible = true
      if (phase === 'idle') { a.position.copy(HAND); a.position.y += Math.sin(t * 2) * 0.08; a.rotation.set(0, t * 1.4, 0) }
      else if (phase === 'sent') {
        if (since < 0.75) { fly(a, HAND, SLOT, since / 0.75, 2.2); a.rotation.set(since * 9, 0, 0) }
        else if (since < 1.05) a.visible = false
        else { fly(a, SLOT, REST[0], ease((since - 1.05) / 0.55), 0.8); a.rotation.set((1 - ease((since - 1.05) / 0.55)) * 7, 0, 0) }
      } else { a.position.copy(REST[0]); a.rotation.set(0, 0, 0) }
      // second coin: the mistake
      b.visible = phase === 'done' || (phase === 'crashed' && since > 1.25)
      if (phase === 'crashed') { b.position.copy(HAND); b.scale.setScalar(ease((since - 1.25) / 0.3) || 0.001); b.rotation.set(0, since * 6, 0) }
      if (phase === 'done') {
        b.scale.setScalar(1)
        if (v.guard) {
          const wall = p.set(-0.5, 6.1, 0.1)
          if (since < 0.6) { fly(b, HAND, wall, since / 0.6, 2); b.rotation.set(since * 9, 0, 0) }
          else {
            if (!hit) { hit = 1; kick.v = 9 }
            const e = Math.min(1, (since - 0.6) / 0.8)
            b.position.lerpVectors(wall, WAIT, e)
            b.position.y = wall.y + (WAIT.y - wall.y) * e * e + Math.sin(e * Math.PI) * 1.4
            b.rotation.set((1 - e) * 11, 0, 0)
          }
        } else if (since < 0.75) { fly(b, HAND, SLOT, since / 0.75, 2.2); b.rotation.set(since * 9, 0, 0) }
        else if (since < 1.05) b.visible = false
        else { fly(b, SLOT, REST[1], ease((since - 1.05) / 0.55), 0.8); b.rotation.set((1 - ease((since - 1.05) / 0.55)) * 7, 0, 0) }
      }
      // the arm throws; the crash knocks the whole worker over, then it gets up
      const throwing = (phase === 'sent' || phase === 'done') && since < 0.3
      arm.rotation.x = toward(arm.rotation.x, throwing ? -1.9 : -0.12, throwing ? 30 : 6, dt)
      crash = Math.max(0, crash - dt / 1.5)
      const down = phase === 'crashed' ? ease(since / 0.25) * (1 - ease((since - 1) / 0.5)) : 0
      agent.rotation.z = down * 0.42
      agent.position.y = down * -0.1
      const wrong = phase === 'done' && !v.guard && since > 1.5
      alarm.power.value = toward(alarm.power.value, wrong ? 1.3 + Math.sin(t * 6) * 0.5 : 0, 8, dt)
      ring.visible = alarm.power.value > 0.1
      const flick = crash > 0 ? (Math.sin(t * 61) * Math.sin(t * 37) > 0.1 ? 0.9 : 0.05) : 1
      lights.power.value = toward(lights.power.value, crash > 0.35 ? flick * 0.5 : 1, 25, dt)
      agentLight.power.value = crash > 0 ? flick : 1.2
      const busy = (phase === 'sent' || (phase === 'done' && !v.guard)) && since > 0.6 && since < 1.8
      door.rotation.z += dt * (busy ? 5 : 0.12)
      const up = rise.to(v.guard ? 1 : 0, dt), k = kick.to(0, dt)
      shield.position.set(0, -3.8 + up * 10.4, 0.1 - k * 0.5)
      shield.visible = up > 0.05
      shield.rotation.z = t * 0.25
      shield.scale.setScalar(1 + k * 0.12)
      veil.k.value = up * (0.22 + Math.min(1, Math.abs(k)) * 1.6)
    },
  }
}
