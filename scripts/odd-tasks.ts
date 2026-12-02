#!/usr/bin/env node
// odd-tasks.ts — Organic Driven Development (ODD) feature task-document CLI.
//
// Scaffolds, validates (fail-closed), and reports status for `odd/tasks/<feature>.md`
// documents following the canonical Gentleman ODD layout:
//   Header (Branch, Delivery strategy, Test runner)
//   ## Specs  (S1..Sn)
//   ## Tasks  (T1..Tn with S# link, route, risk)
//   ## Log    (L1 verbatim user request)
//
// Usage:
//   node scripts/odd-tasks.ts init     --feature <slug> --branch <branch> --request "<verbatim>" [--delivery <strategy>] [--runner "<cmd>"] [--dir <dir>] [--force]
//   node scripts/odd-tasks.ts validate --file <path>
//   node scripts/odd-tasks.ts status   --file <path> [--json]
//
// Exit codes: 0 OK · 1 validation/gate failure · 2 invalid CLI usage.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const DELIVERY_STRATEGIES = new Set(['ask-on-risk', 'auto-chain', 'single-pr', 'exception-ok'])

const USAGE =
  'Usage:\n' +
  '  node scripts/odd-tasks.ts init     --feature <slug> --branch <branch> --request "<verbatim>" [--delivery <strategy>] [--runner "<cmd>"] [--dir <dir>] [--force]\n' +
  '  node scripts/odd-tasks.ts validate --file <path>\n' +
  '  node scripts/odd-tasks.ts status   --file <path> [--json]\n'

interface ValidationResult {
  valid: boolean
  errors: string[]
  summary: {
    file: string
    branch: string | null
    deliveryStrategy: string | null
    specsCount: number
    tasksTotal: number
    tasksDone: number
    tasksPending: number
    highRiskTasks: number
  }
}

