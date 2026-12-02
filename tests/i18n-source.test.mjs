import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, existsSync, rmSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { ensureI18n, requiredFiles } from '../scripts/ensure-i18n.mjs'
const pin = 'a'.repeat(40)
const repository = 'https://github.com/ballyalley-o/tccp-i18n.git'
const fixture = t => {
  const root = mkdtempSync(path.join(tmpdir(), 'tccp-source-test-'))
  mkdirSync(path.join(root, 'scripts'))
  writeFileSync(path.join(root, 'scripts/i18n-source.json'), JSON.stringify({ repository, commit: pin }))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  return root
}
const populate = directory => {
  for (const file of requiredFiles) {
    mkdirSync(path.dirname(path.join(directory, file)), { recursive: true })
    writeFileSync(path.join(directory, file), '// test source\n')
  }
}
const fakeDownload = calls => (args, cwd) => {
  calls.push(args)
  if (args[0] === 'checkout') populate(cwd)
  return args[0] === 'rev-parse' ? pin : ''
}
test('Git-less deployment restores the exact pin and reuses complete cache', t => {
  const root = fixture(t), calls = [], git = fakeDownload(calls)
  ensureI18n({ root, git, log() {} })
  assert.deepEqual(calls.find(args => args[0] === 'fetch'), ['fetch', '--depth=1', 'origin', pin])
  const target = path.join(root, 'src/shared/i18n')
  assert.equal(existsSync(path.join(target, 'src/locale.d.ts')), true)
  assert.equal(existsSync(path.join(target, '.git')), false)
  const count = calls.length
  ensureI18n({ root, git, log() {} })
  assert.equal(calls.length, count)
})
test('missing type declarations or corrupt cache marker trigger a complete restore', t => {
  const root = fixture(t), calls = [], git = fakeDownload(calls), target = path.join(root, 'src/shared/i18n')
  ensureI18n({ root, git, log() {} })
  rmSync(path.join(target, 'src/locale.d.ts'))
  ensureI18n({ root, git, log() {} })
  assert.equal(existsSync(path.join(target, 'src/locale.d.ts')), true)
  writeFileSync(path.join(target, '.tccp-source-revision.json'), 'broken')
  ensureI18n({ root, git, log() {} })
  assert.equal(calls.filter(args => args[0] === 'fetch').length, 3)
})
test('a failed fetch does not replace an existing cached directory', t => {
  const root = fixture(t), target = path.join(root, 'src/shared/i18n')
  mkdirSync(target, { recursive: true }); writeFileSync(path.join(target, 'keep'), 'original')
  assert.throws(() => ensureI18n({ root, git(args) { if (args[0] === 'fetch') throw new Error('network unavailable'); return '' }, log() {} }), /network unavailable/)
  assert.equal(readFileSync(path.join(target, 'keep'), 'utf8'), 'original')
})
test('Git checkouts reject a manifest/gitlink mismatch without fetching anything', t => {
  const root = fixture(t); mkdirSync(path.join(root, '.git'))
  assert.throws(() => ensureI18n({ root, git: () => `160000 ${'b'.repeat(40)} 0\tsrc/shared/i18n`, log() {} }), /gitlink.*differ/)
})
test('Git checkouts initialize an absent submodule before compiling', t => {
  const root = fixture(t), target = path.join(root, 'src/shared/i18n'), calls = []
  mkdirSync(path.join(root, '.git'))
  ensureI18n({ root, log() {}, git(args) {
    calls.push(args)
    if (args[0] === 'ls-files') return `160000 ${pin} 0\tsrc/shared/i18n`
    if (args[0] === 'submodule') populate(target)
    return args[0] === 'rev-parse' ? pin : ''
  } })
  assert.deepEqual(calls.find(args => args[0] === 'submodule'), ['submodule', 'update', '--init', '--recursive', '--', 'src/shared/i18n'])
  assert.equal(existsSync(path.join(target, 'src/index.ts')), true)
})
test('dirty submodule edits are preserved rather than forced to another revision', t => {
  const root = fixture(t), target = path.join(root, 'src/shared/i18n')
  mkdirSync(path.join(root, '.git')); mkdirSync(target, { recursive: true }); writeFileSync(path.join(target, '.git'), 'gitdir: fake')
  assert.throws(() => ensureI18n({ root, log() {}, git(args) {
    if (args[0] === 'ls-files') return `160000 ${pin} 0\tsrc/shared/i18n`
    if (args[0] === 'rev-parse') return 'b'.repeat(40)
    if (args[0] === 'status') return ' M src/message/en.ts'
    throw new Error('Must not checkout dirty source')
  } }), /local changes/)
})
