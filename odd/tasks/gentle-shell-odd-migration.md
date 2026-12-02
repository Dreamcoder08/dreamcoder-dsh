# Feature: Gentle Shell–Inspired ODD Configuration for DeepSeek Harness (DSH)
Branch: `feat/gentle-shell-odd` (from `main`) | Delivery strategy: `ask-on-risk` | Forecast: ~1,400–1,900 authored lines (multi-PR / chained slices recommended)
Test runner: `pnpm typecheck && pnpm test && npx tsx scripts/verify-contracts.ts && node scripts/dream-bench.ts --only j1,j2,j3,j4,j7,j8`

## Specs

- **S1 — ODD Protocol & Policy Replacement/Evolution**
  - User request (verbatim): `"inspirate en gentle-shell de gentleman programing para terminar al 100% la configuracion de gentleman para deepseek harnes , crea task detalladamentes para implementar correctamente el flujo ODD , https://github.com/Gentleman-Programming/gentle-shell"`
  - Scope: Upgrade `policy/AGENTS.md`, `bundles/engineering/cordis.patch.yml`, `workflows/`, `contracts/`, and `bundles/engineering/skills/workflow-router/` from the 10-stage SDD/P0–P3 file-count model to the 7-step **Organic Driven Development (ODD)** protocol (`Authorize → Explore → Resolve uncertainty → Classify → Track → Implement task-by-task → Close`), including the 3-criteria Small test (Understood / Contained risk / Resumable from diff), 6-item High-Risk list + `Risk:` line, named Delegation Triggers, risk-tiered Delegated Verification Gate (passive / medium self-verify / high independent verifier + bounded corrections), Authorized Work Continuity, Lossless Blocking Prompts, and Language Domain Contract.
  - Acceptance criteria: `policy/AGENTS.md` fits within the 65,536-byte DSH budget; `cordis.patch.yml` `system-prompt` persona reflects ODD and Gentleman configuration; `workflows/` and `contracts/` validate against `schemas/stage-contract.schema.json`; `workflow-docs-sync.test.ts` and `claims-vs-artifacts.test.ts` pass.
  - Confirmed decision (L2): Full ODD **replaces** the SDD workflows (`direct`/`mini-sdd`/`full-sdd` and `sdd-gate.ts`/`sdd-specs.ts`) as the sole canonical workflow, adopting the full Gentleman ODD configuration and Language Domain Contract (reply matches user language; technical artifacts default to English).

- **S2 — ODD Task Tracking & Gate Tooling (`odd/tasks/` + `odd-gate`)**
  - Scope: Provide deterministic CLI tooling (`scripts/odd-tasks.ts`, `scripts/odd-gate.ts`) to create, validate, update, and verify `odd/tasks/<feature>.md` documents (fixed order: Header → `## Specs` → `## Tasks` → `## Log` with verbatim `L1`, `Risk:` lines, authored-line forecast/running count, delivery strategy) and integrate with `scripts/red-green.ts` (including differential check discipline and isolated `mktemp -d` scratch) and `scripts/evidence-ledger.ts`.
  - Acceptance criteria: `odd-tasks.ts` validates document structure and fails closed on missing `L1`, malformed `Risk:` lines, or out-of-order sections; `odd-gate.ts` enforces ODD step transitions and risk-tiered verification; unit tests cover every rule and edge case.

- **S3 — Full Engram v1.20+ Persistent Memory Protocol**
  - Scope: Upgrade `bundles/engineering/skills/memory-gate/SKILL.md`, `policy/AGENTS.md` §6, and `memory/engram.cordis.yml` docs/checks to implement the full Engram protocol: mandatory `mem_current_project` startup resolution (workspace check / ambiguous / unique / no-project), `mem_review` (`needs_review` stale-context warning, no auto-`mark_reviewed`), proactive save triggers (`What/Why/Where/Learned`), `capture_prompt: false` for automated mirrors (`odd/<feature>/tasks`), `mem_session_summary` close & post-compaction protocol, and 4-step resume reconciliation.
  - Acceptance criteria: `memory-gate` skill and `policy/AGENTS.md` encode all 4 startup branches, lifecycle rules, and mirror sync rules; `scripts/skill-contract.test.ts` and `scripts/dream-doctor.sh` validate the Engram configuration cleanly.

