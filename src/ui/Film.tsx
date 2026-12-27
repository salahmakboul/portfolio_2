import { useEffect, useRef, useState } from 'react'
import type { Lang } from '@/lib/data'
import { rootOf, useStore } from '@/lib/bus'

/**
 * Two short rendered films: the Regent at the gate, and on the throne where the visitor talks to him.
 * They lie over the live 3D and fade as the visitor travels on. Only the film in view is loaded and played.
 */
export function Film({ scene, at, lang }: { scene: 'gate' | 'throne'; at: 'gate' | 'beacon'; lang: Lang }) {
  const theme = useStore((s) => s.theme)
  const video = useRef<HTMLVideoElement>(null)
  const [near, setNear] = useState(false)
  const [shown, setShown] = useState(scene === 'gate')
  const file = `${rootOf('world', lang)}film/${scene}-${theme}`

  useEffect(() => {
    const look = () => {
      const el = document.getElementById(at)
      if (!el) return
      const from = el.offsetTop, h = innerHeight
      setNear(at === 'gate' ? scrollY < h * 1.5 : scrollY > from - h * 1.5)
      setShown(at === 'gate' ? scrollY < h * 0.22 : scrollY > from - h * 0.4)
    }
    look()
    addEventListener('scroll', look, { passive: true })
    addEventListener('resize', look)
    return () => { removeEventListener('scroll', look); removeEventListener('resize', look) }
  }, [at])

  useEffect(() => {
    const v = video.current
    if (!v) return
    // People who asked for less motion, or to save data, keep the still picture.
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || !!(navigator as { connection?: { saveData?: boolean } }).connection?.saveData
    if (shown && !calm) void v.play().catch(() => undefined)
    else v.pause()
  }, [shown, near, theme])

  return (
    <div className={`film ${scene}${shown ? ' on' : ''}`} aria-hidden="true">
      {near && <video ref={video} key={file} src={`${file}.mp4`} poster={`${file}.jpg`} muted loop playsInline preload="auto" tabIndex={-1} />}
    </div>
  )
}
