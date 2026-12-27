import test from 'node:test'
import assert from 'node:assert/strict'
import { RWC2027_FIXTURES } from '../src/data/rwc2027fixtures.js'
import { PAR_CODE } from '../src/data/countries.js'
import '../src/data/rugbyTeams.js'

const { teams, resolve } = globalThis.RugbyTeams

test('kits match exactly the 24 fixture codes and local country labels', () => {
  const codes = new Set(RWC2027_FIXTURES.flatMap(f => [f.homeTeamCode, f.awayTeamCode]))
  assert.equal(codes.size, 24)
  assert.deepEqual(new Set(Object.keys(teams)), codes)
  for (const code of codes) {
    const t = resolve(code)
    assert.equal(t.code, code)
    assert.equal(t.name, PAR_CODE[code].nom)
    assert.equal(t.flag, PAR_CODE[code].drapeau)
    if (t.crest.status === 'placeholder') assert.equal(t.crest.path, null)
    else assert.match(t.crest.path, new RegExp(`^union-logos/${code}[.](svg|png)$`))
  }
})

function luminance(hex) {
  const [r, g, b] = hex.slice(1).match(/../g).map(pair => {
    const v = parseInt(pair, 16) / 255
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

test('shirt numbers and edges contrast with every primary including brand', () => {
  for (const { kit, code } of [...Object.values(teams), resolve('?')]) {
    const bg = luminance(kit.primary)
    for (const [key, minimum] of [['text', 4.5], ['outline', 3]]) {
      const fg = luminance(kit[key])
      assert.ok((Math.max(bg, fg) + 0.05) / (Math.min(bg, fg) + 0.05) >= minimum, `${code} ${key}`)
    }
  }
})

test('unknown and incomplete teams use the brand', () => {
  assert.equal(resolve('NAM').code, 'XV')
  const { kit } = teams.FRA
  try {
    teams.FRA.kit = {}
    assert.equal(resolve('FRA'), resolve('NAM'))
  } finally { teams.FRA.kit = kit }
})

test('reference records are separate from permission to show a crest', () => {
  const entries = Object.values(teams)
  const gaps = entries.filter(t => t.crest.referenceSlug === null)
  assert.deepEqual(gaps.map(t => t.code).sort(), ['POR', 'SAM', 'ZIM'])
  const slugs = entries.map(t => t.crest.referenceSlug).filter(Boolean)
  assert.equal(new Set(slugs).size, 21)
  assert.deepEqual(entries.filter(t => t.crest.status !== 'private-prototype'), gaps)
})
