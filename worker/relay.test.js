import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRelay } from './index.js'

const pack = JSON.parse(readFileSync(new URL('../tests/fixtures/live/rugby.json', import.meta.url)))
const env = { SPORTSAPI_KEY: 'dummy-sports-secret', SESSION_SECRET: 'test-signing-only', FIREBASE_WEB_API_KEY: 'dummy-web', FIREBASE_PROJECT_ID: 'demo-family' }
class Socket extends EventTarget {
  sent = []
  accept() { this.accepted = true }
  close() { this.closed = true }
  send(data) { this.sent.push(JSON.parse(data)) }
  receive(data) { this.dispatchEvent(new MessageEvent('message', { data })) }
}
function setup() {
  const upstream = new Socket(), server = new Socket(), client = new Socket()
  const state = { time: 1800000000000, requests: [], auth: [], profiles: [], upstream, server, client }
  const worker = createRelay({
    now: () => state.time, pair: () => [client, server], switching: webSocket => ({ status: 101, webSocket }),
    async send(url, options) {
      if (url.hostname === 'identitytoolkit.googleapis.com') {
        state.auth.push([url.href, options.method, JSON.parse(options.body)])
        const idToken = JSON.parse(options.body).idToken
        const users = { 'dummy-good': 'tester', 'dummy-outsider': 'outsider', 'dummy-pending': 'pending', 'dummy-legacy': 'legacy' }
        return users[idToken]
          ? Response.json({ users: [{ localId: users[idToken] }] }) : Response.json({}, { status: 400 })
      }
      if (url.hostname === 'firestore.googleapis.com') {
        state.profiles.push([url.href, options])
        const uid = decodeURIComponent(url.pathname.split('/').pop())
        if (uid === 'outsider') return Response.json({}, { status: 404 })
        const fields = { prenom: { stringValue: 'Test' } }
        if (uid !== 'legacy') fields.approved = { booleanValue: !state.revoke && uid !== 'pending' }
        return Response.json({ name: url.href, fields })
      }
      state.requests.push([url, options])
      if (options.headers.Upgrade) return { status: 101, webSocket: upstream }
      if (state.fail) throw new Error(env.SPORTSAPI_KEY)
      if (state.code) return new Response(env.SPORTSAPI_KEY, { status: state.code })
      const data = url.pathname.endsWith('/live') ? { events: pack.pool }
        : url.pathname.endsWith('/incidents') ? pack.club : pack.detail
      return Response.json({ ...data, debug: env.SPORTSAPI_KEY })
    },
  })
  state.call = async (path, token = 'dummy-good') => {
    const ws = path.startsWith('/ws?')
    const headers = ws ? { Upgrade: 'websocket' } : token ? { Authorization: `Bearer ${token}` } : {}
    const res = await worker.fetch(new Request('https://relay.test' + path, {
      method: path === '/ws-ticket' ? 'POST' : 'GET', headers,
    }), env)
    if (res.status !== 101) {
      assert.equal((await res.clone().text()).includes(env.SPORTSAPI_KEY), false)
      assert.equal(res.headers.get('cache-control'), 'no-store')
    }
    return res
  }
  state.ticket = async () => (await (await state.call('/ws-ticket')).json()).ticket
  state.open = async () => state.call('/ws?ticket=' + await state.ticket())
  state.worker = worker
  return state
}

test('auth and admin approval precede cache and ticket; Firebase gets POST, not upstream credentials', async () => {
  const s = setup()
  for (const path of ['/api/live', '/ws-ticket']) {
    assert.equal((await s.call(path, '')).status, 401)
    assert.equal((await s.call(path, 'bad')).status, 401)
    assert.equal((await s.call(path, 'dummy-outsider')).status, 401)
    assert.equal((await s.call(path, 'dummy-pending')).status, 401)
  }
  assert.equal(s.requests.length, 0)
  assert.deepEqual(s.auth[0], ['https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=dummy-web', 'POST', { idToken: 'bad' }])
  assert.equal((await s.call('/api/live')).status, 200)
  assert.equal(s.profiles.at(-1)[0], 'https://firestore.googleapis.com/v1/projects/demo-family/databases/(default)/documents/users/tester')
  assert.deepEqual(s.profiles.at(-1)[1].headers, { Authorization: 'Bearer dummy-good' })
  assert.equal((await s.call('/api/live', 'bad')).status, 401)
  assert.equal((await s.call('/api/match/x')).status, 404)
})

