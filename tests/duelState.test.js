import test from 'node:test'
import assert from 'node:assert/strict'
import { canShowDuel, duelPose, duelText, reduceDuelState, scoreLeader } from '../src/utils/duelState.js'

const names = { homeName: 'Lou', awayName: 'Malo' }
const match = (homeScore, awayScore, extra = {}) => ({
  id: 'fra-ire', homeTeamCode: 'FRA', awayTeamCode: 'IRE', statut: 'EN_COURS', homeScore, awayScore, ...extra,
})
const incident = (extra = {}) => ({
  id: 'try-1', type: 'try', label: 'Essai', side: 'home', scoring: true,
  homeScoreAfter: 5, awayScoreAfter: 0, minute: 12, ...extra,
})
const initial = (value, options) => reduceDuelState(null, value, { initialLoad: true, ...options })

test('missing owners and identical accounts never create a two-person duel', () => {
  assert.equal(canShowDuel(null, { uid: 'b' }), false)
  assert.equal(canShowDuel({ uid: 'a' }, null), false)
  assert.equal(canShowDuel({ uid: 'a' }, { uid: 'a' }), false)
  assert.equal(canShowDuel({ uid: 'a' }, { uid: 'b' }), true)
  assert.equal(scoreLeader(null, 0), null)
  assert.equal(scoreLeader(4, 4), 'tie')
})

test('first observed scores are a silent baseline, including ties and full time', () => {
  const kickoff = initial(match(0, 0))
  assert.equal(kickoff.animate, false)
  assert.equal(kickoff.announce, false)
  assert.equal(duelPose(kickoff, 'home'), 'pass')
  assert.equal(duelText(kickoff, names).title, 'Coup d’envoi !')
  const tie = initial(match(12, 12))
  assert.equal(duelText(tie, names).title, 'Égalité !')
  const final = initial(match(20, 10, { statut: 'TERMINE' }))
  assert.equal(final.animate, false)
  assert.equal(duelPose(final, 'home'), 'win')
  assert.equal(duelPose(final, 'away'), 'support')
  assert.equal(duelText(final, names).title, 'Victoire de Lou !')
})

test('a verified try credits its family scorer and animates once', () => {
  const previous = initial(match(0, 0))
  const next = reduceDuelState(previous, match(5, 0, { incidents: [incident()] }))
  assert.equal(next.event.id, 'try-1')
  assert.equal(next.event.points, 5)
  assert.equal(next.animate, true)
  assert.equal(duelPose(next, 'home'), 'try')
  assert.equal(duelPose(next, 'away'), 'support')
  assert.deepEqual(duelText(next, names).eyebrow, 'Essai · Lou +5')
  assert.match(duelText(next, names).announcement, /France 5, Irlande 0/)
  assert.strictEqual(reduceDuelState(next, match(5, 0, { incidents: [incident()] })), next)
})

test('a chaser can score while the other family member remains in front', () => {
  const previous = initial(match(10, 0))
  const next = reduceDuelState(previous, match(10, 5, { incidents: [incident({ side: 'away', homeScoreAfter: 10, awayScoreAfter: 5 })] }))
  assert.equal(next.leader, 'home')
  assert.equal(next.event.side, 'away')
  assert.equal(duelText(next, names).eyebrow, 'Essai · Malo +5')
  assert.equal(duelText(next, names).title, 'Lou en tête !')
})

test('a verified reversal says who reprend la main', () => {
  const previous = initial(match(5, 0))
  const next = reduceDuelState(previous, match(5, 7, { incidents: [incident({ id: 'pt-1', type: 'penaltyTry', side: 'away', homeScoreAfter: 5, awayScoreAfter: 7 })] }))
  assert.equal(next.leadChange, 'reversal')
  assert.equal(duelText(next, names).title, 'Malo reprend la main !')
})

