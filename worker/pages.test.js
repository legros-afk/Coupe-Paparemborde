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

test('HTML bypasses browser and edge caches while hashed assets keep their headers', async () => {
  const cacheEnv = {
    ...env,
    ASSETS: {
      fetch: async request => {
        const pathname = new URL(request.url).pathname
        if (pathname.endsWith('.js')) {
          return new Response('js', {
            headers: {
              'Content-Type': 'text/javascript',
              'Cache-Control': 'public, max-age=31536000, immutable',
            },
          })
        }
        return new Response('<html></html>', {
          headers: {
            'Content-Type': 'text/html',
            'Cache-Control': 'public, max-age=0, must-revalidate',
          },
        })
      },
    },
  }

  const html = await worker.fetch(new Request('https://app.test/login'), cacheEnv)
  assert.equal(html.headers.get('cache-control'), 'no-store, max-age=0')
  assert.equal(html.headers.get('cdn-cache-control'), 'no-store')
  assert.equal(html.headers.get('cloudflare-cdn-cache-control'), 'no-store')
  assert.equal(await html.text(), '<html></html>')

  const javascript = await worker.fetch(new Request('https://app.test/assets/index-abc123.js'), cacheEnv)
  assert.equal(javascript.headers.get('cache-control'), 'public, max-age=31536000, immutable')
  assert.equal(javascript.headers.get('cdn-cache-control'), null)
  assert.equal(javascript.headers.get('cloudflare-cdn-cache-control'), null)
})
