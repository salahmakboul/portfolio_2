/** The single source of content. Every fact on the site comes from this file. */

export type Lang = 'en' | 'fr'
export type L = Record<Lang, string>

export const PERSON = {
  name: 'Salah Eddine Makboul',
  title: { en: 'Full Stack & AI Developer', fr: 'Développeur Full Stack & IA' } as L,
  pitch: {
    en: 'I build the backend, the interface and the AI between them. Lately: AI agents that cannot pay twice.',
    fr: "Je construis le backend, l'interface et l'IA entre les deux. En ce moment\u00a0: des agents IA qui ne peuvent pas payer deux fois.",
  } as L,
  status: {
    en: 'Available now for an internship, up to 6 months',
    fr: "Disponible immédiatement pour un stage, jusqu'à 6 mois",
  } as L,
  place: { en: 'Morocco, open to remote work', fr: 'Maroc, ouvert au télétravail' } as L,
  email: 'salah.makboul06@gmail.com',
  linkedin: 'https://www.linkedin.com/in/salah-eddine-makboul-749927357',
  github: 'https://github.com/salahmakboul',
}

export const STUDIES: { title: L; place: string; date: L }[] = [
  {
    title: {
      en: 'Bachelor, Web, Mobile and AI Agents Development',
      fr: 'Bachelor, Développement Web, Mobile et Agents IA',
    },
    place: 'ESTL, Ibn Zohr University',
    date: { en: 'Oct 2026 to present', fr: "Oct. 2026 à aujourd'hui" },
  },
  {
    title: {
      en: 'DUT, Software Design and Development, with honours',
      fr: 'DUT, Conception et Développement de Logiciels, avec mention',
    },
    place: 'ESTL, Ibn Zohr University',
    date: { en: '2024 to 2026', fr: '2024 à 2026' },
  },
]

export const LANGUAGES: { name: L; level: L }[] = [
  { name: { en: 'Arabic', fr: 'Arabe' }, level: { en: 'native', fr: 'langue maternelle' } },
  { name: { en: 'English', fr: 'Anglais' }, level: { en: 'good working level', fr: 'bon niveau professionnel' } },
  { name: { en: 'French', fr: 'Français' }, level: { en: 'intermediate', fr: 'intermédiaire' } },
]

export type PlaceId = 'vault' | 'maze' | 'city' | 'academy' | 'desert'
export type Link = { label: L; href: string }
export type Project = {
  id: PlaceId
  name: string
  place: L
  date: L
  kind: L
  /** One sentence: what it is. */
  line: L
  facts: L[]
  tech: string[]
  links: Link[]
  note?: L
}

const VIDEO: L = { en: 'Watch the video', fr: 'Voir la vidéo' }
const CODE: L = { en: 'Read the code', fr: 'Lire le code' }
const PRIVATE: L = { en: 'The code is private.', fr: 'Le code est privé.' }

