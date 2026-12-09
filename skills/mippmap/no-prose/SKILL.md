---
name: no-prose
description: "Audit agent-facing prose, move every rule a check can enforce into code, and keep the rest only if it passes a blinded ablation."
disable-model-invocation: true
---

# No prose

Audit the agent-facing prose in scope, turn every rule a check can enforce into one, and keep only the prose that proves its value under the **eval** skill.

The scope is the files or directories the caller names. Without one, it is the repository's `AGENTS.md`, `CLAUDE.md`, `CODING_STANDARDS.md`, `docs/agents/`, `.agents/skills/` and `.opencode/`. In the skills repository behind `~/.agents`, it is `skills/` and `models.md`.

## 1. Inventory

List every file in scope with its byte size, and the total. Sort each claim, not each file, into one of three kinds:

- **restates**: says what code, types, config, package scripts or an existing check already says or enforces.
- **enforceable**: a fixed pattern a type, a lint rule, a test, a hook or `scripts/check.ts` could reject.
- **judgment**: needs a reader to weigh the case, so no check could stand in for it.

Run `bun scripts/usage.ts --days 30` in the skills repository, and list each skill in scope that no session used.

## 2. Enforce first, then delete

1. Delete every **restates** claim.
2. Turn each **enforceable** claim into a check whose error names the fix. Prove the check fails on a real violation, then delete the claim, so the check is its only source. A check on the skills themselves goes in `scripts/check.ts`, with a case in `scripts/check.test.ts` that breaks a copy of the tree.
3. Keep an operational, security or policy guardrail until a check that enforces it exists and has failed on a violation. A sketch of a check is not one.
4. Move any **judgment** claim in an always-loaded file, such as `AGENTS.md`, into the skill or path-scoped file whose task needs it. An always-loaded file keeps only what every session needs.

Stop here when no prose survives, or when the only survivors are short guardrails a check can't enforce. Reply with the edits and the byte counts.

## 3. Ablate what survives

Run the **eval** skill on the surviving prose, with one or two real tasks from the repository that the prose is meant to steer. Use three arms:

- **full**: the current text.
- **trimmed**: the text after step 2.
- **bare**: the root instruction file alone, with no skills and no docs.

Preregister the keep rule in the case file before any run. One example rule: drop the longer text unless its median beats the shorter one by at least 2 points on the case's checks, with no new failures. Judge a file's effect by whether a run opened it, from the transcript. A file that sat in context unopened can't have helped.

## 4. Report and prune

Report the scorecard for the three arms, with medians, the spread, check pass rates and byte sizes before and after. List every file no run opened, every blinding defect, and each case where prose helped or hurt. Delete what fails the preregistered rule, with no exceptions. Turn each failure that recurs across replicates into a check.
