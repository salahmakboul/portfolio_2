import { useEffect, useState } from 'react'
import { ARCHIVE, LANGUAGES, PERSON, PROJECTS, SITE_SKILLS, SKILLS, STUDIES, type Lang } from '@/lib/data'
import { pathTo, rootOf } from '@/lib/bus'
import { UI } from '@/lib/ui'
import { Bar, Cv, Glyph, Links } from './bits'

/** The whole portfolio as one calm page. No 3D is ever imported here. */
export function Fast({ lang }: { lang: Lang }) {
  const [auto, setAuto] = useState(false)
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the prerendered page cannot know the query string
  useEffect(() => setAuto(location.search.includes('auto')), [])
  return (
    <div className="fast">
      <a className="skip" href="#main">{UI.skip[lang]}</a>
      <Bar page="fast" lang={lang} />
      {auto && (
        <p className="notice">
          {UI.autoFast[lang]}{' '}
          <a href={`${rootOf('fast', lang)}${pathTo('world', lang)}?world=1`}>{UI.enter[lang]}</a>
        </p>
      )}
      <main id="main">
        <section className="who">
          <h1>{PERSON.name}</h1>
          <p className="title">{PERSON.title[lang]}</p>
          <p className="pitch">{PERSON.pitch[lang]}</p>
          <p className="status"><i aria-hidden="true" />{PERSON.status[lang]}. {PERSON.place[lang]}.</p>
          <p className="row">
            <Cv page="fast" lang={lang} />
            <a className="key" href={`mailto:${PERSON.email}`}><span>{UI.write[lang]}</span></a>
            <a href={PERSON.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
            <a href={PERSON.github} target="_blank" rel="noreferrer">GitHub</a>
          </p>
        </section>

        <section aria-labelledby="h-projects">
          <h2 id="h-projects">{UI.projects[lang]}</h2>
          {PROJECTS.map((p) => (
            <article key={p.id} id={p.id} className="entry">
              <Glyph id={p.id} />
              <header>
                <h3>{p.name}</h3>
                <p className="meta">{p.kind[lang]}<br />{p.date[lang]}</p>
              </header>
              <div>
                <p className="line">{p.line[lang]}</p>
                <ul>{p.facts.map((f) => <li key={f.en}>{f[lang]}</li>)}</ul>
                {p.tech.length > 0 && <p className="tech">{p.tech.join(', ')}</p>}
                <Links links={p.links} lang={lang} />
                {p.note && <p className="meta">{p.note[lang]}</p>}
              </div>
            </article>
          ))}
        </section>

        <section aria-labelledby="h-others">
          <h2 id="h-others">{UI.others[lang]}</h2>
          <ul className="others">
            {ARCHIVE.map((a) => (
              <li key={a.id}>
                <h3><a href={a.href} target="_blank" rel="noreferrer">{a.name}</a></h3>
                <p>{a.line[lang]}</p>
                <p className="tech">{a.tech.join(', ')}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="h-skills">
          <h2 id="h-skills">{UI.skills[lang]}</h2>
          <Skills lang={lang} />
        </section>

        <section className="split">
          <div>
            <h2>{UI.studies[lang]}</h2>
            {STUDIES.map((s) => (
              <p key={s.title.en}><strong>{s.title[lang]}</strong><br />{s.place}<br /><span className="meta">{s.date[lang]}</span></p>
            ))}
          </div>
          <div>
            <h2>{UI.languages[lang]}</h2>
            {LANGUAGES.map((x) => <p key={x.name.en}><strong>{x.name[lang]}</strong>, {x.level[lang]}</p>)}
          </div>
        </section>

        <section id="contact" className="contact">
          <h2>{UI.contact[lang]}</h2>
          <p><a className="mail" href={`mailto:${PERSON.email}`}>{PERSON.email}</a></p>
          <p className="row">
            <a href={PERSON.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
            <a href={PERSON.github} target="_blank" rel="noreferrer">GitHub</a>
            <Cv page="fast" lang={lang} className="" />
          </p>
        </section>
      </main>
    </div>
  )
}

export const Skills = ({ lang }: { lang: Lang }) => (
  <dl className="skills">
    {SKILLS.map((s) => <div key={s.name}><dt>{s.name}</dt><dd>{s.usedIn.join(', ')}</dd></div>)}
    <div><dt>{SITE_SKILLS.join(', ')}</dt><dd>{UI.thisSite[lang]}</dd></div>
  </dl>
)