test('missing Firebase project config fails closed before any auth request', async () => {
  const s = setup()
  const response = await s.worker.fetch(new Request('https://relay.test/api/live', {
    headers: { Authorization: 'Bearer dummy-good' },
  }), { ...env, FIREBASE_PROJECT_ID: '' })
  assert.equal(response.status, 401)
  assert.equal(s.requests.length, 0)
  assert.equal(s.auth.length, 0)
  assert.equal(s.profiles.length, 0)
})

test('legacy family profiles without an approved field remain approved', async () => {
  const s = setup()
  assert.equal((await s.call('/api/live', 'dummy-legacy')).status, 200)
  assert.equal(s.profiles.length, 1)
})

test('admin approval is checked on REST requests including cache hits', async () => {
  const s = setup()
  assert.equal((await s.call('/api/live')).status, 200)
  assert.equal((await s.call('/api/live')).status, 200)
  assert.equal(s.requests.length, 1)
  assert.equal(s.profiles.length, 2)
  s.revoke = true
  assert.equal((await s.call('/api/live')).status, 401)
  assert.equal(s.requests.length, 1)
  assert.equal(s.profiles.length, 3)
})

test('normalized REST, short cache, no key or token forwarding to clients', async () => {
  const s = setup()
  const read = async path => (await s.call(path)).json()
  assert.equal((await read('/api/live')).matches.length, 36)
  const path = '/api/match/16535005'
  const { match } = await read(path)
  assert.deepEqual([match.homeScore, match.awayScore, match.statut], [31, 6, 'EN_COURS'])
  assert.equal((await read(path + '/incidents')).incidents.length, 32)
  await read(path)
  assert.equal(s.requests.length, 3)
  assert.equal(s.requests[1][0].href, 'https://api.sportsapipro.com/v2/rugby/match/16535005')
  assert.deepEqual(s.requests[1][1].headers, { 'x-api-key': env.SPORTSAPI_KEY })
  s.time += 10000
  await read(path)
  assert.equal(s.requests.length, 4)
})

test('upstream errors are opaque and not cached', async () => {
  const s = setup()
  for (const code of [429, 500]) {
    s.code = code
    assert.equal((await s.call('/api/live')).status, code === 429 ? 429 : 502)
  }
  s.fail = true
  assert.equal((await s.call('/api/live')).status, 502)
})

test('tampering and expiry prevent any upgrade', async () => {
  const s = setup()
  const path = '/ws?ticket=' + await s.ticket()
  for (const invalid of ['/ws?', path.slice(0, -1) + (path.endsWith('f') ? '0' : 'f')]) {
    assert.equal((await s.call(invalid)).status, 401)
  }
  s.time += 60000
  assert.equal((await s.call(path)).status, 401)
  assert.equal(s.requests.length, 0)
})

test('socket relays allowed actions, no REST polling, closes on reflected key', async () => {
  const s = setup()
  assert.equal((await s.open()).webSocket, s.client)
  assert.ok(s.server.accepted && s.upstream.accepted)
  const [url, options] = s.requests[0]
  assert.equal(url.pathname, '/v2/rugby/ws')
  assert.equal(url.searchParams.get('x-api-key'), env.SPORTSAPI_KEY)
  assert.equal(options.redirect, 'manual')
  const frames = [{ action: 'ping' }]
  for (const channel of ['live-scores', 'live-scores:rugby', 'match:16535005', 'match:16535005:incidents']) {
    for (const action of ['subscribe', 'unsubscribe']) frames.push({ action, channel })
  }
  for (const frame of frames) s.server.receive(JSON.stringify(frame))
  assert.deepEqual(s.upstream.sent, frames)
  const snapshot = { type: 'snapshot', data: pack.detail.data }
  s.upstream.receive(JSON.stringify(snapshot))
  s.upstream.receive(JSON.stringify({ error: env.SPORTSAPI_KEY }))
  assert.deepEqual(s.server.sent, [snapshot])
  assert.ok(s.server.closed && s.upstream.closed)
  assert.equal(s.requests.length, 1)
})

test('reject malformed, binary, oversized or unauthorized commands', async () => {
  for (const frame of ['{', new ArrayBuffer(1), ' '.repeat(1024) + '{"action":"ping"}',
    '{"action":"ping","channel":"evil"}', '{"action":"publish","channel":"live-scores"}',
    ...['live-scores:football', 'match:*', 'match:1:stats'].map(channel => JSON.stringify({ action: 'subscribe', channel }))]) {
    const s = setup()
    await s.open()
    s.server.receive(frame)
    assert.ok(s.server.closed && s.upstream.closed)
    assert.deepEqual(s.upstream.sent, [])
  }
})
