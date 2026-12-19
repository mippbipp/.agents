---
name: code-review
description: "Review changes since a fixed point across correctness, documented standards and the originating spec. Use when reviewing a branch, PR or work in progress."
disable-model-invocation: true
---

# Code review

Review the diff between `HEAD` and a fixed point on three axes, reported separately and never ranked against each other. A change can pass one axis and fail another, and separate reports stop one from masking the other. The review fixes nothing.

- **Correctness**: adversaries try to break the change, and a finding survives only when a rerun proves it.
- **Standards**: the repository's documented rules, the smell baseline, and the comment rule.
- **Spec**: whether the diff implements the originating issue or spec, proven on the running app through the project's verify skill when it has one.

## 1. Pin the fixed point

Use the fixed point the user supplied, or ask for one. Capture `git diff <fixed-point>...HEAD` and `git log <fixed-point>..HEAD --oneline`. Confirm the ref resolves, the diff is non-empty, and `git status --porcelain` prints nothing, so every reviewer reads the same code. Commit or stash first.

## 2. Gather the intent, spec and standards

Find the spec in this order: issue references in the commits, fetched through the tracker `AGENTS.md` names; a path the user supplied; a matching file under `docs/`, `specs/` or `.scratch/`. With none, the Spec axis reports "no spec".

State the intent in your own words: what the change is for and the problem it solves, from the user's message, the commits and the spec.

List the standards files: `AGENTS.md` and the files it points to, and `CODING_STANDARDS.md` and `CONTRIBUTING.md` with the files they point to, when they exist.

Look for a verify skill: a `.agents/skills/verify-*/SKILL.md` in the repository. When it says two instances can't run side by side, spawn the Spec reviewer after the adversaries finish, not alongside them.

## 3. Run the axes

Spawn every reviewer below in one message, except as step 2 says for a verify skill, with the `subagent` tool and agent `general`. Spawn each into its own worktree, per `~/.agents/skills/mippmap/worktrees.md`, without `--carry`, since step 1 left the tree clean. Each prompt is the material named, its worktree path and its brief below, with `<code-review>` and `<no-comments>` the absolute paths of this skill's folder and the **no-comments** skill's folder. Write every file path in the material, such as the verify skill, the spec and the standards files, as an absolute path under that reviewer's worktree. Add nothing else.

**Standards.** Model: the `judgment and prose` line of `~/.agents/skills/mippmap/models.md`. Material: the diff command, the commit list and the standards files.

> Report every place this diff breaks a rule written in the listed standards files, by file or hunk, citing the file and the rule. Then check the diff against `<code-review>/smells.md`, the **code-best-practices** skill, the **typescript-best-practices** skill when the diff touches TypeScript or JavaScript, and the **rust-best-practices** skill and the **rust-review** skill when it touches Rust. Name each smell or rule with the hunk. Where a listed standards file and a skill disagree, the standards file wins. Mark documented-rule breaches as hard and smells as judgement calls. Skip what a linter, formatter or type checker in the repository enforces. Then apply `<no-comments>/rule.md`, report only, with the scope set to the comments this diff adds or changes. Then apply the **clean-copy** skill, report only, to the user-facing strings this diff adds or changes. Edit no file. Keep the report under 400 words.

**Spec.** Model: the `judgment and prose` line. Material: the diff command, the commit list, the spec, and the verify skill's path when one exists.

> Report every requirement in the spec that this diff misses or only partly implements, every requirement it implements wrongly, and every change the spec does not ask for. Quote the spec line for each finding. When a verify skill is given, drive each requirement a user can see through it, following its Launch, Drive, Evidence and Cleanup sections, and attach the evidence to that requirement's finding or pass. A requirement it can't drive stays a reading finding, and says so. Edit no source file. Keep the report under 400 words, evidence paths not counted. With no spec given, report that and stop.

**Correctness.** One adversary per model on the `arena runners` line of `~/.agents/skills/mippmap/models.md`, at least two. If the subagent tool rejects a model, use the nearest valid model of its family, or drop the seat and add a seat on a remaining model. Material: the diff command, the intent, and the verify skill's path when one exists.

> Break this change. Work only in your worktree.
>
> 1. Load the **code-best-practices** skill. For each dependency the diff touches, cause each fault its Fault models section lists.
> 2. For a race, force the interleaving, such as pausing one process between its read and its write, instead of waiting for it to happen.
> 3. Prove each finding with a run against the real code, such as a failing test, a repro script, or command output that shows the wrong behavior. When a repro needs the running app and a verify skill is given, start and stop the app with its Launch and Cleanup sections.
> 4. Report each finding with a title, the exact command, the output it printed, and the output the intent requires. Keep the findings to what you ran, leaving out style, naming, structure, and risks that need a future change to matter. No findings is a valid result.
> 5. Report every probe you ran as a row: the command, the output the intent requires, and the output it printed.
> 6. List what you did not probe under Not covered.

## 4. Verify correctness

Rerun each finding's command in that adversary's worktree. Also rerun every probe whose printed output differs from the output the intent requires, even when its adversary didn't call it a finding. Treat a probe that reproduces as a finding. Keep a finding when the output shows the failure and the failure breaks the intent. Drop the rest. Merge findings that share a root cause. Then discard and remove every reviewer's worktree, since the review fixes nothing.

## 5. Aggregate

Present the reports under these headings:

```text
## Correctness
## Standards
## Spec
```

Open Correctness with the intent. Give each verified finding its command, output, broken intent and the adversaries that found it, then each adversary's dropped findings with the reason. List each adversary's Not covered items at the end of Correctness, as gaps in the review. End each axis with its finding count and worst issue, if any.
