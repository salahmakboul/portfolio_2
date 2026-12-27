import * as THREE from 'three'
import type { Lang } from '@/lib/data'
import { STATIONS, get, listen, say, set, type StationId } from '@/lib/bus'
import { bezel } from './bezel'
import { GATE_R, RING, core, gate, horizon } from './hall'
import { ease, toward, type Place } from './kit'
import { U, embers, makeNoise, mistMaterial, skyMaterial, loadStone } from './look'
import { Post } from './post'
import { sound } from './sound'

type Maker = { default: (lang: Lang) => Place }
const LOAD: Partial<Record<StationId, () => Promise<Maker>>> = {
  vault: () => import('./vault'),
  maze: () => import('./maze'),
  city: () => import('./city'),
  academy: () => import('./academy'),
  desert: () => import('./desert'),
  archive: () => import('./archive'),
}
const DEG = Math.PI / 180
const GATE_A = -30 * DEG
const LAST = STATIONS.length - 1
const lerp = THREE.MathUtils.lerp

/** Some places are read from above: rooms and streets need a higher eye. */
const LIFT = [0, 0, 8, 6.5, 3, 1, 1.5, 0], DROP = [0, 0, 2.6, 2.4, 0.6, 0, 0.6, 0]

/** Camera path, in turns around the core: angle, distance, height, then what it looks at. */
type Pose = { /** where it looks, when that is not straight ahead */ la?: number; a: number; r: number; y: number; lr: number; ly: number }
/** Where the opening flight lands: the same view of the Regent as the film that takes over. */
const close = (tall: number): Pose => ({ a: GATE_A, r: GATE_R + 39.5 + tall * 3, y: 10.2, lr: GATE_R + 21, ly: 11.6 })
/** The opening, in seconds: from the arch of the gate, out until the castle fills the view, then in to the Regent. */
const FLIGHT = { out: 3, turn: 2.7, end: 6 }
function flight(t: number, tall: number): Pose {
  const s = close(tall), o = ease(t / FLIGHT.out), i = ease((t - FLIGHT.turn) / (FLIGHT.end - FLIGHT.turn))
  const mix = (a: number, b: number, c: number) => lerp(lerp(a, b, o), c, i)
  return { la: GATE_A, a: GATE_A - mix(0.05, 0.13, 0), r: mix(GATE_R + 34, 196 + tall * 10, s.r), y: mix(27, 21, s.y), lr: mix(GATE_R, GATE_R - 6, s.lr), ly: mix(26, 17, s.ly) }
}

function pose(p: number, tall: number): Pose {
  const near = RING + 23.5 + tall * 17
  const at = (i: number): Pose => ({ a: (i - 1) * 60 * DEG, r: near - LIFT[i] * 0.25, y: 7.6 + tall * 2 + LIFT[i], lr: RING - 2, ly: 5 - DROP[i] - tall * 1.7 })
  if (p < 1) {
    // face to face with the Regent, back until the whole gate shows, then through the doors and around the wheel
    const u = p, s = close(tall), back = ease(u / 0.3), go = ease((u - 0.24) / 0.5), wide = 172 - tall * 4
    return {
      a: lerp(GATE_A, 0, ease((u - 0.58) / 0.42)),
      r: lerp(lerp(s.r, wide, back), near, go),
      y: lerp(lerp(s.y, 13, back), 7.6 + tall * 2, go) + Math.sin(ease((u - 0.5) / 0.5) * Math.PI) * 5,
      lr: lerp(lerp(s.lr, GATE_R, back), RING - 2, go),
      ly: lerp(lerp(s.ly, 15.5, back), 5 - tall * 1.7, go),
    }
  }
  if (p >= LAST - 1) {
    const u = p - (LAST - 1), e = ease(u), s = at(LAST - 1)
    return { a: s.a + e * 40 * DEG, r: lerp(s.r, 92 + tall * 62, e), y: lerp(s.y, 84 + tall * 50, e), lr: lerp(s.lr, 0, e), ly: lerp(s.ly, 3, e) }
  }
  const i = Math.floor(p), u = p - i, e = ease(u), b = Math.sin(e * Math.PI), s = at(i), n = at(i + 1)
  return { a: s.a + e * 60 * DEG, r: lerp(s.r, n.r, e) + b * 7, y: lerp(s.y, n.y, e) + b * 6, lr: s.lr - b * 26, ly: lerp(s.ly, n.ly, e) + b * 5 }
}