test('a score delta alone never invents an event; a late exact incident can explain it', () => {
  const previous = initial(match(0, 0))
  const scoreFirst = reduceDuelState(previous, match(5, 0))
  assert.equal(scoreFirst.event, null)
  assert.equal(duelText(scoreFirst, names).eyebrow, 'Score actualisé')
  assert.doesNotMatch(duelText(scoreFirst, names).eyebrow, /Essai/)
  assert.deepEqual(scoreFirst.pendingScores, { homeScore: 0, awayScore: 0 })
  const explained = reduceDuelState(scoreFirst, match(5, 0, { incidents: [incident()] }))
  assert.equal(explained.event.id, 'try-1')
  assert.equal(explained.animate, true)
  assert.equal(explained.pendingScores, null)
})

test('wrong side, points, score-after, missing ID and unknown types are not verified events', () => {
  const previous = initial(match(0, 0))
  const candidates = [
    incident({ side: 'away' }),
    incident({ type: 'conversion', homeScoreAfter: 5 }),
    incident({ homeScoreAfter: 7 }),
    incident({ id: '' }),
    incident({ type: 'tackle' }),
  ]
  for (const item of candidates) {
    const next = reduceDuelState(previous, match(5, 0, { incidents: [item] }))
    assert.equal(next.event, null)
    assert.equal(duelText(next, names).eyebrow, 'Score actualisé')
  }
})

test('manual corrections and regressions settle without motion or historical replay', () => {
  const previous = initial(match(5, 0, { incidents: [incident()] }))
  const corrected = reduceDuelState(previous, match(20, 10, {
    scoreOverride: true,
    incidents: [incident({ id: 'old-try', homeScoreAfter: 20, awayScoreAfter: 10 })],
  }))
  assert.equal(corrected.correction, true)
  assert.equal(corrected.animate, false)
  assert.equal(corrected.event, null)
  assert.equal(duelText(corrected, names).eyebrow, 'Score corrigé')
  assert.ok(corrected.seenEventIds.includes('old-try'))
  const regression = reduceDuelState(previous, match(3, 0))
  assert.equal(regression.correction, true)
  assert.equal(regression.animate, false)
})

test('kick events use posts only when type, side and two-point delta all match', () => {
  const previous = initial(match(5, 0))
  const next = reduceDuelState(previous, match(7, 0, { incidents: [incident({ id: 'conv-1', type: 'conversion', homeScoreAfter: 7, minute: 13 })] }))
  assert.equal(next.event.type, 'conversion')
  assert.equal(duelPose(next, 'home'), 'kick')
  assert.equal(duelPose(next, 'away'), 'support')
  assert.equal(duelText(next, names).eyebrow, 'Transformation · Lou +2')
})

test('full time overrides event poses; late events never replay a finished match', () => {
  const previous = initial(match(5, 0))
  const final = reduceDuelState(previous, match(7, 0, { statut: 'TERMINE', incidents: [incident({ id: 'conv-1', type: 'conversion', homeScoreAfter: 7 })] }))
  assert.equal(final.finalChanged, true)
  assert.equal(final.event, null)
  assert.equal(final.animate, true)
  assert.equal(duelPose(final, 'home'), 'win')
  assert.equal(duelText(final, names).title, 'Victoire de Lou !')
  const late = reduceDuelState(final, match(7, 0, { statut: 'TERMINE', incidents: [incident({ id: 'late', homeScoreAfter: 7 })] }))
  assert.equal(late.animate, false)
  assert.equal(late.event, null)
  const draw = reduceDuelState(initial(match(7, 7)), match(7, 7, { statut: 'TERMINE' }))
  assert.equal(duelPose(draw, 'home'), 'pass')
  assert.equal(duelText(draw, names).title, 'Match nul !')
})

test('reopening a final and changing fixtures are safe baselines', () => {
  const final = initial(match(7, 0, { statut: 'TERMINE' }))
  const reopened = reduceDuelState(final, match(7, 0))
  assert.equal(reopened.correction, true)
  assert.equal(reopened.final, false)
  assert.equal(reopened.animate, false)
  const other = reduceDuelState(reopened, { ...match(0, 0), id: 'other' })
  assert.equal(other.matchId, 'other')
  assert.equal(other.animate, false)
  assert.equal(other.announce, false)
})
