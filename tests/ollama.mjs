// Run against the local Podman stack, using the configured development admin.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parseEnv } from 'node:util'

const { ADMIN_PASSWORD } = parseEnv(readFileSync(new URL('../.env', import.meta.url), 'utf8'))
const api = 'http://127.0.0.1:8080/api/v1/'
const headers = { 'Content-Type': 'application/json' }
const request = (path, body) => fetch(api + path, {
  headers, method: body ? 'POST' : 'GET', body: JSON.stringify(body), redirect: 'error'
})
assert.equal((await request('ai/status')).status, 401)
assert.equal((await request('ai/summarize', {})).status, 401)
const login = await request('auth/login', { username: 'admin', password: ADMIN_PASSWORD })
assert.equal(login.status, 200, 'Check the Podman admin credentials before retrying.')
headers.Authorization = 'Bearer ' + (await login.json()).token

assert.equal((await request('ai/summarize', { crimeAdditionalInformation: '   ' })).status, 400)
assert.equal((await request('ai/summarize', { crimeAdditionalInformation: 'x'.repeat(2001) })).status, 400)
const response = await request('ai/status')
assert.equal(response.status, 200, 'Is the local Ollama service running?')
const status = await response.json()
assert.ok(status.ready, 'Install the configured model in the Ollama container.')
const result = await request('ai/summarize', {
  crimeAdditionalInformation: 'A recruiter asked me to pay a registration fee. After payment I received no reply.'
})
assert.equal(result.status, 200, 'Local inference failed.')
const draft = await result.json()
assert.equal(draft.model, status.model)
assert.ok(typeof draft.summary === 'string' && draft.summary.trim())
console.log('Authentication, input checks and local inference passed.', draft)