/** Scroll position to journey position. Flat while a panel is pinned, moving in between. */
function measure() {
  const vh = innerHeight
  const s = STATIONS.map((id) => {
    const el = document.getElementById(id)!
    return { from: el.offsetTop, to: el.offsetTop + el.offsetHeight - vh }
  })
  // On a phone the camera centres each place in the space its panel leaves free.
  const free = STATIONS.map((id) => {
    const panel = document.querySelector<HTMLElement>(`#${id} .panel`)!
    return 0.5 - (58 + Math.max(150, vh - panel.offsetHeight)) / 2 / vh
  })
  // The view from above is reached at the workshop, and stays behind the seals.
  const bench = document.getElementById('skills')!.offsetTop
  const at = (y: number) => {
    for (let i = 0; i < LAST; i++) {
      const a = s[i].to - vh * (i ? 0.22 : 0.18), b = i + 1 === LAST ? bench + vh * 0.3 : s[i + 1].from + vh * 0.12
      if (y < a) return i
      if (y < b) return i + (y - a) / (b - a)
    }
    return LAST
  }
  return { at, free }
}

/** Lets the browser paint and answer input between two heavy steps. */
const rest = () => new Promise<void>((r) => { setTimeout(r, 0) })

/** Builds the world in slices, so the page stays responsive. Resolves with the function that stops it. */
export async function start(canvas: HTMLCanvasElement, lang: Lang): Promise<() => void> {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, depth: false })
  const gl = renderer.getContext()
  const info = gl.getExtension('WEBGL_debug_renderer_info')
  const chip = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : ''
  if (/swiftshader|llvmpipe|basic render/i.test(chip) && !/[?&]world/.test(location.search)) {
    // No graphics chip at all: a slideshow would be worse than no 3D.
    renderer.dispose()
    throw new Error('software rendering only')
  }
  const touch = matchMedia('(pointer: coarse)').matches
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.toneMappingExposure = 1.12
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.info.autoReset = false
  await rest()
  U.uNoise.value = makeNoise()
  loadStone().catch(() => null)
  await rest()

  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 1, 0.5, 700)
  const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 20), skyMaterial())
  sky.frustumCulled = false
  sky.renderOrder = -1
  const mist = new THREE.Mesh(new THREE.CircleGeometry(420, 48).rotateX(-Math.PI / 2), mistMaterial())
  mist.position.y = -15
  const dust = embers(touch ? 130 : 260, new THREE.Vector3(60, 34, 60))
  await rest()
  const heart = core()
  await rest()
  const doors = gate()
  await rest()
  const guide = bezel()
  const far = horizon()
  await rest()
  doors.group.position.set(Math.sin(GATE_A) * GATE_R, 0, Math.cos(GATE_A) * GATE_R)
  doors.group.rotation.y = GATE_A
  cam.add(guide.group)
  scene.add(sky, mist, dust, heart.group, doors.group, far, cam)

  // Light: one moon or sun that travels with the wheel, one cold edge from the core, soft sky.
  const key = new THREE.DirectionalLight(0xffffff, 1), rim = new THREE.DirectionalLight(0xffffff, 1), hemi = new THREE.HemisphereLight()
  const lamp = new THREE.PointLight(0x2fe38f, 0, 46, 1.4)
  key.castShadow = true
  key.shadow.mapSize.setScalar(touch ? 1024 : 2048)
  key.shadow.bias = -0.0006
  key.shadow.normalBias = 0.06
  scene.add(key, key.target, rim, rim.target, hemi, lamp)
  const C = (n: number) => new THREE.Color(n)
  const L = { key: [C(0xdfe9e6), C(0xfff0d2)], rim: [C(0x37d391), C(0xbfe6d2)], up: [C(0x4a6660), C(0xdfeae6)], low: [C(0x07120e), C(0xb9b59f)] }


  const post = new Post(touch ? 2 : 4)
  /** Compile for the buffer we really draw into. For the canvas it would all be compiled a second time. */
  const prepare = (o: THREE.Object3D, into?: THREE.Scene) => {
    renderer.setRenderTarget(post.scene)
    const done = renderer.compileAsync(o, cam, into)
    renderer.setRenderTarget(null)
    return done.catch(() => null)
  }
  // Quality steps down when frames drop. It never climbs back, so it cannot flicker between two looks.
  const TIERS = [
    { px: 3.7e6, bloom: true, shadow: 1 },
    { px: 2.0e6, bloom: true, shadow: 1 },
    { px: 1.4e6, bloom: true, shadow: 1 },
    { px: 0.9e6, bloom: true, shadow: 2 },
    { px: 0.5e6, bloom: false, shadow: 4 },
  ]
  let tier = touch ? 2 : 0
  let w = 0, h = 0, tall = 0, where = measure()
  const size = () => {
    w = canvas.clientWidth; h = canvas.clientHeight
    // A budget of pixels, not a ratio: a small phone screen stays sharp, a 4K one stays fast.
    const px = Math.min(devicePixelRatio, 2, Math.sqrt(TIERS[tier].px / (w * h)))
    renderer.setPixelRatio(px)
    renderer.setSize(w, h, false)
    post.size(Math.round(w * px), Math.round(h * px))
    dust.u.uPx.value = px
    const aspect = w / h
    tall = THREE.MathUtils.clamp((1.35 - aspect) / 0.85, 0, 1)
    cam.aspect = aspect
    cam.fov = lerp(40, 50, tall)
    // The subject sits beside the text on wide screens and above it on narrow ones.
    if (w > 820) cam.setViewOffset(w, h, -w * 0.155, h * 0.035, w, h)
    where = measure()
  }

  const places = new Map<StationId, Place>()
  const asked = new Set<StationId>()
  const load = (id: StationId) => {
    const get = LOAD[id]
    if (!get || asked.has(id)) return
    asked.add(id)
    get().then((m) => {
      if (dead) return
      const p = m.default(lang), a = (STATIONS.indexOf(id) - 1) * 60 * DEG
      p.group.position.set(Math.sin(a) * RING, 0, Math.cos(a) * RING)
      p.group.rotation.y = a
      p.update(clock, 0.016)
      calm = 0
      // Shaders first, then the scene: no stutter in the middle of a journey.
      return prepare(p.group, scene).then(() => {
        if (dead) return
        scene.add(p.group)
        places.set(id, p)
        calm = 0
      })
    }).catch((e: unknown) => { asked.delete(id); console.warn('place not loaded:', id, e) })
  }

  /* ---- input: the page scrolls normally; the 3D only listens ---- */
  const ptr = new THREE.Vector2(0.4, 0.1), sway = new THREE.Vector2(), ray = new THREE.Raycaster()
  let downAt: [number, number] | null = null, hover = 0
  const ndc = (e: PointerEvent) => new THREE.Vector2((e.clientX / w) * 2 - 1, 1 - (e.clientY / h) * 2)
  const pick = (v: THREE.Vector2) => {
    ray.setFromCamera(v, cam)
    if (ray.intersectObject(guide.group, true).length) return guide.act
    if (get().station === 'gate' && ray.intersectObject(doors.lord.hit).length) return () => { set({ sound: true }); say('ruler') }
    const hits = places.get(get().station)?.hits ?? []
    let best = Infinity, act: (() => void) | null = null
    for (const x of hits) {
      const f = ray.intersectObject(x.o, true)[0]
      if (f && x.o.visible && f.distance < best) { best = f.distance; act = x.act }
    }
    return act
  }
  const free = (e: Event) => !(e.target as HTMLElement).closest?.('a,button,input,summary,.chat')
  const move = (e: PointerEvent) => {
    ptr.copy(ndc(e))
    guide.moved(clock)
    if (e.pointerType === 'mouse' && clock - hover > 0.09) {
      hover = clock
      document.body.style.cursor = free(e) && pick(ptr) ? 'pointer' : ''
    }
  }
  const down = (e: PointerEvent) => { downAt = free(e) ? [e.clientX, e.clientY] : null }
  const up = (e: PointerEvent) => {
    if (downAt && Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) < 9) pick(ndc(e))?.()
    downAt = null
  }

  let final: { root: THREE.Object3D; update: (t: number, dt: number, mx: number, my: number) => void } | null = null
  let dead = false, raf = 0, prev = performance.now(), clock = 0, p = where.at(scrollY), first = true
  let flying = still || p > 0.02 ? 0 : 1, flown = 0
  if (!flying) set({ arrived: true })
  let slow = 0, seen = 0, calm = 0, frame = 0, fade = 1
  U.uDay.value = get().theme === 'day' ? 1 : 0
  const home = new THREE.Vector3(), focus = new THREE.Vector3(), dir = new THREE.Vector3(), eyeAt = new THREE.Vector3()

  const tick = (now: number) => {
    raf = requestAnimationFrame(tick)
    const real = now - prev
    prev = now
    const dt = Math.min(real / 1000, 0.05)
    clock += dt
    U.uTime.value = clock
    // On wide screens a film hides everything here: keep the place, skip the drawing.
    if (get().covered && w > 820 && !first && !flying) {
      p = where.at(scrollY)
      U.uDay.value = get().theme === 'day' ? 1 : 0
      calm = 0
      return
    }
    U.uHaze.value = p < 1 ? lerp(0.5, 1, ease((p - 0.4) / 0.4)) : lerp(1, 0.22, ease(p - (LAST - 1)))

    // journey
    if (w <= 820) {
      const i = Math.min(LAST - 1, Math.floor(p))
      cam.setViewOffset(w, h, 0, h * lerp(where.free[i], where.free[i + 1], ease(p - i)), w, h)
    }
    const goal = where.at(scrollY)
    if (still) {
      const stop = Math.round(goal)
      if (stop !== p) { fade = toward(fade, 0, 14, dt); if (fade < 0.03) p = stop } else fade = toward(fade, 1, 6, dt)
    } else {
      p = toward(p, goal, 4.6, dt)
      if (Math.abs(p - goal) < 0.0004) p = goal
      // A long jump (map, number keys) must not fly through everything.
    }
    // The opening flies on its own clock. Scrolling lets go of it at once, and softly.
    if (flying > 0) {
      flown += dt
      flying = flown >= FLIGHT.end ? 0 : Math.min(flying, 1 - ease(p / 0.12))
      if (flown > FLIGHT.end - 0.7 || p > 0.12) set({ arrived: true })
    }
    const q = pose(p, tall)
    if (flying > 0) {
      const f = flight(flown, tall)
      for (const k of ['a', 'r', 'y', 'lr', 'ly'] as const) q[k] = lerp(q[k], f[k], flying)
      q.la = f.la
    }
    sway.x = toward(sway.x, touch || still ? 0 : ptr.x, 2, dt)
    sway.y = toward(sway.y, touch || still ? 0 : ptr.y, 2, dt)
    const drift = still ? 0 : Math.sin(clock * 0.21) * 0.012
    const ang = q.a + sway.x * 0.045 + drift
    cam.position.set(Math.sin(ang) * q.r, q.y - sway.y * 0.9 + (still ? 0 : Math.sin(clock * 0.33) * 0.12), Math.cos(ang) * q.r)
    const la = q.la ?? q.a
    eyeAt.set(Math.sin(la) * q.lr, q.ly, Math.cos(la) * q.lr)
    cam.lookAt(eyeAt)
    cam.updateMatrixWorld()
    sky.position.copy(cam.position)
    dust.u.uC.value.copy(cam.position)

    // night and day: the light sets on one side and rises on the other
    const want = get().theme === 'day' ? 1 : 0
    if (still) U.uDay.value = want
    else U.uDay.value += THREE.MathUtils.clamp(want - U.uDay.value, -dt / 1.5, dt / 1.5)
    const raw = U.uDay.value, day = ease(raw), swap = Math.abs(raw - 0.5) * 2
    key.color.lerpColors(L.key[0], L.key[1], day)
    key.intensity = lerp(3.6, 3.0, day) * (0.12 + 0.88 * swap)
    rim.color.lerpColors(L.rim[0], L.rim[1], day)
    rim.intensity = lerp(p < 0.66 ? 4 : 1.5, 0.7, day)
    hemi.color.lerpColors(L.up[0], L.up[1], day)
    hemi.groundColor.lerpColors(L.low[0], L.low[1], day)
    hemi.intensity = lerp(1.5, 1.35, day)
    const outside = p < 0.66
    const fa = outside ? GATE_A : q.a, fr = outside ? GATE_R + 6 : p > LAST - 0.6 ? 0 : RING
    focus.set(Math.sin(fa) * fr, 0, Math.cos(fa) * fr)
    const sunA = fa + lerp(-0.85, 0.75, day) + (1 - swap) * (raw > 0.5 ? 0.7 : -0.7)
    dir.set(Math.sin(sunA) * 0.75, lerp(0.95, 1.05, day) * (0.35 + 0.65 * swap), Math.cos(sunA) * 0.75)
    key.position.copy(focus).addScaledVector(dir, 70)
    key.target.position.copy(focus)
    const span = outside ? 42 : p > LAST - 0.6 ? 66 : 17
    if (key.shadow.camera.right !== span) {
      Object.assign(key.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 1, far: 170 })
      key.shadow.camera.updateProjectionMatrix()
    }
    rim.position.set(0, 26, 0)
    rim.target.position.copy(focus)
    // Outside, this light stands to one side of the Regent and shapes the armour.
    const side = fa + (outside ? 0.055 : 0), lr = fr + (outside ? 23 : 5)
    lamp.position.set(Math.sin(side) * lr, outside ? 10 : 5, Math.cos(side) * lr)
    lamp.color.set(outside ? 0xd5efe2 : 0x2fe38f)
    lamp.intensity = lerp(outside ? 78 : 9, 0, day)

    // places
    heart.turn(p)
    heart.update(clock, dt)
    doors.group.visible = p < 1.4 || p > LAST - 1
    doors.open(p > 0.02 ? Math.max(0.12, ease(p / 0.34)) : 0)
    doors.watch(ptr.x - 0.3, ptr.y)
    if (doors.group.visible) doors.update(clock, dt)
    const here = Math.round(p)
    STATIONS.forEach((id, i) => {
      if (Math.abs(i - p) < 1.25 || (p > LAST - 1.9 && i > 0)) load(id)
      const pl = places.get(id)
      if (!pl) return
      const gap = Math.abs(i - p)
      pl.group.visible = gap < 2.2 || p > LAST - 1
      if (gap < 1.1 || (p > LAST - 1 && frame % 2 === 0)) pl.update(clock, dt)
    })
    if (here <= 0 && clock > 1) load('vault')
    if (here <= 0 && clock > 3) load('maze')

    // Bezel, in camera space
    const depth = 8.5, hh = Math.tan((cam.fov * DEG) / 2) * depth, hw = hh * cam.aspect
    const ox = w > 820 ? 0.31 : 0, oy = w > 820 ? 0 : 0.42
    if (w > 820) home.set((0.72 - ox) * hw, 0.42 * hh, -depth)
    else home.set(0.62 * hw, 0.3 * hh, -depth)
    guide.group.scale.setScalar(w > 820 ? 0.62 : 0.42)
    if (final) {
      // the last view: he stands close to the visitor, with the whole machine behind him
      const near = ease((p - (LAST - 0.55)) / 0.5), z = w > 820 ? 5.2 : 6.4, half = Math.tan((cam.fov * DEG) / 2) * z
      final.root.visible = near > 0
      final.root.scale.setScalar(2)
      final.root.position.set(w > 820 ? half * cam.aspect * 0.12 : 0, -half * (w > 820 ? 1.25 : 1.1) - (1 - near) * 4.5, -z)
      if (near > 0) final.update(clock, dt, ptr.x - 0.3, ptr.y)
    }
    const bx = Math.max(ptr.x, w > 820 ? -0.05 : -0.8)
    guide.update(clock, dt, (bx - ox) * hw, (ptr.y - oy) * hh, home, touch)

    renderer.shadowMap.autoUpdate = false
    renderer.shadowMap.needsUpdate = frame % TIERS[tier].shadow === 0
    renderer.info.reset()
    post.final.uniforms.uDay.value = day
    post.final.uniforms.dim.value = fade
    post.render(renderer, scene, cam, TIERS[tier].bloom, !touch && tier < 2)
    frame++

    if (first) { first = false; set({ worldReady: true }) }
    // Watch the real frame time, but not while something is being built.
    calm += dt
    if (calm > 1.6 && real < 250) { slow += real; seen++ }
    if (seen >= 50) {
      const ms = slow / seen
      slow = seen = 0
      if (ms > 20.5 && tier < TIERS.length - 1) { tier++; calm = 0; size() }
    }
  }

  const wake = () => {
    cancelAnimationFrame(raf)
    if (!document.hidden && !dead) { prev = performance.now(); calm = 0; raf = requestAnimationFrame(tick) }
  }
  const lost = (e: Event) => { e.preventDefault(); cancelAnimationFrame(raf); set({ worldFailed: true, worldReady: false }) }
  const back = () => { set({ worldFailed: false, worldReady: true }); wake() }
  const hush = sound()
  const off = listen((e) => { if (e === 'secret') heart.fire(); if (e === 'ruler') doors.lord.speak() })
  const ro = new ResizeObserver(size)
  ro.observe(canvas); ro.observe(document.body)
  document.querySelectorAll('.panel').forEach((x) => ro.observe(x))
  addEventListener('pointermove', move, { passive: true })
  addEventListener('pointerdown', down, { passive: true })
  addEventListener('pointerup', up, { passive: true })
  document.addEventListener('visibilitychange', wake)
  canvas.addEventListener('webglcontextlost', lost)
  canvas.addEventListener('webglcontextrestored', back)
  size()
  // Compile the shaders off the main path where the browser can, then begin.
  // The Regent should be there when the curtain rises, but a slow network must not hold the world back.
  const figure = async () => {
    await doors.lord.ready
    if (!__GUEST__) return
    const { guest } = await import('./guest')
    const g = await guest(renderer, lang)
    g.gate.root.scale.setScalar(0.88)
    doors.lord.replace(g.gate.root, g.gate.update)
    cam.add(g.last.root)
    g.last.root.visible = false
    final = g.last
  }
  const lord = figure().then(() => prepare(doors.lord.group, scene)).catch((e: unknown) => console.warn('the Regent did not load:', e))
  await Promise.race([lord, new Promise((r) => { setTimeout(r, __GUEST__ ? 12000 : 2500) })])
  await prepare(scene)
  await post.prepare(renderer)
  wake()
  Object.assign(canvas, { stats: () => ({ tier, p, calls: renderer.info.render.calls, tris: renderer.info.render.triangles, w: renderer.domElement.width, chip }) })

  return () => {
    dead = true
    cancelAnimationFrame(raf)
    ro.disconnect(); hush(); off(); guide.off()
    removeEventListener('pointermove', move); removeEventListener('pointerdown', down); removeEventListener('pointerup', up)
    document.removeEventListener('visibilitychange', wake)
    canvas.removeEventListener('webglcontextlost', lost); canvas.removeEventListener('webglcontextrestored', back)
    document.body.style.cursor = ''
    post.dispose()
    renderer.dispose()
    set({ worldReady: false, arrived: false })
  }
}
