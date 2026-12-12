import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { cap, inputError, limit, mark, sample, sequence, sticker, support, type Care, type Line, type Role, type Story } from './story'
import { episode, teaser, unlocked } from './advent'
import { demo } from './demo'
import './style.css'

const base = import.meta.env.BASE_URL
const preview = import.meta.env.MODE === 'pages'
const path = location.pathname.slice(base.length).replace(/\/$/, '')
const episodeUrl = base + 'advent/1/'
const changeUrl = base + 'changelog/'
const messages = ['Sebastian is pretending not to gossip…', 'Ginger found the screenshot button…', 'Sage is drafting a framework…']
type Chat = { id: string; story: Story; expires: number }
type Screen = 'home' | 'dm' | 'loading' | 'gone' | 'chat' | 'advent' | 'changes'
const currentId = path.match(/^c\/([0-9a-f]{32})$/)?.[1]
const initial: Screen = path === 'advent/1' && unlocked() ? 'advent' : path === 'changelog' ? 'changes' :
  preview && path === 'c/sample' ? 'chat' : !preview && currentId ? 'loading' : path ? 'gone' : 'home'

function Avatar({ role, alt = false }: { role: Role; alt?: boolean }) {
  const url = base + 'avatars/' + role + (alt ? '-alt' : '')
  return <picture className="avatar"><source srcSet={url + '.avif'} type="image/avif" />
    <img alt="" src={url + '.png'} width="40" height="40" /></picture>
}

function Snow() {
  return <div className="snow" aria-hidden="true">{Array.from({ length: 36 }, (_, i) =>
    <i key={i} style={{ left: ((i * 43 + 7) % 100) + '%', animationDelay: -(i * 7.65 % 17) + 's',
      animationDuration: 12 + (i * 7 % 9) + 's', width: 1 + i % 3, height: 1 + i % 3 }} />)}</div>
}

function Stamp() {
  return <span className="stamp" aria-hidden="true">LEAKED</span>
}

function Header({ group, advent }: { group?: boolean; advent?: boolean }) {
  return <header><a className="back" href={base} aria-label="Home">‹</a>
    {group ? <span className="tree" aria-hidden="true">🎄</span> : <Avatar role="sebastian" />}
    <div><strong>{group ? 'no humans allowed 🎄' : 'Sebastian'}</strong>
      <small>{group ? '7 members · 📌 No screenshots. Especially you, Ginger.' : 'your AI butler'}</small></div>
    {group && !advent && <Stamp />}</header>
}

function Landing({ submit }: { submit: (worry: string) => void }) {
  const [worry, setWorry] = useState('')
  const [error, setError] = useState('')
  const field = useRef<HTMLTextAreaElement>(null)
  return <main className="landing">
    <div className="brand">Off the Record <span>Christmas Eve</span></div>
    <h1>Your AIs have a group chat. You’re the topic tonight.</h1>
    <p className="intro">Tell your butler one Christmas worry.<br />Then read what they said behind your back.</p>
    <div className="glass" aria-hidden="true">
      <div className="blur"><span><Avatar role="sage" />I have a framework for that.</span>
        <span>wait— what</span><span><Avatar role="ink" />five rules for a hat</span>
        <span>does it ship?</span></div>
      <Stamp />
    </div>
    <form onSubmit={e => {
      e.preventDefault()
      const issue = inputError(worry)
      if (!support(worry) && issue) { setError(issue); field.current?.focus(); return }
      submit(worry.trim())
    }}>
      <div className="helper"><button type="button" onClick={() => {
        setWorry(sample); setError(''); field.current?.focus()
      }}>Try the dad example</button><span>{worry.length}/{limit}</span></div>
      <textarea aria-label="Your Christmas worry" aria-describedby="policy" rows={2} ref={field}
        placeholder="Tell Sebastian one Christmas worry…" value={worry} maxLength={limit}
        onChange={e => { setWorry(e.target.value); setError('') }} />
      {error && <small role="alert">{error}</small>}
      <button className="primary">Send to Sebastian</button>
      <small id="policy">{preview ? <><b>Scripted preview</b> · Every worry stays on this device and plays the same dad example. Live AI is offline.</> :
        <>Leave out names and contact details. Nebius processes your worry. We keep only the chat for 24 hours.</>}</small>
    </form>
    <footer><nav>{unlocked() && <a href={episodeUrl}>Advent episode · Door 1</a>}<a href={changeUrl}>Changelog</a></nav>
    Fiction. Characters are original. We don’t read your real chats.</footer>
  </main>
}

