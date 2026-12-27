import { useState } from 'react'
import { ARCHIVE, PROJECTS, SITE_SKILLS, SKILLS, type Lang } from '@/lib/data'
import { UI } from '@/lib/ui'
import { Glyph } from './bits'
import { LOGOS } from './logos'

type Tool = { name: string; usedIn: string[]; here: boolean }
/** Derived from the projects, like the plain list: no levels, no percentages, only the work that proves it. */
const TOOLS: Tool[] = [
  ...SKILLS.map((s) => ({ ...s, here: SITE_SKILLS.includes(s.name) })),
  ...SITE_SKILLS.filter((n) => !SKILLS.some((s) => s.name === n)).map((name) => ({ name, usedIn: [], here: true })),
]
const placeOf = (name: string) => PROJECTS.find((p) => p.name === name)?.id ?? (ARCHIVE.some((a) => a.name === name) ? 'archive' : 'gate')
const together = (a: Tool, b: Tool) => a.usedIn.some((x) => b.usedIn.includes(x)) || (a.here && b.here)

const Logo = ({ name }: { name: string }) => (
  <svg className="logo" viewBox="0 0 24 24" aria-hidden="true"><path d={LOGOS[name].d} /></svg>
)
const paint = (name: string) => ({ '--n': LOGOS[name].night, '--d': LOGOS[name].day }) as React.CSSProperties

/** The last stop before the throne: every tool as a seal in the machine. */
export function Workshop({ lang }: { lang: Lang }) {
  const [at, setAt] = useState(0)
  const tool = TOOLS[at]
  return (
    <section id="skills" className="place" aria-labelledby="h-skills">
      <div className="bench">
        <div className="bench-text">
          <p className="where"><Glyph id="vault" />{UI.workshop[lang]}</p>
          <h2 id="h-skills" tabIndex={-1}>{UI.tools[lang]}</h2>
          <p className="line">{UI.toolsLine[lang]}</p>
          <div className="proof" aria-live="polite" style={paint(tool.name)}>
            <div className="big" key={tool.name}><svg className="cog" viewBox="0 0 100 100" aria-hidden="true"><circle className="cogs" cx="50" cy="50" r="45" /><circle cx="50" cy="50" r="38" /></svg><Logo name={tool.name} /></div>
            <div>
              <h3>{tool.name}</h3>
              <p className="meta">{UI.usedIn[lang]}</p>
              <ul>
                {tool.usedIn.map((x) => <li key={x}><a href={`#${placeOf(x)}`}>{x}</a></li>)}
                {tool.here && <li>{UI.thisSite[lang]}</li>}
              </ul>
            </div>
          </div>
        </div>
        <ul className="seals">
          {TOOLS.map((t, i) => (
            <li key={t.name} style={{ ...paint(t.name), '--i': i } as React.CSSProperties}>
              <button aria-pressed={i === at} className={i !== at && together(t, tool) ? 'kin' : ''} onClick={() => setAt(i)} onPointerEnter={(e) => { if (e.pointerType === 'mouse') setAt(i) }}>
                <svg className="cog" viewBox="0 0 100 100" aria-hidden="true"><circle className="cogs" cx="50" cy="50" r="45" /><circle cx="50" cy="50" r="38" /></svg>
                <Logo name={t.name} />
                <span>{t.name}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
