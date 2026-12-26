import assert from 'node:assert/strict'
import { readFileSync, appendFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import { parseEnv } from 'node:util'

const file = new URL('../.env', import.meta.url)
const env = parseEnv(readFileSync(file,'utf8'))
const base = 'http://127.0.0.1:8080'
const api = base + '/api/v1/'
async function request(path, status, token, payload) {
  const result = await fetch(api + path, {
    method: payload ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) },
    body: JSON.stringify(payload)
  })
  assert.equal(result.status, status, path + ' returned ' + result.status)
  return result
}
async function login(username, password) {
  const result = await request('auth/login', 200, null, {username, password})
  return (await result.json()).token
}
assert.match(await (await fetch(base)).text(), /PrecinctPulse/)
assert.equal((await fetch(base + '/health')).status, 200)
await request('workspace',401)
const admin = await login('admin', env.ADMIN_PASSWORD)
const profile = await (await request('workspace',200,admin)).json()
assert.equal(profile.role,'Administrator')
const username = 'demo.officer'
const password = env.DEMO_PASSWORD || 'Pp9!' + randomBytes(20).toString('hex')
if (!env.DEMO_PASSWORD) {
  await request('officers',204,admin,{username,password})
  appendFileSync(file, '\nDEMO_PASSWORD=' + password + '\n')
}
const officer = await login(username,password)
await request('officers',403,officer,{username,password})
const data = await (await request('workspace',200,officer)).json()
assert.equal(data.role,'Officer')
assert.equal(data.accountCount,null)
assert.ok(data.events.length && data.events.every(e => e.actor === username))
console.log('Passed health, UI shell, authentication, officer access and audit isolation.')