function parseNamedArgs(argv: readonly string[]): Record<string, string | true> {
  const KNOWN = new Set(['feature', 'branch', 'request', 'delivery', 'runner', 'dir', 'file', 'force', 'json'])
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

export function validateOddDocument(filePath: string): ValidationResult {
  const errors: string[] = []
  if (!existsSync(filePath)) {
    return {
      valid: false,
      errors: [`File does not exist: ${filePath}`],
      summary: {
        file: filePath,
        branch: null,
        deliveryStrategy: null,
        specsCount: 0,
        tasksTotal: 0,
        tasksDone: 0,
        tasksPending: 0,
        highRiskTasks: 0,
      },
    }
  }

  const content = readFileSync(filePath, 'utf8')
  const specsIdx = content.search(/^## Specs\s*$/m)
  const tasksIdx = content.search(/^## Tasks\s*$/m)
  const logIdx = content.search(/^## Log\s*$/m)

  if (specsIdx === -1) errors.push('Missing required section: ## Specs')
  if (tasksIdx === -1) errors.push('Missing required section: ## Tasks')
  if (logIdx === -1) errors.push('Missing required section: ## Log')
  if (specsIdx !== -1 && tasksIdx !== -1 && logIdx !== -1) {
    if (!(specsIdx < tasksIdx && tasksIdx < logIdx)) {
      errors.push('Sections out of canonical ODD order (required: Header -> ## Specs -> ## Tasks -> ## Log)')
    }
  }

  const header = specsIdx > 0 ? content.slice(0, specsIdx) : content.slice(0, 400)
  const branchMatch = /Branch:\s*`?([^|\n`]+)`?/i.exec(header)
  const deliveryMatch = /Delivery strategy:\s*`?([a-z-]+)`?/i.exec(header)
  const hasRunner = /Test runner:\s*.+/i.test(header)

  const branch = branchMatch?.[1]?.trim() ?? null
  const deliveryStrategy = deliveryMatch?.[1]?.trim() ?? null

  if (!branch) errors.push('Header missing Branch declaration')
  if (!deliveryStrategy || !DELIVERY_STRATEGIES.has(deliveryStrategy)) {
    errors.push(`Header missing valid Delivery strategy (${[...DELIVERY_STRATEGIES].join('|')})`)
  }
  if (!hasRunner) errors.push('Header missing Test runner declaration')

  const specsSection =
    specsIdx !== -1 && tasksIdx > specsIdx ? content.slice(specsIdx, tasksIdx) : ''
  const tasksSection =
    tasksIdx !== -1 && logIdx > tasksIdx ? content.slice(tasksIdx, logIdx) : ''
  const logSection = logIdx !== -1 ? content.slice(logIdx) : ''

  const specMatches = [...specsSection.matchAll(/^-\s+\*\*S(\d+)\b/gm)]
  if (specMatches.length === 0) {
    errors.push('## Specs must declare at least one numbered requirement (e.g. "- **S1 ...**")')
  }

  const taskLines = tasksSection
    .split('\n')
    .filter((l) => /^-\s+\[[ xX]\]\s+\*\*T\d+\*\*/.test(l))

  let tasksDone = 0
  let tasksPending = 0
  let highRiskTasks = 0

  if (taskLines.length === 0) {
    errors.push('## Tasks must declare at least one task line (e.g. "- [ ] **T1** (`S1`, route: `inline`, risk: `none`) ...")')
  }

  for (const line of taskLines) {
    const idMatch = /\*\*(T\d+)\*\*/.exec(line)
    const tid = idMatch?.[1] ?? 'T?'
    if (/^-\s+\[[xX]\]/.test(line)) tasksDone++
    else tasksPending++

    if (!/`S\d+(?:[-,]S?\d+)*`|\bS\d+\b/.test(line)) {
      errors.push(`Task ${tid}: missing linked spec reference (S#)`)
    }
    if (!/route:\s*`?(inline|delegated)`?/i.test(line)) {
      errors.push(`Task ${tid}: missing route declaration (inline|delegated)`)
    }
    const riskMatch = /risk:\s*`?(item\s+[1-6]\b[^`|)]*|none)`?/i.exec(line)
    if (!riskMatch) {
      errors.push(`Task ${tid}: missing valid Risk declaration (risk: item 1..6 or none)`)
    } else if (/^item\s+[1-6]/i.test(riskMatch[1] ?? '')) {
      highRiskTasks++
    }
  }

  if (!/\*\*L1\b/.test(logSection)) {
    errors.push('## Log must contain L1 with the verbatim original user request')
  }

  return {
    valid: errors.length === 0,
    errors,
    summary: {
      file: filePath,
      branch,
      deliveryStrategy,
      specsCount: specMatches.length,
      tasksTotal: taskLines.length,
      tasksDone,
      tasksPending,
      highRiskTasks,
    },
  }
}

function runCli(): void {
  const argv = process.argv.slice(2)
  const cmd = argv[0]

  try {
    if (cmd === 'init') {
      const args = parseNamedArgs(argv.slice(1))
      const feature = String(args.feature ?? '')
      const branch = String(args.branch ?? '')
      const request = String(args.request ?? '')
      const delivery = typeof args.delivery === 'string' ? args.delivery : 'ask-on-risk'
      const runner = typeof args.runner === 'string' ? args.runner : 'pnpm typecheck && pnpm test'
      const dir = typeof args.dir === 'string' ? resolve(args.dir) : join(process.cwd(), 'odd', 'tasks')

      if (!feature || !branch || !request) {
        console.error(USAGE)
        process.exit(2)
      }
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(feature)) {
        console.error(`✘ Invalid feature slug '${feature}' (expected kebab-case)`)
        process.exit(2)
      }
      if (!DELIVERY_STRATEGIES.has(delivery)) {
        console.error(`✘ Invalid delivery strategy '${delivery}'`)
        process.exit(2)
      }

      mkdirSync(dir, { recursive: true })
      const target = join(dir, `${feature}.md`)
      if (existsSync(target) && args.force !== true) {
        console.error(`✘ Feature task file already exists: ${target} (use --force to overwrite)`)
        process.exit(1)
      }

      const today = new Date().toISOString().slice(0, 10)
      const doc =
        `# Feature: ${feature}\n` +
        `Branch: \`${branch}\` | Delivery strategy: \`${delivery}\` | Forecast: TBD\n` +
        `Test runner: \`${runner}\`\n\n` +
        `## Specs\n\n` +
        `- **S1 — Core requirement**\n` +
        `  - User request (verbatim): ${JSON.stringify(request)}\n` +
        `  - Acceptance criteria: observable tests and checks pass.\n\n` +
        `## Tasks\n\n` +
        `- [ ] **T1** (\`S1\`, route: \`inline\`, risk: \`none\`) — Implement S1 with RED->GREEN tests. | Commit: pending | Evidence: pending\n\n` +
        `## Log\n\n` +
        `- **L1 (${today})** — Original user request (verbatim):\n` +
        `  > ${request}\n`

      writeFileSync(target, doc)
      console.log(`✔ ODD feature document created: ${target}`)
      process.exit(0)
    } else if (cmd === 'validate') {
      const args = parseNamedArgs(argv.slice(1))
      const file = typeof args.file === 'string' ? resolve(args.file) : ''
      if (!file) {
        console.error(USAGE)
        process.exit(2)
      }
      const res = validateOddDocument(file)
      if (!res.valid) {
        for (const err of res.errors) console.error(`✘ ${err}`)
        process.exit(1)
      }
      console.log(
        `✔ ODD document valid: ${res.summary.specsCount} spec(s), ${res.summary.tasksDone}/${res.summary.tasksTotal} tasks done, ${res.summary.highRiskTasks} high-risk`,
      )
      process.exit(0)
    } else if (cmd === 'status') {
      const args = parseNamedArgs(argv.slice(1))
      const file = typeof args.file === 'string' ? resolve(args.file) : ''
      if (!file) {
        console.error(USAGE)
        process.exit(2)
      }
      const res = validateOddDocument(file)
      if (args.json === true) {
        console.log(JSON.stringify(res, null, 2))
      } else {
        console.log(`File: ${res.summary.file}`)
        console.log(`Branch: ${res.summary.branch ?? 'unknown'} | Delivery: ${res.summary.deliveryStrategy ?? 'unknown'}`)
        console.log(`Progress: ${res.summary.tasksDone}/${res.summary.tasksTotal} tasks done (${res.summary.highRiskTasks} high-risk)`)
        if (!res.valid) {
          for (const err of res.errors) console.error(`✘ ${err}`)
        }
      }
      process.exit(res.valid ? 0 : 1)
    } else {
      console.error(USAGE)
      process.exit(2)
    }
  } catch (e) {
    console.error(`✘ ${(e as Error).message}`)
    process.exit(2)
  }
}

if (import.meta.main) runCli()
