import test from 'node:test'
import assert from 'node:assert/strict'
import { RWC2027_FIXTURES } from '../src/data/rwc2027fixtures.js'
import { normalizeVenue, resolveVenue, VENUES } from '../src/data/venues.js'

test('all 52 fixtures resolve to one of the eight illustrated venues', () => {
  assert.equal(RWC2027_FIXTURES.length, 52)
  const resolved = RWC2027_FIXTURES.map(match => resolveVenue(match.stade, match.ville))
  assert.deepEqual([...new Set(resolved.map(venue => venue.key))].sort(), Object.keys(VENUES).sort())
  assert.ok(resolved.every(venue => venue.key !== 'generic'))
})

test('current and historical venue names resolve without changing fixture text', () => {
  const aliases = [
    ['Optus Stadium', 'Perth', 'perth'],
    ['Accor Stadium', 'Sydney', 'stadium-australia'],
    ['Queensland Country Bank Stadium', 'Townsville', 'townsville'],
    ['Marvel Stadium', 'Melbourne', 'docklands'],
    ['Lang Park', 'Brisbane', 'brisbane'],
    ['Suncorp Stadium', 'Brisbane', 'brisbane'],
    ['Allianz Stadium', 'Sydney', 'sydney-football'],
    ['McDonald Jones Stadium', 'Newcastle', 'newcastle'],
  ]
  for (const [stade, ville, expected] of aliases)
    assert.equal(resolveVenue(stade, ville).key, expected)
})

test('Sydney aliases stay distinct and unknown venues retain their labels', () => {
  assert.equal(resolveVenue('Stadium Australia', 'Sydney').key, 'stadium-australia')
  assert.equal(resolveVenue('Sydney Football Stadium', 'Sydney').key, 'sydney-football')
  assert.deepEqual(resolveVenue('Stade du Family', ' somewhere '), {
    key: 'generic', name: 'Stade du Family', city: ' somewhere ',
  })
  assert.equal(resolveVenue('A New Ground', 'Perth').key, 'generic')
  assert.equal(resolveVenue('', 'Perth').key, 'perth')
  assert.deepEqual(resolveVenue(), { key: 'generic', name: 'Stade', city: '' })
})

test('venue normalization handles case, accents and punctuation', () => {
  assert.equal(normalizeVenue('  Adélaïde-Oval  '), 'adelaide oval')
  assert.equal(normalizeVenue('McDonald Jones Stadium'), 'mcdonald jones stadium')
})
