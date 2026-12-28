import test from 'node:test'
import { readFileSync, readdirSync } from 'node:fs'

import assert from 'node:assert/strict'
import { RWC2027_FIXTURES } from '../src/data/rwc2027fixtures.js'
import { PAR_CODE } from '../src/data/countries.js'
import '../src/data/rugbyTeams.js'

const { teams, resolve } = globalThis.RugbyTeams

test('kits match exactly the 24 real fixture codes and local country labels', () => {
  const codes = new Set(RWC2027_FIXTURES.flatMap(f => [f.homeTeamCode, f.awayTeamCode]).filter(code => PAR_CODE[code]))
  assert.equal(codes.size, 24)
  assert.deepEqual(new Set(Object.keys(teams)), codes)
  for (const code of codes) {
    const t = resolve(code)
    assert.equal(t.code, code)
    assert.equal(t.name, PAR_CODE[code].nom)
    assert.equal(t.flag, PAR_CODE[code].drapeau)
    assert.equal(t.crest.status, 'private-prototype')
    assert.match(t.crest.path, new RegExp(`^union-logos/${code}[.](svg|png)$`))
  }
})

test('shirt initials are unique, compact and use clear country codes for Chile and Spain', () => {
  const entries = Object.values(teams)
  const initials = entries.map(team => team.initials)
  assert.equal(new Set(initials).size, 24)
  for (const value of initials) assert.match(value, /^[A-Z]{2,4}$/)
  assert.equal(teams.CHI.initials, 'CHI')
  assert.equal(teams.ESP.initials, 'ESP')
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
  for (const { code, crest } of gaps) assert.equal(crest.path, `union-logos/${code}.png`)
})

test('private prototype has exactly 24 credited, self-contained local images', () => {
  const dir = new URL('../prototype/union-logos/', import.meta.url)
  const credits = readFileSync(new URL('ATTRIBUTION.md', dir), 'utf8')
  const files = readdirSync(dir).filter(file => file !== 'ATTRIBUTION.md')
  const local = Object.values(teams).filter(t => t.crest.status === 'private-prototype')
  assert.equal(local.length, 24)
  assert.ok(credits.includes('[POR.png](https://www.logo.dev/search/brands/fpr.pt)'))
  assert.ok(credits.includes('[SAM.png](https://www.logo.dev/search/brands/samoarugbyunion.com)'))
  assert.ok(credits.includes('ZIM.png — Flo-supplied via Discord; original source not provided'))
  assert.deepEqual(files.map(file => `union-logos/${file}`).sort(), local.map(t => t.crest.path).sort())
  for (const { crest } of local) {
    const file = crest.path.split('/')[1]
    if (!crest.referenceSlug) {
      const png = readFileSync(new URL(file, dir))
      assert.equal(png.readUInt32BE(16), 512)
      assert.equal(png.readUInt32BE(20), 512)
      assert.equal(png[25], 6) // RGBA
    } else assert.ok(credits.includes(`[${file}](https://www.footylogos.com/logos/${crest.referenceSlug}-rugby)`))
    const data = readFileSync(new URL(file, dir))
    if (file.endsWith('.png')) {
      assert.equal(data.subarray(0, 16).toString('hex'), '89504e470d0a1a0a0000000d49484452')
      assert.ok(data.readUInt32BE(16) && data.readUInt32BE(20) && data.includes('IDAT'))
      assert.equal(data.subarray(-8, -4).toString(), 'IEND')
    } else {
      const svg = data.toString()
      assert.match(svg, /<svg\b[^>]*>[\s\S]+<\/svg>/i)
      assert.doesNotMatch(svg, /<(script|foreignObject)\b|\son\w+\s*=|@import|url\(\s*[^#]|(?:href|src)\s*=\s*["'][^#]|<!ENTITY/i)
    }
  }
})
