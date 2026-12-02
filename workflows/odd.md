# Workflow: Organic Driven Development (ODD)

Organic Driven Development (ODD) is the single canonical engineering workflow of `dreamcoder-dsh`, inspired by Gentleman Programming's `gentle-ai` and `gentle-shell`. Every request enters this 7-step protocol automatically, without requiring the user to ask for a workflow, a plan, or task tracking.

## 1. Authorize

Establish whether the user explicitly authorizes a mutation.

- Investigation, explanation, review, audit, comparison, and planning-only requests are **read-only**: never edit files, delegate a writer, or create implementation artifacts.
- If change intent is ambiguous or conditional, ask one focused clarification question and remain read-only until answered.
- Once an outcome is authorized, its in-scope implementation, documentation, and verification steps continue automatically without asking permission between transitions (**Authorized Work Continuity**).

## 2. Explore

Inspect the existing codebase, tests, and constraints proportionately before proposing or writing anything.

- **Inline evidence budget**: one parallel batch, at most 3 calls and ~10k tokens using bounded reads/searches.
- **Mapping trigger**: if understanding exceeds the inline budget or requires more than ~5 sequential lookups, delegate one read-only `explorer` subagent (handoff ≤ ~2k tokens with `path:line` evidence + 1 parent spot check). Never explore files you will read anyway before writing inline.
- When Engram is composed, run the mandatory `mem_current_project` startup check before any initial `mem_context`, `mem_search`, or `mem_review`.

## 3. Resolve uncertainty

Resolve genuine product decisions and high-consequence unproven premises before writing code.

- Recommend optional research only for a named uncertainty.
- Use at most one scoped read-only assumption challenge for a high-consequence unproven premise.
- Ask at most one focused question at a time for genuine product ambiguity, then STOP and wait.
- Apply **Lossless Blocking Prompts**: preserve any blocking choice envelope verbatim without summarizing, reordering, or silently defaulting.

## 4. Classify

Size the task using the **3-criteria Small test** — never by counting files, commands, tests, or lines:

1. **Understood**: outcome, scope, and edit locations are clear within the inline evidence budget; no open product decision.
2. **Contained risk**: touches none of the 6 High-Risk items below.
3. **Resumable from diff**: if the session stopped now, someone could finish from the original request and `git diff` alone.

**High-Risk items** (any match fires the Verification trigger):
1. Irreversible stored data or persisted format migrations that cannot be rebuilt.
2. Security: auth, permissions, credentials, secrets, guards, sandbox.
3. Consumed contracts: changing/removing public API, CLI flags, config formats, published exports, or shared code used by unmentioned existing behavior.
4. Concurrency: locks, races, async ordering.
5. Delivery or environment: installers, release, CI, deploy, dependencies.
6. No runnable test would catch a regression in what changes.

Close every code change with `Risk: item N (reason)` or `Risk: none`.

## 5. Track

- **Small task**: work inline, create no durable task artifacts, no feature document, no Engram mirror.
- **Large task** (resume test fails): automatically create `odd/tasks/<feature-name>.md` and its Engram mirror `odd/<feature-name>/tasks` (`capture_prompt: false`) before the first source write.
- Fixed document order: 2–3 line header (branch, delivery strategy, forecast, test runner) → `## Specs` (`S1..Sn` quoting exact user strings/commands verbatim) → `## Tasks` (`T1..Tn` with `S#`, route, risk, status, commit/evidence) → `## Log` (`L1` verbatim user request + corrections and decisions).

## 6. Implement

Execute task-by-task through the smallest safe topology:

- **Direct inline** (default): small tasks and large tasks without a Writer trigger reason.
- **Delegated writer** (ONLY on Writer trigger): (a) 2+ independent units with disjoint edit surfaces (or isolated Git worktrees) each needing ~100+ changed lines, launched together in one turn, or (b) ~150k parent-context backstop. Never split one behavior into separate code/test/docs writers.
- **Handoff by reference**: pass `Spec: odd/tasks/<feature>.md, T#, S#`, instruct workers to read until `## Log`, name shared invariants, and require reporting covered `S#`.
- **Test-first & differential check**: observe RED before fix, implement GREEN, run focused test + suite, and run a differential check against the base commit in an isolated `mktemp -d` directory when shared code changes. Keep scratch outside the worktree.
- **Delegated Verification Gate**: `passive` (structural readback), `medium` (writer self-verification), `high` (named High-Risk item → independent verifier with fresh context + bounded correction: max 1 fix batch + 1 targeted recheck).
- **Work-unit commits**: commit reviewable ~400-line slices on the feature branch with Conventional Commits (no AI attribution); High-Risk units get isolated commits. Refresh the Engram mirror at each task transition.

## 7. Close

Close only when no runnable authorized step remains.

- Report verified outcomes with observable evidence (commands, outputs, exit codes, commits, `Risk:` line), plus every failed, skipped, or pending check honestly.
- Never invent a pass or claim completion while verification is pending.
- Persist session summary via `mem_session_summary` when Engram is available.
- Push, PR creation, and merge remain explicit user decisions under repository policy (`ask-on-risk` delivery strategy).
