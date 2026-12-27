import test from 'node:test'
import assert from 'node:assert/strict'
import { resolveTheme } from '../src/utils/theme.js'

test('stored theme overrides device preference', () => {
  assert.equal(resolveTheme('dark', false), 'dark')
  assert.equal(resolveTheme('light', true), 'light')
})

test('missing or invalid preferences follow the device', () => {
  assert.equal(resolveTheme(null, false), 'light')
  assert.equal(resolveTheme('invalid', true), 'dark')
})
