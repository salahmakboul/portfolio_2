import { get, listen, rootOf, subscribe, type Ev } from '@/lib/bus'

/** All sound is synthesised, except an optional throne room clip
 * kept on this computer (public/local/throne.mp3, never in git). Nothing is created until the visitor turns it on. */
export function sound() {
  let ctx: AudioContext | null = null, out: GainNode | null = null, hum: GainNode | null = null
  const note = (f: number, at: number, len: number, vol: number, type: OscillatorType = 'sine', to = f) => {
    if (!ctx || !out) return
    const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain()
    o.type = type
    o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len)
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + len)
    o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.05)
  }
  const play: Partial<Record<Ev, () => void>> = {
    coin: () => { note(1240, 0, 0.5, 0.12, 'triangle'); note(1860, 0.07, 0.7, 0.09, 'triangle') },
    crash: () => { note(160, 0, 0.9, 0.3, 'sawtooth', 32); note(90, 0.1, 0.8, 0.25, 'square', 25) },
    block: () => { note(300, 0.55, 0.9, 0.22, 'triangle', 290); note(452, 0.55, 1.2, 0.14) },
    door: () => { note(70, 0, 0.8, 0.3, 'triangle', 48); note(140, 0.45, 0.25, 0.15, 'square', 60) },
    speak: () => [520, 640, 580, 760].forEach((f, i) => note(f, i * 0.09, 0.14, 0.09, 'sine', f * 1.1)),
    none: () => { note(420, 0, 0.3, 0.12); note(315, 0.2, 0.5, 0.12) },
    seal: () => [392, 523, 659, 784].forEach((f, i) => note(f, 0.1 + i * 0.1, 1.1, 0.1, 'triangle')),
    poke: () => note(700, 0, 0.18, 0.1, 'sine', 1300),
    click: () => note(240, 0, 0.09, 0.14, 'triangle', 160),
    secret: () => note(60, 0, 4, 0.35, 'sawtooth', 240),
  }
  let anthem: Promise<AudioBuffer> | null = null, playing: { s: AudioBufferSourceNode; g: GainNode } | null = null, visit = 0
  const loadAnthem = (c: AudioContext) => anthem ??= fetch(`${rootOf('world', document.documentElement.lang === 'fr' ? 'fr' : 'en')}local/throne.mp3`).then((r) => r.arrayBuffer()).then((b) => c.decodeAudioData(b))
  const stopAnthem = () => {
    visit++
    if (!ctx || !playing) return
    playing.g.gain.setTargetAtTime(0, ctx.currentTime, 0.25)
    playing.s.stop(ctx.currentTime + 1.5)
    playing = null
  }
  play.throne = () => {
    const c = ctx, o = out
    if (!__ANTHEM__ || !c || !o) return
    stopAnthem()
    const mine = visit
    loadAnthem(c).then((b) => {
      // Gone again before the clip was ready.
      if (mine !== visit) return
      const s = c.createBufferSource(), g = c.createGain()
      s.buffer = b; g.gain.value = 1.2
      s.connect(g).connect(o); s.start()
      playing = { s, g }
    }).catch(() => { anthem = null })
  }
  let was = false
  const begin = () => {
    ctx = new AudioContext()
    out = ctx.createGain()
    out.gain.value = 0
    out.connect(ctx.destination)
    // the machine room: two detuned low tones through a slowly moving filter
    const low = ctx.createBiquadFilter(), lfo = ctx.createOscillator(), depth = ctx.createGain(), bed = ctx.createGain()
    low.type = 'lowpass'; low.frequency.value = 190; lfo.frequency.value = 0.07; depth.gain.value = 90; bed.gain.value = 0
    hum = bed
    lfo.connect(depth).connect(low.frequency); lfo.start()
    for (const f of [55, 55.4, 82.6]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(low); o.start() }
    low.connect(bed).connect(out)
    // Ready before the doors open, so the music lands with them.
    if (__ANTHEM__) loadAnthem(ctx).catch(() => { anthem = null })
  }
  const sync = () => {
    const on = get().sound && !document.hidden
    const fresh = on && !ctx, turned = get().sound !== was
    was = get().sound
    if (fresh) begin()
    if (!ctx || !out) return
    if (on) void ctx.resume()
    // Turned on inside the throne room: the music plays now. Turned off: it does not wait in the dark.
    if (turned && was && get().station === 'beacon' && get().covered) play.throne?.()
    if (turned && !was) stopAnthem()
    // The gate is silent, and the hum makes room for the music in the throne room.
    const at = get().station
    hum?.gain.setTargetAtTime(at === 'gate' ? 0 : __ANTHEM__ && at === 'beacon' ? 0.03 : 0.1, ctx.currentTime, 0.6)
    out.gain.setTargetAtTime(on ? 0.55 : 0, ctx.currentTime, 0.25)
  }
  const a = subscribe(sync), b = listen((e) => { if (e === 'leave') stopAnthem(); else if (get().sound) play[e]?.() })
  document.addEventListener('visibilitychange', sync)
  return () => { a(); b(); document.removeEventListener('visibilitychange', sync); void ctx?.close() }
}
