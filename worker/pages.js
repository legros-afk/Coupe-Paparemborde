import { createRelay } from './index.js'

const relay = createRelay()

export default {
  async fetch(request, env, ctx) {
    const { pathname } = new URL(request.url)
    const liveRoute = pathname.startsWith('/api/') || pathname === '/ws-ticket' || pathname === '/ws'
    if (liveRoute) return relay.fetch(request, env, ctx)
    return env.ASSETS.fetch(request)
  },
}
