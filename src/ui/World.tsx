import { useEffect, useRef, useState } from 'react'
import { LANGUAGES, PERSON, PROJECTS, STUDIES, type Lang } from '@/lib/data'
import { STATIONS, get, pathTo, listen, rootOf, say, set, useStore, type StationId } from '@/lib/bus'
import { ALT, UI } from '@/lib/ui'
import { Bar, Cv, Glyph, Links } from './bits'
import { Film } from './Film'
import { Guide } from './Guide'
import { Archive, PANEL } from './panels'
import { Workshop } from './Workshop'

/** Everywhere a visitor can stop. The workshop is a stop without a place of its own on the wheel. */
type Stop = StationId | 'skills'
const STOPS: Stop[] = [...STATIONS.slice(0, -1), 'skills', 'beacon']

const goTo = (id: Stop) => {
  const el = document.getElementById(id)
  if (!el) return
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  // Land in the middle of the section, where the camera is at rest.
  const top = el.offsetTop + Math.max(0, (el.offsetHeight - innerHeight) / 2)
  scrollTo({ top: id === 'gate' ? 0 : top, behavior: still ? 'auto' : 'smooth' })
  history.replaceState(null, '', `#${id}`)
}
const placeName = (id: StationId, lang: Lang) =>
  id === 'gate' || id === 'archive' || id === 'beacon' ? UI[id][lang] : PROJECTS.find((p) => p.id === id)!.name

export function World({ lang }: { lang: Lang }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const ready = useStore((s) => s.worldReady)
  const failed = useStore((s) => s.worldFailed)

  // three.js arrives only after the text is on screen and the browser is idle.
  useEffect(() => {
    let stop: (() => void) | undefined, dead = false
    const begin = () => {
      import('@/world/engine')
        .then(async (m) => {
          if (dead || !canvas.current) return
          const end = await m.start(canvas.current, lang)
          if (dead) end(); else stop = end
        })
        .catch((e: unknown) => { console.warn('3D world unavailable:', e); set({ worldFailed: true }) })
    }
    const idle = 'requestIdleCallback' in window
    const id = idle ? requestIdleCallback(begin, { timeout: 900 }) : window.setTimeout(begin, 200)
    return () => { dead = true; if (idle) cancelIdleCallback(id); else clearTimeout(id); stop?.() }
  }, [lang])

  // Station follows scroll. Links and keys move the scroll, never the other way round.
  useEffect(() => {
    const find = () => {
      const mid = scrollY + innerHeight / 2
      const at = STATIONS.filter((id) => (document.getElementById(id)?.offsetTop ?? Infinity) <= mid).pop() ?? 'gate'
      if (at === get().station) return
      set({ station: at })
      // A shared or reloaded link opens where the visitor really was.
      history.replaceState(null, '', at === 'gate' ? location.pathname + location.search : `#${at}`)
    }
    const key = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (e.altKey || e.ctrlKey || e.metaKey || t.closest('input,textarea,[contenteditable]')) return
      const i = STOPS.filter((id) => (document.getElementById(id)?.offsetTop ?? Infinity) <= scrollY + innerHeight / 2).length - 1
      if (e.key === 'ArrowRight') goTo(STOPS[Math.min(i + 1, STOPS.length - 1)])
      else if (e.key === 'ArrowLeft') goTo(STOPS[Math.max(i - 1, 0)])
      else if (/^[1-8]$/.test(e.key)) goTo(STATIONS[+e.key - 1])
      else return
      e.preventDefault()
    }
    const link = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest?.('a[href^="#"]')
      const id = a?.getAttribute('href')?.slice(1) as Stop
      if (!STOPS.includes(id)) return
      e.preventDefault()
      goTo(id)
      // Keyboard users continue from the place they jumped to.
      document.getElementById(id)?.querySelector<HTMLElement>('h1,h2')?.focus({ preventScroll: true })
    }
    addEventListener('scroll', find, { passive: true })
    addEventListener('keydown', key)
    document.addEventListener('click', link)
    const from = location.hash.slice(1) as Stop
    if (STOPS.includes(from)) requestAnimationFrame(() => goTo(from))
    else find()
    return () => { removeEventListener('scroll', find); removeEventListener('keydown', key); document.removeEventListener('click', link) }
  }, [])

  return (
    <div className={`world${ready ? ' ready' : ''}${failed ? ' failed' : ''}`}>
      <a className="skip" href="#vault">{UI.skip[lang]}</a>
      <canvas ref={canvas} aria-hidden="true" />
      {!__GUEST__ && <><Film scene="gate" at="gate" lang={lang} /><Film scene="throne" at="beacon" lang={lang} /></>}
      <div className="scrim" aria-hidden="true" />
      <Bar page="world" lang={lang} />
      <main>
        <section id="gate" className="place">
          <div className="panel hero">
            <h1 tabIndex={-1}>{PERSON.name}</h1>
            <p className="title">{PERSON.title[lang]}</p>
            <p className="pitch">{PERSON.pitch[lang]}</p>
            <p className="status"><i aria-hidden="true" />{PERSON.status[lang]}. {PERSON.place[lang]}.</p>
            <p className="row"><a className="key" href="#vault"><span>{UI.begin[lang]}</span></a><Cv page="world" lang={lang} className="" /></p>
            <p className="links"><button className="hear" onClick={() => { set({ sound: true }); say('ruler') }}>{UI.hear[lang]}</button></p>
            <p className="hint">{UI.hint[lang]}</p>
            {failed && <p className="notice">{UI.worldFailed[lang]}</p>}
            <p className="sr">{ALT.gate[lang]}</p>
          </div>
        </section>

        {PROJECTS.map((p) => {
          const Play = PANEL[p.id]
          return (
            <section key={p.id} id={p.id} className="place" aria-labelledby={`h-${p.id}`}>
              <div className="panel">
                <p className="where"><Glyph id={p.id} />{p.place[lang]}</p>
                <h2 id={`h-${p.id}`} tabIndex={-1}>{p.name}</h2>
                <p className="line">{p.line[lang]}</p>
                <div className="play">
                  <Play lang={lang} />
                  <p className="illus">{UI.illus[lang]}</p>
                </div>
                <details>
                  <summary>{UI.facts[lang]}</summary>
                  <p className="meta">{p.kind[lang]}. {p.date[lang]}.</p>
                  <ul>{p.facts.map((f) => <li key={f.en}>{f[lang]}</li>)}</ul>
                  {p.tech.length > 0 && <p className="tech">{p.tech.join(', ')}</p>}
                  {p.note && <p className="meta">{p.note[lang]}</p>}
                </details>
                <Links links={p.links} lang={lang} />
                <p className="sr">{ALT[p.id][lang]}</p>
              </div>
            </section>
          )
        })}

        <section id="archive" className="place" aria-labelledby="h-archive">
          <div className="panel">
            <p className="where"><Glyph id="archive" />{UI.archive[lang]}</p>
            <h2 id="h-archive" tabIndex={-1}>{UI.others[lang]}</h2>
            <p className="line">{UI.archiveLine[lang]}</p>
            <Archive lang={lang} />
            <p className="sr">{ALT.archive[lang]}</p>
          </div>
        </section>

        <Workshop lang={lang} />

        <section id="beacon" className="place last" aria-labelledby="h-beacon">
          <div className="panel">
            <p className="where"><Glyph id="beacon" />{UI.beacon[lang]}</p>
            <h2 id="h-beacon" tabIndex={-1}>{UI.contact[lang]}</h2>
            <p className="line">{UI.beaconLine[lang]}</p>
            <p className="row"><button className="key" onClick={() => set({ chat: true })}><span>{UI.audience[lang]}</span></button></p>
            <p><a className="mail" href={`mailto:${PERSON.email}`}>{PERSON.email}</a></p>
            <p className="row">
              <Cv page="world" lang={lang} />
              <a href={PERSON.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
              <a href={PERSON.github} target="_blank" rel="noreferrer">GitHub</a>
            </p>
            <p className="status"><i aria-hidden="true" />{PERSON.status[lang]}. {PERSON.place[lang]}.</p>
            <details name="about">
              <summary>{UI.studies[lang]}, {UI.languages[lang].toLowerCase()}</summary>
              {STUDIES.map((s) => <p key={s.title.en}><strong>{s.title[lang]}</strong><br /><span className="meta">{s.place}, {s.date[lang]}</span></p>)}
              <p>{LANGUAGES.map((x) => `${x.name[lang]}: ${x.level[lang]}`).join('. ')}.</p>
            </details>
            <p className="links"><a href={rootOf('world', lang) + pathTo('fast', lang)}>{UI.fast[lang]}</a></p>
            <p className="sr">{ALT.beacon[lang]}</p>
          </div>
        </section>
      </main>
      <Dial lang={lang} />
      <Guide lang={lang} />
      <Toast lang={lang} />
    </div>
  )
}

