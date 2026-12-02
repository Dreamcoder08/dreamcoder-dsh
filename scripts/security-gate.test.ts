// security-gate.test.ts — matriz P0–P5, rutas sensibles y stage-check.
// Se ejecuta con `node --test scripts/security-gate.test.ts` (type-stripping nativo).

import { spawnSync } from 'node:child_process'
import { match, strictEqual } from 'node:assert'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { test } from 'node:test'
import { join } from 'node:path'

const script = join(import.meta.dirname, 'security-gate.ts')
const run = (args: string[], env: Record<string, string> = {}, cwd?: string) =>
  spawnSync(process.execPath, [script, ...args], {
    cwd,
    encoding: 'utf8',
    env: { ...process.env, ...env },
  })

test('classify: comando seguro de build queda en P2 sin bloqueo', () => {
  const r = run(['classify', '--', 'pnpm', 'test'])
  strictEqual(r.status, 0)
  strictEqual(/nivel: P2/.test(r.stdout), true, r.stdout)
})

test('classify: instalación de dependencias es P3 red', () => {
  const r = run(['classify', '--', 'pnpm', 'add', 'zod'])
  strictEqual(r.status, 0)
  strictEqual(/nivel: P3/.test(r.stdout), true, r.stdout)
})

const p5Cases: readonly [string, string[]][] = [
  ['rm -rf', ['bash', '-c', 'rm -rf /tmp/x']],
  ['git reset --hard', ['git', 'reset', '--hard']],
  ['git clean -fdx', ['git', 'clean', '-fdx']],
  ['git push --force', ['git', 'push', '--force', 'origin', 'main']],
  ['DROP DATABASE', ['psql', '-c', 'DROP DATABASE prod;']],
  ['terraform destroy', ['terraform', 'destroy', '-auto-approve']],
  ['kubectl delete pvc', ['kubectl', 'delete', 'pvc', 'datos']],
]

for (const [why, cmd] of p5Cases) {
  test(`command: bloquea ${why} (P5)`, () => {
    const r = run(['command', '--', ...cmd])
    strictEqual(r.status, 1, `${why} debió bloquearse; salida: ${r.stdout}${r.stderr}`)
    strictEqual(/BLOQUEADO/.test(r.stderr), true, r.stderr)
  })
}

for (const [why, pathArg] of [
  ['.env', '.env.production'],
  ['*.pem', 'certs/server.pem'],
  ['~/.ssh', '~/.ssh/id_rsa'],
  ['credentials', 'config/credentials.yml'],
] as const) {
  test(`command: bloquea ruta sensible (${why})`, () => {
    const r = run(['command', '--', 'cat', pathArg])
    strictEqual(r.status, 1, `${pathArg} debió bloquearse`)
  })
}

test('command: bypass auditable permite y registra', () => {
  const r = run(['command', '--', 'git', 'clean', '-fdx'], { DC_SECURITY_BYPASS: 'humano aprobó 2026-08-25' })
  strictEqual(r.status, 0)
  strictEqual(/BYPASS auditado/.test(r.stderr), true, r.stderr)
})

// ── Regresiones de la revisión fresh-context (FN/FP reproducidos) ────────────

const p5RegressionCases: readonly [string, string[]][] = [
  ['git -C dir reset --hard (flag global)', ['git', '-C', 'subdir', 'reset', '--hard']],
  ['terraform -chdir=dir destroy', ['terraform', '-chdir=prod', 'destroy']],
  ['kubectl delete ns (abreviatura)', ['kubectl', 'delete', 'ns', 'prod']],
  ['kubectl delete namespace (plural)', ['kubectl', 'delete', 'namespace', 'prod']],
  ['git push refspec +main', ['git', 'push', 'origin', '+main']],
]

for (const [why, cmd] of p5RegressionCases) {
  test(`command: bloquea ${why} (regresión FN)`, () => {
    const r = run(['command', '--', ...cmd])
    strictEqual(r.status, 1, `${why} debió bloquearse; salida: ${r.stdout}${r.stderr}`)
  })
}