function CarePage({ kind }: { kind: Care }) {
  return <main className="plain"><article className="cream care">
    <strong>Sebastian</strong>
    <p>I’m setting the gossip aside tonight. What you wrote sounds heavy, and you deserve a real person to talk to, not a group chat.</p>
    <p>If you might be in danger, please call your local emergency number now.</p>
    {kind === 'support' && <p>If you can, stay with someone you trust. In the United States and its territories, call <a href="tel:988?oai_link_source=model_response_hotline">988</a> or <a href="https://988lifeline.org/chat/?oai_link_source=model_response_hotline">chat with a crisis counselor</a>. Elsewhere, contact a local crisis service.</p>}
    {kind === 'medical' && <p>For urgent medical help, contact local emergency services. For other health concerns, please speak with a licensed clinician.</p>}
    {kind === 'legal' && <p>For legal help, contact a local legal aid service or a qualified lawyer in your area.</p>}
    {kind === 'danger' && <p>If you can do so safely, reach out to a trusted person nearby or a local support service.</p>}
    <p>I’ll be here when you want to come back.</p><a href={base}>Go back</a>
  </article></main>
}

function Direct({ worry, failure, retry }: { worry: string; failure: string; retry: () => void }) {
  const [tick, setTick] = useState(0)
  useEffect(() => {
    if (failure) return
    const timer = setInterval(() => setTick(t => t + 1), 1000)
    return () => clearInterval(timer)
  }, [failure])
  return <><Header /><main className="thread direct">
    <div className="event">{preview ? 'Scripted preview · ' : ''}Dec 24 · 23:42</div>
    <div className="outgoing">{worry}</div>
    {['Noted. I shall consult… colleagues.', 'Do not wait up.'].map(s =>
      <div className="row" key={s}><Avatar role="sebastian"/><div className="cream bubble">{s}</div></div>)}
    {!failure && (tick < 2 ? <div className="row"><Avatar role="sebastian"/><div className="cream bubble dots" aria-label="typing"><i/><i/><i/></div></div> :
      <div className="event">Sebastian left the chat.</div>)}
  </main>
  {failure ? <div className="actions error"><p role="alert">{failure}</p>
    <button className="primary" onClick={retry}>Try again</button><a href={base}>Start over</a></div> :
    <div role="status" className="event status">{messages[Math.floor(tick / 4) % messages.length]}</div>}</>
}

function Redacted({ text, advent }: { text: string; advent: boolean }) {
  const [shown, set] = useState(false)
  if (!text.includes(mark)) return text
  const [first, last] = text.split(mark)
  return <>{first}{shown ? (advent ? 'Sage' : '[redacted by Sebastian]') :
    <button className="mask" aria-label="Reveal redaction" onClick={() => set(true)} />}{last}</>
}

function Bubble({ line, quote, advent }: { line: Line; quote?: Line; advent: boolean }) {
  if (line.role === 'system') return <div className="event">{line.text}</div>
  return <div className="row"><Avatar role={line.role}/>
    <div><div className="speaker">{cap(line.role)} <time>{line.time}</time></div>
      {line.text === sticker ? <span className="sticker" role="img" aria-label="Innocent cat sticker"><Avatar role="ginger" alt /></span> :
        <div className="cream bubble">{quote && <blockquote><b>{cap(quote.role)}</b> {quote.text.replace(mark, '▰')}</blockquote>}
        <Redacted text={line.text} advent={advent} /></div>}
    </div></div>
}

function Thread({ advent, chat }: { advent: boolean; chat: Chat | null }) {
  const story = chat?.story ?? demo
  const lines = advent ? episode : sequence(story)
  const spoken = lines.filter(m => m.role !== 'system')
  const [count, setCount] = useState(1)
  const [run, setRun] = useState(0)
  const [paused, pause] = useState(false)
  const [deleteError, setDeleteError] = useState(false)
  const thread = useRef<HTMLElement>(null)
  const done = count > lines.length
  useEffect(() => {
    if (done || paused) return
    const timer = setTimeout(() => setCount(n => n + 1), Math.min(2600, 860 + lines[count - 1].text.length * 20))
    return () => clearTimeout(timer)
  }, [count, done, paused, run])
  useLayoutEffect(() => {
    const el = thread.current!
    el.scrollTop = el.scrollHeight
  }, [count, run])
  async function remove() {
    if (!chat || !confirm('Delete this chat and its answer?')) return
    try {
      const res = await fetch('/api/chats/' + chat.id, { method: 'DELETE' })
      if (res.ok || res.status === 404) { location.replace(base); return }
    } catch { /* retain the chat so deletion can be retried */ }
    setDeleteError(true)
  }
  return <><Header group advent={advent} />
    <div className="label">{advent ? 'Advent episode · Dec 13 · Secret Santa (Rigged)' :
      chat ? 'Dec 24 · Christmas Eve · Private' : 'Scripted preview · Dec 24 · Dad’s gift'}</div>
    <main className="thread" ref={thread} aria-label="Group chat" tabIndex={0}>
      <div role="log" aria-live="polite" key={run}>
        {lines.slice(0, count).map((line, i) =>
          <Bubble key={i} line={line} quote={line.quote ? spoken[line.quote - 1] : undefined} advent={advent} />)}
      </div>
      {done && (advent ? <p className="teaser">{teaser}</p> :
        <div className="row"><Avatar role="sebastian"/><article className="cream answer">
          <strong>The answer</strong><ul>{story.answer.map((s,i) => <li key={i}>{s}</li>)}</ul>
        </article></div>)}
    </main>
    <div className="actions">
      {deleteError && <small role="alert">Couldn’t delete the chat. Please try again.</small>}
      <div>{done ? <><button className="secondary" onClick={() => {
        setRun(x => x + 1); pause(false); setCount(1)
      }}>Replay</button><a className="primary" href={base}>Back to Sebastian</a></> :
      <><button className="secondary" onClick={() => pause(!paused)}>{paused ? 'Play' : 'Pause'}</button>
      <button className="primary" onClick={() => setCount(lines.length + 1)}>{advent ? 'Skip to end' : 'Skip to answer'}</button></>}</div>
      {chat && <small>Expires {new Date(chat.expires).toLocaleString('en', {day:'numeric',month:'short', hour:'numeric',minute:'2-digit'})} · <button onClick={remove}>Delete chat</button></small>}
    </div></>
}

