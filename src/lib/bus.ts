import { useSyncExternalStore } from 'react'
import type { ArchiveId, Lang, PlaceId } from './data'

/** Shared state between the HTML panels (the truth) and the 3D world (a view of it). No three.js here. */
export type StationId = 'gate' | PlaceId | 'archive' | 'beacon'
export const STATIONS: StationId[] = ['gate', 'vault', 'maze', 'city', 'academy', 'desert', 'archive', 'beacon']

export type SealId = PlaceId | 'secret'
export type Theme = 'night' | 'day'

export type State = {
  theme: Theme
  sound: boolean
  station: StationId
  seals: SealId[]
  /** 0 to 1, how much of the first scene is built. -1 means the 3D could not start. */
  worldReady: boolean
  worldFailed: boolean
  /** The opening flight is over and the camera stands before the Regent. */
  arrived: boolean
  /** A film fills the screen, so the live world behind it can rest. */
  covered: boolean
  chat: boolean
  vault: { guard: boolean; paid: number; phase: 'idle' | 'sent' | 'crashed' | 'done'; run: number }
  maze: { strict: number }
  city: { q: number }
  academy: { role: 'none' | 'student' | 'teacher' | 'admin' }
  desert: { step: number }
  archive: { sel: ArchiveId }
}

const inBrowser = typeof window !== 'undefined'
const read = (k: string) => {
  try { return inBrowser ? localStorage.getItem(k) : null } catch { return null }
}
const write = (k: string, v: string) => {
  try { localStorage.setItem(k, v) } catch { /* private mode: the choice lasts for this page only */ }
}

const initial: State = {
  theme: 'night', sound: false, station: 'gate', seals: [], worldReady: false, worldFailed: false, arrived: false, covered: false, chat: false,
  vault: { guard: false, paid: 0, phase: 'idle', run: 0 },
  maze: { strict: 4 }, city: { q: -1 }, academy: { role: 'none' }, desert: { step: 0 }, archive: { sel: 'clubs' },
}

let state = initial
const subs = new Set<() => void>()
export const get = () => state
export const set = (patch: Partial<State>) => {
  state = { ...state, ...patch }
  subs.forEach((f) => f())
}
export const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }
/** Server snapshot is the initial state, so hydration always matches the prerendered HTML. */
export const useStore = <T,>(pick: (s: State) => T) =>
  useSyncExternalStore(subscribe, () => pick(state), () => pick(initial))

/** Called once after hydration. */
export function loadPrefs() {
  const theme = document.documentElement.dataset.theme === 'day' ? 'day' : 'night'
  let seals: SealId[] = []
  try {
    const known = [...STATIONS, 'secret'] as string[]
    const raw: unknown = JSON.parse(read('seals') ?? '[]')
    if (Array.isArray(raw)) seals = raw.filter((s): s is SealId => known.includes(s))
  } catch { /* bad data: start again */ }
  set({ theme, seals })
}

export function setTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', theme === 'day' ? '#eef0ea' : '#050b09')
  write('theme', theme)
  set({ theme })
}

export function earn(id: SealId) {
  if (state.seals.includes(id)) return
  const seals = [...state.seals, id]
  write('seals', JSON.stringify(seals))
  set({ seals })
  say('seal', id)
}

/** One-off events, for sounds and the guide's reactions. */
export type Ev = 'seal' | 'click' | 'coin' | 'crash' | 'block' | 'door' | 'speak' | 'poke' | 'none' | 'secret' | 'throne' | 'leave'
const ears = new Set<(e: Ev, d?: string) => void>()
export const listen = (f: (e: Ev, d?: string) => void) => { ears.add(f); return () => { ears.delete(f) } }
export const say = (e: Ev, d?: string) => ears.forEach((f) => f(e, d))

/* ---- actions, used by both the HTML buttons and clicks on the 3D objects ---- */

export const vaultSend = () => {
  if (state.vault.phase !== 'idle') return
  set({ vault: { ...state.vault, phase: 'sent', paid: 1, run: state.vault.run + 1 } })
  say('coin')
}
export const vaultCrash = () => {
  if (state.vault.phase !== 'sent') return
  const run = state.vault.run
  set({ vault: { ...state.vault, phase: 'crashed' } })
  say('crash')
  window.setTimeout(() => {
    if (state.vault.run !== run || state.vault.phase !== 'crashed') return
    const guard = state.vault.guard
    set({ vault: { ...state.vault, phase: 'done', paid: guard ? 1 : 2 } })
    say(guard ? 'block' : 'coin')
    if (guard) earn('vault')
  }, 1900)
}
export const vaultReset = (guard = state.vault.guard) =>
  set({ vault: { guard, paid: 0, phase: 'idle', run: state.vault.run + 1 } })

export const setStrict = (strict: number) => {
  if (strict === state.maze.strict) return
  set({ maze: { strict } })
  earn('maze')
}
export const NO_PROOF = 3
export const ask = (q: number) => {
  set({ city: { q } })
  say(q === NO_PROOF ? 'none' : 'speak')
  earn('city')
}
export const setRole = (role: State['academy']['role']) => {
  set({ academy: { role } })
  say('door')
  earn('academy')
}
export const DESERT_LAST = 4
export const desertGo = (step: number) => {
  set({ desert: { step } })
  say('speak')
  if (step === DESERT_LAST) earn('desert')
}
export const pickArchive = (sel: ArchiveId) => { set({ archive: { sel } }); say('click') }

let pokes = 0
export const poke = () => {
  pokes++
  say('poke')
  if (pokes === 5) { earn('secret'); say('secret') }
}

/* ---- MockHeist: a fixed, invented sample, so the numbers never change between visits ---- */
export type Visitor = { thief: boolean; score: number }
export const VISITORS: Visitor[] = Array.from({ length: 60 }, (_, i) => {
  const r = (Math.sin(i * 127.1 + 3.7) * 43758.5453) % 1
  const u = Math.abs(r)
  const thief = i % 3 === 0
  return { thief, score: thief ? 0.22 + u * 0.76 : u * u * 0.8 }
})
export const stopped = (v: Visitor, strict: number) => v.score > 1.02 - strict * 0.092
export function mazeStats(strict: number) {
  const t = VISITORS.filter((v) => v.thief), h = VISITORS.filter((v) => !v.thief)
  return {
    thieves: t.length, honest: h.length,
    thievesStopped: t.filter((v) => stopped(v, strict)).length,
    honestStopped: h.filter((v) => stopped(v, strict)).length,
  }
}

/* ---- where am I ---- */
export type Page = 'world' | 'fast'
export const routeOf = (path: string): { page: Page; lang: Lang } => ({
  page: /\/fast(\/|$)/.test(path) ? 'fast' : 'world',
  lang: /\/fr(\/|$)/.test(path) ? 'fr' : 'en',
})
/** Relative links, so the site works from any folder. Folder depth: / , /fr/ , /fast/ , /fast/fr/ */
export const rootOf = (page: Page, lang: Lang) =>
  page === 'fast' ? (lang === 'fr' ? '../../' : '../') : lang === 'fr' ? '../' : './'
export const pathTo = (page: Page, lang: Lang) => (page === 'fast' ? 'fast/' : '') + (lang === 'fr' ? 'fr/' : '')
