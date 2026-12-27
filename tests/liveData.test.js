import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { RWC2027_FIXTURES as fixtures } from '../src/data/rwc2027fixtures.js'
import { normalizeMatch, normalizeIncidents, reconcileMatch, applyMatchFrame, mergeLiveMatch, routeProviderFrame } from '../src/utils/liveData.js'
const pack = JSON.parse(readFileSync(new URL('./fixtures/live/rugby.json', import.meta.url)))

test('club snapshot and explicit incidents', () => {
  const m = normalizeMatch(pack.detail)
  assert.deepEqual([m.providerId, m.statut, m.homeScore, m.awayScore], ['16535005', 'EN_COURS', 31, 6])
  const list = normalizeIncidents(pack.club)
  assert.equal(list.length, 32)
  assert.equal(new Set(list.map(i => i.id)).size, 32)
  assert.equal(list.filter(i => i.scoring).length, 11)
  for (const [type, count] of Object.entries({ yellow: 2, substitution: 17, period: 2 })) {
    assert.equal(list.filter(i => i.type === type).length, count)
  }
  const goal = list.find(i => i.scoring)
  assert.deepEqual([goal.label, goal.player, goal.minute, goal.side, goal.homeScoreAfter, goal.awayScoreAfter],
    ['Transformation', 'Thomas Ramos', 67, 'home', 31, 6])
  assert.equal(list[1].playerIn, 'Lukas Amati')
})

test('final, bronze and penalty try', () => {
  const final = normalizeIncidents(pack.final)
  assert.equal(final.find(i => i.type === 'red').player, 'Sam Cane')
  assert.equal(final[0].awayScoreAfter, 12)
  assert.equal(normalizeIncidents(pack.bronze)[0].awayScoreAfter, 26)
  assert.equal(normalizeIncidents(pack.penaltyTry)[0].type, 'penaltyTry')
})

test('36 real pool matches reconcile with sportsDbId and cover all 24 app codes', () => {
  const matches = pack.pool.map(normalizeMatch)
  assert.equal(matches.length, 36)
  assert.equal(new Set(matches.map(m => m.providerId)).size, 36)
  const poolCodes = fixtures.filter(f => f.sportsDbId).flatMap(m => [m.homeTeamCode, m.awayTeamCode])
  assert.deepEqual(new Set(matches.flatMap(m => [m.homeTeamCode, m.awayTeamCode])), new Set(poolCodes))
  assert.ok(matches.every(m => m.statut === 'PLANIFIE'))
  const unmatched = matches.filter(m => !reconcileMatch(m, fixtures))
  assert.deepEqual(unmatched, [])
  const m = matches[0]
  assert.equal(m.dateTimestamp, pack.pool[0].startTimestamp * 1000)
  const f = { ...m, providerId: undefined }
  assert.equal(reconcileMatch(m, [f]), f)
  assert.equal(reconcileMatch(m, [f, m]), m)
  assert.equal(reconcileMatch(m, [{ ...f, dateTimestamp: 0 }]), null)
  assert.equal(reconcileMatch(m, [{ ...m, homeTeamCode: 'A1' }]), null)
  assert.equal(reconcileMatch(m, [{ ...m, homeTeamCode: m.awayTeamCode, awayTeamCode: m.homeTeamCode }]), null)
})

test('replace snapshots, patch absolute fields, reject stale frames', () => {
  const first = applyMatchFrame(null, { type: 'snapshot', data: pack.detail.data })
  const changeTs = first.changeTs + 1
  const update = applyMatchFrame(first, { changeTs, data: { 'homeScore.current': 29, 'status.type': 'finished' } })
  const data = { eventId: first.id, 'changes.changeTimestamp': changeTs, 'homeScore.current': 29 }
  assert.equal(applyMatchFrame(first, { data }).homeScore.current, 29)
  assert.equal(applyMatchFrame(first, { data: { ...data, eventId: pack.pool[0].id } }), first)
  assert.equal(first.homeScore.current, 31)
  assert.equal(update.homeScore.current, 29)
  assert.equal(update.awayScore.current, 6)
  assert.equal(normalizeMatch(update).statut, 'TERMINE')
  assert.equal(applyMatchFrame(update, { type: 'snapshot', data: first }), update)
  assert.equal(applyMatchFrame(update, { changeTs: first.changeTs, data: { 'awayScore.current': 3 } }), update)
  assert.equal(applyMatchFrame({ ...first, extra: true }, { type: 'snapshot', data: first }).extra, undefined)
})

test('provider routing handles real batch snapshots, dotted updates and incident snapshots', () => {
  const batch = routeProviderFrame({ type: 'snapshot', data: { events: pack.pool } })
  assert.equal(batch.matchFrames.length, 36)
  assert.equal(new Set(batch.matchFrames.map(f => f.id)).size, 36)

  const detail = routeProviderFrame({ type: 'snapshot', data: pack.detail.data })
  assert.equal(detail.matchFrames[0].id, '16535005')
  const changeTs = pack.detail.data.event.changeTs + 1
  const update = routeProviderFrame({ type: 'update', changeTs,
    data: { eventId: '16535005', 'homeScore.current': 32, 'status.type': 'inprogress' } })
  assert.equal(update.matchFrames[0].frame.data['homeScore.current'], 32)

  const incidents = routeProviderFrame({ type: 'snapshot', matchId: '16535005', data: { incidents: pack.club.data.incidents } })
  assert.equal(incidents.incidentFrames[0].matchId, '16535005')
  assert.equal(incidents.incidentFrames[0].incidents.length, 32)
  assert.deepEqual(routeProviderFrame({ type: 'welcome', data: { sport: 'rugby' } }), { matchFrames: [], incidentFrames: [] })
})

test('live overlay preserves canonical fixtures and manual admin corrections', () => {
  const fixture = { ...fixtures.find(f => f.sportsDbId === '16248078'), id: 'nzl-aus', homeScore: null, awayScore: null, statut: 'PLANIFIE' }
  const live = { providerId: '16248078', homeTeamCode: 'NZL', awayTeamCode: 'AUS', homeScore: 20, awayScore: 10, statut: 'EN_COURS', changeTs: 42 }
  const merged = mergeLiveMatch(fixture, live, [{ id: 'try-1' }])
  assert.deepEqual([merged.homeScore, merged.awayScore, merged.statut], [20, 10, 'EN_COURS'])
  assert.equal(merged.homeTeamCode, 'NZL')
  assert.equal(merged.dateTimestamp, fixture.dateTimestamp)
  assert.equal(merged.incidents.length, 1)

  const manual = mergeLiveMatch({ ...fixture, homeScore: 99, awayScore: 88, statut: 'TERMINE', scoreOverride: true, statusOverride: true }, live)
  assert.deepEqual([manual.homeScore, manual.awayScore, manual.statut], [99, 88, 'TERMINE'])
  assert.equal(manual.liveScoreLocked, true)
  const reset = mergeLiveMatch({ ...fixture, scoreOverride: false, statusOverride: false }, live)
  assert.deepEqual([reset.homeScore, reset.awayScore, reset.statut], [20, 10, 'EN_COURS'])
  const legacy = mergeLiveMatch({ ...fixture, homeScore: 7, awayScore: 6, statut: 'TERMINE' }, live)
  assert.deepEqual([legacy.homeScore, legacy.awayScore, legacy.statut], [7, 6, 'TERMINE'])
})
