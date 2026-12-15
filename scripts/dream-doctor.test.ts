// Regression tests for scripts/dream-doctor.sh:
// 1. Large `dsh --dump-config` output (>128KB) must not trigger SIGPIPE false
//    negatives under `set -uo pipefail` when checking `providerName: spawn|fork`.
// 2. Section 5 must verify every skill in bundles/engineering/skills/ (including
//    ODD skills like work-unit-commits and judgment-day), never a stale hardcoded list.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { after, describe, test } from 'node:test'
import {
  chmodSync,
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const REPO_ROOT = join(import.meta.dirname, '..')
const SCRIPT = join(import.meta.dirname, 'dream-doctor.sh')

const tempDirs: string[] = []
after(() => {
  for (const dir of tempDirs) rmSync(dir, { recursive: true, force: true })
})

interface DoctorFixture {
  dshHome: string
  fakeBin: string
}

const getBundleSkills = (): string[] =>
  readdirSync(join(REPO_ROOT, 'bundles', 'engineering', 'skills'), { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort()

const makeFixture = (opts: { omitSkills?: string[] } = {}): DoctorFixture => {
  const root = mkdtempSync(join(tmpdir(), 'dsh-doctor-test-'))
  tempDirs.push(root)
  const dshHome = join(root, 'dsh-home')
  const fakeBin = join(root, 'bin')
  mkdirSync(join(dshHome, 'profiles', 'engineering'), { recursive: true })
  mkdirSync(join(dshHome, 'skills'), { recursive: true })
  mkdirSync(fakeBin, { recursive: true })

  // Policy copy
  copyFileSync(join(REPO_ROOT, 'policy', 'AGENTS.md'), join(dshHome, 'AGENTS.md'))
  writeFileSync(
    join(dshHome, 'profiles', 'engineering', 'package.json'),
    '{"name":"dsh-profile-engineering"}\n',
  )
  writeFileSync(join(dshHome, 'profiles', 'engineering', 'cordis.patch.yml'), '[]\n')

  // Real directories for agent presets (not symlinks)
  for (const entry of readdirSync(join(REPO_ROOT, 'agents'), { withFileTypes: true })) {
    if (!entry.isDirectory()) continue
    const presetDir = join(dshHome, '.agent-presets', entry.name)
    mkdirSync(presetDir, { recursive: true })
    symlinkSync(
      join(REPO_ROOT, 'agents', entry.name, 'agent.cordis.yml'),
      join(presetDir, 'agent.cordis.yml'),
    )
  }

  // Symlink bundle skills (optionally omitting specified skills)
  const omit = new Set(opts.omitSkills ?? [])
  for (const skill of getBundleSkills()) {
    if (omit.has(skill)) continue
    symlinkSync(join(REPO_ROOT, 'bundles', 'engineering', 'skills', skill), join(dshHome, 'skills', skill))
  }

  // Fake `dsh` emitting >128KB of YAML with providerName: spawn and fork near the top
  // to deterministically reproduce SIGPIPE (exit 141) under `echo "$DUMP" | grep -q` + `pipefail`.
  const fakeDsh = join(fakeBin, 'dsh')
  writeFileSync(
    fakeDsh,
    `#!/usr/bin/env bash
if [ "$1" = "--version" ]; then
  echo "0.2.2-rc.1"
  exit 0
fi
cat <<'YAML'
- id: subagent-spawn-in-process
  name: '@deepseek-ai/dsh-subagent-spawn-in-process'
  config:
    providerName: spawn
- id: subagent-fork-in-process
  name: '@deepseek-ai/dsh-subagent-fork-in-process'
  config:
    providerName: fork
YAML
# Pad output past the 64KB Linux pipe buffer so early-exit grep -q triggers SIGPIPE on echo
node -e 'process.stdout.write("# padding line for pipe buffer overflow\\n".repeat(4000))'
`,
  )
  chmodSync(fakeDsh, 0o755)

  return { dshHome, fakeBin }
}

const runDoctor = (f: DoctorFixture) =>
  spawnSync('bash', [SCRIPT, '--profile', 'engineering'], {
    encoding: 'utf8',
    env: {
      ...process.env,
      DSH_HOME: f.dshHome,
      PATH: `${f.fakeBin}:${process.env.PATH ?? ''}`,
    },
  })

describe('dream-doctor.sh', () => {
  test('detects spawn and fork providers without SIGPIPE false negatives on large dump-config', () => {
    const f = makeFixture()
    const r = runDoctor(f)
    assert.match(r.stdout, /✔ provider 'spawn' compuesto/, r.stdout)
    assert.match(r.stdout, /✔ provider 'fork' compuesto/, r.stdout)
    assert.doesNotMatch(r.stdout, /✘ falta el provider 'spawn'/, r.stdout)
    assert.doesNotMatch(r.stdout, /✘ falta el provider 'fork'/, r.stdout)
    assert.equal(r.status, 0, r.stdout + r.stderr)
  })

  test('verifies every ODD skill in bundles/engineering/skills and flags missing ones', () => {
    const skills = getBundleSkills()
    assert.ok(skills.includes('work-unit-commits'), 'expected work-unit-commits in bundle')
    assert.ok(skills.includes('judgment-day'), 'expected judgment-day in bundle')

    const healthy = makeFixture()
    const okRun = runDoctor(healthy)
    for (const skill of skills) {
      assert.match(okRun.stdout, new RegExp(`✔ skill ${skill} en el repo`), okRun.stdout)
      assert.match(okRun.stdout, new RegExp(`✔ skill ${skill} visible en`), okRun.stdout)
    }

    const missingOdd = makeFixture({ omitSkills: ['work-unit-commits', 'judgment-day'] })
    const failRun = runDoctor(missingOdd)
    assert.equal(failRun.status, 1)
    assert.match(failRun.stdout, /✘ skill work-unit-commits NO enlazada/, failRun.stdout)
    assert.match(failRun.stdout, /✘ skill judgment-day NO enlazada/, failRun.stdout)
  })
})
