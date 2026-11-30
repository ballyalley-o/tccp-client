import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { chromium } from 'playwright'
let server, browser
const base = 'http://127.0.0.1:4175'
before(async () => {
  server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', '4175', '--strictPort'], { stdio: 'ignore' })
  for (let i = 0; i < 100; i++) {
    try { if ((await fetch(base)).ok) break } catch { /* wait for preview */ }
    await new Promise(resolve => setTimeout(resolve, 100))
  }
  browser = await chromium.launch({ headless: true })
})
after(async () => { if (browser) await browser.close(); if (server) server.kill() })
test('French build localizes admin headings, status chips and built-in role names', async () => {
  const page = await browser.newPage()
  const roles = [{ _id: '111111111111111111111111', name: 'admin', label: 'Administrator', actions: ['manage:any'] }, { _id: '222222222222222222222222', name: 'student', label: 'Student', actions: [] }]
  const user = { _id: 'aaaaaaaaaaaaaaaaaaaaaaaa', firstname: 'Admin', username: 'admin', email: 'admin@example.test', role: roles[0], status: 'active' }
  await page.route('**/api/v1/**', async route => {
    const path = new URL(route.request().url()).pathname
    let payload = { success: true, data: [] }
    if (path.endsWith('/auth/account')) payload = { success: true, data: user }
    if (path.endsWith('/roles')) payload = { success: true, data: roles }
    if (path.endsWith('/users')) payload = { success: true, data: [{ ...user, _id: 'bbbbbbbbbbbbbbbbbbbbbbbb', firstname: 'Test', role: roles[1], status: 'suspended' }], pagination: { page: 1, limit: 25, total: 1, pages: 1 } }
    await route.fulfill({ contentType: 'application/json', body: JSON.stringify(payload) })
  })
  await page.goto(base + '/admin/user')
  await page.getByRole('heading', { name: 'Utilisateurs et rôles' }).waitFor()
  await page.getByRole('cell', { name: 'Suspendu', exact: true }).waitFor()
  await page.getByRole('cell', { name: 'Étudiant', exact: true }).waitFor()
  assert.equal(await page.getByRole('button', { name: 'Rechercher', exact: true }).isVisible(), true)
  assert.equal(await page.getByRole('button', { name: 'Réactiver', exact: true }).isVisible(), true)
  await page.goto(base + '/auth/reset-password#token=' + 'a'.repeat(64))
  await page.getByRole('heading', { name: 'Réinitialiser votre mot de passe' }).waitFor()
  assert.equal(new URL(page.url()).hash, '')
  assert.equal(await page.getByLabel(/^Nouveau mot de passe/).isVisible(), true)
  assert.equal(await page.getByRole('button', { name: 'Définir le nouveau mot de passe' }).isDisabled(), true)
  await page.close()
})
