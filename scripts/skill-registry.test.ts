// Unit tests for scripts/skill-registry.ts — body-free live skill registry generator.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { after, describe, test } from 'node:test'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DEFAULT_REGISTRY_PATH, renderRegistryMarkdown, scanSkills } from './skill-registry.ts'

const SCRIPT = join(import.meta.dirname, 'skill-registry.ts')
const REPO_ROOT = join(import.meta.dirname, '..')
const SKILLS_DIR = join(REPO_ROOT, 'bundles', 'engineering', 'skills')

const tempDirs: string[] = []
const newDir = (): string => {
  const dir = mkdtempSync(join(tmpdir(), 'skill-reg-'))
  tempDirs.push(dir)
  return dir
}
after(() => {
  for (const dir of tempDirs) rmSync(dir, { recursive: true, force: true })
})

describe('skill-registry.ts', () => {
  test('scanSkills indexes all bundle skills without leaking skill bodies', () => {
    const entries = scanSkills(SKILLS_DIR, REPO_ROOT)
    assert.ok(entries.length >= 9, `expected >=9 skills, found ${entries.length}`)
    const names = entries.map((e) => e.name)
    assert.ok(names.includes('workflow-router'))
    assert.ok(names.includes('work-unit-commits'))
    assert.ok(names.includes('judgment-day'))

    const md = renderRegistryMarkdown(entries)
    assert.ok(!md.includes('## Activation Contract'), 'registry must remain body-free')
    assert.ok(!md.includes('## Output Contract'), 'registry must remain body-free')
  })

  test('CLI generates registry and --check passes when synced and fails on drift', () => {
    const dir = newDir()
    const out = join(dir, 'skill-registry.md')
    const gen = spawnSync(process.execPath, [SCRIPT, '--out', out], { encoding: 'utf8' })
    assert.equal(gen.status, 0, gen.stderr)

    const ok = spawnSync(process.execPath, [SCRIPT, '--out', out, '--check'], { encoding: 'utf8' })
    assert.equal(ok.status, 0, ok.stderr)

    writeFileSync(out, readFileSync(out, 'utf8') + '\n<!-- drift -->\n')
    const stale = spawnSync(process.execPath, [SCRIPT, '--out', out, '--check'], { encoding: 'utf8' })
    assert.equal(stale.status, 1)
    assert.match(stale.stderr, /out of sync/)
  })

  test('default registry path lives under .dsh/ so it never collides with Gentle Shell .atl/', () => {
    assert.equal(
      DEFAULT_REGISTRY_PATH,
      join(REPO_ROOT, '.dsh', 'skill-registry.md'),
      'dreamcoder-dsh must own .dsh/skill-registry.md, leaving .atl/ to Pi / Gentle Shell',
    )
  })

  test('when .dsh/skill-registry.md exists locally it is in sync with bundles/engineering/skills', () => {
    const r = spawnSync(process.execPath, [SCRIPT, '--check'], { encoding: 'utf8' })
    // On fresh CI checkouts `.dsh/` is gitignored; generating to a temp path is covered above.
    if (r.status === 1 && /Missing skill registry/.test(r.stderr)) return
    assert.equal(r.status, 0, r.stderr)
  })
})
