import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'
const base = 'http://127.0.0.1:4173'
let server, browser
let output = ''
const roles = [
  { _id: '111111111111111111111111', name: 'admin', label: 'Administrator', actions: ['manage:any'] },
  { _id: '222222222222222222222222', name: 'trainer', label: 'Trainer', actions: ['create:course'] },
  { _id: '333333333333333333333333', name: 'student', label: 'Student', actions: [] }
]
const admin = { _id: 'aaaaaaaaaaaaaaaaaaaaaaaa', username: 'admin', email: 'admin@example.test', firstname: 'Admin', role: roles[0], status: 'active' }
const student = { _id: 'bbbbbbbbbbbbbbbbbbbbbbbb', username: 'student', email: 'student@example.test', firstname: 'Student', role: roles[2], status: 'active' }
const password = 'StrongNewPassword42!'
const token = 'a'.repeat(64)
const waitFor = async predicate => {
  for (let i = 0; i < 80; i++) { if (await predicate()) return; await new Promise(resolve => setTimeout(resolve, 250)) }
  throw new Error('Condition did not become true')
}
before(async () => {
  server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', '4173', '--strictPort'], { stdio: ['ignore', 'pipe', 'pipe'] })
  server.stdout.on('data', data => { output += data })
  server.stderr.on('data', data => { output += data })
  await waitFor(async () => { try { return (await fetch(base)).ok } catch { return false } })
  browser = await chromium.launch({ headless: true })
  await mkdir('test-results', { recursive: true })
})
after(async () => { if (browser) await browser.close(); if (server) server.kill(); if (!browser) console.error(output) })
const fixture = async (current = admin) => {
  const context = await browser.newContext()
  const page = await context.newPage()
  const calls = [], errors = []
  page.on('pageerror', error => errors.push(error.message))
  let invites = [], user = { ...student }, resetError = false, expireSession = false
  const list = (data, page = 1, total = data.length, pages = 1) => ({ success: true, data, pagination: { page, limit: 25, total, pages } })
  await page.route('**/api/v1/**', async route => {
    const req = route.request(), url = new URL(req.url()), path = url.pathname.replace('/api/v1', '')
    const body = req.postDataJSON()
    calls.push({ path, method: req.method(), body, search: url.search })
    const reply = (data, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(data) })
    if (path === '/auth/account') return reply(current ? { success: true, data: current } : { success: false, message: 'Sign in required' }, current ? 200 : 401)
    if (path === '/auth/role' || path === '/admin/roles') return reply({ success: true, data: roles })
    if (path === '/admin/users') {
      if (expireSession) return reply({ success: false, message: 'Session expired' }, 401)
      const second = url.searchParams.get('page') === '2'
      return reply(list([{ ...user, email: second ? 'second@example.test' : user.email }], second ? 2 : 1, 2, 2))
    }
    if (/\/admin\/users\/.+\/role$/.test(path)) { user.role = roles.find(role => role._id === body.role); return reply({ success: true, data: user }) }
    if (/\/admin\/users\/.+\/status$/.test(path)) { user.status = body.status; return reply({ success: true, data: user }) }
    if (/\/admin\/users\/.+\/password-reset$/.test(path)) return reply(resetError ? { success: false, message: 'Security email delivery failed; retry the action' } : { success: true, data: {} }, resetError ? 502 : 201)
    if (/\/admin\/users\/.+\/revoke-sessions$/.test(path)) return reply({ success: true, data: user })
    if (path === '/admin/trainer-invitations' && req.method() === 'GET') return reply(list(invites))
    if (path === '/admin/trainer-invitations' && req.method() === 'POST') {
      if (resetError) return reply({ success: false, message: 'Security email delivery is not configured' }, 503)
      invites = [{ ...body, _id: 'cccccccccccccccccccccccc', state: 'sent', createdAt: new Date().toISOString(), expiresAt: new Date(Date.now() + 48 * 3600000).toISOString() }]
      return reply({ success: true, data: invites[0] }, 201)
    }
    if (path.endsWith('/resend') || path.endsWith('/revoke')) { invites[0].state = path.endsWith('/revoke') ? 'revoked' : 'sent'; return reply({ success: true, data: {} }) }
    if (path === '/admin/audit-logs') return reply(list([{ _id: 'event', action: 'user.role_changed', actor: admin._id, target: student._id, details: { reason: 'Trainer onboarding' }, createdAt: new Date().toISOString() }]))
    if (path === '/admin/trainer-invitations/accept' || path === '/admin/security/reset-password') return reply({ success: true, data: { id: student._id } })
    if (path === '/auth/register') return reply({ success: true, user: student }, 201)
    if (path === '/auth/account/update') return reply({ success: true, data: { ...current, ...body } })
    if (path === '/auth/forgot-password' || path === '/auth/update-password' || path === '/auth/log-out') return reply({ success: true, data: {} })
    return reply({ success: true, data: [], stats: {} })
  })
  return { context, page, calls, errors, failEmail: () => { resetError = true }, expire: () => { expireSession = true } }
}

