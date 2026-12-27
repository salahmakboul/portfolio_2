import { useEffect, useRef, useState } from 'react'
import type { Lang } from '@/lib/data'
import { rootOf, useStore } from '@/lib/bus'

/** People who asked for less motion, or to save data, keep the still picture. */
const isCalm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || !!(navigator as { connection?: { saveData?: boolean } }).connection?.saveData

/**
 * Rendered films: the Regent at the gate, and the finale. There the doors open, the camera walks through the hall
 * to the throne, and the picture stays alive in a loop while the visitor talks to him.
 * They lie over the live 3D and fade as the visitor travels on. Only the film in view is loaded and played.
 */
export function Film({ scene, at, lang }: { scene: 'gate' | 'throne'; at: 'gate' | 'beacon'; lang: Lang }) {
  const theme = useStore((s) => s.theme)
  const video = useRef<HTMLVideoElement>(null), walk = useRef<HTMLVideoElement>(null)
  /** The walk plays once per visit; after that the visitor is already in the room. */
  const [inside, setInside] = useState(scene === 'gate')
  const [near, setNear] = useState(false)
  const [shown, setShown] = useState(scene === 'gate')
  const file = `${rootOf('world', lang)}film/${scene}-${theme}`

  useEffect(() => {
    const look = () => {
      const el = document.getElementById(at)
      if (!el) return
      const from = el.offsetTop, h = innerHeight
      if (isCalm()) setInside(true)
      setNear(at === 'gate' ? scrollY < h * 1.5 : scrollY > from - h * 1.5)
      setShown(at === 'gate' ? scrollY < h * 0.22 : scrollY > from - h * 0.4)
    }
    look()
    addEventListener('scroll', look, { passive: true })
    addEventListener('resize', look)
    return () => { removeEventListener('scroll', look); removeEventListener('resize', look) }
  }, [at])

  useEffect(() => {
    const v = video.current, w = walk.current
    if (!v) return
    const calm = isCalm()
    if (shown && !calm && !inside && w) { w.currentTime = 0; void w.play().catch(() => setInside(true)) }
    else if (shown && !calm) void v.play().catch(() => undefined)
    else { v.pause(); w?.pause() }
  }, [shown, near, theme, inside])

  return (
    <div className={`film ${scene}${shown ? ' on' : ''}`} aria-hidden="true">
      {near && !inside && <video ref={walk} className="walk" key={`${file}-walk`} src={`${file}-walk.mp4`} poster={`${file}-walk.jpg`} muted playsInline preload="auto" tabIndex={-1} onEnded={() => setInside(true)} onError={() => setInside(true)} />}
      {near && <video ref={video} key={file} src={`${file}.mp4`} poster={`${file}.jpg`} muted loop playsInline preload="auto" tabIndex={-1} />}
    </div>
  )
}
