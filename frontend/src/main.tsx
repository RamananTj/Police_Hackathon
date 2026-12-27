import { LocalSummary } from './LocalSummary'
import { useEffect, useState, type FormEvent } from 'react'
import { createRoot } from 'react-dom/client'
import { ShieldCheck, ArrowRight, LogOut, UserPlus, Eye, EyeOff, History, LockKeyhole } from 'lucide-react'
import './style.css'

const apiBase = import.meta.env.DEV ? 'https://localhost:57946/api/v1/' : '/api/v1/'

type Workspace = {
  username: string
  role: 'Administrator' | 'Officer'
  accountCount: number | null
  events: { id: number; actor: string; action: string; occurredUtc: string }[]
}

function Brand() {
  return <strong><ShieldCheck size={32}/>PrecinctPulse</strong>
}

function App() {
  const [workspace, setWorkspace] = useState<Workspace>()
  const [token, setToken] = useState('')
  const [visible, setVisible] = useState(false)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  function logout() {
    setToken('')
    setWorkspace(undefined)
    setMessage('')
    setVisible(false)
  }

  useEffect(() => {
    if (!token) return
    const timer = window.setTimeout(() => {
      logout()
      setMessage('Session expired. Sign in again.')
    }, 30 * 60 * 1000)
    return () => window.clearTimeout(timer)
  }, [token])

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    setBusy(true)
    setMessage('')
    try {
      const response = await fetch(apiBase + (workspace ? 'officers' : 'auth/login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) },
        body: JSON.stringify(Object.fromEntries(new FormData(form)))
      })
      if (response.status === 401 && workspace) {
        logout()
        return setMessage('Session expired. Sign in again.')
      }
      if (!response.ok) return setMessage(workspace ? 'Check the password or choose another username.' : 'Sign-in failed. Check your credentials or try again later.')
      const jwt = workspace ? token : (await response.json()).token
      const data = await fetch(apiBase + 'workspace', { headers: { Authorization: 'Bearer ' + jwt } })
      if (!data.ok) throw Error()
      setWorkspace(await data.json())
      setToken(jwt)
      setVisible(false)
      form.reset()
      if (workspace) setMessage('Officer account created.')
    } catch {
      setMessage('Could not load the workspace. Check the local server.')
    } finally {
      setBusy(false)
    }
  }

  const credentials = <form onSubmit={submit}>
    <label>Username<input name="username" autoComplete={workspace ? 'off' : 'username'} required
      pattern="[a-z0-9._\-]{3,40}" title="3–40 lowercase letters, numbers, dots, underscores or hyphens" placeholder="Enter username"/></label>
    <label>Password<span className="field"><input name="password" required maxLength={128} minLength={workspace ? 12 : 1}
      type={visible ? 'text' : 'password'} autoComplete={workspace ? 'new-password' : 'current-password'} placeholder="Enter password"/>
      <button type="button" aria-label={visible ? 'Hide password' : 'Show password'} onClick={() => setVisible(!visible)}>{visible ? <EyeOff/> : <Eye/>}</button></span></label>
    {workspace && <small>Use 12–128 characters with uppercase, lowercase, a number and a symbol.</small>}
    {message && <p role="status">{message}</p>}
    <button disabled={busy}>{busy ? 'Please wait…' : workspace ? 'Create officer' : 'Sign in'}<ArrowRight/></button>
  </form>

  if (!workspace) return <main>
    <aside><Brand/>
      <div className="radar" aria-hidden="true">
        <svg viewBox="0 0 400 400">
          {[50,95,140,185].map(r => <circle key={r} cx="200" cy="200" r={r}/>)}
          <path d="M0 200H400M200 0V400M60 60L340 340M60 340L340 60" strokeDasharray="3 6"/>
          <path d="M60 170L145 105L200 200L301 145L318 270L200 200L126 306L60 170L200 200" stroke="#44d4bc"/>
          {[[60,170],[145,105],[200,200],[301,145],[318,270],[126,306]].map(([x,y]) =>
            <circle key={x} cx={x} cy={y} r="6" fill="#6fffe1" stroke="#145663" strokeWidth="4"/>)}
        </svg>
      </div>
      <div><small>DIGITAL INTELLIGENCE</small><h1>Cyber Patrolling</h1></div>
    </aside>
    <section><article><LockKeyhole size={30}/><h2>Officer sign-in</h2>
      <p>Use your assigned PrecinctPulse account.</p>{credentials}
      <footer>Authorized personnel only. Sign-ins are logged.</footer>
    </article></section>
  </main>

  return <div className="page">
    <header><Brand/><button onClick={logout}><LogOut/> Sign out</button></header>
    <div className="content">
      <small>{workspace.role.toUpperCase()}</small><h1>Welcome, {workspace.username}</h1>
      <LocalSummary apiBase={apiBase} token={token}/>
      <div className="columns">
        <article><h3><History/> {workspace.accountCount ? 'Recent activity' : 'Your activity'}</h3>
          {workspace.events.map(event => <div className="event" key={event.id}>
            <div>{event.action}<small>{event.actor}</small></div>
            <time>{new Date(event.occurredUtc.replace(/Z?$/, 'Z')).toLocaleString()}</time>
          </div>)}
        </article>
        {workspace.accountCount && <article><h3><UserPlus/> Add officer</h3>
          <p>Registered accounts · {workspace.accountCount}</p>{credentials}</article>}
      </div>
    </div>
  </div>
}

createRoot(document.getElementById('root')!).render(<App/>)
