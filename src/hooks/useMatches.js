import { useEffect, useMemo, useRef, useState } from 'react'
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore'
import { db } from '../firebase'
import { COLLECTION_MATCHES } from '../constants'
import { useLiveData } from '../context/LiveDataContext'
import { mergeLiveMatch, reconcileMatch } from '../utils/liveData.js'
import { reduceDuelState } from '../utils/duelState.js'

export function useMatches() {
  const [firestoreMatches, setFirestoreMatches] = useState([])
  const duelStates = useRef(new Map())
  const [error, setError] = useState(null)
  const {
    liveMatches, incidentsByMatch, status: liveStatus,
    error: liveError, loadIncidents,
  } = useLiveData()

  useEffect(() => {
    const q = query(collection(db, COLLECTION_MATCHES), orderBy('dateTimestamp'))
    const unsub = onSnapshot(
      q,
      (snap) => { setError(null); setFirestoreMatches(snap.docs.map(d => ({ id: d.id, ...d.data() }))) },
      (err)  => { console.error('useMatches:', err); setError(err.message) }
    )
    return unsub
  }, [])

  const liveById = useMemo(() => new Map(liveMatches.map(match => [match.providerId, match])), [liveMatches])
  const matches = useMemo(() => firestoreMatches.map(fixture => {
    let live = fixture.sportsDbId ? liveById.get(String(fixture.sportsDbId)) : null
    if (live && !reconcileMatch(live, [fixture])) live = null
    if (!live) live = liveMatches.find(candidate => reconcileMatch(candidate, [fixture])) ?? null
    const incidents = live ? incidentsByMatch[live.providerId] : null
    const merged = mergeLiveMatch(fixture, live, incidents)
    const duel = reduceDuelState(duelStates.current.get(fixture.id), merged)
    duelStates.current.set(fixture.id, duel)
    return { ...merged, duel }
  }), [firestoreMatches, liveMatches, liveById, incidentsByMatch])

  return { matches, storedMatches: firestoreMatches, error, liveStatus, liveError, loadIncidents }
}
