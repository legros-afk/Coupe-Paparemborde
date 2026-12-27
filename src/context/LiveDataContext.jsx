import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from './AuthContext'
import { useCurrentUser } from '../hooks/useCurrentUser'
import { applyMatchFrame, normalizeMatch, routeProviderFrame } from '../utils/liveData.js'

const LiveDataContext = createContext({
  liveMatches: [], incidentsByMatch: {}, status: 'disabled', error: null,
  loadIncidents: async () => [],
})

const configuredUrl = import.meta.env.VITE_LIVE_RELAY_URL
const enabled = Boolean(configuredUrl)
const relayBase = configuredUrl === '/' ? '' : String(configuredUrl ?? '').replace(/\/$/, '')
const REST_INTERVAL = 5 * 60_000
const SOCKET_SILENCE = 90_000

export function LiveDataProvider({ children }) {
  const { user } = useAuth()
  const profile = useCurrentUser(user?.uid)
  const [liveMatches, setLiveMatches] = useState([])
  const [incidentsByMatch, setIncidentsByMatch] = useState({})
  const [status, setStatus] = useState(enabled ? 'idle' : 'disabled')
  const [error, setError] = useState(null)
  const requestRef = useRef(null)

  useEffect(() => {
    if (!enabled) {
      setStatus('disabled')
      return undefined
    }
    if (!user) {
      setStatus('idle')
      setLiveMatches([])
      setIncidentsByMatch({})
      requestRef.current = null
      return undefined
    }
    if (!profile || profile.approved === false) {
      setStatus(profile?.approved === false ? 'pending' : 'idle')
      setLiveMatches([])
      setIncidentsByMatch({})
      requestRef.current = null
      return undefined
    }

    let disposed = false
    let socket = null
    let reconnectTimer = null
    let pingTimer = null
    let fallbackTimer = null
    let retry = 0
    let lastFrame = 0
    let lastRest = 0
    let restBackoff = 0
    const rawMatches = new Map()
    const restMatches = new Map()
    const incidentSubscriptions = new Set()
    const incidentRest = new Map()

    function send(command) {
      if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(command))
    }

    function syncIncidentSubscriptions() {
      const active = new Set(liveMatchesRef.current
        .filter(match => match.statut === 'EN_COURS')
        .map(match => match.providerId))
      for (const id of active) {
        const channel = `match:${id}:incidents`
        if (!incidentSubscriptions.has(channel)) {
          send({ action: 'subscribe', channel })
          incidentSubscriptions.add(channel)
        }
      }
      for (const channel of incidentSubscriptions) {
        const id = channel.split(':')[1]
        if (!active.has(id)) {
          send({ action: 'unsubscribe', channel })
          incidentSubscriptions.delete(channel)
        }
      }
    }

    const liveMatchesRef = { current: [] }
    function syncMatches() {
      const combined = new Map(restMatches)
      for (const raw of rawMatches.values()) {
        const match = normalizeMatch(raw)
        if (!match) continue
        const previous = combined.get(match.providerId)
        if (!previous || (match.changeTs ?? 0) >= (previous.changeTs ?? 0)) {
          combined.set(match.providerId, match)
        }
      }
      liveMatchesRef.current = [...combined.values()]
      if (!disposed) setLiveMatches(liveMatchesRef.current)
      syncIncidentSubscriptions()
    }

    function storeIncidents(matchId, incidents, replace) {
      if (disposed) return
      setIncidentsByMatch(previous => {
        const next = { ...previous }
        if (replace) {
          next[matchId] = incidents
        } else {
          const byId = new Map((previous[matchId] ?? []).map(incident => [incident.id, incident]))
          for (const incident of incidents) byId.set(incident.id, incident)
          next[matchId] = [...byId.values()]
        }
        return next
      })
    }

    function receive(frame) {
      if (disposed) return
      lastFrame = Date.now()
      retry = 0
      restBackoff = 0
      setStatus('live')
      setError(null)
      const routed = routeProviderFrame(frame)
      let changed = false
      for (const { id, frame: matchFrame } of routed.matchFrames) {
        const previous = rawMatches.get(id)
        const next = applyMatchFrame(previous, matchFrame)
        if (next && next !== previous) {
          rawMatches.set(id, next)
          changed = true
        }
      }
      if (changed) syncMatches()
      for (const incidentFrame of routed.incidentFrames) {
        storeIncidents(incidentFrame.matchId, incidentFrame.incidents, incidentFrame.replace)
      }
    }

    async function request(path, options = {}) {
      const token = await user.getIdToken()
      const response = await fetch(relayBase + path, {
        ...options,
        headers: { ...options.headers, Authorization: `Bearer ${token}` },
      })
      if (!response.ok) {
        const failure = new Error(`Relais live : HTTP ${response.status}`)
        failure.status = response.status
        throw failure
      }
      return response.json()
    }
    requestRef.current = request

    async function restFallback(force = false) {
      if (disposed || document.visibilityState !== 'visible') return
      const now = Date.now()
      const socketFresh = socket?.readyState === WebSocket.OPEN && now - lastFrame < SOCKET_SILENCE
      if (!force && (socketFresh || now - lastRest < REST_INTERVAL || now < restBackoff)) return
      lastRest = now
      try {
        const body = await request('/api/live')
        if (disposed) return
        restMatches.clear()
        for (const match of body.matches ?? []) {
          if (match?.providerId) restMatches.set(match.providerId, match)
        }
        syncMatches()
        setError(null)

        const active = liveMatchesRef.current
          .filter(match => match.statut === 'EN_COURS')
          .map(match => match.providerId)
          .slice(0, 2)
        await Promise.all(active.map(async id => {
          if (now - (incidentRest.get(id) ?? 0) < REST_INTERVAL) return
          incidentRest.set(id, now)
          try {
            const incidentBody = await request(`/api/match/${id}/incidents`)
            storeIncidents(id, incidentBody.incidents ?? [], true)
          } catch (failure) {
            if (failure.status === 429) restBackoff = Date.now() + 15 * 60_000
            throw failure
          }
        }))
      } catch (failure) {
        if (disposed) return
        if (failure.status === 429) restBackoff = Date.now() + 15 * 60_000
        setError(failure.message)
      }
    }

    function scheduleReconnect() {
      if (disposed) return
      clearTimeout(reconnectTimer)
      const delay = Math.min(30_000, 1000 * 2 ** retry++) + Math.random() * 1000
      reconnectTimer = setTimeout(connect, delay)
    }

    async function connect() {
      if (disposed) return
      setStatus(retry ? 'reconnecting' : 'connecting')
      try {
        const { ticket } = await request('/ws-ticket', { method: 'POST' })
        if (disposed) return
        const url = new URL(`${relayBase}/ws`, window.location.origin)
        url.protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
        url.searchParams.set('ticket', ticket)
        incidentSubscriptions.clear()
        const nextSocket = new WebSocket(url)
        socket = nextSocket
        nextSocket.onopen = () => {
          if (disposed) return
          lastFrame = Date.now()
          retry = 0
          setStatus('live')
          setError(null)
          send({ action: 'subscribe', channel: 'live-scores:rugby' })
          syncIncidentSubscriptions()
        }
        nextSocket.onmessage = event => {
          try { receive(JSON.parse(event.data)) } catch { /* malformed provider frame */ }
        }
        nextSocket.onerror = () => nextSocket.close()
        nextSocket.onclose = () => {
          if (socket === nextSocket) socket = null
          if (!disposed) {
            setStatus('reconnecting')
            scheduleReconnect()
          }
        }
      } catch (failure) {
        if (!disposed) {
          setError(failure.message)
          setStatus('reconnecting')
          scheduleReconnect()
        }
      }
    }

    setLiveMatches([])
    setIncidentsByMatch({})
    setError(null)
    restFallback(true)
    connect()
    pingTimer = setInterval(() => send({ action: 'ping' }), 30_000)
    fallbackTimer = setInterval(() => restFallback(false), 30_000)
    const onVisibility = () => restFallback(false)
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      disposed = true
      requestRef.current = null
      clearTimeout(reconnectTimer)
      clearInterval(pingTimer)
      clearInterval(fallbackTimer)
      document.removeEventListener('visibilitychange', onVisibility)
      if (socket) socket.close()
      socket = null
    }
  }, [user?.uid, profile?.uid, profile?.approved])

  const loadIncidents = useCallback(async providerId => {
    if (!/^\d+$/.test(String(providerId)) || !requestRef.current) return []
    const body = await requestRef.current(`/api/match/${providerId}/incidents`)
    const incidents = body.incidents ?? []
    setIncidentsByMatch(previous => ({ ...previous, [String(providerId)]: incidents }))
    return incidents
  }, [])

  const value = useMemo(() => ({
    liveMatches, incidentsByMatch, status, error, loadIncidents,
  }), [liveMatches, incidentsByMatch, status, error, loadIncidents])

  return <LiveDataContext.Provider value={value}>{children}</LiveDataContext.Provider>
}

export function useLiveData() {
  return useContext(LiveDataContext)
}
