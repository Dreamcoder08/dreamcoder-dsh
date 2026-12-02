# Gentle Shell ODD Parity Bar (`dreamcoder-dsh`)

Reference alignment between [`Gentleman-Programming/gentle-shell`](https://github.com/Gentleman-Programming/gentle-shell) (Pi-native ODD workspace) and `dreamcoder-dsh` (DeepSeek Harness out-of-tree engineering layer).

| Capability | `gentle-shell` / Gentle AI ODD | `dreamcoder-dsh` Implementation |
|---|---|---|
| Canonical workflow | 7-step Organic Driven Development (ODD) | `policy/AGENTS.md`, `bundles/engineering/cordis.patch.yml`, `workflows/odd.md`, `contracts/odd.json`, `scripts/odd-gate.ts` |
| Task tracking | `odd/tasks/<feature>.md` + Engram mirror `odd/<feature>/tasks` | `scripts/odd-tasks.ts` (`init`, `validate`, `status`) + `memory-gate` |
| Persistent memory | Engram v1.20+ (`mem_current_project`, `mem_review`, `mem_save`, `mem_session_summary`) | `memory/engram.cordis.yml` + `bundles/engineering/skills/memory-gate/SKILL.md` |
| Permission modes | `/gentle:mode <normal\|auto\|yolo\|super-yolo>` + immutable hard blocks | `/dream-mode` in `bundles/engineering/host.mjs` + `scripts/security-gate.ts` |
| Multi-worktree diffs | `/gentle:changes` + disjoint writer surfaces / isolated Git worktrees | `/dream-changes` in `bundles/engineering/host.mjs` + `scripts/worktree-guard.ts` |
| Live skill index | Body-free skill registry + contextual loading | `scripts/skill-registry.ts` + `scripts/skill-router.ts` (top-3) |
| High-Risk review | Independent verifier + optional `judgment-day` blind dual review | `bundles/engineering/skills/judgment-day/SKILL.md`, `review-4r`, `work-unit-commits` |
