import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import ts from 'typescript'
import { en } from '../src/shared/i18n/src/message/en.js'

const root = path.resolve('src')
const issues: string[] = []
const resolveKey = (key: string): unknown => key.split('.').reduce<unknown>((value, part) => value && typeof value === 'object' && Object.prototype.hasOwnProperty.call(value, part) ? (value as Record<string, unknown>)[part] : undefined, en.client)
const guarded = (file: string) => /\/page\/(admin|auth)\//.test(file) || /\/page\/manage\/(admin-overview-page|bootcamp-course-cms)\.tsx$/.test(file)
const check = (file: string) => {
  const source = fs.readFileSync(file, 'utf8')
  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true)
  const report = (node: ts.Node, message: string) => issues.push(`${path.relative(root, file)}:${tree.getLineAndCharacterOfPosition(node.getStart(tree)).line + 1} ${message}`)
  const literalKeys = (node: ts.Node): string[] => ts.isStringLiteral(node) ? [node.text] : ts.isConditionalExpression(node) ? [...literalKeys(node.whenTrue), ...literalKeys(node.whenFalse)] : []
  const visit = (node: ts.Node) => {
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === 'transl' && node.arguments[0]) {
      for (const key of literalKeys(node.arguments[0])) if (typeof resolveKey(key) !== 'string') report(node, `Missing client locale key: ${key}`)
    }
    if (guarded(file)) {
      if (ts.isJsxText(node) && /[A-Za-z]/.test(node.text)) report(node, `Hardcoded JSX text: ${node.text.trim()}`)
      if (ts.isJsxAttribute(node) && ['label', 'title', 'placeholder', 'helperText', 'aria-label'].includes(node.name.getText(tree)) && node.initializer && ts.isStringLiteral(node.initializer) && /[A-Za-z]/.test(node.initializer.text)) report(node, `Hardcoded ${node.name.getText(tree)}: ${node.initializer.text}`)
    }
    ts.forEachChild(node, visit)
  }
  visit(tree)
}
const walk = (directory: string) => {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (path.join(directory, entry.name) === path.join(root, 'shared')) continue
    const file = path.join(directory, entry.name)
    if (entry.isDirectory()) walk(file)
    else if (/\.tsx?$/.test(file) && !file.endsWith('.d.ts')) check(file)
  }
}
walk(root)
if (issues.length) { console.error(issues.join('\n')); process.exit(1) }
console.log('Client locale keys and admin/account labels are covered')