export const PROJECTS: Project[] = [
  {
    id: 'vault',
    name: 'Call4Agents',
    place: { en: 'The vault', fr: 'Le coffre' },
    date: { en: 'Jul 2026 to present', fr: "Juil. 2026 à aujourd'hui" },
    kind: { en: 'Open-source Python tool', fr: 'Outil Python open source' },
    line: {
      en: 'Stops an AI agent from repeating a payment after a crash.',
      fr: "Empêche un agent IA de répéter un paiement après un crash.",
    },
    facts: [
      {
        en: 'Crash test on 300 orders: 244 charged twice without it, 0 with it.',
        fr: 'Test de crash sur 300 commandes\u00a0: 244 payées deux fois sans lui, 0 avec lui.',
      },
      {
        en: '17 versions published. 9 contributions accepted by other open-source projects.',
        fr: "17 versions publiées. 9 contributions acceptées par d'autres projets open source.",
      },
    ],
    tech: ['Python'],
    links: [
      { label: VIDEO, href: 'https://youtu.be/f39l7rCy1yw' },
      { label: CODE, href: 'https://github.com/salahmakboul/call4agents' },
      {
        label: { en: 'Read the report', fr: 'Lire le rapport' },
        href: 'https://github.com/salahmakboul/call4agents/blob/main/docs/RESEARCH.md',
      },
    ],
  },
  {
    id: 'maze',
    name: 'MockHeist',
    place: { en: 'The maze', fr: 'Le labyrinthe' },
    date: { en: 'Dec 2026', fr: 'Déc. 2026' },
    kind: { en: 'Fraud simulation', fr: 'Simulation de fraude' },
    line: {
      en: 'Plays a thief in a pretend bank to show which frauds get past the rules.',
      fr: 'Joue un voleur dans une banque fictive pour montrer quelles fraudes passent les règles.',
    },
    facts: [{ en: 'All data is simulated.', fr: 'Toutes les données sont simulées.' }],
    tech: ['Python', 'Java', 'Spring Boot', 'Kafka', 'React'],
    links: [
      { label: { en: 'Open the demo', fr: 'Ouvrir la démo' }, href: 'https://salahmakboul.github.io/mockheist-preview/' },
    ],
    note: PRIVATE,
  },
  {
    id: 'city',
    name: 'Madina',
    place: { en: 'The living city', fr: 'La ville vivante' },
    date: { en: 'Oct 2026', fr: 'Oct. 2026' },
    kind: {
      en: 'Hackathon prototype, team of 2 (Smart City Hackathon, ASCIC 2026)',
      fr: 'Prototype de hackathon, équipe de 2 (Smart City Hackathon, ASCIC 2026)',
    },
    line: {
      en: 'An AI assistant for city planning that cites its sources, and says when it finds no proof.',
      fr: "Un assistant IA pour l'urbanisme qui cite ses sources, et le dit quand il ne trouve pas de preuve.",
    },
    facts: [
      { en: 'Answers in French, Arabic and English.', fr: 'Répond en français, en arabe et en anglais.' },
      {
        en: 'I worked on the AI and part of the backend.',
        fr: "J'ai travaillé sur l'IA et une partie du backend.",
      },
    ],
    tech: [],
    links: [{ label: VIDEO, href: 'https://youtu.be/djNafuH5W0c' }],
    note: PRIVATE,
  },
  {
    id: 'academy',
    name: 'ESTL Academic Platform',
    place: { en: 'The academy', fr: "L'académie" },
    date: { en: '2026', fr: '2026' },
    kind: { en: 'DUT final-year team project', fr: "Projet de fin d'études DUT, en équipe" },
    line: {
      en: 'One platform, and each role only opens its own doors.',
      fr: "Une seule plateforme, et chaque rôle n'ouvre que ses propres portes.",
    },
    facts: [
      {
        en: 'I built the Spring Boot backend: secure APIs, login, roles, database.',
        fr: "J'ai construit le backend Spring Boot\u00a0: API sécurisées, connexion, rôles, base de données.",
      },
    ],
    tech: ['Java', 'Spring Boot'],
    links: [],
  },
  {
    id: 'desert',
    name: 'Sahariano Travel',
    place: { en: 'The desert gate', fr: 'La porte du désert' },
    date: { en: 'Mar to Jun 2026', fr: 'Mars à juin 2026' },
    kind: { en: 'Internship', fr: 'Stage' },
    line: {
      en: 'An AI assistant that takes a traveller from "hello" to the payment step, by voice or text.',
      fr: "Un assistant IA qui guide le voyageur de «\u00a0bonjour\u00a0» jusqu'à l'étape du paiement, à la voix ou par écrit.",
    },
    facts: [
      {
        en: 'Speaks several languages, including Moroccan Arabic.',
        fr: "Parle plusieurs langues, dont l'arabe marocain.",
      },
      {
        en: 'Also: social media automation with n8n, and backend design and some APIs for a delivery platform.',
        fr: "Aussi\u00a0: automatisation des réseaux sociaux avec n8n, conception backend et quelques API pour une plateforme de livraison.",
      },
    ],
    tech: ['n8n'],
    links: [],
  },
]

