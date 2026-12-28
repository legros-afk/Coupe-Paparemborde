import test from 'node:test'
import assert from 'node:assert/strict'
import { buildRegistrationProfile } from '../src/utils/registration.js'
import { DEFAULT_AVATAR } from '../src/utils/avatar.js'

const base = {
  uid: 'new-user',
  prenom: 'New',
  nom: 'Family',
  email: 'new@example.test',
  inviteCode: 'FAMILLE2027',
  createdAt: 123456,
}

test('valid family-code registration is immediately approved without privileges', () => {
  const profile = buildRegistrationProfile({ ...base, avatar: DEFAULT_AVATAR })
  assert.equal(profile.approved, true)
  assert.equal(profile.isAdmin, false)
  assert.deepEqual(profile.countryCodes, [])
  assert.equal(profile.inviteCode, 'FAMILLE2027')
  assert.equal(profile.createdAt, 123456)
  assert.deepEqual(profile.avatar, DEFAULT_AVATAR)
  assert.equal(Object.hasOwn(profile, 'password'), false)
  assert.equal(Object.hasOwn(profile, 'mdp'), false)
})

test('registration omits an absent or invalid avatar', () => {
  assert.equal(Object.hasOwn(buildRegistrationProfile(base), 'avatar'), false)
  assert.equal(Object.hasOwn(buildRegistrationProfile({ ...base, avatar: { v: 99 } }), 'avatar'), false)
})
