import { useEffect, useState } from 'react'
import { Cpu, RefreshCw } from 'lucide-react'
import './local-summary.css'

const sample = 'A recruiter asked for a registration fee before scheduling an interview. I paid the fee and the recruiter stopped replying.'

export function LocalSummary({ apiBase, token }: { apiBase: string; token: string }) {
  const [text, setText] = useState(sample)
  const [status, setStatus] = useState('Checking Ollama…')
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [summary, setSummary] = useState('')
  const [error, setError] = useState('')
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setReady(false)
    setStatus('Checking Ollama…')
    setError('')
    fetch(apiBase + 'ai/status', {
      signal: controller.signal, headers: { Authorization: 'Bearer ' + token }
    }).then(async response => {
      if (!response.ok) throw Error()
      const data = await response.json()
      if (!controller.signal.aborted) {
        setReady(data.ready)
        setStatus(data.ready ? 'Ollama · ' + data.model : 'Install ' + data.model + ' in Ollama')
      }
    }).catch(() => {
      if (!controller.signal.aborted) setStatus('Ollama unavailable. Check the local service.')
    })
    return () => controller.abort()
  }, [apiBase, token, refresh])

  async function run() {
    setBusy(true)
    setError('')
    setSummary('')
    try {
      const response = await fetch(apiBase + 'ai/summarize', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ crimeAdditionalInformation: text.trim() })
      })
      const data = await response.json()
      if (response.ok) setSummary(data.summary)
      else setError(data.detail || 'Could not generate a summary. Check the input and try again.')
    } catch {
      setError('Could not reach the API. Check the server and try again.')
    } finally {
      setBusy(false)
    }
  }

  return <article className="local-summary">
    <h3><Cpu/> Local complaint summary</h3>
    <div className="model-state">
      <span aria-live="polite">{status}</span>
      <button type="button" disabled={busy} onClick={() => setRefresh(n => n + 1)}><RefreshCw/> Check connection</button>
    </div>
    <label>Sample complaint
      <textarea rows={4} maxLength={2000} value={text} disabled={busy}
        onChange={e => { setText(e.target.value); setSummary(''); setError('') }}/>
    </label>
    <div className="summary-action">
      <small>Use synthetic data for testing. The first request may take a minute.</small>
      <button type="button" onClick={run} disabled={busy || !ready || text.trim().length < 3}>
        {busy ? 'Summarizing…' : 'Generate summary'}
      </button>
    </div>
    {error && <p role="alert">{error}</p>}
    {summary && <div role="status" className="draft">
      <b>AI draft · Review against the complaint</b><div>{summary}</div>
    </div>}
  </article>
}
