import test from 'node:test'
import assert from 'node:assert/strict'
import { createDraw } from '../src/utils/draw.js'
import { PAYS } from '../src/data/countries.js'

const codes = Object.freeze(['AUS', 'NZL', 'RSA', 'ENG', 'IRE'])
const members = Object.freeze(['a', 'b'])

test('chaque pays sélectionné apparaît une fois, reliquat compris, sans les exclus', () => {
  const selected = PAYS.slice(1).map(p => p.code)
  for (let count = 1; count <= selected.length; count++) {
    const ids = Array.from({ length: count }, (_, i) => String(i))
    const { assignments, leftovers } = createDraw(selected, ids)
    assert.deepEqual(assignments.map(a => a.uid).sort(), [...ids].sort())
    for (const a of assignments) assert.equal(a.countryCodes.length, Math.floor(selected.length / count))
    assert.equal(leftovers.length, selected.length % count)
    const all = assignments.flatMap(a => a.countryCodes).concat(leftovers)
    assert.deepEqual(all.sort(), [...selected].sort())
  }
})

test('aléa injecté : mélange reproductible des deux listes sans mutation', () => {
  assert.deepEqual(createDraw(codes, members, () => 0), {
    assignments: [
      { uid: 'b', countryCodes: ['NZL', 'RSA'] },
      { uid: 'a', countryCodes: ['ENG', 'IRE'] },
    ],
    leftovers: ['AUS'],
  })
})

test('refuse les listes vides, insuffisantes, invalides ou en double', () => {
  for (const list of [null, [], ['AUS'], ['AUS', 'AUS'], ['AUS', '???']]) {
    assert.throws(() => createDraw(list, members))
  }
  for (const list of [null, [], [' '], [null], ['a', 'a']]) {
    assert.throws(() => createDraw(codes, list))
  }
})

test('refuse un aléa hors intervalle', () => {
  for (const n of [-1, 1, NaN]) assert.throws(() => createDraw(codes, members, () => n), RangeError)
})
