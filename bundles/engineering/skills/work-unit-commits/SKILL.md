---
name: work-unit-commits
description: "Trigger: commit, commits, slice, work unit, chained PR, conventional commit, 400 lines. Plans and executes reviewable ODD work-unit commits with tests and docs bundled alongside behavior."
license: Apache-2.0
metadata:
  author: gentleman-programming
  version: "1.0"
---

## Activation Contract

Load when planning or committing work units on an ODD feature branch, especially when total authored changes approach or exceed ~400 lines or when a unit touches a High-Risk item.

## Hard Rules

1. **One coherent behavior per commit**: bundle implementation, tests, and docs for a single behavior together. Never split one behavior into separate "code", "tests", and "docs" commits.
2. **High-Risk isolation**: any unit whose `Risk:` line names a High-Risk item (1–6) MUST land in its own dedicated commit so independent verification can inspect it in isolation.
3. **~400-line planning heuristic**: aim for ~400 authored changed lines (additions + deletions, excluding generated lockfiles) per reviewable slice. Treat this as a clarity heuristic, never an excuse to omit tests, minify code, or create artificial splits.
4. **Conventional Commits only**: use `<type>(<scope>): <summary>` (`feat`, `fix`, `refactor`, `test`, `docs`, `chore`). Never add `Co-Authored-By` or AI attribution trailers.
5. **Delivery boundary**: work-unit commits on the feature branch are part of authorized ODD execution; `git push`, PR creation, and merge remain explicit human decisions (`ask-on-risk` default).
6. **Evidence tracking**: record the short commit SHA in `odd/tasks/<feature>.md` immediately after each work-unit commit.

## Execution Steps

1. Run `git status --short` and `git diff --stat` to confirm only the current unit's files are staged.
2. Verify focused tests and typecheck are green before committing.
3. Stage the unit's exact files and commit with a clear Conventional Commit message.
4. Record the commit SHA and observed check results in `odd/tasks/<feature>.md`.

## Output Contract

Report each landed work-unit commit in one verifiable line:

`Commit: <short-sha> | Unit: <T#> | Risk: <item N|none> | Diff: +<ins>/-<del>`
