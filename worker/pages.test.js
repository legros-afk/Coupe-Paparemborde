import test from 'node:test'
import assert from 'node:assert/strict'
import worker from './pages.js'

const env = {
  SPORTSAPI_KEY: 'dummy', SESSION_SECRET: 'dummy-signing', FIREBASE_WEB_API_KEY: 'dummy-web',
  FIREBASE_PROJECT_ID: 'demo-family',
  ASSETS: { fetch: async request => new Response(`asset:${new URL(request.url).pathname}`) },
}

test('same-origin entry serves assets and fails closed on live routes', async () => {
  const asset = await worker.fetch(new Request('https://app.test/matchs'), env)
  assert.equal(await asset.text(), 'asset:/matchs')

  const live = await worker.fetch(new Request('https://app.test/api/live'), env)
  assert.equal(live.status, 401)
  const socket = await worker.fetch(new Request('https://app.test/ws?ticket=bad', { headers: { Upgrade: 'websocket' } }), env)
  assert.equal(socket.status, 401)
  const unknown = await worker.fetch(new Request('https://app.test/api/unknown'), env)
  assert.equal(unknown.status, 404)
})
