import { nom } from '../data/countries.js'

export const SCORING_POINTS = Object.freeze({
  try: 5,
  conversion: 2,
  penalty: 3,
  threePoints: 3,
  drop: 3,
  penaltyTry: 7,
})

const EVENT_LABELS = Object.freeze({
  try: 'Essai',
  conversion: 'Transformation',
  penalty: 'Pénalité',
  threePoints: 'Pénalité',
  drop: 'Drop',
  penaltyTry: 'Essai de pénalité',
})
const KICK_EVENTS = new Set(['conversion', 'penalty', 'threePoints', 'drop'])
const finiteScore = value => Number.isFinite(value) && value >= 0 ? value : null
const sideKey = side => side === 'home' ? 'homeScore' : 'awayScore'

export function canShowDuel(home, away) {
  return Boolean(home?.uid && away?.uid && home.uid !== away.uid)
}

export function scoreLeader(homeScore, awayScore) {
  const home = finiteScore(homeScore)
  const away = finiteScore(awayScore)
  if (home == null || away == null) return null
  return home === away ? 'tie' : home > away ? 'home' : 'away'
}

function scoresOf(match) {
  const homeScore = finiteScore(match?.homeScore)
  const awayScore = finiteScore(match?.awayScore)
  return homeScore == null || awayScore == null ? null : { homeScore, awayScore }
}

function scoringEvents(match) {
  if (!Array.isArray(match?.incidents)) return []
  return match.incidents.flatMap((incident, order) => {
    const type = incident?.type
    const id = typeof incident?.id === 'string' || typeof incident?.id === 'number' ? String(incident.id) : ''
    if (!id || !Object.hasOwn(SCORING_POINTS, type) || !['home', 'away'].includes(incident?.side)) return []
    return [{ ...incident, id, type, order, points: SCORING_POINTS[type], label: EVENT_LABELS[type] }]
  })
}

function signatureOf(match) {
  return JSON.stringify({
    id: String(match?.id ?? ''),
    teams: [match?.homeTeamCode, match?.awayTeamCode],
    scores: [match?.homeScore, match?.awayScore],
    statut: match?.statut,
    manualUpdatedAt: match?.manualUpdatedAt ?? null,
    overrides: [match?.scoreOverride === true, match?.statusOverride === true],
    incidents: scoringEvents(match).map(event => [event.id, event.type, event.side, event.homeScoreAfter, event.awayScoreAfter]),
  })
}

function matchingEvent(events, before, after) {
  if (!before || !after) return null
  return events.filter(event => {
    if (event.homeScoreAfter !== after.homeScore || event.awayScoreAfter !== after.awayScore) return false
    const expected = { ...before, [sideKey(event.side)]: before[sideKey(event.side)] + event.points }
    return expected.homeScore === after.homeScore && expected.awayScore === after.awayScore
  }).sort((a, b) => (b.minute ?? -1) - (a.minute ?? -1) || b.order - a.order)[0] ?? null
}

function baseline(match, previous = null) {
  const scores = scoresOf(match)
  const leader = scores ? scoreLeader(scores.homeScore, scores.awayScore) : null
  return {
    matchId: String(match?.id ?? ''),
    homeTeamCode: match?.homeTeamCode,
    awayTeamCode: match?.awayTeamCode,
    homeScore: scores?.homeScore ?? null,
    awayScore: scores?.awayScore ?? null,
    statut: match?.statut ?? 'PLANIFIE',
    manualUpdatedAt: match?.manualUpdatedAt ?? null,
    leader,
    leadChange: 'initial',
    final: Boolean(scores && match?.statut === 'TERMINE'),
    event: null,
    seenEventIds: scoringEvents(match).map(event => event.id),
    pendingScores: null,
    revision: (previous?.revision ?? -1) + 1,
    animate: false,
    correction: false,
    scoreChanged: false,
    finalChanged: false,
    announce: false,
    signature: signatureOf(match),
  }
}

