#!/usr/bin/env node
// worktree-guard.ts — gentle-shell-inspired parallel writer surface guard &
// multi-worktree Git changes aggregator (`/dream-changes`).
//
// Usage:
//   node scripts/worktree-guard.ts changes [--repo <dir>] [--json]
//   node scripts/worktree-guard.ts check-surfaces --unit <id>:<p1,p2> --unit <id2>:<p3>
//
// Exit codes: 0 OK · 1 surface conflict or git failure · 2 invalid CLI usage.

import { spawnSync } from 'node:child_process'
import { resolve } from 'node:path'

export interface SurfaceUnit {
  id: string
  paths: string[]
}

export interface SurfaceConflict {
  unitA: string
  pathA: string
  unitB: string
  pathB: string
}

function normalizePath(p: string): string {
  return p.replace(/\\/g, '/').replace(/^\.\//, '').replace(/\/+$/, '')
}

function pathsOverlap(a: string, b: string): boolean {
  const na = normalizePath(a)
  const nb = normalizePath(b)
  if (!na || !nb) return false
  return na === nb || na.startsWith(nb + '/') || nb.startsWith(na + '/')
}

/**
 * Verifies that parallel writer units declare disjoint edit surfaces.
 * Any exact match or directory-prefix containment is reported as a conflict.
 */
export function checkDisjointSurfaces(units: readonly SurfaceUnit[]): SurfaceConflict[] {
  const conflicts: SurfaceConflict[] = []
  for (let i = 0; i < units.length; i++) {
    const uA = units[i]!
    for (let j = i + 1; j < units.length; j++) {
      const uB = units[j]!
      for (const pA of uA.paths) {
        for (const pB of uB.paths) {
          if (pathsOverlap(pA, pB)) {
            conflicts.push({ unitA: uA.id, pathA: pA, unitB: uB.id, pathB: pB })
          }
        }
      }
    }
  }
  return conflicts
}

export interface WorktreeRootChanges {
  root: string
  branch: string
  dirty: boolean
  statusLines: string[]
  diffStat: string
}

export function parseWorktreePorcelain(output: string): Array<{ root: string; branch: string }> {
  const entries: Array<{ root: string; branch: string }> = []
  let currentRoot: string | null = null
  let currentBranch = 'detached'

  for (const rawLine of output.split('\n')) {
    const line = rawLine.trim()
    if (line === '') {
      if (currentRoot !== null) {
        entries.push({ root: currentRoot, branch: currentBranch })
        currentRoot = null
        currentBranch = 'detached'
      }
      continue
    }
    if (line.startsWith('worktree ')) {
      currentRoot = line.slice('worktree '.length).trim()
    } else if (line.startsWith('branch refs/heads/')) {
      currentBranch = line.slice('branch refs/heads/'.length).trim()
    }
  }
  if (currentRoot !== null) {
    entries.push({ root: currentRoot, branch: currentBranch })
  }
  return entries
}

export function collectWorkspaceChanges(repoDir = process.cwd()): WorktreeRootChanges[] {
  const wt = spawnSync('git', ['worktree', 'list', '--porcelain'], {
    cwd: repoDir,
    encoding: 'utf8',
  })
  if (wt.status !== 0) {
    throw new Error(`git worktree list failed: ${wt.stderr || 'unknown error'}`)
  }

  const roots = parseWorktreePorcelain(wt.stdout)
  return roots.map(({ root, branch }) => {
    const st = spawnSync('git', ['status', '--short'], { cwd: root, encoding: 'utf8' })
    const statusLines = (st.stdout ?? '').split('\n').filter((l) => l.trim().length > 0)
    const diff = spawnSync('git', ['diff', '--shortstat', 'HEAD'], { cwd: root, encoding: 'utf8' })
    const diffStat = (diff.stdout ?? '').trim()
    return {
      root,
      branch,
      dirty: statusLines.length > 0,
      statusLines,
      diffStat,
    }
  })
}

export function formatChangesReport(roots: readonly WorktreeRootChanges[]): string {
  const lines: string[] = [`Dream Changes (${roots.length} worktree root${roots.length === 1 ? '' : 's'})`]
  for (const r of roots) {
    const badge = r.dirty ? `${r.statusLines.length} changed` : 'clean'
    lines.push(`\n[${r.branch}] ${r.root} (${badge})`)
    if (r.diffStat) lines.push(`  diff: ${r.diffStat}`)
    for (const s of r.statusLines.slice(0, 30)) lines.push(`  ${s}`)
    if (r.statusLines.length > 30) lines.push(`  ... +${r.statusLines.length - 30} more`)
  }
  return lines.join('\n')
}

const USAGE =
  'Usage:\n' +
  '  node scripts/worktree-guard.ts changes [--repo <dir>] [--json]\n' +
  '  node scripts/worktree-guard.ts check-surfaces --unit <id>:<p1,p2> --unit <id2>:<p3>\n'

function runCli(): void {
  const argv = process.argv.slice(2)
  const cmd = argv[0]

  try {
    if (cmd === 'changes') {
      let repoDir = process.cwd()
      let asJson = false
      for (let i = 1; i < argv.length; i++) {
        if (argv[i] === '--repo') {
          const v = argv[++i]
          if (!v) {
            console.error(USAGE)
            process.exit(2)
          }
          repoDir = resolve(v)
        } else if (argv[i] === '--json') {
          asJson = true
        } else {
          console.error(USAGE)
          process.exit(2)
        }
      }
      const roots = collectWorkspaceChanges(repoDir)
      console.log(asJson ? JSON.stringify(roots, null, 2) : formatChangesReport(roots))
      process.exit(0)
    }

    if (cmd === 'check-surfaces') {
      const units: SurfaceUnit[] = []
      for (let i = 1; i < argv.length; i++) {
        if (argv[i] === '--unit') {
          const spec = argv[++i] ?? ''
          const colon = spec.indexOf(':')
          if (colon <= 0) {
            console.error(`✘ Invalid --unit spec '${spec}' (expected <id>:<p1,p2>)`)
            process.exit(2)
          }
          const id = spec.slice(0, colon)
          const paths = spec.slice(colon + 1).split(',').map((s) => s.trim()).filter(Boolean)
          if (paths.length === 0) {
            console.error(`✘ Unit '${id}' declared no paths`)
            process.exit(2)
          }
          units.push({ id, paths })
        } else {
          console.error(USAGE)
          process.exit(2)
        }
      }
      if (units.length < 2) {
        console.error('✘ check-surfaces requires at least two --unit declarations')
        process.exit(2)
      }
      const conflicts = checkDisjointSurfaces(units)
      if (conflicts.length > 0) {
        for (const c of conflicts) {
          console.error(`✘ Overlap: ${c.unitA} (${c.pathA}) <-> ${c.unitB} (${c.pathB})`)
        }
        process.exit(1)
      }
      console.log(`✔ Disjoint surfaces verified across ${units.length} parallel units`)
      process.exit(0)
    }

    console.error(USAGE)
    process.exit(2)
  } catch (e) {
    console.error(`✘ ${(e as Error).message}`)
    process.exit(1)
  }
}

if (import.meta.main) runCli()
