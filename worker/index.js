import { normalizeMatch, normalizeIncidents } from '../src/utils/liveData.js'

const base = 'https://api.sportsapipro.com/v2/rugby'
const encoder = new TextEncoder()
const json = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
const denied = () => json({ error: 'Unauthorized' }, 401)
const failed = () => json({ error: 'Relay unavailable' }, 502)

async function authenticated(request, env, send) {
  const token = /^Bearer (\S+)$/i.exec(request.headers.get('authorization') ?? '')?.[1]
  if (!token || !env.FIREBASE_WEB_API_KEY || !env.FIREBASE_PROJECT_ID) return false
  const url = new URL(env.FIREBASE_AUTH_BASE || 'https://identitytoolkit.googleapis.com/v1/accounts:lookup')
  url.searchParams.set('key', env.FIREBASE_WEB_API_KEY)
  const response = await send(url, {
    method: 'POST', redirect: 'error', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken: token }),
  })
  if (!response.ok) return false
  const user = (await response.json()).users?.[0]
  if (!user?.localId || user.disabled) return false

  // Registration creates a pending profile after Firestore validates the invite code.
  // Reading it with the user's own token lets admin approval and Firestore rules agree.
  const root = env.FIRESTORE_BASE || `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(env.FIREBASE_PROJECT_ID)}/databases/(default)/documents`
  const profileUrl = new URL(`${root.replace(/\/+$/, '')}/users/${encodeURIComponent(user.localId)}`)
  const profile = await send(profileUrl, {
    redirect: 'error', headers: { Authorization: `Bearer ${token}` },
  })
  if (!profile.ok) return false
  const data = await profile.json()
  const approved = data.fields?.approved
  return approved === undefined || approved.booleanValue === true
}

async function signingKey(secret) {
  if (!secret) throw new Error('Missing configuration')
  return crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify'])
}

async function issue(secret, now) {
  const expiresAt = now + 60_000
  const payload = `${expiresAt}.${crypto.randomUUID()}`
  const signature = await crypto.subtle.sign('HMAC', await signingKey(secret), encoder.encode(payload))
  const hex = Array.from(new Uint8Array(signature), b => b.toString(16).padStart(2, '0')).join('')
  return { ticket: `${payload}.${hex}`, expiresAt }
}

async function valid(ticket, secret, now) {
  if (!/^\d{13}\.[a-f0-9-]{36}\.[a-f0-9]{64}$/.test(ticket)) return false
  const [expiry, nonce, hex] = ticket.split('.')
  if (Number(expiry) <= now || Number(expiry) > now + 60_000) return false
  const bytes = Uint8Array.from(hex.match(/../g), pair => parseInt(pair, 16))
  return crypto.subtle.verify('HMAC', await signingKey(secret), bytes, encoder.encode(`${expiry}.${nonce}`))
}

function command(text) {
  if (typeof text !== 'string' || text.length > 1024 || encoder.encode(text).length > 1024) return null
  const message = JSON.parse(text)
  const { action, channel } = message
  if (action === 'ping' && Object.keys(message).length === 1) return { action }
  if (!['subscribe', 'unsubscribe'].includes(action) || Object.keys(message).length !== 2) return null
  if (typeof channel !== 'string' || !/^(live-scores(:rugby)?|match:\d+(:incidents)?)$/.test(channel)) return null
  return { action, channel }
}

function safe(text, key) {
  return !text.includes(key) && !text.includes(encodeURIComponent(key)) &&
    !text.includes(new URLSearchParams({ k: key }).toString().slice(2))
}

function connect(server, upstream, key) {
  let closed = false
  function close() {
    if (closed) return
    closed = true
    for (const socket of [server, upstream]) {
      try { socket.close(1000) } catch { /* already disconnected */ }
    }
  }
  for (const socket of [server, upstream]) {
    socket.addEventListener('error', close)
    socket.addEventListener('close', close)
  }
  server.addEventListener('message', ({ data }) => {
    if (closed) return
    try {
      const allowed = command(data)
      if (!allowed) return close()
      upstream.send(JSON.stringify(allowed))
    } catch { close() }
  })
  upstream.addEventListener('message', ({ data }) => {
    if (closed) return
    try {
      if (typeof data !== 'string' || data.length > 1048576 || encoder.encode(data).length > 1048576) return close()
      const text = JSON.stringify(JSON.parse(data))
      if (!safe(text, key)) return close()
      server.send(text)
    } catch { close() }
  })
  try {
    server.accept()
    upstream.accept()
  } catch (error) { close(); throw error }
}

async function upgrade(env, send, pair, switching) {
  // Workers fetch uses the HTTPS equivalent of wss:// with a manual upgrade.
  const url = new URL(env.SPORTSAPI_WS_URL || 'wss://api.sportsapipro.com/v2/rugby/ws')
  url.protocol = url.protocol === 'ws:' ? 'http:' : 'https:'
  url.searchParams.set('x-api-key', env.SPORTSAPI_KEY)
  const response = await send(url, { headers: { Upgrade: 'websocket' }, redirect: 'manual' })
  if (response.status !== 101 || !response.webSocket) return failed()
  const { 0: client, 1: server } = pair()
  connect(server, response.webSocket, env.SPORTSAPI_KEY)
  return switching(client)
}

function project(path, body) {
  if (body.success === false) return null
  if (path === '/live') {
    const data = body.data ?? body
    return { matches: (data.events ?? data.matches ?? data).map(normalizeMatch).filter(Boolean) }
  }
  if (path.endsWith('/incidents')) return { incidents: normalizeIncidents(body) }
  const match = normalizeMatch(body)
  return match && match.providerId === path.split('/')[2] ? { match } : null
}

export function createRelay({ send = fetch, now = Date.now, pair = () => new WebSocketPair(),
  switching = webSocket => new Response(null, { status: 101, webSocket }) } = {}) {
  const cache = new Map()
  return { async fetch(request, env) {
    try {
      const { pathname, searchParams } = new URL(request.url)
      const { method } = request
      if (!env.SPORTSAPI_KEY) return failed()
      if (pathname === '/ws' && method === 'GET') {
        if (!await valid(searchParams.get('ticket'), env.SESSION_SECRET, now())) return denied()
        if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') return json({ error: 'Upgrade required' }, 426)
        return await upgrade(env, send, pair, switching)
      }
      const ticket = method === 'POST' && pathname === '/ws-ticket'
      const rest = method === 'GET' && /^\/api\/(live|match\/\d+(\/incidents)?)$/.test(pathname)
      if (!ticket && !rest) return json({ error: 'Unknown route' }, 404)
      if (!await authenticated(request, env, send)) return denied()
      if (ticket) return json(await issue(env.SESSION_SECRET, now()))

      const path = pathname.slice(4)
      const url = (env.SPORTSAPI_BASE || base) + path
      const hit = cache.get(url)
      if (hit && hit.until > now()) return json(hit.value)
      const response = await send(new URL(url), {
        headers: { 'x-api-key': env.SPORTSAPI_KEY }, redirect: 'error',
      })
      if (response.status === 429) return json({ error: 'Rate limited' }, 429)
      if (!response.ok) return failed()
      const value = project(path, await response.json())
      if (!value || !safe(JSON.stringify(value), env.SPORTSAPI_KEY)) return failed()
      if (cache.size >= 128) cache.delete(cache.keys().next().value)
      cache.set(url, { value, until: now() + 10_000 })
      return json(value)
    } catch { return failed() }
  } }
}

export default createRelay()
