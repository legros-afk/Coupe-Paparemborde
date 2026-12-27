const teams = new Set('AUS HKG NZL CHI RSA ITA GEO ROM FIJ ESP ARG CAN SCO URU IRE POR FRA USA JAP SAM WAL ZIM ENG TON'.split(' '))
const aliases = new Map(Object.entries({ JPN: 'JAP', TGA: 'TON', HKO: 'HKG', IRL: 'IRE', ROU: 'ROM' }))
const statuses = new Map(Object.entries({ notstarted: 'PLANIFIE', inprogress: 'EN_COURS', finished: 'TERMINE' }))
const number = value => Number.isFinite(value) ? value : null

export function teamCode(value) {
  const code = String(value ?? '').trim().toUpperCase()
  return aliases.get(code) ?? (/^[A-Z]{3}$/.test(code) ? code : null)
}

export function normalizeMatch(input) {
  const body = input?.data ?? input
  const e = body?.event ?? body
  if (!/^\d+$/.test(String(e?.id))) return null
  return {
    providerId: String(e.id),
    homeTeamCode: teamCode(e.homeTeam?.nameCode), awayTeamCode: teamCode(e.awayTeam?.nameCode),
    statut: statuses.get(e.status?.type) ?? null,
    dateTimestamp: Number.isFinite(e.startTimestamp) ? e.startTimestamp * 1000 : null,
    homeScore: number(e.homeScore?.current), awayScore: number(e.awayScore?.current),
    changeTs: number(e.changeTs ?? e.changes?.changeTimestamp),
  }
}

export function reconcileMatch(match, fixtures, toleranceMs = 15 * 60_000) {
  if (!match || !teams.has(match.homeTeamCode) || !teams.has(match.awayTeamCode)) return null
  const same = f => f.homeTeamCode === match.homeTeamCode && f.awayTeamCode === match.awayTeamCode
  const ids = fixtures.filter(f => f.providerId != null && String(f.providerId) === match.providerId)
  if (ids.length) return ids.length === 1 && same(ids[0]) ? ids[0] : null
  const candidates = fixtures.filter(f => f.providerId == null && same(f) &&
    Number.isFinite(f.dateTimestamp) && Number.isFinite(match.dateTimestamp) &&
    Math.abs(f.dateTimestamp - match.dateTimestamp) <= toleranceMs)
  return candidates.length === 1 ? candidates[0] : null
}

const goals = new Map(Object.entries({
  try: ['try', 'Essai'], twopoints: ['conversion', 'Transformation'], conversion: ['conversion', 'Transformation'],
  threepoints: ['threePoints', 'Pénalité ou drop'], penalty: ['penalty', 'Pénalité'],
  drop: ['drop', 'Drop'], dropgoal: ['drop', 'Drop'], penaltytry: ['penaltyTry', 'Essai de pénalité'],
}))
const periods = new Map([['HT', 'Mi-temps'], ['FT', 'Fin du match'], ['Second half', 'Deuxième mi-temps'], ['First half', 'Première mi-temps']])

export function normalizeIncident(i) {
  if (!i || i.rescinded) return null
  const kind = i.incidentType
  const cls = String(i.incidentClass || i.from || '').toLowerCase()
  let event
  if (kind === 'goal') event = goals.get(cls === 'threepoints' && i.from ? i.from.toLowerCase() : cls) ?? goals.get(cls)
  if (kind === 'card' && cls === 'yellow') event = ['yellow', 'Carton jaune']
  if (kind === 'card' && cls === 'red') event = ['red', 'Carton rouge']
  if (kind === 'substitution') event = ['substitution', 'Remplacement']
  if (kind === 'period') event = ['period', periods.get(i.text) ?? 'Période']
  if (!event) return null
  const [type, label] = event
  const side = typeof i.isHome === 'boolean' ? (i.isHome ? 'home' : 'away') : null
  const player = i.player?.name ?? null
  const playerIn = i.playerIn?.name ?? null
  const playerOut = i.playerOut?.name ?? null
  const id = `${kind}:${i.id ?? JSON.stringify([type, i.text, i.time, side, player, playerIn, playerOut])}`
  return { id, type, label, side, minute: number(i.time), player, playerIn, playerOut,
    scoring: kind === 'goal', homeScoreAfter: number(i.homeScore), awayScoreAfter: number(i.awayScore) }
}

export function normalizeIncidents(input) {
  const data = input?.data ?? input
  return (data?.incidents ?? data).map(normalizeIncident).filter(Boolean)
}

// One raw event per reducer. Only allow named paths; never traverse arbitrary network keys.
export function applyMatchFrame(previous, frame) {
  const data = frame.data ?? frame
  const fields = data.event ?? data.changes ?? data
  const snapshot = frame.type === 'snapshot'
  const event = data.event ?? data
  const id = event.id ?? data.eventId ?? data.matchId ?? frame.eventId ?? frame.matchId ?? previous?.id
  const ts = number(frame.changeTs ?? data.changeTs ?? fields['changes.changeTimestamp'] ?? event.changes?.changeTimestamp)
  if (previous && (String(previous.id) !== String(id) ||
      (previous.changeTs != null && (ts == null || ts < previous.changeTs)))) return previous
  if (snapshot) return { ...event, id, changeTs: ts }
  if (!previous) return null
  const next = { ...previous, changeTs: ts }
  for (const path of ['homeScore.current', 'awayScore.current', 'status.type', 'homeTeam.nameCode', 'awayTeam.nameCode']) {
    const [group, key] = path.split('.')
    if (Object.hasOwn(fields, path)) next[group] = { ...previous[group], [key]: fields[path] }
  }
  if (Object.hasOwn(fields, 'startTimestamp')) next.startTimestamp = fields.startTimestamp
  return next
}
