import type { L, PlaceId } from './data'

/** Interface words. Facts live in data.ts. */
export const UI = {
  fast: { en: 'Fast view for recruiters', fr: 'Vue rapide pour recruteurs' },
  fastShort: { en: 'Fast view', fr: 'Vue rapide' },
  enter: { en: 'Enter the 3D world', fr: 'Entrer dans le monde 3D' },
  autoFast: {
    en: 'We opened the fast view because of your device or motion settings.',
    fr: 'La vue rapide est ouverte à cause de votre appareil ou de vos réglages de mouvement.',
  },
  worldFailed: {
    en: 'The 3D could not start here. All the text and buttons still work, or use the fast view.',
    fr: "La 3D n'a pas pu démarrer ici. Les textes et les boutons marchent, ou prenez la vue rapide.",
  },
  toDay: { en: 'Switch to day', fr: 'Passer au jour' },
  toNight: { en: 'Switch to night', fr: 'Passer à la nuit' },
  soundOn: { en: 'Turn sound on', fr: 'Activer le son' },
  soundOff: { en: 'Turn sound off', fr: 'Couper le son' },
  other: { en: 'Français', fr: 'English' },
  skip: { en: 'Skip to content', fr: 'Aller au contenu' },
  map: { en: 'Map of the world', fr: 'Plan du monde' },
  gate: { en: 'The gate', fr: 'La porte' },
  archive: { en: 'The archive', fr: 'Les archives' },
  beacon: { en: 'The throne room', fr: 'La salle du trône' },
  audience: { en: 'Speak to the Regent', fr: 'Parler au Régent' },
  regent: { en: 'The Regent', fr: 'Le Régent' },
  begin: { en: 'Open the gate', fr: 'Ouvrir la porte' },
  hint: { en: 'Scroll to travel', fr: 'Faites défiler pour voyager' },
  cv: { en: 'Download CV', fr: 'Télécharger le CV' },
  contact: { en: 'Contact', fr: 'Contact' },
  write: { en: 'Write to me', fr: "M'écrire" },
  projects: { en: 'Projects', fr: 'Projets' },
  others: { en: 'Other projects', fr: 'Autres projets' },
  workshop: { en: 'The workshop', fr: "L'atelier" },
  tools: { en: 'What I work with', fr: 'Mes outils' },
  toolsLine: { en: 'Pick a seal to see where I used it. The ones that light up with it worked beside it.', fr: "Choisissez un sceau pour voir où je l'ai utilisé. Ceux qui s'allument avec lui ont travaillé à ses côtés." },
  usedIn: { en: 'Used in', fr: 'Utilisé dans' },
  skills: { en: 'Skills, and where I used them', fr: 'Compétences, et où je les ai utilisées' },
  thisSite: { en: 'this website', fr: 'ce site' },
  studies: { en: 'Studies', fr: 'Formation' },
  languages: { en: 'Languages', fr: 'Langues' },
  illus: { en: 'Interactive illustration, sample data', fr: 'Illustration interactive, données fictives' },
  facts: { en: 'The facts', fr: 'Les faits' },
  code: { en: 'Code', fr: 'Code' },
  archiveLine: { en: 'Six smaller projects. Pick one.', fr: 'Six projets plus petits. Choisissez-en un.' },
  beaconLine: {
    en: 'You have seen the whole machine. Now let us talk.',
    fr: "Vous avez vu toute la machine. Parlons-en maintenant.",
  },
  seals: { en: 'seals found', fr: 'sceaux trouvés' },
  sealGot: { en: 'Seal found', fr: 'Sceau trouvé' },
  secretGot: {
    en: 'You found the hidden seal. Five pokes was enough.',
    fr: 'Vous avez trouvé le sceau caché. Cinq petits coups ont suffi.',
  },
  chatOpen: { en: 'Speak to the Regent', fr: 'Parler au Régent' },
  chatClose: { en: 'Close', fr: 'Fermer' },
  chatNote: { en: 'Scripted guide, not a live AI', fr: 'Guide scripté, pas une IA en direct' },
  chatInput: { en: 'Ask about projects, skills, contact', fr: 'Projets, compétences, contact…' },
  chatSend: { en: 'Send', fr: 'Envoyer' },
} satisfies Record<string, L>

