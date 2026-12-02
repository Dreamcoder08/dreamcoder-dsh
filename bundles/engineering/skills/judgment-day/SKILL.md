---
name: judgment-day
description: "Trigger: judgment day, dual review, adversarial review, blind review, juzgar, high-risk verify. Runs blind dual adversarial review on High-Risk changes with at most two scoped fix rounds."
license: Apache-2.0
metadata:
  author: gentleman-programming
  version: "1.0"
---

## Activation Contract

Load when the user explicitly requests an adversarial dual review or when a High-Risk ODD change (items 1–6: irreversible data, security, consumed contracts, concurrency, delivery/environment, or missing regression test) requires independent blind verification.

## Hard Rules

1. **Blind independence**: dispatch two independent read-only reviewers (Judge A and Judge B) with fresh context — neither sees the other's findings or the implementer's reasoning.
2. **Evidence-only findings**: every reported defect must cite exact `path:line`, failure mode, and observable impact. Speculative opinions without code or test evidence are discarded.
3. **Bounded correction cycles**: confirmed blockers get at most ONE targeted fix batch followed by ONE focused recheck of those exact blockers. A second fix runs ONLY if the recheck proves the same blocker still fails. Never loop indefinitely.
4. **No scope creep**: fixes address confirmed defects only — never incidental refactors or unrequested features.
5. **Honest partial status**: if blockers remain open after the bounded cycle, mark the unit `partial`, cite the exact unresolved finding, and escalate the concrete decision to the user.

## Execution Steps

1. Supply both blind judges with the baseline commit, diff, feature spec (`odd/tasks/<feature>.md` up to `## Log`), and verification commands.
2. Synthesize confirmed blockers (agreed or independently reproducible) vs false positives.
3. If blockers exist, apply one surgical fix batch, add regression tests, and run one targeted recheck.
4. Emit the final verdict per `S#` requirement.

## Output Contract

Close with a structured verdict:

`Judgment: <APPROVED|CHANGES_REQUIRED|PARTIAL> | Blockers: <N> | Rounds: <1|2>`