test('users can be searched and paginated; role changes require confirmation and reason', async () => {
  const f = await fixture()
  try {
    await f.page.goto(base + '/admin/user')
    await f.page.getByRole('table', { name: 'User directory' }).waitFor()
    await f.page.getByLabel('Search names, email or username').fill('Student')
    await f.page.getByRole('button', { name: 'Search', exact: true }).click()
    await waitFor(() => f.calls.some(c => c.path === '/admin/users' && c.search.includes('search=Student')))
    await f.page.getByRole('button', { name: 'Go to page 2' }).click()
    await f.page.getByText('second@example.test', { exact: true }).waitFor()
    await f.page.getByRole('button', { name: 'Assign role', exact: true }).click()
    const dialog = f.page.getByRole('dialog')
    assert.equal(await dialog.getByRole('button', { name: 'Confirm action' }).isDisabled(), true)
    await dialog.getByRole('combobox', { name: 'New role' }).click()
    await f.page.getByRole('option', { name: 'Trainer', exact: true }).click()
    await dialog.getByLabel('Reason for this change').fill('Trainer onboarding')
    await dialog.getByRole('button', { name: 'Confirm action' }).click()
    await f.page.getByText(/Assign role completed/).waitFor()
    const call = f.calls.find(c => c.path.endsWith('/role') && c.method === 'PATCH')
    assert.deepEqual(call.body, { role: roles[1]._id, reason: 'Trainer onboarding' })
    await f.page.screenshot({ path: 'test-results/users-desktop.png', fullPage: true })
    assert.deepEqual(f.errors, [])
  } finally { await f.context.close() }
})
test('security actions surface SMTP errors and support suspension and session revocation', async () => {
  const f = await fixture()
  try {
    await f.page.goto(base + '/admin/security')
    await f.page.getByRole('button', { name: 'Password reset', exact: true }).click()
    await f.page.getByRole('dialog').getByLabel('Reason for this change').fill('Account recovery')
    f.failEmail()
    await f.page.getByRole('button', { name: 'Confirm action' }).click()
    await f.page.getByText('Security email delivery failed; retry the action').waitFor()
    assert.equal(f.calls.filter(c => c.path.endsWith('/password-reset')).length, 1)
    await f.page.getByRole('button', { name: 'Cancel', exact: true }).click()
    await f.page.getByRole('button', { name: 'Suspend', exact: true }).click()
    await f.page.getByRole('dialog').getByLabel('Reason for this change').fill('Security review')
    await f.page.getByRole('button', { name: 'Confirm action' }).click()
    await f.page.getByRole('button', { name: 'Reactivate', exact: true }).waitFor()
    await f.page.getByRole('button', { name: 'Revoke sessions', exact: true }).click()
    await f.page.getByRole('dialog').getByLabel('Reason for this change').fill('Session cleanup')
    await f.page.getByRole('button', { name: 'Confirm action' }).click()
    await f.page.getByText(/Revoke all sessions completed/).waitFor()
    assert.equal(f.calls.filter(c => c.path.endsWith('/revoke-sessions')).length, 1)
    assert.deepEqual(f.errors, [])
  } finally { await f.context.close() }
})
test('trainer invitations can be sent, renewed and revoked', async () => {
  const f = await fixture()
  try {
    await f.page.goto(base + '/admin/trainer-invitations')
    await f.page.getByLabel(/^First name/).fill('Trainer')
    await f.page.getByLabel('Trainer email').fill('trainer@example.test')
    await f.page.getByLabel('Reason for invitation').fill('New trainer onboarding')
    await f.page.getByRole('button', { name: 'Send invitation', exact: true }).click()
    await f.page.getByRole('button', { name: 'Resend / renew' }).click()
    await f.page.getByRole('dialog').getByLabel('Reason', { exact: true }).fill('Renew invitation')
    await f.page.getByRole('button', { name: 'Confirm', exact: true }).click()
    await f.page.getByText(/A new invitation was sent/).waitFor()
    await f.page.getByRole('button', { name: 'Revoke', exact: true }).click()
    await f.page.getByRole('dialog').getByLabel('Reason', { exact: true }).fill('Cancel onboarding')
    await f.page.getByRole('button', { name: 'Confirm', exact: true }).click()
    await f.page.getByRole('cell', { name: 'revoked', exact: true }).waitFor()
    assert.equal(f.calls.filter(c => c.path.endsWith('/resend')).length, 1)
    assert.deepEqual(f.errors, [])
    await f.page.screenshot({ path: 'test-results/invitations-desktop.png', fullPage: true })
  } finally { await f.context.close() }
})
test('public invitation page works while signed in, scrubs token and sends it only in the request body', async () => {
  const f = await fixture()
  try {
    await f.page.goto(base + '/auth/accept-trainer-invitation#token=' + token)
    await f.page.getByLabel('Choose a username').fill('newtrainer')
    assert.equal(new URL(f.page.url()).hash, '')
    await f.page.getByLabel(/^New password/).fill(password)
    await f.page.getByLabel('Confirm new password').fill(password)
    await f.page.getByRole('button', { name: 'Create trainer account' }).click()
    await f.page.getByText(/Your trainer account is ready/).waitFor()
    assert.deepEqual(f.calls.find(c => c.path === '/admin/trainer-invitations/accept').body, { token, password, username: 'newtrainer' })
    assert.equal(f.calls.some(c => c.search.includes(token)), false)
    assert.deepEqual(f.errors, [])
  } finally { await f.context.close() }
})
test('reset page supports mobile, rejects missing links, and submits matching passwords', async () => {
  const f = await fixture(null)
  try {
    await f.page.setViewportSize({ width: 390, height: 844 })
    await f.page.goto(base + '/auth/reset-password')
    await f.page.getByText(/This link is missing or invalid/).waitFor()
    await f.page.goto(base + '/reset-password#token=' + token)
    await f.page.getByLabel(/^New password/).fill(password)
    await f.page.getByLabel('Confirm new password').fill(password + 'wrong')
    assert.equal(await f.page.getByRole('button', { name: 'Set new password' }).isDisabled(), true)
    await f.page.getByLabel('Confirm new password').fill(password)
    await f.page.screenshot({ path: 'test-results/reset-mobile.png', fullPage: true })
    await f.page.getByRole('button', { name: 'Set new password' }).click()
    await f.page.getByText(/Your password has been changed/).waitFor()
    assert.deepEqual(f.calls.find(c => c.path === '/admin/security/reset-password').body, { token, password })
    assert.deepEqual(f.errors, [])
  } finally { await f.context.close() }
})
test('non-admin cannot load admin data and expired admin sessions return to sign in', async () => {
  const denied = await fixture(student)
  try {
    await denied.page.goto(base + '/admin/user')
    await waitFor(() => new URL(denied.page.url()).pathname !== '/admin/user')
    assert.equal(denied.calls.some(c => c.path.startsWith('/admin/')), false)
  } finally { await denied.context.close() }
  const expired = await fixture()
  try {
    expired.expire()
    await expired.page.goto(base + '/admin/user')
    await waitFor(() => new URL(expired.page.url()).pathname === '/auth/log-in')
  } finally { await expired.context.close() }
})
test('audit history shows committed events and supports target filters', async () => {
  const f = await fixture()
  try {
    await f.page.goto(base + '/admin/audit-logs')
    await f.page.getByRole('cell', { name: 'Trainer onboarding' }).waitFor()
    await f.page.getByLabel('Filter by target ID').fill(student._id)
    await f.page.getByRole('button', { name: 'Filter', exact: true }).click()
    await waitFor(() => f.calls.some(c => c.path === '/admin/audit-logs' && c.search.includes(student._id)))
    assert.deepEqual(f.errors, [])
  } finally { await f.context.close() }
})
test('registration submits student credentials without privileged fields', async () => {
  const f = await fixture(null)
  try {
    await f.page.goto(base + '/auth/register')
    for (const [name, value] of Object.entries({ firstname: 'New', username: 'newstudent', email: 'new@example.test', password })) await f.page.locator(`input[name="${name}"]`).fill(value)
    await f.page.locator('button[type="submit"]').click()
    await waitFor(() => f.calls.some(c => c.path === '/auth/register'))
    const body = f.calls.find(c => c.path === '/auth/register').body
    assert.deepEqual(Object.keys(body).sort(), ['email', 'firstname', 'password', 'username'])
  } finally { await f.context.close() }
})