- **S4 — `gentle-shell`-Inspired Permission Modes & Hard-Blocked Approval Guard**
  - Scope: Extend `scripts/security-gate.ts` and `bundles/engineering/host.mjs` with `gentle-shell`-inspired permission modes (`normal | auto | yolo | super-yolo`) switchable via `/dream-mode <mode>`, plus explicit remote-operation authorization boundaries. Hard-blocked sensitive paths (`.env`, `.ssh`, keychains, private keys, cloud credentials) and catastrophic commands (`rm -rf /`, force-push, root clean) remain strictly blocked in ALL modes including `super-yolo`.
  - Acceptance criteria: `/dream-mode` updates active session mode in `host.mjs`; `security-gate.ts` enforces mode-specific policy while proving via tests that hard blocks cannot be bypassed even in `super-yolo`; existing P0–P5 checks remain intact or cleanly mapped.

- **S5 — `gentle-shell`-Inspired Subagent Handoff, Worktree Isolation & `/dream-changes`**
  - Scope: Update the 6 agent presets (`agents/{explorer,architect,implementer,tester,reviewer,security}`) for ODD handoff-by-reference (`Spec: odd/tasks/<feature>.md, T#, S#`, read until `## Log`, report covered `S#`, never delete outside scratch), add `scripts/worktree-guard.ts` for disjoint edit-surface / isolated Git worktree validation for parallel writers, and add `/dream-changes` in `bundles/engineering/host.mjs` to aggregate Git diffs across the main repo and active subagent worktrees.
  - Acceptance criteria: `verify-presets.ts`, `preset-config.test.ts`, `preset-restrictions.test.ts`, `preset-mount-command.test.ts`, and `dream-commands.test.ts` pass; `/dream-changes` aggregates main + worktree status/diff cleanly in unit tests.

- **S6 — Live Skill Registry & Gentleman ODD Skill Suite**
  - Scope: Replace the stale `gentle-pi` `.atl/skill-registry.md` with a DSH-native live, body-free skill registry generator (`scripts/skill-registry.ts` + `install.sh` integration), update existing 7 skills (`workflow-router`, `tdd-evidence`, `review-4r`, `evidence-ledger`, `memory-gate`, `model-router`, `autonomous-mission`) to ODD, and add `work-unit-commits` and `judgment-day` (optional blind dual-review for High-Risk changes) skills in `bundles/engineering/skills/`.
  - Acceptance criteria: All skills pass `scripts/skill-contract.test.ts`; `scripts/skill-router.ts` and `scripts/skill-registry.ts` produce deterministic body-free indexes; `install.sh` symlinks all skills cleanly without absolute paths in repo.

- **S7 — Guardrails, Bench Journeys, Doctor & Documentation Parity**
  - Scope: Update guardrail tests (`claims-vs-artifacts.test.ts`, `workflow-docs-sync.test.ts`, `provenance.test.ts`, `bench-coverage.test.ts`), add ODD driven bench journeys in `bench/corpus.ts` (small inline path, large `odd/tasks/` path, `/dream-mode` hard-block verification, `/dream-changes` worktree aggregation), update `scripts/dream-doctor.sh`, `README.md`, `docs/architecture.md`, `docs/provenance.md` (crediting `Gentleman-Programming/gentle-shell` & Gentle AI ODD), add `docs/reference/gentle-shell-odd-bar.md`, and update `CHANGELOG.md`.
  - Acceptance criteria: Full CI gate passes (`pnpm typecheck`, `pnpm test` >= 150 tests, `verify-contracts.ts`, `security-gate.ts`, host-free `dream-bench.ts`, `update-guard.ts --offline`, Python docs link integrity check).

## Tasks