export const VAULT = {
  send: { en: 'Send one coin', fr: 'Envoyer une pièce' },
  crash: { en: 'Crash', fr: 'Crash' },
  again: { en: 'Try again', fr: 'Recommencer' },
  guard: { en: 'Call4Agents protection', fr: 'Protection Call4Agents' },
  approved: { en: 'Approved', fr: 'Approuvé' },
  paid: { en: 'Paid', fr: 'Payé' },
  msg: {
    idle: { en: 'You approve one payment. Send it.', fr: 'Vous approuvez un paiement. Envoyez-le.' },
    sent: { en: 'Paid once. Now crash the agent.', fr: "Payé une fois. Faites planter l'agent." },
    crashed: { en: 'The agent restarts. It forgot it already paid…', fr: "L'agent redémarre. Il a oublié qu'il avait payé…" },
    bad: { en: 'It paid twice. Turn the protection on and try again.', fr: 'Il a payé deux fois. Activez la protection et recommencez.' },
    good: { en: 'It tried again, and was stopped. One approval, one payment.', fr: 'Il a réessayé, et il a été bloqué. Un accord, un paiement.' },
  },
} as const

export const MAZE = {
  slider: { en: 'How strict are the guards?', fr: 'Sévérité des gardes' },
  soft: { en: 'Relaxed', fr: 'Souples' },
  hard: { en: 'Strict', fr: 'Stricts' },
  thieves: { en: 'Thieves stopped', fr: 'Voleurs arrêtés' },
  honest: { en: 'Honest visitors stopped', fr: 'Visiteurs honnêtes arrêtés' },
  low: { en: 'Kind guards let the thieves walk through.', fr: 'Des gardes gentils laissent passer les voleurs.' },
  mid: { en: 'Some thieves still pass, and a few honest people are blocked.', fr: 'Des voleurs passent encore, et quelques personnes honnêtes sont bloquées.' },
  high: { en: 'Almost no thief passes, but look how many honest people are stuck.', fr: 'Presque aucun voleur ne passe, mais beaucoup de gens honnêtes sont bloqués.' },
} as const

/** Sample questions about an invented town. The answers and documents are made up for the illustration. */
export const CITY = {
  pick: { en: 'Ask the city', fr: 'Interrogez la ville' },
  source: { en: 'Source', fr: 'Source' },
  wait: { en: 'Pick a question. The buildings that hold the answer light up.', fr: "Choisissez une question. Les bâtiments qui ont la réponse s'allument." },
  none: { en: 'No source found', fr: 'Aucune source trouvée' },
  items: [
    { lang: 'en', q: 'How high can I build near the market?', a: 'Up to 3 floors in the market district.', s: 'Sample town plan, article 12' },
    { lang: 'fr', q: 'Puis-je ouvrir un café près du jardin ?', a: 'Oui, au rez-de-chaussée seulement.', s: "Plan de ville fictif, article 7" },
    { lang: 'ar', q: 'ما هو عرض الشارع الرئيسي؟', a: 'عرض الشارع الرئيسي 20 مترا.', s: 'تصميم مدينة خيالي، المادة 3' },
    { lang: 'en', q: 'Will there be a metro here in 2040?', a: 'I found no proof of this in the documents, so I will not guess.', s: '' },
  ],
  itemsFr: { q: 'Y aura-t-il un métro ici en 2040\u00a0?', a: "Je n'ai trouvé aucune preuve dans les documents, donc je ne devine pas." },
} as const

