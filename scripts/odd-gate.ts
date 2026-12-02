#!/usr/bin/env node
// odd-gate.ts — runtime gate for the 7-step Organic Driven Development (ODD) workflow.
//
// Enforces sequential execution of contracts/odd.json stages:
//   authorize -> explore -> resolve-uncertainty -> classify -> track -> implement -> close
//
// Records state in `.evidence/odd-<mission>.json`. Fails closed on out-of-order
// stages, missing `odd/tasks/*.md` reference for large tasks, or missing
// independent verification evidence on High-Risk tasks.
//
// Usage:
//   node scripts/odd-gate.ts start   --mission <name> [--size small|large] [--risk none|item-1..item-6] [--force]
//   node scripts/odd-gate.ts advance --mission <name> --stage <id> --note "<evidence>"
//   node scripts/odd-gate.ts status  --mission <name>
//   node scripts/odd-gate.ts verify  --mission <name>
//
// Exit codes: 0 OK · 1 gate violated or incomplete · 2 invalid CLI usage.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

interface Stage {
  id: string
  heading: string
}

interface Contract {
  workflow: string
  risk: string[]
  stages: Stage[]
}

interface StageState {
  id: string
  completedAt: string
  note: string
}

interface OddMissionState {
  mission: string
  workflow: 'odd'
  size: 'small' | 'large'
  risk: string
  contractStages: string[]
  stages: StageState[]
  startedAt: string
}

const VALID_SIZES = new Set(['small', 'large'])
const VALID_RISKS = new Set(['none', 'item-1', 'item-2', 'item-3', 'item-4', 'item-5', 'item-6'])

const USAGE =
  'Usage:\n' +
  '  node scripts/odd-gate.ts start   --mission <name> [--size small|large] [--risk none|item-1..item-6] [--force]\n' +
  '  node scripts/odd-gate.ts advance --mission <name> --stage <id> --note "<evidence>"\n' +
  '  node scripts/odd-gate.ts status  --mission <name>\n' +
  '  node scripts/odd-gate.ts verify  --mission <name>\n'

const repoRoot = join(import.meta.dirname, '..')

function parseNamedArgs(argv: readonly string[]): Record<string, string | true> {
  const KNOWN = new Set(['mission', 'size', 'risk', 'stage', 'note', 'force'])
  const out: Record<string, string | true> = {}
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === undefined) continue
    if (!a.startsWith('--')) throw new Error(`Unknown argument: ${a}`)
    const key = a.slice(2)
    if (!KNOWN.has(key)) throw new Error(`Unknown argument: ${a}`)
    const next = argv[i + 1]
    if (next === undefined || next.startsWith('--')) out[key] = true
    else {
      out[key] = next
      i++
    }
  }
  return out
}

function statePath(mission: string): string {
  const dir = join(process.cwd(), '.evidence')
  mkdirSync(dir, { recursive: true })
  return join(dir, `odd-${mission}.json`)
}

function loadOddContract(): Contract {
  const p = join(repoRoot, 'contracts', 'odd.json')
  if (!existsSync(p)) throw new Error(`Missing ODD contract: ${p}`)
  return JSON.parse(readFileSync(p, 'utf8')) as Contract
}

function loadMission(mission: string): OddMissionState {
  const p = statePath(mission)
  if (!existsSync(p)) throw new Error(`No ODD state for mission '${mission}' (${p}). Did you run 'start'?`)
  return JSON.parse(readFileSync(p, 'utf8')) as OddMissionState
}

const argv = process.argv.slice(2)
const cmd = argv[0]

