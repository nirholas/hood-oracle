/**
 * The install instructions in the docs must work from a fresh checkout. The
 * root package and the SDK are not published to npm, so no document may tell a
 * reader to `npx hood-oracle-mcp` or `npm install @hood-oracle/sdk` from the
 * registry. The stdio MCP server speaks JSON-RPC on stdout, and `npm run`
 * prints a script banner on stdout, so every `npm run ... mcp` command a host
 * launches must pass `--silent`.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = join(import.meta.dirname, '..')

function markdownFiles(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === 'dist' || name.startsWith('.git')) continue
    const path = join(dir, name)
    if (statSync(path).isDirectory()) markdownFiles(path, out)
    else if (/\.(md|html)$/.test(name) || name === 'llms.txt' || name === 'llms-full.txt' || name === 'stdio.ts') out.push(path)
  }
  return out
}

const files = [...markdownFiles(join(root, 'docs')), ...markdownFiles(join(root, 'packages', 'sdk')), ...markdownFiles(join(root, 'plugins')), ...markdownFiles(join(root, 'web')), join(root, 'README.md'), join(root, 'llms-full.txt'), join(root, 'src', 'mcp', 'stdio.ts')]
const read = (path: string) => readFileSync(path, 'utf8')

describe('install instructions', () => {
  it('root package and SDK are private or unpublished, so the docs never point at the npm registry for them', () => {
    const rootPkg = JSON.parse(read(join(root, 'package.json')))
    expect(rootPkg.private).toBe(true)
    const offenders = files.filter((f) => /npx (-y )?hood-oracle-mcp/.test(read(f)) || /npm (install|i) @hood-oracle\/sdk\b/.test(read(f)))
    expect(offenders.map((f) => f.slice(root.length + 1))).toEqual([])
  })

  it('every npm run mcp command a host launches passes --silent', () => {
    const offenders: string[] = []
    for (const f of files) {
      for (const line of read(f).split('\n')) {
        if (/npm run (?!--silent)[^`\n]*\bmcp\b/.test(line) && /--prefix/.test(line)) offenders.push(`${f.slice(root.length + 1)}: ${line.trim()}`)
      }
    }
    expect(offenders).toEqual([])
  })
})
