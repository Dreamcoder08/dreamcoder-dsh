// Unit tests for scripts/odd-gate.ts — 7-step ODD runtime gate.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { after, describe, test } from 'node:test'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const SCRIPT = join(import.meta.dirname, 'odd-gate.ts')
const RUNNER = process.execPath
const ODD_STAGES = [
  'authorize',
  'explore',
  'resolve-uncertainty',
  'classify',
  'track',
  'implement',
  'close',
]

const tempDirs: string[] = []
const newDir = (): string => {
  const dir = mkdtempSync(join(tmpdir(), 'odd-gate-'))
  tempDirs.push(dir)
  return dir
}
after(() => {
  for (const dir of tempDirs) rmSync(dir, { recursive: true, force: true })
})

const run = (cwd: string, args: string[]) =>
  spawnSync(RUNNER, [SCRIPT, ...args], { cwd, encoding: 'utf8' })

describe('odd-gate.ts', () => {
  test('enforces strict sequential order across all 7 ODD stages', () => {
    const dir = newDir()
    assert.equal(run(dir, ['start', '--mission', 'small-fix']).status, 0)

    // Skipping directly to implement must fail closed
    const skip = run(dir, ['advance', '--mission', 'small-fix', '--stage', 'implement', '--note', 'skip'])
    assert.equal(skip.status, 1)
    assert.match(skip.stderr, /expected stage 'authorize'/)

    for (const stage of ODD_STAGES) {
      const r = run(dir, ['advance', '--mission', 'small-fix', '--stage', stage, '--note', `done ${stage}`])
      assert.equal(r.status, 0, r.stderr)
    }

    const v = run(dir, ['verify', '--mission', 'small-fix'])
    assert.equal(v.status, 0, v.stderr)
    assert.match(v.stdout, /verified \(7\/7/)
  })

  test('large mission requires odd/tasks/<feature>.md locator at track stage', () => {
    const dir = newDir()
    assert.equal(run(dir, ['start', '--mission', 'big-feat', '--size', 'large']).status, 0)
    for (const stage of ['authorize', 'explore', 'resolve-uncertainty', 'classify']) {
      assert.equal(run(dir, ['advance', '--mission', 'big-feat', '--stage', stage, '--note', 'ok']).status, 0)
    }

    const badTrack = run(dir, ['advance', '--mission', 'big-feat', '--stage', 'track', '--note', 'no file ref'])
    assert.equal(badTrack.status, 1)
    assert.match(badTrack.stderr, /odd\/tasks\/<feature>\.md/)

    const okTrack = run(dir, [
      'advance', '--mission', 'big-feat', '--stage', 'track', '--note', 'created odd/tasks/big-feat.md',
    ])
    assert.equal(okTrack.status, 0, okTrack.stderr)
  })

  test('High-Risk mission fails verify without independent verification note', () => {
    const dir = newDir()
    assert.equal(run(dir, ['start', '--mission', 'sec-change', '--risk', 'item-2']).status, 0)
    for (const stage of ODD_STAGES) {
      assert.equal(run(dir, ['advance', '--mission', 'sec-change', '--stage', stage, '--note', 'self ok']).status, 0)
    }
    const failVerify = run(dir, ['verify', '--mission', 'sec-change'])
    assert.equal(failVerify.status, 1)
    assert.match(failVerify.stderr, /independent verification evidence/)

    // Reset with --force and include independent verifier note
    assert.equal(run(dir, ['start', '--mission', 'sec-change', '--risk', 'item-2', '--force']).status, 0)
    for (const stage of ODD_STAGES) {
      const note = stage === 'close' ? 'independent verifier PASS on security-gate.test.ts' : 'ok'
      assert.equal(run(dir, ['advance', '--mission', 'sec-change', '--stage', stage, '--note', note]).status, 0)
    }
    assert.equal(run(dir, ['verify', '--mission', 'sec-change']).status, 0)
  })

  test('refuses accidental restart without --force and rejects path traversal mission names', () => {
    const dir = newDir()
    assert.equal(run(dir, ['start', '--mission', 'm1']).status, 0)
    assert.equal(run(dir, ['start', '--mission', 'm1']).status, 1)
    assert.equal(run(dir, ['start', '--mission', '../escape']).status, 1)
  })
})
