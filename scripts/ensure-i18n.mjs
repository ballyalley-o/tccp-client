import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, mkdirSync, mkdtempSync, cpSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath, pathToFileURL } from 'node:url'

export const requiredFiles = [
  'src/index.ts', 'src/locales.ts', 'src/locale.d.ts', 'src/transl.ts',
  'src/message/index.ts', 'src/message/en.ts', 'src/message/es.ts', 'src/message/fr.ts', 'src/message/ja.ts',
  'tool/locale-check.ts', 'tool/locale-sync.ts', 'tool/locale.config.ts', 'tool/google-translate.lib.ts', 'package.json'
]
const dependencyPath = 'src/shared/i18n'
const markerName = '.tccp-source-revision.json'
const complete = directory => requiredFiles.every(file => existsSync(path.join(directory, file)))
const defaultGit = (args, cwd) => execFileSync('git', args, { cwd, encoding: 'utf8', timeout: 120000, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } }).trim()

export function ensureI18n({ root = path.resolve(fileURLToPath(new URL('..', import.meta.url))), git = defaultGit, log = console.log } = {}) {
  const source = JSON.parse(readFileSync(path.join(root, 'scripts/i18n-source.json'), 'utf8'))
  if (source.repository !== 'https://github.com/ballyalley-o/tccp-i18n.git' || !/^[a-f0-9]{40}$/.test(source.commit)) throw new Error('Invalid pinned i18n source configuration')
  const target = path.join(root, dependencyPath)
  const hasGit = existsSync(path.join(root, '.git'))
  if (hasGit) {
    const tracked = git(['ls-files', '--stage', '--', dependencyPath], root)
    if (!tracked.startsWith(`160000 ${source.commit} 0\t`)) throw new Error('The i18n gitlink and scripts/i18n-source.json differ. Update both to the same verified commit.')
    let revision = ''
    if (existsSync(path.join(target, '.git'))) revision = git(['rev-parse', 'HEAD'], target)
    if (revision !== source.commit || !complete(target)) {
      // Never force checkout: a developer's uncommitted locale edits must survive.
      if (revision && git(['status', '--porcelain'], target)) throw new Error('The i18n checkout has local changes and cannot be restored automatically. Preserve those edits before updating the submodule.')
      git(['submodule', 'update', '--init', '--recursive', '--', dependencyPath], root)
      revision = git(['rev-parse', 'HEAD'], target)
    }
    if (revision !== source.commit || !complete(target)) throw new Error('Pinned i18n submodule is incomplete after initialization')
    log(`i18n source ready: ${source.commit}`)
    return
  }
  // Some deployment/source archives omit .git and submodule contents. Restore a
  // fixed revision without depending on the parent repository's Git metadata.
  const marker = path.join(target, markerName)
  if (existsSync(marker)) {
    let cached
    try { cached = JSON.parse(readFileSync(marker, 'utf8')) } catch { /* regenerate a damaged build cache */ }
    if (cached?.repository === source.repository && cached.commit === source.commit && complete(target)) {
      log(`i18n source ready (cached): ${source.commit}`)
      return
    }
  }
  const scratch = mkdtempSync(path.join(tmpdir(), 'tccp-i18n-'))
  try {
    git(['init', '--quiet'], scratch)
    git(['remote', 'add', 'origin', source.repository], scratch)
    git(['fetch', '--depth=1', 'origin', source.commit], scratch)
    git(['checkout', '--detach', '--quiet', 'FETCH_HEAD'], scratch)
    if (git(['rev-parse', 'HEAD'], scratch) !== source.commit || !complete(scratch)) throw new Error('Downloaded i18n source does not match the complete pinned revision')
    mkdirSync(path.dirname(target), { recursive: true })
    // This directory is generated in Git-less builds. Validate the temporary
    // checkout completely before replacing an incomplete/stale build cache.
    rmSync(target, { recursive: true, force: true })
    cpSync(scratch, target, { recursive: true, filter: file => path.relative(scratch, file).split(path.sep)[0] !== '.git' })
    writeFileSync(marker, JSON.stringify(source) + '\n')
    log(`i18n source restored: ${source.commit}`)
  } finally { rmSync(scratch, { recursive: true, force: true }) }
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  try { ensureI18n() } catch (error) {
    console.error(`Unable to prepare the shared i18n source: ${error.message}`)
    console.error('The build stopped before TypeScript. Verify the pinned public repository/commit and network access; then retry the deployment.')
    process.exitCode = 1
  }
}