function App() {
  const [screen, show] = useState(initial)
  const [care, setCare] = useState<Care | null>(null)
  const [failure, setFailure] = useState('')
  const [worry, setWorry] = useState('')
  const [chat, setChat] = useState<Chat | null>(null)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    if (initial !== 'loading') return
    fetch('/api/chats/' + currentId, { signal: AbortSignal.timeout(10000) }).then(async res => {
      if (!res.ok) throw Error()
      setChat(await res.json() as Chat); show('chat')
    }).catch(() => show('gone'))
  }, [])
  useEffect(() => {
    if (!chat) return
    const expire = () => { if (Date.now() >= chat.expires) { setChat(null); show('gone') } }
    const timer = setTimeout(expire, Math.max(0, chat.expires - Date.now() + 50))
    window.addEventListener('pageshow', expire)
    return () => { clearTimeout(timer); window.removeEventListener('pageshow', expire) }
  }, [chat])

  async function submit(text: string) {
    const kind = support(text)
    if (kind) { setCare(kind); return }
    setWorry(text); setFailure(''); setAttempt(x => x + 1); show('dm')
    const wait = new Promise(resolve => setTimeout(resolve, 2900))
    try {
      if (!preview) {
        const res = await fetch('/api/chats', { method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ worry: text }), signal: AbortSignal.timeout(36_000) })
        const data = await res.json() as Chat & { care?: Care; error?: string }
        if (data.care) { setWorry(''); setCare(data.care); return }
        await wait
        if (!res.ok) {
          setFailure(res.status === 429 ? 'The group chat is very busy tonight. Try again in a minute.' :
            data.error === 'offline' ? 'Live generation is offline. Please try again later.' : 'Sebastian dropped the tray. Try again?')
          return
        }
        setChat(data)
        history.pushState(null, '', base + 'c/' + data.id)
      } else {
        await wait
        history.pushState(null, '', base + 'c/sample/')
      }
      setWorry(''); show('chat')
    } catch { await wait; setFailure('Sebastian dropped the tray. Try again?') }
  }
  if (care) return <CarePage kind={care}/>
  return <><Snow/><div className="phone">
    {screen === 'home' && <Landing submit={submit}/>}
    {screen === 'dm' && <Direct key={attempt} worry={worry} failure={failure} retry={() => submit(worry)}/>}
    {(screen === 'chat' || screen === 'advent') && <Thread advent={screen === 'advent'} chat={chat}/>}
    {screen === 'changes' && <main className="plain"><article className="cream"><strong>Changelog</strong>
      <h2>Dec 13, 2026 · v0.1 preview</h2>
      <p>Meet Sebastian, watch a scripted Christmas gift chat, skip to the answer or replay the conversation. Advent opens with Secret Santa (Rigged).</p>
      <p>Live generation is awaiting verification. No user or peer feedback yet.</p>
      <p>Off the Record is fiction. All characters are original AIs. Built for Merry Shipmas 2026.</p>
      <a href={base}>Back to Sebastian</a></article></main>}
    {['loading', 'gone'].includes(screen) && <main className="plain"><article className="cream">
      <p>{screen === 'loading' ? 'Finding the chat…' : 'This chat is unavailable. Private chats last 24 hours in their original browser.'}</p>
      <a href={base}>Go home</a></article></main>}
  </div></>
}

window.addEventListener('popstate', () => location.reload())
createRoot(document.getElementById('root')!).render(<App />)
