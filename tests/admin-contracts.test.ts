import { test } from 'node:test'
import assert from 'node:assert/strict'
import { canManage, captureSecurityToken, invitationStatus, reasonValid, validPassword, validUsername, type Invitation } from '../src/lib/admin/contracts.ts'
test('admin access matches server permission rather than a role label', () => {
  assert.equal(canManage({ role: 'admin' }), false)
  assert.equal(canManage({ role: { name: 'admin', actions: [] } }), false)
  assert.equal(canManage({ role: { name: 'operations', actions: ['manage:any'] } }), true)
  assert.equal(canManage(null), false)
})
test('password policy enforces bcrypt byte boundaries, including unicode', () => {
  assert.equal(validPassword('a'.repeat(11)), false)
  assert.equal(validPassword('a'.repeat(12)), true)
  assert.equal(validPassword('a'.repeat(72)), true)
  assert.equal(validPassword('a'.repeat(73)), false)
  assert.equal(validPassword('😀'.repeat(18)), true)
  assert.equal(validPassword('😀'.repeat(19)), false)
})
test('only pending lifecycle states derive expiry; consumed/revoked history stays intact', () => {
  const invite = { state: 'sent', expiresAt: new Date(1000).toISOString() } as Invitation
  assert.equal(invitationStatus(invite, 999), 'sent')
  assert.equal(invitationStatus(invite, 1000), 'expired')
  assert.equal(invitationStatus({ ...invite, state: 'accepted' }, 2000), 'accepted')
  assert.equal(invitationStatus({ ...invite, state: 'revoked' }, 2000), 'revoked')
})
test('tokens are validated and removed from history, preserving route/query', () => {
  let url = ''
  const token = 'a'.repeat(64)
  assert.equal(captureSecurityToken({ pathname: '/auth/reset-password', search: '?flow=recovery', hash: '#token=' + token }, value => { url = value }), token)
  assert.equal(url, '/auth/reset-password?flow=recovery')
  assert.equal(captureSecurityToken({ pathname: '/', search: '', hash: '#token=bad' }, value => { url = value }), '')
  assert.equal(url, '/')
})
test('usernames and audit reasons follow backend constraints', () => {
  assert.equal(validUsername('trainer.test_1'), true)
  assert.equal(validUsername('a b'), false)
  assert.equal(validUsername('a'.repeat(61)), false)
  assert.equal(reasonValid('  ok  '), false)
  assert.equal(reasonValid(' Legitimate change '), true)
  assert.equal(reasonValid('a'.repeat(501)), false)
})