try {
  if (cmd === 'start') {
    const args = parseNamedArgs(argv.slice(1))
    const mission = String(args.mission ?? '')
    const size = typeof args.size === 'string' ? args.size : 'small'
    const risk = typeof args.risk === 'string' ? args.risk : 'none'

    if (mission === '' || !VALID_SIZES.has(size) || !VALID_RISKS.has(risk)) {
      console.error(USAGE)
      process.exit(2)
    }
    if (/[/\\]|\.\./.test(mission)) throw new Error('Invalid mission name')

    const contract = loadOddContract()
    if (existsSync(statePath(mission)) && args.force !== true) {
      console.error(
        `✘ Mission '${mission}' already has ODD state. Re-starting would erase progress. Use --force to reset.`,
      )
      process.exit(1)
    }

    const state: OddMissionState = {
      mission,
      workflow: 'odd',
      size: size as 'small' | 'large',
      risk,
      contractStages: contract.stages.map((s) => s.id),
      stages: [],
      startedAt: new Date().toISOString(),
    }
    writeFileSync(statePath(mission), JSON.stringify(state, null, 2) + '\n')
    console.log(
      `✔ ODD started: ${mission} (size=${size}, risk=${risk}) — stages: ${state.contractStages.join(' -> ')}`,
    )
    process.exit(0)
  } else if (cmd === 'advance') {
    const args = parseNamedArgs(argv.slice(1))
    const mission = String(args.mission ?? '')
    const stage = String(args.stage ?? '')
    const note = typeof args.note === 'string' ? args.note : ''
    if (mission === '' || stage === '' || note.trim() === '') {
      console.error(USAGE)
      process.exit(2)
    }
    const state = loadMission(mission)
    const nextIdx = state.stages.length
    const expected = state.contractStages[nextIdx]
    if (expected === undefined) {
      console.error(`✘ Mission '${mission}' already completed all ODD stages.`)
      process.exit(1)
    }
    if (stage !== expected) {
      console.error(
        `✘ ODD gate violation: expected stage '${expected}' (step ${nextIdx + 1}/${state.contractStages.length}), received '${stage}'.`,
      )
      process.exit(1)
    }
    if (stage === 'track' && state.size === 'large' && !/odd\/tasks\/[^\s]+\.md/.test(note)) {
      console.error(
        `✘ ODD gate violation: large mission '${mission}' requires an 'odd/tasks/<feature>.md' locator in the 'track' stage note.`,
      )
      process.exit(1)
    }

    state.stages.push({ id: stage, completedAt: new Date().toISOString(), note })
    writeFileSync(statePath(mission), JSON.stringify(state, null, 2) + '\n')
    const remaining = state.contractStages.slice(state.stages.length)
    console.log(
      `✔ ODD stage '${stage}' recorded (${state.stages.length}/${state.contractStages.length})` +
        (remaining.length > 0 ? ` — next: ${remaining[0]}` : ' — ODD workflow complete'),
    )
    process.exit(0)
  } else if (cmd === 'status') {
    const args = parseNamedArgs(argv.slice(1))
    const mission = String(args.mission ?? '')
    if (mission === '') {
      console.error(USAGE)
      process.exit(2)
    }
    const state = loadMission(mission)
    console.log(
      `Mission: ${state.mission} | workflow: odd | size: ${state.size} | risk: ${state.risk} (${state.stages.length}/${state.contractStages.length})`,
    )
    for (const id of state.contractStages) {
      const done = state.stages.find((s) => s.id === id)
      console.log(`  ${done ? '✔' : '○'} ${id}${done ? ` — ${done.note}` : ''}`)
    }
    process.exit(0)
  } else if (cmd === 'verify') {
    const args = parseNamedArgs(argv.slice(1))
    const mission = String(args.mission ?? '')
    if (mission === '') {
      console.error(USAGE)
      process.exit(2)
    }
    const state = loadMission(mission)
    const missing = state.contractStages.filter((id) => !state.stages.some((s) => s.id === id))
    if (missing.length > 0) {
      console.error(`✘ Incomplete ODD mission '${mission}' — missing stages: ${missing.join(', ')}`)
      process.exit(1)
    }
    if (state.risk !== 'none') {
      const hasIndependentVerify = state.stages.some(
        (s) => (s.id === 'implement' || s.id === 'close') && /verif(ier|ied|icador|icación)/i.test(s.note),
      )
      if (!hasIndependentVerify) {
        console.error(
          `✘ High-Risk mission '${mission}' (${state.risk}) missing independent verification evidence in 'implement' or 'close' stage note.`,
        )
        process.exit(1)
      }
    }
    console.log(`✔ ODD mission '${mission}' verified (${state.stages.length}/${state.contractStages.length}, risk=${state.risk})`)
    process.exit(0)
  } else {
    console.error(USAGE)
    process.exit(2)
  }
} catch (e) {
  console.error(`✘ ${(e as Error).message}`)
  process.exit(1)
}