/** The map is the machine seen from above: a wheel that turns with you. */
function Dial({ lang }: { lang: Lang }) {
  const at = useStore((s) => s.station)
  const seals = useStore((s) => s.seals)
  const i = STATIONS.indexOf(at)
  return (
    <nav className="dial" aria-label={UI.map[lang]}>
      <div className="wheel" style={{ '--turn': `${-i * 45}deg` } as React.CSSProperties}>
        <svg viewBox="0 0 200 200" aria-hidden="true"><circle className="teeth" cx="100" cy="100" r="93" /><circle className="rim" cx="100" cy="100" r="72" /></svg>
        <ul>
          {STATIONS.map((id, n) => (
            <li key={id} style={{ '--at': `${n * 45}deg` } as React.CSSProperties}>
              <a href={`#${id}`} aria-current={id === at ? 'location' : undefined} aria-label={placeName(id, lang)} title={placeName(id, lang)} className={(seals as string[]).includes(id) ? 'sealed' : ''}><Glyph id={id} /></a>
            </li>
          ))}
        </ul>
      </div>
      <p className="here"><b>{placeName(at, lang)}</b><span>{seals.filter((s) => s !== 'secret').length}/5 {UI.seals[lang]}</span></p>
    </nav>
  )
}

function Toast({ lang }: { lang: Lang }) {
  const [id, setId] = useState<string | null>(null)
  useEffect(() => {
    let t = 0
    const off = listen((e, d) => {
      if (e !== 'seal' || !d) return
      setId(d)
      clearTimeout(t)
      t = window.setTimeout(() => setId(null), 4200)
    })
    return () => { off(); clearTimeout(t) }
  }, [])
  return (
    <div className="toast" role="status">
      {id && <p key={id}><Glyph id={id as 'vault'} />{id === 'secret' ? UI.secretGot[lang] : `${UI.sealGot[lang]}: ${placeName(id as StationId, lang)}`}</p>}
    </div>
  )
}
