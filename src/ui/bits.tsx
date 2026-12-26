import type { ReactNode } from 'react'
import { CV_FILES, type Lang, type Link } from '@/lib/data'
import { pathTo, rootOf, set, setTheme, useStore, type Page, type SealId } from '@/lib/bus'
import { UI } from '@/lib/ui'

/** One line-drawn seal per place. Used as project marks, map marks and rewards. */
const GLYPH: Record<SealId | 'gate' | 'archive' | 'beacon', ReactNode> = {
  gate: <path d="M8 25V13a8 8 0 0 1 16 0v12M16 6v19M12 17h1.5M18.5 17H20" />,
  vault: <><circle cx="16" cy="16" r="9" /><circle cx="16" cy="16" r="3" /><path d="M16 7v6M16 19v6M7 16h6M19 16h6" /></>,
  maze: <path d="M7 25V7h18v18H12V12h8v8h-3" />,
  city: <path d="M6 25h20M8 25V15h5v10M13 25V8h6v17M19 25V12h5v13M16 11.5v.01M16 15v.01M21.5 16v.01" />,
  academy: <path d="M7 25V13l3-5 3 5v12M19 25V13l3-5 3 5v12M13 18c2-2 4-2 6 0M5 25h22" />,
  desert: <><path d="M9 25v-7a8.5 8.5 0 1 1 14 0v7M5 25h22" /><circle cx="16" cy="14" r="2.5" /></>,
  archive: <path d="M7 8h18v16H7zM7 16h18M14 12h4M14 20h4" />,
  beacon: <path d="M12 25h8l-1.5-12h-5zM16 9V5M10 10 7 7M22 10l3-3" />,
  secret: <><path d="M5 16s4-7 11-7 11 7 11 7-4 7-11 7S5 16 5 16z" /><circle cx="16" cy="16" r="3" /></>,
}
export const Glyph = ({ id }: { id: keyof typeof GLYPH }) => (
  <svg className="glyph" viewBox="0 0 32 32" aria-hidden="true">{GLYPH[id]}</svg>
)

export function Links({ links, lang }: { links: Link[]; lang: Lang }) {
  if (!links.length) return null
  return (
    <p className="links">
      {links.map((k) => <a key={k.href} href={k.href} target="_blank" rel="noreferrer">{k.label[lang]}</a>)}
    </p>
  )
}

export function Cv({ page, lang, className = 'key' }: { page: Page; lang: Lang; className?: string }) {
  const file = CV_FILES[lang] ?? CV_FILES.en ?? CV_FILES.fr
  return file ? <a className={className} href={rootOf(page, lang) + file} download><span>{UI.cv[lang]}</span></a> : null
}

export function Bar({ page, lang }: { page: Page; lang: Lang }) {
  const theme = useStore((s) => s.theme)
  const sound = useStore((s) => s.sound)
  const station = useStore((s) => s.station)
  const root = rootOf(page, lang)
  // Changing language keeps your place.
  const spot = page === 'world' && station !== 'gate' ? `#${station}` : ''
  const other: Lang = lang === 'en' ? 'fr' : 'en'
  const flip = theme === 'night' ? UI.toDay[lang] : UI.toNight[lang]
  return (
    <header className="bar">
      <a className="mark" href={page === 'world' ? '#gate' : root + pathTo('fast', lang)} aria-label="Salah Eddine Makboul">
        <svg viewBox="0 0 64 64" aria-hidden="true"><circle className="teeth" cx="32" cy="32" r="24" /><circle className="eye" cx="32" cy="32" r="13" /></svg>
        <span>S. E. Makboul</span>
      </a>
      <nav className="tools" aria-label={lang === 'fr' ? 'Réglages' : 'Settings'}>
        {page === 'world' ? (
          <a className="key small" href={root + pathTo('fast', lang)}>
            <span className="wide">{UI.fast[lang]}</span><span className="narrow">{UI.fastShort[lang]}</span>
          </a>
        ) : (
          <a className="key small" href={`${root}${pathTo('world', lang)}?world=1`}><span>{UI.enter[lang]}</span></a>
        )}
        <a className="tool" lang={other} href={root + pathTo(page, other) + spot} aria-label={UI.other[lang]}>{other.toUpperCase()}</a>
        {page === 'world' && (
          <button className="tool" aria-pressed={sound} aria-label={sound ? UI.soundOff[lang] : UI.soundOn[lang]} title={sound ? UI.soundOff[lang] : UI.soundOn[lang]} onClick={() => set({ sound: !sound })}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" />{sound ? <path d="M15 9a4 4 0 0 1 0 6M17.5 6.5a8 8 0 0 1 0 11" /> : <path d="m15.5 9.5 5 5M20.5 9.5l-5 5" />}</svg>
          </button>
        )}
        <button className="tool" aria-label={flip} title={flip} onClick={() => setTheme(theme === 'night' ? 'day' : 'night')}>
          <svg className="sunmoon" viewBox="0 0 24 24" aria-hidden="true"><path className="moon" d="M19 14.5A7.5 7.5 0 0 1 9.5 5 7.5 7.5 0 1 0 19 14.5z" /><g className="sun"><circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4" /></g></svg>
        </button>
      </nav>
    </header>
  )
}