// Pure snapshot reducer. Generic score changes never invent a scoring-event label.
// A late incident may explain a pending score, but only with exact ID/side/points/score-after evidence.
export function reduceDuelState(previous, match, { initialLoad = false } = {}) {
  if (!match || typeof match !== 'object') return previous ?? baseline({})
  const signature = signatureOf(match)
  const sameFixture = previous && previous.matchId === String(match.id ?? '') &&
    previous.homeTeamCode === match.homeTeamCode && previous.awayTeamCode === match.awayTeamCode
  if (!sameFixture) return baseline(match, previous)
  if (previous.signature === signature) return previous

  const scores = scoresOf(match)
  const firstScores = previous.homeScore == null && scores != null
  if (initialLoad || firstScores) return baseline(match, previous)

  const before = previous.homeScore == null ? null : { homeScore: previous.homeScore, awayScore: previous.awayScore }
  const scoresChanged = JSON.stringify(before) !== JSON.stringify(scores)
  const previousFinal = previous.final
  const final = Boolean(scores && match.statut === 'TERMINE')
  const finalChanged = previousFinal !== final
  const regression = Boolean(before && scores && (scores.homeScore < before.homeScore || scores.awayScore < before.awayScore))
  const correction = match.scoreOverride === true || match.statusOverride === true || regression ||
    (previousFinal && !final) || (before && !scores)
  const leader = scores ? scoreLeader(scores.homeScore, scores.awayScore) : null
  const leadChange = correction ? 'correction' : leader === previous.leader ? 'held' :
    leader !== 'tie' && previous.leader && previous.leader !== 'tie' ? 'reversal' :
      leader !== 'tie' && previous.leader === 'tie' ? 'take-lead' : 'held'

  const currentEvents = scoringEvents(match)
  const unseen = currentEvents.filter(event => !previous.seenEventIds.includes(event.id))
  const pendingBase = scoresChanged ? before : previous.pendingScores
  let event = correction || final ? null : matchingEvent(unseen, pendingBase, scores)
  let seenEventIds = [...previous.seenEventIds]
  if (event) seenEventIds.push(event.id)
  if (correction || final) {
    for (const item of currentEvents) if (!seenEventIds.includes(item.id)) seenEventIds.push(item.id)
    event = null
  }

  const animate = !correction && Boolean(scoresChanged || finalChanged || event)
  const pendingScores = correction || final || event ? null : scoresChanged ? before : previous.pendingScores
  return {
    ...previous,
    homeScore: scores?.homeScore ?? null,
    awayScore: scores?.awayScore ?? null,
    statut: match.statut ?? previous.statut,
    manualUpdatedAt: match.manualUpdatedAt ?? null,
    leader,
    leadChange,
    final,
    event,
    seenEventIds,
    pendingScores,
    revision: previous.revision + 1,
    animate,
    correction: Boolean(correction),
    scoreChanged: scoresChanged,
    finalChanged,
    announce: true,
    signature,
  }
}

export function duelPose(state, side) {
  if (!state) return 'support'
  if (state.event && !state.final) {
    if (side !== state.event.side) return 'support'
    return KICK_EVENTS.has(state.event.type) ? 'kick' : 'try'
  }
  if (state.final) {
    if (state.leader === 'tie') return 'pass'
    return side === state.leader ? 'win' : 'support'
  }
  if (state.leader === 'tie') return 'pass'
  return side === state.leader ? 'carry' : 'support'
}

export function duelText(state, { homeName = 'Domicile', awayName = 'Extérieur' } = {}) {
  if (!state) return { eyebrow: '', title: '', announcement: '' }
  const names = { home: homeName, away: awayName }
  const homeCountry = nom(state.homeTeamCode) || state.homeTeamCode || 'Domicile'
  const awayCountry = nom(state.awayTeamCode) || state.awayTeamCode || 'Extérieur'
  const score = `${homeCountry} ${state.homeScore ?? '–'}, ${awayCountry} ${state.awayScore ?? '–'}`
  let title = 'À venir'
  if (state.final) {
    title = state.leader === 'tie' ? 'Match nul !' : state.leader ? `Victoire de ${names[state.leader]} !` : 'Match terminé'
  } else if (state.leader === 'tie') {
    title = state.homeScore === 0 && state.awayScore === 0 ? 'Coup d’envoi !' : 'Égalité !'
  } else if (state.leader) {
    const verb = state.leadChange === 'reversal' ? 'reprend la main' : state.leadChange === 'take-lead' ? 'passe en tête' : 'en tête'
    title = `${names[state.leader]} ${verb} !`
  }
  let eyebrow = ''
  if (state.correction) eyebrow = 'Score corrigé'
  else if (state.finalChanged) eyebrow = 'Fin du match'
  else if (state.event) eyebrow = `${state.event.label} · ${names[state.event.side]} +${state.event.points}`
  else if (state.scoreChanged) eyebrow = 'Score actualisé'
  return {
    eyebrow,
    title,
    announcement: state.announce ? `${eyebrow ? `${eyebrow}. ` : ''}${title} ${score}` : '',
  }
}
