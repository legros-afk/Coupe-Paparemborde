import { createRelay } from './index.js'

const relay = createRelay()

export default {
  async fetch(request, env, ctx) {
    const { pathname } = new URL(request.url)
    const liveRoute = pathname.startsWith('/api/') || pathname === '/ws-ticket' || pathname === '/ws'
    if (liveRoute) return relay.fetch(request, env, ctx)
    const response = await env.ASSETS.fetch(request)
    if (response.headers.get('content-type')?.includes('text/html')) {
      const headers = new Headers(response.headers)
      headers.set('Cache-Control', 'no-store, max-age=0')
      headers.set('CDN-Cache-Control', 'no-store')
      headers.set('Cloudflare-CDN-Cache-Control', 'no-store')
      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers,
      })
    }
    return response
  },
}