- [x] **T1** (`S1`, route: `inline`, risk: `item 3 — changes shared policy/AGENTS.md, cordis.patch.yml persona, workflows, and contracts`) — Replace/evolve 10-stage SDD pipeline into the 7-step ODD protocol, Gentleman Language Domain Contract, Delegation Triggers, and Delegated Verification Gate across `policy/AGENTS.md`, `bundles/engineering/cordis.patch.yml`, `workflows/odd.md`, `contracts/odd.json`, `schemas/stage-contract.schema.json`, and `bundles/engineering/skills/workflow-router/`. | Commit: `7645b6c` | Evidence: `tsgo` OK, `policy/AGENTS.md` 12,664 B, `verify-contracts.ts` OK, 20/20 tests pass
- [x] **T2** (`S2`, route: `inline`, risk: `item 3 — modifies/evolves shared gate and evidence-ledger tooling`) — Implement `scripts/odd-tasks.ts` (scaffold/validate/update `odd/tasks/<feature>.md`) and `scripts/odd-gate.ts` (ODD step & risk-tier gate integrated with `red-green.ts` and `evidence-ledger.ts`), plus full RED→GREEN unit tests (`scripts/odd-tasks.test.ts`, `scripts/odd-gate.test.ts`). | Commit: `370c112` | Evidence: `tsgo` OK, 16/16 tests pass (`odd-tasks` 6, `odd-gate` 4, `evidence-ledger` 6)
- [x] **T3** (`S3`, route: `inline`, risk: `none — skill/policy documentation and doctor check`) — Upgrade `bundles/engineering/skills/memory-gate/SKILL.md` and `policy/AGENTS.md` §6 to the complete Engram v1.20+ startup (`mem_current_project`), lifecycle (`mem_review`), proactive save (`capture_prompt: false` for mirrors), session close (`mem_session_summary`), and resume reconciliation protocol. | Commit: `10b188f` | Evidence: `skill-contract.test.ts` 22/22 pass + structural readback
- [x] **T4** (`S4`, route: `inline`, risk: `item 2 — security permission modes and hard-blocked approval guard`) — Implement `gentle-shell`-inspired permission modes (`normal | auto | yolo | super-yolo`) in `scripts/security-gate.ts` and `/dream-mode` command in `bundles/engineering/host.mjs`, preserving immutable hard blocks on sensitive paths and catastrophic commands plus remote-op authorization checks, with RED→GREEN tests. | Commit: `3254e2b` | Evidence: `tsgo` OK, 38/38 tests pass (`security-gate` 32, `dream-commands` 6)
- [x] **T5** (`S5`, route: `inline`, risk: `item 3 — updates shared agent presets and host.mjs command surface`) — Add `scripts/worktree-guard.ts` (disjoint edit-surface & isolated worktree helper), `/dream-changes` multi-worktree diff aggregator in `bundles/engineering/host.mjs`, and update all 6 `agents/*/preset.yml` prompts for ODD handoff-by-reference and risk-tiered verification. | Commit: `a51b7d5` | Evidence: `tsgo` OK, 41/41 tests pass (`worktree-guard`, `dream-commands`, `preset-*`)
- [x] **T6** (`S6`, route: `inline`, risk: `item 5 — updates install.sh skill symlinking and skill registry generation`) — Implement `scripts/skill-registry.ts` (live body-free registry replacing stale `.atl/skill-registry.md`), update all 7 existing skills in `bundles/engineering/skills/` to ODD, add `work-unit-commits` and `judgment-day` skills, and wire into `scripts/install.sh` and `scripts/skill-router.ts`. | Commit: `9df255f` | Evidence: `tsgo` OK, 35/35 tests pass (`skill-contract` 28, `skill-registry` 3, `skill-router` 4)
- [x] **T7** (`S7`, route: `inline`, risk: `item 5 — updates CI-checked bench journeys, doctor checks, and guardrail tests`) — Sync guardrail tests (`claims-vs-artifacts.test.ts`, `workflow-docs-sync.test.ts`, `provenance.test.ts`, `bench-coverage.test.ts`), add ODD journeys to `bench/corpus.ts`, update `scripts/dream-doctor.sh`, `README.md`, `docs/architecture.md`, `docs/provenance.md`, add `docs/reference/gentle-shell-odd-bar.md`, and bump `CHANGELOG.md`. | Commit: `9b8de83` | Evidence: `tsgo` OK, 229/229 tests pass, 6/6 CI bench journeys pass, docs integrity ALL OK, independent verifier blockers fixed