test('missing invitation delivery configuration remains visible after list refresh without retrying the mutation', async () => {
  const f = await fixture()
  try {
    f.failEmail()
    await f.page.goto(base + '/admin/trainer-invitations')
    await f.page.getByLabel(/^First name/).fill('Trainer')
    await f.page.getByLabel('Trainer email').fill('trainer@example.test')
    await f.page.getByLabel('Reason for invitation').fill('New trainer onboarding')
    await f.page.getByRole('button', { name: 'Send invitation', exact: true }).click()
    await f.page.getByText('Security email delivery is not configured').waitFor()
    await f.page.getByRole('table', { name: 'Trainer invitations' }).waitFor()
    assert.equal(await f.page.getByText('Security email delivery is not configured').isVisible(), true)
    assert.equal(f.calls.filter(c => c.path === '/admin/trainer-invitations' && c.method === 'POST').length, 1)
  } finally { await f.context.close() }
})
test('profile editor keeps email read-only and sends only supported fields', async () => {
  const f = await fixture()
  try {
    await f.page.goto(base + '/auth/account')
    await f.page.getByRole('link', { name: 'Edit profile' }).click()
    await f.page.locator('input[type="email"]').waitFor()
    assert.equal(await f.page.locator('input[type="email"]').isDisabled(), true)
    await f.page.getByRole('textbox').first().fill('UpdatedAdmin')
    await f.page.locator('button[type="submit"]').click()
    await waitFor(() => f.calls.some(c => c.path === '/auth/account/update'))
    const body = f.calls.find(c => c.path === '/auth/account/update').body
    assert.equal(body.firstname, 'UpdatedAdmin')
    for (const field of ['email', 'role', 'status', 'password', 'tokenVersion']) assert.equal(field in body, false)
    assert.deepEqual(f.errors, [])
  } finally { await f.context.close() }
})
test('self password change stays signed in with the rotated cookie', async () => {
  const f = await fixture()
  try {
    await f.page.goto(base + '/auth/setting')
    await f.page.getByLabel(/^Current password/).fill('CurrentPassword42!')
    await f.page.getByLabel(/^New password/).fill(password)
    await f.page.getByLabel('Confirm new password').fill(password)
    await f.page.getByRole('button', { name: 'Change password', exact: true }).click()
    await f.page.getByText(/Password changed. Other sessions/).waitFor()
    assert.equal(new URL(f.page.url()).pathname, '/auth/setting')
    assert.deepEqual(f.calls.find(c => c.path === '/auth/update-password').body, { currentPassword: 'CurrentPassword42!', password })
    assert.deepEqual(f.errors, [])
  } finally { await f.context.close() }
})
