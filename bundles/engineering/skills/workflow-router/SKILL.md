---
name: workflow-router
description: "Trigger: odd, clasificar, riesgo, workflow, small, large, high-risk, router. Routes every incoming request through the 7-step Organic Driven Development (ODD) protocol."
license: Apache-2.0
metadata:
  author: gentleman-programming
  version: "2.0"
---

## Activation Contract

Load on every new task before proposing or mutating files. Classify via the **3-criteria Small test** and the **6-item High-Risk list** — never by counting files, commands, tests, or lines.

## ODD Protocol (7 Mandatory Steps)

1. **Authorize** — Confirm explicit mutation authorization; keep read-only requests read-only.
2. **Explore** — Stay within the inline budget (1 parallel batch, ≤3 calls, ~10k tokens); fire Mapping trigger (`explorer`) only if >5 sequential lookups or beyond budget.
3. **Resolve uncertainty** — Ask at most one focused question for real product ambiguity; preserve Lossless Blocking Prompts.
4. **Classify** — Apply the Small test and High-Risk list below.
5. **Track** — Small tasks stay inline with no durable task files. Large tasks create `odd/tasks/<feature>.md` + Engram mirror `odd/<feature>/tasks` before the first source write.
6. **Implement** — Work task-by-task, RED→GREEN, differential check on shared code, work-unit commits (~400-line heuristic), risk-tiered verification.
7. **Close** — Report verified outcomes with observable proof, `Risk:` line, and `mem_session_summary`.

## 3-Criteria Small Test

A task is **small** ONLY when ALL three hold:
1. **Understood**: outcome and edit points are clear within the inline evidence budget; no open product decision.
2. **Contained risk**: touches none of the 6 High-Risk items below.
3. **Resumable from diff**: another engineer could finish from the original request and `git diff` alone.

If the resume test fails, classify as **large**.

## 6-Item High-Risk List (Verification Trigger)

1. Irreversible stored data or persisted format changes that cannot be rebuilt.
2. Security: auth, permissions, credentials, secrets, guards, sandbox.
3. Consumed contracts: changing/removing public API, CLI flags, config formats, published exports, or shared code used by unmentioned behavior.
4. Concurrency: locks, races, async ordering.
5. Delivery or environment: installers, release, CI, deploy, dependencies.
6. No runnable test would catch a regression in what changes.

## Delegation & Verification Routing

- **Inline direct (default)**: small tasks and large tasks without a Writer trigger reason.
- **Writer trigger**: ONLY 2+ independent units with disjoint edit surfaces (or isolated worktrees) of ~100+ lines launched together, OR ~150k context backstop.
- **Delegated Verification Gate**: `passive` (structural readback) · `medium` (writer self-verification) · `high` (named High-Risk item → independent fresh-context verifier + max 1 fix batch + 1 targeted recheck).

## Output Contract

Before mutating the repository, emit:

`Route: <small|large> (<inline|delegated>) | Risk: <item N (reason)|none>`

## References

Authoritative workflow document (shipped alongside this skill): `workflows/odd.md` (synced from repo root `workflows/odd.md` and contracted by `contracts/odd.json`). Global policy: `policy/AGENTS.md`.