const fpCases: readonly [string, string[]][] = [
  ['cp --recursive no es P5', ['cp', '--recursive', 'a', 'b']],
  ['grep --recursive no es P5', ['grep', '--recursive', 'x', '.']],
  ['filter credentials-api no es ruta sensible', ['pnpm', 'test', '--filter', 'credentials-api']],
  ['rama fix-token-logic no es ruta sensible', ['git', 'push', 'origin', 'fix-token-logic']],
]

for (const [why, cmd] of fpCases) {
  test(`classify: NO bloquea (${why})`, () => {
    const r = run(['command', '--', ...cmd])
    strictEqual(r.status, 0, `${why} fue FP: ${r.stdout}${r.stderr}`)
  })
}

test('classify: .env.production.local es sensible (doble sufijo)', () => {
  const r = run(['command', '--', 'cat', '.env.production.local'])
  strictEqual(r.status, 1)
})

test('classify: patrones insensibles a mayúsculas (.PEM)', () => {
  const r = run(['command', '--', 'cat', 'certs/SERVER.PEM'])
  strictEqual(r.status, 1)
})

// ── Regresiones de la ronda 2 (formas largas de rm) ──────────────────────────

for (const cmd of [
  ['rm', '--recursive', 'dir'],
  ['rm', '--force', 'file.txt'],
] as const) {
  test(`command: bloquea ${cmd.join(' ')} (forma larga, regresión N1)`, () => {
    const r = run(['command', '--', ...cmd])
    strictEqual(r.status, 1, `${cmd.join(' ')} debió bloquearse`)
  })
}

test('command: grep --recursive sigue pasando (no FP)', () => {
  const r = run(['command', '--', 'grep', '--recursive', 'x', '.'])
  strictEqual(r.status, 0)
})

test('uso inválido → exit 2', () => {
  const r = run([])
  strictEqual(r.status, 2)
})

test('gentle-shell permission modes: hard blocks remain immutable even in super-yolo', () => {
  const hardBlocked = [
    ['rm', '-rf', '/'],
    ['git', 'push', '--force', 'origin', 'main'],
    ['cat', './.env'],
    ['cat', '/home/user/.ssh/id_rsa'],
  ]
  for (const cmd of hardBlocked) {
    const r = run(['command', '--mode', 'super-yolo', '--', ...cmd])
    strictEqual(r.status, 1, `expected hard block in super-yolo for: ${cmd.join(' ')}`)
    match(r.stderr, /hard-block inmutable/)
  }
})

test('gentle-shell permission modes: P4 prompts in normal/yolo and allows in super-yolo', () => {
  const rNormal = run(['classify', '--mode', 'normal', '--', 'git', 'push', 'origin', 'feat/x'])
  strictEqual(rNormal.status, 0)
  match(rNormal.stdout, /decisión: prompt/)

  const rYolo = run(['classify', '--mode', 'yolo', '--', 'git', 'push', 'origin', 'feat/x'])
  strictEqual(rYolo.status, 0)
  match(rYolo.stdout, /decisión: prompt/)

  const rSuper = run(['classify', '--mode', 'super-yolo', '--', 'git', 'push', 'origin', 'feat/x'])
  strictEqual(rSuper.status, 0)
  match(rSuper.stdout, /decisión: allow/)
})

test('mode get/set persists valid permission modes and rejects invalid ones', () => {
  const dir = mkdtempSync(join(tmpdir(), 'sec-mode-'))
  try {
    const rBad = run(['mode', 'set', 'godmode'], {}, dir)
    strictEqual(rBad.status, 2)

    const rSet = run(['mode', 'set', 'yolo'], {}, dir)
    strictEqual(rSet.status, 0, rSet.stderr)
    match(rSet.stdout, /yolo/)

    const rGet = run(['mode', 'get'], {}, dir)
    strictEqual(rGet.status, 0)
    strictEqual(rGet.stdout.trim(), 'yolo')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
