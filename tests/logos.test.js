import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { LOGO_CODES, logoUrl, logoBacking } from '../src/data/logos.js'
import { PAR_CODE } from '../src/data/countries.js'
import { RWC2027_FIXTURES } from '../src/data/rwc2027fixtures.js'
import '../src/data/rugbyTeams.js'

const fixtureCodes = new Set(
  RWC2027_FIXTURES.flatMap(fixture => [fixture.homeTeamCode, fixture.awayTeamCode])
    .filter(code => PAR_CODE[code])
)

test('React crest map covers exactly the 24 fixture teams', () => {
  assert.equal(fixtureCodes.size, 24)
  assert.deepEqual(LOGO_CODES, fixtureCodes)
  assert.deepEqual(LOGO_CODES, new Set(Object.keys(globalThis.RugbyTeams.teams)))
  assert.equal(LOGO_CODES.has('NAM'), false)
  assert.equal(logoUrl('NAM'), null)
  assert.equal(logoBacking('NAM'), null)
})

test('every React crest is byte-identical to its reviewed local source', () => {
  const publicDir = new URL('../public/logos/', import.meta.url)
  const prototypeDir = new URL('../prototype/union-logos/', import.meta.url)
  const expectedFiles = []

  for (const code of LOGO_CODES) {
    const url = logoUrl(code)
    assert.match(url, new RegExp(`^/logos/${code}[.](svg|png)$`))
    const file = url.slice('/logos/'.length)
    expectedFiles.push(file)
    const integrated = readFileSync(new URL(file, publicDir))
    const reviewed = readFileSync(new URL(file, prototypeDir))
    assert.ok(integrated.equals(reviewed), `${code} differs from reviewed source`)
  }

  const actualFiles = readdirSync(publicDir).filter(file => /[.](svg|png)$/.test(file))
  assert.deepEqual(actualFiles.sort(), expectedFiles.sort())
})

test('crest backing matches the reviewed light and dark treatment', () => {
  for (const code of LOGO_CODES) {
    const expected = ['GEO', 'SCO', 'URU'].includes(code) ? '#13294b' : '#ffffff'
    assert.equal(logoBacking(code), expected, code)
  }
})

test('integrated attribution travels with the assets and retains deployment restrictions', () => {
  const credits = readFileSync(new URL('../public/logos/ATTRIBUTION.md', import.meta.url), 'utf8')
  for (const code of LOGO_CODES) assert.ok(credits.includes(`${code}.`), code)
  assert.match(credits, /No public distribution, deployment or commercial use/)
  assert.match(credits, /separate explicit approval and rights review/)
  assert.ok(credits.includes('ZIM.png — Flo-supplied via Discord; original source not provided'))
})
