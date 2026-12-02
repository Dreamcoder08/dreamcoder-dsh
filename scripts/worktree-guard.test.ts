// Unit tests for scripts/worktree-guard.ts — disjoint surfaces & multi-worktree changes.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { describe, test } from 'node:test'
import { join } from 'node:path'
import {
  checkDisjointSurfaces,
  formatChangesReport,
  parseWorktreePorcelain,
} from './worktree-guard.ts'

const SCRIPT = join(import.meta.dirname, 'worktree-guard.ts')
const RUNNER = process.execPath

describe('worktree-guard.ts', () => {
  test('checkDisjointSurfaces passes for non-overlapping unit paths', () => {
    const conflicts = checkDisjointSurfaces([
      { id: 'u1', paths: ['scripts/odd-tasks.ts', 'scripts/odd-tasks.test.ts'] },
      { id: 'u2', paths: ['bundles/engineering/host.mjs', 'docs/architecture.md'] },
    ])
    assert.deepEqual(conflicts, [])
  })

  test('checkDisjointSurfaces detects exact and directory-prefix collisions', () => {
    const exact = checkDisjointSurfaces([
      { id: 'u1', paths: ['bundles/engineering/host.mjs'] },
      { id: 'u2', paths: ['./bundles/engineering/host.mjs'] },
    ])
    assert.equal(exact.length, 1)

    const prefix = checkDisjointSurfaces([
      { id: 'u1', paths: ['scripts/'] },
      { id: 'u2', paths: ['scripts/odd-gate.ts'] },
    ])
    assert.equal(prefix.length, 1)
  })

  test('parseWorktreePorcelain extracts multiple worktree roots and branches', () => {
    const sample = [
      'worktree /repo/main',
      'HEAD 1111111',
      'branch refs/heads/main',
      '',
      'worktree /repo/.worktrees/worker-1',
      'HEAD 2222222',
      'branch refs/heads/feat/worker-1',
      '',
    ].join('\n')
    const parsed = parseWorktreePorcelain(sample)
    assert.deepEqual(parsed, [
      { root: '/repo/main', branch: 'main' },
      { root: '/repo/.worktrees/worker-1', branch: 'feat/worker-1' },
    ])
  })

  test('formatChangesReport renders grouped per-root summary', () => {
    const text = formatChangesReport([
      {
        root: '/repo/main',
        branch: 'feat/odd',
        dirty: true,
        statusLines: [' M scripts/odd-gate.ts'],
        diffStat: '1 file changed, 10 insertions(+)',
      },
      {
        root: '/repo/wt-2',
        branch: 'feat/worker',
        dirty: false,
        statusLines: [],
        diffStat: '',
      },
    ])
    assert.match(text, /Dream Changes \(2 worktree roots\)/)
    assert.match(text, /\[feat\/odd\] \/repo\/main \(1 changed\)/)
    assert.match(text, /\[feat\/worker\] \/repo\/wt-2 \(clean\)/)
  })

  test('CLI check-surfaces returns 0 for disjoint and 1 for overlapping units', () => {
    const ok = spawnSync(
      RUNNER,
      [SCRIPT, 'check-surfaces', '--unit', 'a:scripts/a.ts', '--unit', 'b:scripts/b.ts'],
      { encoding: 'utf8' },
    )
    assert.equal(ok.status, 0, ok.stderr)

    const bad = spawnSync(
      RUNNER,
      [SCRIPT, 'check-surfaces', '--unit', 'a:scripts/', '--unit', 'b:scripts/b.ts'],
      { encoding: 'utf8' },
    )
    assert.equal(bad.status, 1)
    assert.match(bad.stderr, /Overlap/)
  })

  test('CLI changes runs cleanly against this repository', () => {
    const r = spawnSync(RUNNER, [SCRIPT, 'changes'], { encoding: 'utf8' })
    assert.equal(r.status, 0, r.stderr)
    assert.match(r.stdout, /Dream Changes \(/)
  })
})
