import type { ReactNode } from 'react'
import { ARCHIVE, type Lang, type PlaceId } from '@/lib/data'
import {
  DESERT_LAST, NO_PROOF, ask, desertGo, mazeStats, pickArchive, setRole, setStrict, useStore,
  vaultCrash, vaultReset, vaultSend,
} from '@/lib/bus'
import { ACADEMY, ACCESS, CITY, DESERT, DOORS, MAZE, UI, VAULT } from '@/lib/ui'

type P = { lang: Lang }

function Vault({ lang }: P) {
  const v = useStore((s) => s.vault)
  const bad = v.phase === 'done' && v.paid === 2
  const msg = v.phase === 'done' ? (bad ? VAULT.msg.bad : VAULT.msg.good) : VAULT.msg[v.phase]
  return (
    <>
      <div className="row">
        {v.phase === 'idle' && <button className="key" onClick={vaultSend}><span>{VAULT.send[lang]}</span></button>}
        {(v.phase === 'sent' || v.phase === 'crashed') && (
          <button className="key danger" aria-disabled={v.phase === 'crashed'} onClick={vaultCrash}><span>{VAULT.crash[lang]}</span></button>
        )}
        {v.phase === 'done' && <button className="key" onClick={() => vaultReset()}><span>{VAULT.again[lang]}</span></button>}
        <button className="lever" role="switch" aria-checked={v.guard} onClick={() => vaultReset(!v.guard)}><i aria-hidden="true" />{VAULT.guard[lang]}</button>
      </div>
      <p className="count"><span>{VAULT.approved[lang]} <b>{v.phase === 'idle' ? 0 : 1}</b></span><span className={bad ? 'bad' : ''}>{VAULT.paid[lang]} <b>{v.paid}</b></span></p>
      <p className="say" aria-live="polite">{msg[lang]}</p>
    </>
  )
}

function Maze({ lang }: P) {
  const strict = useStore((s) => s.maze.strict)
  const m = mazeStats(strict)
  const msg = strict < 4 ? MAZE.low : strict < 7 ? MAZE.mid : MAZE.high
  return (
    <>
      <label className="slide">
        <span>{MAZE.slider[lang]}</span>
        <input type="range" min={0} max={10} value={strict} onChange={(e) => setStrict(+e.target.value)} aria-valuetext={`${strict} / 10`} />
        <span className="ends"><small>{MAZE.soft[lang]}</small><small>{MAZE.hard[lang]}</small></span>
      </label>
      <Meter label={MAZE.thieves[lang]} n={m.thievesStopped} of={m.thieves} thief />
      <Meter label={MAZE.honest[lang]} n={m.honestStopped} of={m.honest} bad />
      <p className="say" aria-live="polite">{msg[lang]}</p>
    </>
  )
}
const Meter = ({ label, n, of, bad, thief }: { label: string; n: number; of: number; bad?: boolean; thief?: boolean }) => (
  <p className={`meter${bad ? ' bad' : ''}${thief ? ' thief' : ''}`}>
    {/* the same two shapes as in the maze */}
    <span><svg viewBox="0 0 16 22" aria-hidden="true">{thief ? <path d="M8 5l6 8-6 9-6-9zM8 0l3 3.5-3 3.5-3-3.5z" /> : <path d="M8 0a4 4 0 0 1 2.5 7L14 22H2L5.5 7A4 4 0 0 1 8 0z" />}</svg>{label}</span><b>{n}/{of}</b>
    <i aria-hidden="true"><i style={{ transform: `scaleX(${n / of})` }} /></i>
  </p>
)

function City({ lang }: P) {
  const q = useStore((s) => s.city.q)
  const items = CITY.items.map((it, i) => (i === NO_PROOF && lang === 'fr' ? { ...it, ...CITY.itemsFr, lang: 'fr' } : it))
  const a = items[q]
  return (
    <>
      <div className="asks" role="group" aria-label={CITY.pick[lang]}>
        {items.map((it, i) => (
          <button key={it.q} lang={it.lang} dir={it.lang === 'ar' ? 'rtl' : 'ltr'} aria-pressed={q === i} onClick={() => ask(i)}>{it.q}</button>
        ))}
      </div>
      <div className="say" aria-live="polite">
        {a ? (
          <>
            <p lang={a.lang} dir={a.lang === 'ar' ? 'rtl' : 'ltr'}>{a.a}</p>
            {a.s ? <p className="source">{CITY.source[lang]}{lang === 'fr' ? '\u00a0:' : ':'} <bdi lang={a.lang}>{a.s}</bdi></p> : <p className="source bad">{CITY.none[lang]}</p>}
          </>
        ) : <p>{CITY.wait[lang]}</p>}
      </div>
    </>
  )
}

function Academy({ lang }: P) {
  const role = useStore((s) => s.academy.role)
  const open = ACCESS[role]
  return (
    <>
      <div className="roles" role="group" aria-label={ACADEMY.pick[lang]}>
        <span>{ACADEMY.pick[lang]}</span>
        {(['student', 'teacher', 'admin'] as const).map((r) => (
          <button key={r} aria-pressed={role === r} onClick={() => setRole(r)}>{ACADEMY.roles[r][lang]}</button>
        ))}
      </div>
      <ul className="doors" aria-live="polite">
        {DOORS.map((d) => (
          <li key={d} className={open.includes(d) ? 'on' : ''}>{ACADEMY.doors[d][lang]} <small>{open.includes(d) ? ACADEMY.open[lang] : ACADEMY.closed[lang]}</small></li>
        ))}
      </ul>
      {role === 'none' && <p className="say">{ACADEMY.wait[lang]}</p>}
    </>
  )
}

function Desert({ lang }: P) {
  const step = useStore((s) => s.desert.step)
  const next = DESERT.steps[step]
  const last = DESERT.steps[step - 1]
  return (
    <>
      <div className="talk" aria-live="polite">
        {last && <><p className="you">{last.you[lang]}</p><p className="orb">{last.orb[lang]}</p></>}
        {step === DESERT_LAST && <p className="source">{DESERT.end[lang]}</p>}
      </div>
      <div className="row">
        {next
          ? <button className="key" onClick={() => desertGo(step + 1)}><span>{step === 0 ? DESERT.talk[lang] : next.you[lang]}</span></button>
          : <button className="key" onClick={() => desertGo(0)}><span>{DESERT.restart[lang]}</span></button>}
        <span className="steps" aria-label={`${step} / ${DESERT_LAST}`} role="img">{DESERT.steps.map((_, i) => <i key={i} className={i < step ? 'on' : ''} />)}</span>
      </div>
    </>
  )
}

export function Archive({ lang }: P) {
  const sel = useStore((s) => s.archive.sel)
  const a = ARCHIVE.find((x) => x.id === sel)!
  return (
    <>
      <div className="asks two" role="group" aria-label={UI.archive[lang]}>
        {ARCHIVE.map((x) => <button key={x.id} aria-pressed={x.id === sel} onClick={() => pickArchive(x.id)}>{x.name}</button>)}
      </div>
      <div className="say" aria-live="polite">
        <p>{a.line[lang]}</p>
        <p className="tech">{a.tech.join(', ')}</p>
        <p className="links"><a href={a.href} target="_blank" rel="noreferrer">{UI.code[lang]}{lang === 'fr' ? '\u00a0:' : ':'} {a.name}</a></p>
      </div>
    </>
  )
}

export const PANEL: Record<PlaceId, (p: P) => ReactNode> = { vault: Vault, maze: Maze, city: City, academy: Academy, desert: Desert }
