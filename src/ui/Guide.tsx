import { useEffect, useRef, useState } from 'react'
import type { Lang } from '@/lib/data'
import { answer, greeting, suggestions, type Reply } from '@/lib/salahai'
import { poke, set, useStore } from '@/lib/bus'
import { UI } from '@/lib/ui'

type Line = { who: 'you' | 'bezel' } & Reply

export function Guide({ lang }: { lang: Lang }) {
  const open = useStore((s) => s.chat)
  const [log, setLog] = useState<Line[]>([{ who: 'bezel', ...greeting(lang) }])
  const [text, setText] = useState('')
  const end = useRef<HTMLDivElement>(null)
  const field = useRef<HTMLInputElement>(null)
  const opener = useRef<HTMLButtonElement>(null)

  const send = (q: string) => {
    if (!q.trim()) return
    setLog((l) => [...l, { who: 'you', text: q, links: [] }, { who: 'bezel', ...answer(q, lang) }])
    setText('')
  }
  const close = () => { set({ chat: false }); opener.current?.focus() }
  useEffect(() => { end.current?.scrollTo({ top: 1e6 }) }, [log, open])
  useEffect(() => { if (open && matchMedia('(pointer: fine)').matches) field.current?.focus() }, [open])

  return (
    <div className="guide">
      <button ref={opener} className="eye" aria-expanded={open} aria-label={open ? UI.chatClose[lang] : UI.chatOpen[lang]} title={UI.chatOpen[lang]}
        onClick={() => { set({ chat: !open }); poke() }}>
        <svg viewBox="0 0 64 64" aria-hidden="true"><circle className="teeth" cx="32" cy="32" r="26" /><circle className="glass" cx="32" cy="32" r="17" /><circle className="pupil" cx="32" cy="32" r="7" /></svg>
      </button>
      {open && (
        <section className="chat" aria-label="Bezel" onKeyDown={(e) => { if (e.key === 'Escape') close() }}>
          <header><b>Bezel</b><span>{UI.chatNote[lang]}</span><button onClick={close}>{UI.chatClose[lang]}</button></header>
          <div className="log" ref={end} aria-live="polite" tabIndex={0} role="log">
            {log.map((m, i) => (
              <div key={i} className={m.who}>
                <p>{m.text}</p>
                {m.links.length > 0 && <p className="links">{m.links.map((k) => <a key={k.href} href={k.href} {...(k.href.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : {})}>{k.label}</a>)}</p>}
              </div>
            ))}
          </div>
          <p className="sugg">{suggestions(lang).map((s) => <button key={s} onClick={() => send(s)}>{s}</button>)}</p>
          <form onSubmit={(e) => { e.preventDefault(); send(text) }}>
            <input ref={field} value={text} onChange={(e) => setText(e.target.value)} placeholder={UI.chatInput[lang]} aria-label={UI.chatInput[lang]} />
            <button>{UI.chatSend[lang]}</button>
          </form>
        </section>
      )}
    </div>
  )
}