### Detailed Task Breakdown (Implementation Notes & Invariants)

1. **T1 — Core ODD Protocol & Policy (`~250–350 lines`)**
   - Files: `policy/AGENTS.md`, `bundles/engineering/cordis.patch.yml`, `workflows/odd.md` (and `bundles/engineering/skills/workflow-router/workflows/odd.md`), `contracts/odd.json`, `schemas/stage-contract.schema.json`, `bundles/engineering/skills/workflow-router/SKILL.md`.
   - Invariants: `cordis.patch.yml` uses full-replace overrides (no deep-merge); `policy/AGENTS.md` must stay under 65,536 bytes; `workflows/*.md` must stay byte-identical to `bundles/engineering/skills/workflow-router/workflows/*.md`.
   - Verification: `pnpm typecheck`, `npx tsx scripts/verify-contracts.ts`, `node --test scripts/workflow-docs-sync.test.ts scripts/claims-vs-artifacts.test.ts` + independent verifier (High-Risk item 3).

2. **T2 — ODD Task Tracking & Gate CLI (`~300–400 lines`)**
   - Files: `scripts/odd-tasks.ts`, `scripts/odd-tasks.test.ts`, `scripts/odd-gate.ts`, `scripts/odd-gate.test.ts`, `scripts/evidence-ledger.ts`, `scripts/red-green.ts`.
   - Invariants: All tests use `node --test` (never `bun:test`); scratch state lives in `mktemp -d` outside the repo; fail-closed validation on malformed ODD task docs or skipped RED/GREEN evidence.
   - Verification: `pnpm typecheck`, `node --test scripts/odd-tasks.test.ts scripts/odd-gate.test.ts scripts/evidence-ledger.test.ts scripts/red-green.test.ts` + independent verifier (High-Risk item 3).

3. **T3 — Full Engram v1.20+ Protocol (`~120–180 lines`)**
   - Files: `bundles/engineering/skills/memory-gate/SKILL.md`, `policy/AGENTS.md` (§6), `memory/engram.cordis.yml` (comments/docs only if needed).
   - Invariants: Keep `engram mcp` stdio pin (`v1.20.0`) and global `$DSH_HOME/cordis.patch.yml` overlay untouched unless explicitly requested; never auto-call `mem_review mark_reviewed`.
   - Verification: `node --test scripts/skill-contract.test.ts` + structural readback.

4. **T4 — Permission Modes & Approval Guard (`~200–300 lines`)**
   - Files: `scripts/security-gate.ts`, `scripts/security-gate.test.ts`, `bundles/engineering/host.mjs`, `scripts/dream-commands.test.ts`.
   - Invariants: `host.mjs` keeps `inject: ['commands']`; hard blocks (`.env`, `.ssh`, keychains, private keys, cloud credentials, `rm -rf /`, force-push) MUST fail closed across `normal`, `auto`, `yolo`, and `super-yolo`; `DC_SECURITY_BYPASS` remains fail-closed.
   - Verification: `pnpm typecheck`, `node --test scripts/security-gate.test.ts scripts/dream-commands.test.ts`, `npx tsx scripts/security-gate.ts` + independent verifier (High-Risk item 2).

5. **T5 — Worktree Isolation, `/dream-changes` & Agent Presets (`~250–350 lines`)**
   - Files: `scripts/worktree-guard.ts`, `scripts/worktree-guard.test.ts`, `bundles/engineering/host.mjs`, `agents/{explorer,architect,implementer,tester,reviewer,security}/preset.yml`, `scripts/preset-config.test.ts`, `scripts/dream-commands.test.ts`.
   - Invariants: `explorer` and `architect` keep mechanical `@dreamcoder/dsh-tool-restrict` deny `[write, edit]` and no shell; no absolute paths in repo; `/dream-changes` handles repos with zero worktrees and multiple active worktrees safely.
   - Verification: `pnpm typecheck`, `node --test scripts/worktree-guard.test.ts scripts/preset-config.test.ts scripts/preset-restrictions.test.ts scripts/preset-mount-command.test.ts scripts/dream-commands.test.ts` + independent verifier (High-Risk item 3).