export type ArchiveId = 'clubs' | 'fisho' | 'a2dp' | 'medcare' | 'inventory' | 'shopself'
export const ARCHIVE: { id: ArchiveId; name: string; year: string; line: L; tech: string[]; href: string }[] = [
  {
    id: 'clubs',
    name: 'EST Clubs & Events',
    year: '2026',
    line: {
      en: 'Flutter app for school clubs, team of 2. I built most of the mobile side.',
      fr: "Application Flutter pour les clubs de l'école, équipe de 2. J'ai construit la plus grande partie du mobile.",
    },
    tech: ['Flutter'],
    href: 'https://github.com/Oumrane-Echidmi/EST-Clubs-v-nements',
  },
  {
    id: 'fisho',
    name: 'FishoFisho',
    year: '2026',
    line: {
      en: 'Real-time chat with rooms, private messages, and an AI you can mention like a person.',
      fr: "Chat en temps réel avec salons, messages privés, et une IA que l'on mentionne comme une personne.",
    },
    tech: ['Python', 'Django', 'WebSockets'],
    href: 'https://github.com/salahmakboul/FishoFisho-',
  },
  {
    id: 'a2dp',
    name: 'Virtual A2DP Driver',
    year: '2026',
    line: {
      en: 'Sends PC sound to a Bluetooth headset without the Windows audio driver. In development.',
      fr: "Envoie le son du PC vers un casque Bluetooth sans le pilote audio de Windows. En développement.",
    },
    tech: ['C++17', 'WASAPI', 'Bluetooth', 'CMake'],
    href: 'https://github.com/salahmakboul/virtual-A2DP-driver',
  },
  {
    id: 'medcare',
    name: 'MedCare',
    year: '2026',
    line: {
      en: 'Find a doctor and book an appointment. Responsive React interface.',
      fr: 'Trouver un médecin et prendre rendez-vous. Interface React responsive.',
    },
    tech: ['React', 'Vite', 'JavaScript'],
    href: 'https://github.com/salahmakboul/medical-app',
  },
  {
    id: 'inventory',
    name: 'Inventory OS',
    year: '2026',
    line: {
      en: 'Stock management with login, categories and a clear dashboard.',
      fr: 'Gestion de stock avec connexion, catégories et un tableau de bord clair.',
    },
    tech: ['Python', 'Django', 'SQL', 'Bootstrap'],
    href: 'https://github.com/salahmakboul/inventory-management',
  },
  {
    id: 'shopself',
    name: 'shopSELF',
    year: '2025',
    line: {
      en: 'My first build: a small shop with a cart and a pretend checkout.',
      fr: 'Mon premier projet\u00a0: une petite boutique avec panier et paiement fictif.',
    },
    tech: ['HTML', 'CSS', 'JavaScript'],
    href: 'https://github.com/salahmakboul/shopSELF',
  },
]

/** No percentages: each skill points at the work that uses it. Derived, so it cannot drift. */
const SKILL_ORDER = [
  'Python', 'Java', 'Spring Boot', 'React', 'Kafka', 'Django', 'WebSockets', 'Flutter', 'n8n',
  'JavaScript', 'SQL', 'C++17', 'WASAPI', 'Bluetooth', 'HTML', 'CSS',
]
export const SKILLS = SKILL_ORDER.map((name) => ({
  name,
  usedIn: [...PROJECTS, ...ARCHIVE].filter((p) => p.tech.includes(name)).map((p) => p.name),
}))
export const SITE_SKILLS = ['TypeScript', 'React', 'three.js']

export const CV_FILES: Record<Lang, string | null> = {
  en: __CV__.en ? 'cv/CV_Salah_Eddine_Makboul_EN.pdf' : null,
  fr: __CV__.fr ? 'cv/CV_Salah_Eddine_Makboul_FR.pdf' : null,
}

export const SITE_URL = 'https://salah-makboul-portfolio.vercel.app'
