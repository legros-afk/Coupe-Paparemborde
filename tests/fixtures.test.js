import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { RWC2027_FIXTURES } from '../src/data/rwc2027fixtures.js'
import { PLACEHOLDER_NAMES, isPlaceholderCode } from '../src/data/placeholders.js'
import { PAR_CODE, nom } from '../src/data/countries.js'
import {
  buildMatch, matchDocId, planFixtureImport,
} from '../src/utils/buildMatch.js'

const expected = JSON.parse(readFileSync(new URL('./fixtures/rwc2027-expected.json', import.meta.url), 'utf8'))
const actual = RWC2027_FIXTURES.map(f => ({
  sourceId: f.wikiSourceId,
  phase: f.phase,
  group: f.groupe,
  homeCode: f.homeTeamCode,
  awayCode: f.awayTeamCode,
  homeName: f.homeTeamName ?? null,
  awayName: f.awayTeamName ?? null,
  timestamp: f.dateTimestamp,
  stadium: f.stade,
  city: f.ville,
  sportsDbId: f.sportsDbId,
}))
const expectedComparable = expected.map(({ sourcePage, stage, ...row }) => row)

test('all 52 generated fixtures exactly match the verified Wikipedia/provider snapshot', () => {
  assert.equal(RWC2027_FIXTURES.length, 52)
  assert.deepEqual(actual, expectedComparable)
  assert.equal(new Set(RWC2027_FIXTURES.map(f => f.wikiSourceId)).size, 52)
  assert.equal(new Set(RWC2027_FIXTURES.map(f => matchDocId(buildMatch(f)))).size, 52)
})

test('phase counts, 32 qualifier slots, 24 real teams and 36 provider IDs are complete', () => {
  const count = phase => RWC2027_FIXTURES.filter(f => f.phase === phase).length
  assert.deepEqual({
    pool: count('PHASE_DE_POULES'), r16: count('HUITIEMES'), qf: count('QUARTS'),
    sf: count('DEMIS'), bronze: count('TROISIEME_PLACE'), final: count('FINALE'),
  }, { pool: 36, r16: 8, qf: 4, sf: 2, bronze: 1, final: 1 })

  const built = RWC2027_FIXTURES.map(buildMatch)
  assert.equal(built.filter(m => m.homePlaceholder).length + built.filter(m => m.awayPlaceholder).length, 32)
  assert.equal(Object.keys(PLACEHOLDER_NAMES).length, 32)
  const realCodes = new Set(RWC2027_FIXTURES.flatMap(f => [f.homeTeamCode, f.awayTeamCode]).filter(code => !isPlaceholderCode(code)))
  assert.equal(realCodes.size, 24)
  assert.ok([...realCodes].every(code => PAR_CODE[code]))
  assert.ok(realCodes.has('JAP') && realCodes.has('TON'))
  assert.ok(!realCodes.has('JPN') && !realCodes.has('TGA'))
  assert.equal(new Set(RWC2027_FIXTURES.map(f => f.sportsDbId).filter(Boolean)).size, 36)
})

test('the three historical fixture errors stay corrected', () => {
  const byPair = (home, away) => RWC2027_FIXTURES.find(f => f.homeTeamCode === home && f.awayTeamCode === away)
  assert.equal(byPair('NZL', 'AUS').dateTimestamp, 1823062200000)
  assert.equal(byPair('NZL', 'AUS').sportsDbId, '16248078')
  assert.equal(byPair('AUS', 'NZL'), undefined)
  assert.equal(byPair('IRE', 'SCO').dateTimestamp, 1823161500000)
  assert.equal(byPair('FRA', 'USA').dateTimestamp, 1822463100000)
})

test('placeholder names are French and invalid pool placeholders are rejected', () => {
  const qf = RWC2027_FIXTURES.find(f => f.phase === 'QUARTS')
  const match = buildMatch(qf)
  assert.equal(match.homeTeamName, nom(qf.homeTeamCode))
  assert.match(match.homeTeamName, /^Vainqueur/)
  assert.throws(() => buildMatch({ ...qf, phase: 'PHASE_DE_POULES' }), /qualifié générique/)
  assert.throws(() => buildMatch({ ...qf, awayTeamCode: 'XXX' }), /inconnu/)
})

test('reimport corrects legacy NZL-AUS orientation without duplicating or erasing the result', () => {
  const fixture = RWC2027_FIXTURES.find(f => f.homeTeamCode === 'NZL' && f.awayTeamCode === 'AUS')
  const legacy = {
    id: 'legacy-nz-aus',
    ...buildMatch({ ...fixture, homeTeamCode: 'AUS', awayTeamCode: 'NZL', wikiSourceId: '', sportsDbId: '' }),
    homeScore: 12, awayScore: 7, statut: 'TERMINE', manualNote: 'keep',
  }
  const [operation] = planFixtureImport([legacy], [fixture])
  assert.equal(operation.isNew, false)
  assert.equal(operation.id, 'legacy-nz-aus')
  assert.equal(operation.changed, true)
  assert.equal(operation.data.homeTeamCode, 'NZL')
  assert.equal(operation.data.awayTeamCode, 'AUS')
  assert.equal(operation.data.homeScore, 12)
  assert.equal(operation.data.awayScore, 7)
  assert.equal(operation.data.statut, 'TERMINE')
  assert.equal(operation.data.manualNote, 'keep')
  assert.equal(planFixtureImport([{ ...legacy, ...operation.data }], [fixture])[0].changed, false)
})

test('resolving a qualifier keeps its stable document ID and preserves live state', () => {
  const fixture = RWC2027_FIXTURES.find(f => f.phase === 'QUARTS')
  const placeholder = buildMatch(fixture)
  const id = matchDocId(placeholder)
  const existing = { id, ...placeholder, homeScore: 3, awayScore: 3, statut: 'EN_COURS' }
  const resolved = {
    ...fixture, homeTeamCode: 'FRA', awayTeamCode: 'ENG',
    homeTeamName: undefined, awayTeamName: undefined,
  }
  assert.equal(matchDocId(buildMatch(resolved)), id)
  const [operation] = planFixtureImport([existing], [resolved])
  assert.equal(operation.id, id)
  assert.equal(operation.isNew, false)
  assert.equal(operation.data.homeTeamCode, 'FRA')
  assert.equal(operation.data.awayTeamCode, 'ENG')
  assert.equal(operation.data.homeTeamName, 'France')
  assert.equal(operation.data.awayTeamName, 'Angleterre')
  assert.equal(operation.data.homePlaceholder, false)
  assert.equal(operation.data.homeScore, 3)
  assert.equal(operation.data.awayScore, 3)
  assert.equal(operation.data.statut, 'EN_COURS')
})

test('Wikipedia attribution and license are shipped with the derived fixture data', () => {
  const attribution = readFileSync(new URL('../ATTRIBUTION.md', import.meta.url), 'utf8')
  assert.match(attribution, /CC BY-SA 4\.0/)
  assert.match(attribution, /https:\/\/en\.wikipedia\.org\/wiki\/2027_Rugby_World_Cup/)
  assert.match(attribution, /https:\/\/creativecommons\.org\/licenses\/by-sa\/4\.0\//)
})
