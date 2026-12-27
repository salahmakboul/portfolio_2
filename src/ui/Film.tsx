import { useEffect, useRef, useState } from 'react'
import type { Lang } from '@/lib/data'
import { rootOf, say, set, useStore } from '@/lib/bus'

/** People who asked for less motion, or to save data, keep the still picture. */
const isCalm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || !!(navigator as { connection?: { saveData?: boolean } }).connection?.saveData

/**
 * Rendered films: the Regent at the gate, and the Regent on his throne.
 * At the gate the live camera flies first (see engine.ts) and the film takes over where it lands.
 * At the throne two iron doors swing open on the hall, and one long shot walks up to him (`-walk`).
 * The seated loop starts on the very frame where the walk ends.
 */
export function Film({ scene, at, lang }: { scene: 'gate' | 'throne'; at: 'gate' | 'beacon'; lang: Lang }) {
  const theme = useStore((s) => s.theme)
  const landed = useStore((s) => s.arrived || s.worldFailed)
  const video = useRef<HTMLVideoElement>(null), walk = useRef<HTMLVideoElement>(null), sparks = useRef<HTMLCanvasElement>(null)
  const [inside, setInside] = useState(scene === 'gate')
  const [near, setNear] = useState(false)
  const [here, setHere] = useState(false)
  const shown = here && (scene === 'throne' || landed)
  const file = `${rootOf('world', lang)}film/${scene}-${theme}`

  useEffect(() => {
    const look = () => {
      const el = document.getElementById(at)
      if (!el) return
      const from = el.offsetTop, h = innerHeight
      const on = at === 'gate' ? scrollY < h * 0.14 : scrollY > from - h * 0.4
      setNear(at === 'gate' ? scrollY < h * 1.5 : scrollY > from - h * 1.5)
      setHere(on)
      if (at === 'gate') return
      // Whoever leaves the room finds the doors closed again.
      if (isCalm()) setInside(true)
      else if (scrollY < from - h * 0.9) setInside(false)
    }
    look()
    addEventListener('scroll', look, { passive: true })
    addEventListener('resize', look)
    return () => { removeEventListener('scroll', look); removeEventListener('resize', look) }
  }, [at])

  useEffect(() => {
    const v = video.current
    if (!v) return
    if (shown && inside && !isCalm()) void v.play().catch(() => undefined)
    else { v.pause(); if (!inside) v.currentTime = 0 }
  }, [shown, near, theme, inside])

  // The walk up the hall. If it cannot play, the seated picture takes its place.
  useEffect(() => {
    const v = walk.current
    if (!v || !shown || inside || isCalm()) return
    const end = () => setInside(true)
    let slow = 0
    const watch = () => { clearTimeout(slow); slow = window.setTimeout(() => { if (!document.hidden) end() }, 6000) }
    v.currentTime = 0
    const id = setTimeout(() => { watch(); v.play().catch((e: unknown) => { if ((e as DOMException).name !== 'AbortError') end() }) }, 600)
    v.addEventListener('ended', end); v.addEventListener('error', end); v.addEventListener('timeupdate', watch)
    return () => { clearTimeout(id); clearTimeout(slow); v.pause(); v.removeEventListener('ended', end); v.removeEventListener('error', end); v.removeEventListener('timeupdate', watch) }
  }, [shown, inside, near, theme])

  useEffect(() => {
    if (!shown) return
    const id = setTimeout(() => set({ covered: true }), 1300)
    return () => { clearTimeout(id); set({ covered: false }) }
  }, [shown])

  useEffect(() => {
    if (scene !== 'throne' || !shown || !sparks.current || isCalm()) return
    if (!inside) say('door')
    return fly(sparks.current, inside)
    // The sparks keep flying when the entrance ends, so `inside` must not restart them.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene, shown])

  // The throne room's music starts with the doors and fades when the visitor walks out.
  useEffect(() => {
    if (scene !== 'throne' || !shown) return
    if (!inside || isCalm()) say('throne')
    return () => say('leave')
    // `inside` turns true when the entrance ends; that must not cut the music.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene, shown])

  const throne = scene === 'throne'
  return (
    <div className={`film ${scene}${shown ? ' on' : ''}${throne && !inside ? ' enter' : ''}`} aria-hidden="true">
      <div className="stage">
        {near && <video ref={video} key={file} src={`${file}.mp4`} poster={`${file}.jpg`} muted loop playsInline preload="auto" tabIndex={-1} />}
        {near && throne && !isCalm() && <video className="walk" ref={walk} key={`${file}-walk`} src={`${file}-walk.mp4`} poster={`${file}-hall.jpg`} muted playsInline preload="auto" tabIndex={-1} />}
      </div>
      {throne && near && <>
        <i className="mist" /><i className="mist two" />
        <div className="doors" style={{ '--door': `url(${new URL(`${file}-doors.jpg`, location.href).href})` } as React.CSSProperties}><i className="burst" /><i className="leaf l" /><i className="leaf r" /><i className="jamb" /></div>
        <canvas ref={sparks} />
      </>}
    </div>
  )
}

/** Sparks: a gust when the doors part, then a few slow embers for as long as the visitor stays. */
function fly(el: HTMLCanvasElement, quiet: boolean) {
  const c = el.getContext('2d')
  if (!c) return
  const day = document.documentElement.dataset.theme === 'day'
  const inks = day ? ['#b98a2e', '#8c6a22', '#1c9a66'] : ['#ffc46b', '#ff9a3c', '#5cffb4']
  type Bit = { x: number; y: number; vx: number; vy: number; life: number; age: number; r: number; ink: string }
  let bits: Bit[] = [], raf = 0, prev = performance.now(), t = 0, gust = quiet
  const add = (burst: boolean) => {
    const a = Math.random() * Math.PI * 2, v = burst ? 0.12 + Math.random() * 0.75 : 0.02
    bits.push({ x: burst ? 0.5 : Math.random(), y: burst ? 0.35 + Math.random() * 0.5 : 1.02, vx: Math.cos(a) * v, vy: burst ? Math.sin(a) * v * 0.6 - 0.1 : -0.05 - Math.random() * 0.08, life: burst ? 1.4 + Math.random() * 2.4 : 7 + Math.random() * 5, age: 0, r: 0.8 + Math.random() * 1.9, ink: inks[Math.floor(Math.random() * 3)] })
  }
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick)
    const dt = Math.min((now - prev) / 1000, 0.05), k = Math.min(devicePixelRatio, 1.5)
    prev = now; t += dt
    const w = el.clientWidth, h = el.clientHeight
    if (el.width !== Math.round(w * k)) { el.width = Math.round(w * k); el.height = Math.round(h * k) }
    if (!gust && t > 0.75) { gust = true; for (let i = 0; i < 150; i++) add(true) }
    if (bits.length < 34 && Math.random() < dt * 7) add(false)
    c.setTransform(k, 0, 0, k, 0, 0)
    c.clearRect(0, 0, w, h)
    c.globalCompositeOperation = day ? 'source-over' : 'lighter'
    c.lineCap = 'round'
    bits = bits.filter((b) => (b.age += dt) < b.life)
    for (const b of bits) {
      const drag = Math.exp(-dt * 1.3)
      b.vx = b.vx * drag + Math.sin(t * 1.7 + b.r * 9) * 0.012 * dt * 8
      b.vy = b.vy * drag - 0.05 * dt
      b.x += b.vx * dt; b.y += b.vy * dt
      const u = b.age / b.life
      c.globalAlpha = Math.min(1, u * 8) * (1 - u) * (day ? 0.8 : 1)
      c.strokeStyle = b.ink; c.lineWidth = b.r
      c.beginPath(); c.moveTo(b.x * w, b.y * h); c.lineTo((b.x - b.vx * 0.05) * w + 0.1, (b.y - b.vy * 0.05) * h); c.stroke()
    }
    c.globalAlpha = 1
  }
  raf = requestAnimationFrame(tick)
  return () => { cancelAnimationFrame(raf); c.clearRect(0, 0, el.width, el.height) }
}
