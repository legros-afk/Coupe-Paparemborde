import test from 'node:test'
import assert from 'node:assert/strict'
import { selectDashboardMatches } from '../src/utils/dashboardMatches.js'

const match = (id, statut, homeTeamCode = 'AUS', awayTeamCode = 'NZL') => ({
  id, statut, homeTeamCode, awayTeamCode,
})

test('dashboard upcoming excludes live matches and cards already shown as duels', () => {
  const matches = [
    match('live-duel', 'EN_COURS', 'ENG', 'IRE'),
    match('planned-duel', 'PLANIFIE', 'FRA', 'ENG'),
    match('live-other', 'EN_COURS'),
    match('planned-other', 'PLANIFIE'),
    match('finished', 'TERMINE'),
  ]
  const codeVersUser = { ENG: { uid: 'sarah' }, IRE: { uid: 'henry' }, FRA: { uid: 'flo' } }

  const { visibleDuels, upcoming } = selectDashboardMatches(matches, codeVersUser)

  assert.deepEqual(visibleDuels.map(item => item.id), ['live-duel', 'planned-duel'])
  assert.deepEqual(upcoming.map(item => item.id), ['planned-other'])
  assert.ok(upcoming.every(item => item.statut === 'PLANIFIE'))
  assert.equal(upcoming.some(item => visibleDuels.some(duel => duel.id === item.id)), false)
})

test('dashboard keeps section limits and can surface a later planned duel once', () => {
  const matches = Array.from({ length: 9 }, (_, index) =>
    match(`match-${index}`, 'PLANIFIE', `HOME${index}`, 'NZL')
  )
  const codeVersUser = Object.fromEntries(
    matches.map((item, index) => [item.homeTeamCode, { uid: `user-${index}` }])
  )

  const { visibleDuels, upcoming } = selectDashboardMatches(matches, codeVersUser)

  assert.equal(visibleDuels.length, 3)
  assert.equal(upcoming.length, 5)
  assert.deepEqual(upcoming.map(item => item.id), ['match-3', 'match-4', 'match-5', 'match-6', 'match-7'])
  assert.equal(new Set([...visibleDuels, ...upcoming].map(item => item.id)).size, 8)
})
