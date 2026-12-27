import { ARCHIVE, LANGUAGES, PERSON, PROJECTS, SKILLS, STUDIES, type Lang } from './data'

/** The Regent's answers: plain keyword matching over data.ts. No model, no network. It says so when asked. */
export type Reply = { text: string; links: { label: string; href: string }[] }

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
const has = (q: string, words: string[]) => words.some((w) => new RegExp(`(^|[^a-z0-9])${w}`).test(q))
const KEYS: Record<string, string[]> = {
  vault: ['call4', 'payment', 'paiement', 'crash', 'coin', 'vault', 'coffre'],
  maze: ['mock', 'heist', 'fraud', 'thief', 'thieves', 'voleur', 'maze', 'labyrinthe', 'bank', 'banque'],
  city: ['madina', 'city', 'ville', 'urban', 'hackathon'],
  academy: ['estl', 'academ', 'spring', 'platform', 'plateforme'],
  desert: ['sahar', 'travel', 'voyage', 'intern', 'desert', 'n8n'],
}

export const greeting = (l: Lang): Reply => ({
  text: l === 'fr'
    ? "Bienvenue. Je suis le Régent, gardien de ce lieu. Je suis scripté, pas une IA en direct : je réponds avec les textes de ce site."
    : 'Welcome. I am the Regent, keeper of this place. I am scripted, not a live AI: I answer from the text of this site.',
  links: [],
})
export const suggestions = (l: Lang) =>
  l === 'fr' ? ['Qui est Salah ?', 'Ses projets', 'Compétences', 'Disponibilité'] : ['Who is Salah?', 'Projects', 'Skills', 'Availability']

export function answer(input: string, l: Lang): Reply {
  const q = norm(input)
  const mail = { label: PERSON.email, href: `mailto:${PERSON.email}` }
  // Availability before projects: "stage" / "internship" usually means "can we hire you?"
  if (has(q, ['availab', 'dispo', 'hire', 'recrut', 'internship', 'stage', 'remote', 'teletravail', 'when can']))
    return { text: `${PERSON.status[l]}. ${PERSON.place[l]}.`, links: [mail, { label: l === 'fr' ? 'Stage précédent : Sahariano Travel' : 'Past internship: Sahariano Travel', href: '#desert' }] }
  for (const p of PROJECTS)
    if (has(q, [norm(p.name), ...KEYS[p.id]]))
      return {
        text: [`${p.name}: ${p.line[l]}`, ...p.facts.map((f) => f[l]), p.note?.[l]].filter(Boolean).join(' '),
        links: [{ label: p.place[l], href: `#${p.id}` }, ...p.links.map((k) => ({ label: k.label[l], href: k.href }))],
      }
  for (const a of ARCHIVE)
    if (has(q, [norm(a.name), norm(a.name).split(' ')[0]]))
      return { text: `${a.name}: ${a.line[l]}`, links: [{ label: 'GitHub', href: a.href }] }
  const skill = SKILLS.find((s) => has(q, [norm(s.name).replace(/[+]/g, '\\+')]))
  if (skill) return { text: `${skill.name}: ${skill.usedIn.join(', ')}.`, links: [] }
  if (has(q, ['contact', 'mail', 'linkedin', 'reach', 'joindre', 'ecrire', 'github']))
    return { text: PERSON.email, links: [mail, { label: 'LinkedIn', href: PERSON.linkedin }, { label: 'GitHub', href: PERSON.github }] }
  if (has(q, ['skill', 'compet', 'stack', 'tech', 'know']))
    return { text: SKILLS.slice(0, 9).map((s) => `${s.name} (${s.usedIn[0]})`).join(', ') + '.', links: [] }
  if (has(q, ['stud', 'school', 'educ', 'etud', 'form', 'ecole', 'univers', 'dut', 'bachelor', 'diplom']))
    return { text: STUDIES.map((s) => `${s.title[l]}, ${s.date[l]}`).join('. ') + '.', links: [] }
  if (has(q, ['langu', 'speak', 'parle', 'french', 'english', 'arab', 'francais', 'anglais']))
    return { text: LANGUAGES.map((x) => `${x.name[l]}: ${x.level[l]}`).join('. ') + '.', links: [] }
  if (has(q, ['project', 'projet', 'work', 'travail', 'built', 'build']))
    return {
      text: PROJECTS.map((p) => p.name).join(', ') + '.',
      links: PROJECTS.map((p) => ({ label: p.name, href: `#${p.id}` })),
    }
  if (has(q, ['who', 'qui', 'salah', 'about', 'propos']))
    return { text: `${PERSON.name}, ${PERSON.title[l]}. ${PERSON.pitch[l]} ${PERSON.status[l]}.`, links: [mail] }
  if (has(q, ['you', 'tu ', 'bezel', 'real', 'robot', 'bot', 'ia', 'ai', 'hello', 'hi', 'bonjour', 'salut', 'salam'])) return greeting(l)
  return {
    text: l === 'fr' ? "Je n'ai pas cette réponse dans mes textes. Le mieux est d'écrire à Salah." : 'I do not have that in my notes. The best way is to write to Salah.',
    links: [mail],
  }
}
