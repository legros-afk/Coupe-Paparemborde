import test from 'node:test'
import assert from 'node:assert/strict'
import {
  AVATAR_DETAILS, AVATAR_GROUPS, AVATAR_KEYS, DEFAULT_AVATAR,
  HAIR_COLORS, HAIR_CUTS, SKIN_TONES, parseAvatar, randomAvatar,
} from '../src/utils/avatar.js'

test('default avatar is a complete frozen v1 player', () => {
  assert.ok(Object.isFrozen(DEFAULT_AVATAR))
  assert.deepEqual(parseAvatar(DEFAULT_AVATAR), { v: 1, skin: 2, cut: 'wave', hair: 'ink', detail: 'specs' })
  assert.deepEqual(AVATAR_KEYS, ['v', 'skin', 'cut', 'hair', 'detail'])
})

test('palette and option order matches the reviewed prototype', () => {
  assert.deepEqual(SKIN_TONES, ['#ffdfc5', '#f5bc91', '#db925d', '#ae6443', '#84462e', '#603627'])
  assert.deepEqual(Object.keys(HAIR_CUTS), ['wave', 'curls', 'crop', 'bare'])
  assert.deepEqual(Object.keys(HAIR_COLORS), ['ink', 'chestnut', 'gold', 'silver'])
  assert.deepEqual(AVATAR_DETAILS, ['none', 'specs', 'tape'])
  assert.deepEqual(AVATAR_GROUPS.skin.labels, ['Porcelaine', 'Pêche', 'Miel', 'Cuivre', 'Acajou', 'Ébène'])
})

test('every documented option combination is accepted', () => {
  for (const skin of AVATAR_GROUPS.skin.values)
    for (const cut of AVATAR_GROUPS.cut.values)
      for (const hair of AVATAR_GROUPS.hair.values)
        for (const detail of AVATAR_GROUPS.detail.values)
          assert.deepEqual(parseAvatar({ v: 1, skin, cut, hair, detail }), { v: 1, skin, cut, hair, detail })
})

test('non-maps and arrays are rejected', () => {
  for (const value of [null, undefined, [], 'avatar', 1, true]) assert.equal(parseAvatar(value), null)
})

test('every required key is mandatory', () => {
  for (const key of AVATAR_KEYS) {
    const value = { ...DEFAULT_AVATAR }
    delete value[key]
    assert.equal(parseAvatar(value), null, key)
  }
})

test('extra keys, URLs, SVG and arbitrary CSS are rejected', () => {
  for (const extra of [
    { extra: true }, { url: 'https://example.test/a.svg' },
    { svg: '<svg onload=alert(1)>' }, { css: 'background:url(javascript:alert(1))' },
  ]) assert.equal(parseAvatar({ ...DEFAULT_AVATAR, ...extra }), null)
})

test('unknown or non-integer versions are rejected', () => {
  for (const v of [0, 2, -1, 1.5, '1', null, undefined]) assert.equal(parseAvatar({ ...DEFAULT_AVATAR, v }), null)
})

test('skin must be an integer within the frozen palette', () => {
  for (const skin of [-1, 6, 1.5, '2', null, undefined, NaN]) assert.equal(parseAvatar({ ...DEFAULT_AVATAR, skin }), null)
})

test('unknown cuts, hair colours and details are rejected', () => {
  for (const [key, values] of Object.entries({
    cut: ['long', '', null, 1, '__proto__'],
    hair: ['blue', '', null, 1, '__proto__'],
    detail: ['hat', '', null, 1, '__proto__'],
  })) for (const value of values) assert.equal(parseAvatar({ ...DEFAULT_AVATAR, [key]: value }), null, `${key}:${value}`)
})

test('parser returns a fresh exact-key object without mutating input', () => {
  const input = { ...DEFAULT_AVATAR }
  const parsed = parseAvatar(input)
  assert.notEqual(parsed, input)
  assert.deepEqual(Object.keys(parsed), AVATAR_KEYS)
  parsed.skin = 5
  assert.equal(input.skin, 2)
  assert.equal(DEFAULT_AVATAR.skin, 2)
})

test('random avatar honors deterministic extremes and clamps random=1', () => {
  assert.deepEqual(randomAvatar(() => 0), { v: 1, skin: 0, cut: 'wave', hair: 'ink', detail: 'none' })
  const last = { v: 1, skin: 5, cut: 'bare', hair: 'silver', detail: 'tape' }
  assert.deepEqual(randomAvatar(() => 0.999999), last)
  assert.deepEqual(randomAvatar(() => 1), last)
})

test('random avatar always returns valid v1 data', () => {
  const values = [0, 0.1, 0.25, 0.5, 0.75, 0.99, 1]
  for (const value of values) assert.ok(parseAvatar(randomAvatar(() => value)))
})
