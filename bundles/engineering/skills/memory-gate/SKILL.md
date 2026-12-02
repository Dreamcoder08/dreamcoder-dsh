---
name: memory-gate
description: "Trigger: memory, engram, recall, remember, mem_save, mem_current_project, mem_review, mem_session_summary. Enforces the full Engram v1.20+ persistent memory protocol from the orchestrator."
license: Apache-2.0
metadata:
  author: gentleman-programming
  version: "2.0"
---

## Activation Contract

Load at session start, before architecture-sensitive work, on resume of any tracked ODD feature, and when closing a task or session. Only the **orchestrator** reads and writes Engram; subagents never access Engram directly.

## Mandatory Startup & Project Resolution

Before ANY initial `mem_context`, `mem_search`, or `mem_review` call, call `mem_current_project` with the active workspace directory (`cwd`) and wait for its result (never in parallel):

1. **Workspace mismatch / tool failure (terminal)**: If `cwd` is missing, does not match the runtime workspace, or the tool fails, skip initial project-scoped reads, trust neither `project` nor `available_projects`, and report that Engram resolved a different or unknown directory.
2. **Ambiguous**: If `available_projects` is non-empty or `project_source` is `ambiguous`, never guess and do not read memory yet. Ask the user to choose one value from `available_projects`.
3. **Unique**: Use the exact returned `project` key for all subsequent `mem_context`, `mem_search`, `mem_review`, and `mem_save` calls. Never rewrite or guess it.
4. **No project**: Skip initial project-scoped reads. Never fall back to an omitted `project` or global search unless the user explicitly asks to recall across projects.

Never invent or register a `session_id`; reuse only an authoritative runtime `session_id` when present, otherwise omit it.

## Lifecycle Review (`mem_review`)

- At session start or before architecture-sensitive work, call `mem_review(action: "list", project: <resolved>)` when available.
- `active` observations may be used normally.
- `needs_review` observations are stale context, NOT trusted facts: surface them to the user and verify against current code before relying on them.
- **NEVER** call `mem_review(action: "mark_reviewed")` automatically; only after explicit user confirmation.

## Proactive Save Gate (`mem_save`)

Persist WITHOUT waiting to be asked after:
- Architectural or design decisions (include tradeoffs)
- Verified bug fixes (include root cause)
- Project invariants, canonical commands, or environment setup
- Non-obvious codebase discoveries, gotchas, or conventions

Format: structured string with `What`, `Why`, `Where`, `Learned` (omit `Learned` if none).
- Use stable `topic_key` for evolving topics (upserts without overwriting unrelated topics).
- Set `capture_prompt: false` ONLY for automated artifacts (such as `odd/<feature>/tasks` document mirrors or skill-registry caches). Leave default (`true`) for human/proactive saves.
- **FORBIDDEN ALWAYS**: secrets, credentials, `.env*`, `~/.ssh`, private keys, or raw command dumps.

## ODD Feature Resume & Session Close

- **Resume ODD**: `mem_context` → project/feature-scoped `mem_search` → `mem_get_observation` (full mirror) → read local `odd/tasks/<feature>.md` and reconcile before continuing the next unfinished task.
- **Session Close / Post-Compaction**: ALWAYS call `mem_session_summary` (Goal, Instructions, Discoveries, Accomplished, Next Steps, Relevant Files) before ending a session or immediately after compaction.
- **Delivery Guarantee**: Saving to memory is internal bookkeeping and NEVER replaces replying to the user.

## Output Contract

Close memory operations with a verifiable line:

`Memory: N saved, M retrieved (project=<resolved|none>)`

- If Engram MCP tools are unavailable, state it once and emit `Memory: no backend — 0, 0`; never simulate a write.
