// Unit tests for scripts/odd-tasks.ts — ODD feature task-document CLI.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { after, describe, test } from 'node:test'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const SCRIPT = join(import.meta.dirname, 'odd-tasks.ts')
const RUNNER = process.execPath
const REPO_ROOT = join(import.meta.dirname, '..')

const tempDirs: string[] = []
const newDir = (): string => {
  const dir = mkdtempSync(join(tmpdir(), 'odd-tasks-'))
  tempDirs.push(dir)
  return dir
}
after(() => {
  for (const dir of tempDirs) rmSync(dir, { recursive: true, force: true })
})

const run = (args: string[], cwd?: string) =>
  spawnSync(RUNNER, [SCRIPT, ...args], { cwd, encoding: 'utf8' })

describe('odd-tasks.ts', () => {
  test('validates this repo active ODD feature document', () => {
    const doc = join(REPO_ROOT, 'odd', 'tasks', 'gentle-shell-odd-migration.md')
    const r = run(['validate', '--file', doc])
    assert.equal(r.status, 0, r.stderr)
    assert.match(r.stdout, /ODD document valid/)
  })

  test('init scaffolds a valid ODD document and refuses overwrite without --force', () => {
    const dir = newDir()
    const r1 = run([
      'init',
      '--feature', 'sample-odd',
      '--branch', 'feat/sample-odd',
      '--request', 'Add ODD task validation',
      '--dir', dir,
    ])
    assert.equal(r1.status, 0, r1.stderr)
    const file = join(dir, 'sample-odd.md')
    assert.equal(run(['validate', '--file', file]).status, 0)

    const r2 = run([
      'init',
      '--feature', 'sample-odd',
      '--branch', 'feat/sample-odd',
      '--request', 'Duplicate',
      '--dir', dir,
    ])
    assert.equal(r2.status, 1)
    assert.match(r2.stderr, /already exists/)

    const r3 = run([
      'init',
      '--feature', 'sample-odd',
      '--branch', 'feat/sample-odd',
      '--request', 'Overwrite',
      '--dir', dir,
      '--force',
    ])
    assert.equal(r3.status, 0, r3.stderr)
    assert.match(readFileSync(file, 'utf8'), /Overwrite/)
  })

  test('rejects out-of-order sections (## Log before ## Tasks)', () => {
    const dir = newDir()
    const file = join(dir, 'bad-order.md')
    writeFileSync(
      file,
      `# Feature: bad\nBranch: \`feat/x\` | Delivery strategy: \`ask-on-risk\`\nTest runner: \`pnpm test\`\n\n## Specs\n- **S1** req\n\n## Log\n- **L1** req\n\n## Tasks\n- [ ] **T1** (\`S1\`, route: \`inline\`, risk: \`none\`) do\n`,
    )
    const r = run(['validate', '--file', file])
    assert.equal(r.status, 1)
    assert.match(r.stderr, /canonical ODD order/)
  })

  test('rejects missing L1 and missing Risk declaration', () => {
    const dir = newDir()
    const file = join(dir, 'missing-fields.md')
    writeFileSync(
      file,
      `# Feature: bad\nBranch: \`feat/x\` | Delivery strategy: \`ask-on-risk\`\nTest runner: \`pnpm test\`\n\n## Specs\n- **S1** req\n\n## Tasks\n- [ ] **T1** (\`S1\`, route: \`inline\`) missing risk\n\n## Log\n- no L1 here\n`,
    )
    const r = run(['validate', '--file', file])
    assert.equal(r.status, 1)
    assert.match(r.stderr, /missing valid Risk declaration/)
    assert.match(r.stderr, /must contain L1/)
  })

  test('status --json outputs structured progress and high-risk count', () => {
    const dir = newDir()
    const file = join(dir, 'ok.md')
    writeFileSync(
      file,
      `# Feature: ok\nBranch: \`feat/ok\` | Delivery strategy: \`auto-chain\`\nTest runner: \`pnpm test\`\n\n## Specs\n- **S1** req\n\n## Tasks\n- [x] **T1** (\`S1\`, route: \`inline\`, risk: \`item 2\`) sec\n- [ ] **T2** (\`S1\`, route: \`delegated\`, risk: \`none\`) docs\n\n## Log\n- **L1** original request\n`,
    )
    const r = run(['status', '--file', file, '--json'])
    assert.equal(r.status, 0, r.stderr)
    const parsed = JSON.parse(r.stdout) as { valid: boolean; summary: { tasksDone: number; tasksTotal: number; highRiskTasks: number } }
    assert.equal(parsed.valid, true)
    assert.equal(parsed.summary.tasksDone, 1)
    assert.equal(parsed.summary.tasksTotal, 2)
    assert.equal(parsed.summary.highRiskTasks, 1)
  })

  test('invalid feature slug fails with exit 2', () => {
    const r = run(['init', '--feature', 'Bad_Slug!', '--branch', 'feat/x', '--request', 'test'])
    assert.equal(r.status, 2)
  })
})