6. **T6 — Live Skill Registry & ODD Skill Suite (`~250–350 lines`)**
   - Files: `scripts/skill-registry.ts`, `scripts/skill-registry.test.ts`, `scripts/skill-router.ts`, `scripts/install.sh`, `bundles/engineering/skills/*/SKILL.md`, new `bundles/engineering/skills/work-unit-commits/SKILL.md` and `bundles/engineering/skills/judgment-day/SKILL.md`, remove/replace stale `.atl/skill-registry.md`.
   - Invariants: Body-free registry (name, trigger, path only); `install.sh` remains idempotent and resolves `@BUNDLE_DIR@` / `@RESTRICT_DIR@` placeholders cleanly.
   - Verification: `pnpm typecheck`, `node --test scripts/skill-registry.test.ts scripts/skill-router.test.ts scripts/skill-contract.test.ts scripts/install-e2e.test.ts` + independent verifier (High-Risk item 5).

7. **T7 — Guardrails, Bench Journeys, Doctor & Docs (`~200–300 lines`)**
   - Files: `scripts/claims-vs-artifacts.test.ts`, `scripts/provenance.test.ts`, `scripts/bench-coverage.test.ts`, `bench/corpus.ts`, `scripts/dream-doctor.sh`, `README.md`, `docs/architecture.md`, `docs/provenance.md`, `docs/reference/gentle-shell-odd-bar.md`, `CHANGELOG.md`.
   - Invariants: Every backticked path and markdown link in docs must exist (enforced by CI Python check); total unit tests must stay `>= 150`; host-free bench journeys pass without `dsh` installed.
   - Verification: Full CI suite (`pnpm typecheck && pnpm test && npx tsx scripts/verify-contracts.ts && npx tsx scripts/security-gate.ts && node scripts/dream-bench.ts --only j1,j2,j3,j4,j7,j8 && npx tsx scripts/update-guard.ts --offline`) + independent verifier (High-Risk item 5).

## Log

- **L1 (2026-12-01)** — Original user request (verbatim):
  > inspirate en gentle-shell de gentleman programing para terminar al 100% la configuracion de gentleman para deepseek harnes , crea task detalladamentes para implementar correctamente el flujo ODD , https://github.com/Gentleman-Programming/gentle-shell
- **L2 (2026-12-01)** — User confirmation (verbatim):
  > yes full ODD debemos estar en la vanguardia asi como lo hace gentleman y mas  te autorizo todo
- **Analysis (2026-12-01)**:
  - Mapped `dreamcoder-dsh` (read-only explorer + spot check on `bundles/engineering/cordis.patch.yml` and `policy/AGENTS.md`): repo is currently SDD-era (modeled on `gentle-pi` v2.5.0) with a 10-stage pipeline, P0–P3 file-count risk tiers (`direct`/`mini-sdd`/`full-sdd`), `sdd-gate.ts`/`sdd-specs.ts`, 6 agent presets, 7 skills, 4 `/dream-*` commands, optional Engram v1.20.0 overlay, and 216 tests (CI floor >= 150).
  - Researched `Gentleman-Programming/gentle-shell`: Pi-native ODD workspace with `odd/tasks/` tracking, Engram persistent memory, parallel subagents with disjoint edit surfaces & Git worktrees, `/gentle:mode <normal|auto|yolo|super-yolo>` with hard-blocked sensitive paths/catastrophic commands, and `/gentle:changes` multi-worktree diff aggregator.
  - Created this ODD feature document (`odd/tasks/gentle-shell-odd-migration.md`) with 7 scoped work-unit tasks (`T1`–`T7`).
  - **Open product decision before starting T1 implementation**: Should ODD **replace** the existing SDD workflows (`direct`/`mini-sdd`/`full-sdd` + `sdd-gate.ts`) cleanly as the sole workflow, or keep SDD as a legacy/optional mode alongside ODD? Also confirm whether to adopt the full Gentleman persona voice or keep the sober Dreamcoder tone with Gentleman's ODD/Engram/Delegation rules.