export const ACADEMY = {
  pick: { en: 'Enter as', fr: 'Entrer comme' },
  roles: {
    student: { en: 'Student', fr: 'Étudiant' },
    teacher: { en: 'Teacher', fr: 'Enseignant' },
    admin: { en: 'Admin', fr: 'Admin' },
  },
  doors: {
    courses: { en: 'Courses', fr: 'Cours' },
    results: { en: 'My results', fr: 'Mes résultats' },
    marking: { en: 'Marking', fr: 'Notation' },
    accounts: { en: 'Accounts', fr: 'Comptes' },
  },
  open: { en: 'open', fr: 'ouverte' },
  closed: { en: 'locked', fr: 'fermée' },
  wait: { en: 'Every door is locked until you log in.', fr: 'Toutes les portes sont fermées avant la connexion.' },
} as const
export type Door = keyof typeof ACADEMY.doors
export const DOORS: Door[] = ['courses', 'results', 'marking', 'accounts']
export const ACCESS: Record<'none' | 'student' | 'teacher' | 'admin', Door[]> = {
  none: [], student: ['courses', 'results'], teacher: ['courses', 'marking'], admin: ['courses', 'marking', 'accounts'],
}

export const DESERT = {
  talk: { en: 'Say hello', fr: 'Dire bonjour' },
  restart: { en: 'Start again', fr: 'Recommencer' },
  end: { en: 'The assistant stops here. The traveller pays, not the machine.', fr: "L'assistant s'arrête ici. C'est le voyageur qui paie, pas la machine." },
  /** you: what the visitor's button says. orb: what the assistant answers. */
  steps: [
    { you: { en: 'Salam! Hello!', fr: 'Salam\u00a0! Bonjour\u00a0!' }, orb: { en: 'Marhba! Where would you like to go?', fr: 'Marhba\u00a0! Où voulez-vous aller\u00a0?' } },
    { you: { en: 'To the dunes', fr: 'Vers les dunes' }, orb: { en: 'Good choice. How many travellers?', fr: 'Bon choix. Combien de voyageurs\u00a0?' } },
    { you: { en: 'Two of us', fr: 'Nous sommes deux' }, orb: { en: 'Two travellers, two nights in camp. Shall I book it?', fr: 'Deux voyageurs, deux nuits au camp. Je réserve\u00a0?' } },
    { you: { en: 'Yes, book it', fr: 'Oui, réservez' }, orb: { en: 'It is ready. Here is the payment step.', fr: "C'est prêt. Voici l'étape du paiement." } },
  ],
} as const

export const ALT: Record<PlaceId | 'gate' | 'archive' | 'beacon', L> = {
  gate: { en: 'A dark fortress with two tall iron doors. A masked ruler in a green cloak stands before them and holds a small wheel of light.', fr: 'Une forteresse sombre avec deux hautes portes de fer. Un souverain masqué, en cape verte, se tient devant et porte une petite roue de lumière.' },
  vault: { en: 'A round vault door. A small machine throws coins into it.', fr: 'Une porte de coffre ronde. Une petite machine y lance des pièces.' },
  maze: { en: 'Three rooms in a row. Visitors walk through while iron guards check them.', fr: 'Trois salles à la suite. Des visiteurs avancent et des gardes de fer les contrôlent.' },
  city: { en: 'A small city with four districts that can light up.', fr: "Une petite ville avec quatre quartiers qui peuvent s'allumer." },
  academy: { en: 'Four towers around a central gatehouse. Bridges reach the towers you may enter.', fr: 'Quatre tours autour d’un poste central. Des ponts rejoignent les tours autorisées.' },
  desert: { en: 'A horseshoe arch in the sand, with a floating orb and a traveller on a path.', fr: 'Une arche dans le sable, avec une sphère flottante et un voyageur sur un chemin.' },
  archive: { en: 'Six stands, each holding one small object for one project.', fr: 'Six socles, chacun avec un petit objet pour un projet.' },
  beacon: { en: 'The Regent, a masked and crowned ruler, sits on an iron throne at the top of broad steps, between two fires, before tall stained glass windows.', fr: "Le Régent, souverain masqué et couronné, est assis sur un trône de fer en haut de larges marches, entre deux feux, devant de grands vitraux." },
}
