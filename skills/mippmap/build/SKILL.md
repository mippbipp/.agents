---
name: build
description: "Build a feature, fix a bug, refactor or make something faster, and prove it against a done check. Use when work starts on a ticket, spec, bug, slowness or goal."
disable-model-invocation: true
---

# Build

Build one change and prove it. The input is a goal (a ticket, spec, bug report or plain goal) and a done check: a condition you can run. Without a check, write one, say so, and use it.

1. **Frame.** Read the ticket or issue through the tracker `AGENTS.md` names, `GLOSSARY.md`, and the ADRs in the area. Run the **how** skill on a subsystem you don't already know. Say whether this is a feature, a bug, a refactor or a perf change, and restate the goal and the done check. A done check that is a performance number follows the **principle-explain-the-number** skill: write the claim and the result that would change it before you measure. Look for a verify skill: a `.agents/skills/verify-*/SKILL.md` in the repository.
2. **Pin the starting point.**
   - **Bug.** Reproduce it yourself, on the running app through the verify skill when a user can see it, otherwise with a failing test or command. When it won't reproduce, tighten the conditions or add instrumentation until it fires. A flaky test that passes when run alone often fails under load, so run several copies of it at once, with the repository's stress workflow when it has one. Ask the user only with a specific reason you can't reach it. Then narrow the cause: list the hypotheses, use the **why** skill for regression history, and rule hypotheses out with runtime evidence until one mechanism survives. For a leak, hang or crash, get that evidence per the **forensics** skill.
   - **Refactor.** Pin current behavior with a characterization test, snapshot or equivalence script before moving any structure. A type check or lint is not a pin. A refactor changes structure and keeps behavior. When it uncovers a missing feature or a real bug, make that its own unit, and ship the structural change first against the pin.
   - **Feature.** Decide what proves the done check: a test at the highest seam, a verify-skill journey, or both.
   - **Perf.** Measure a baseline on a case that reproduces the slowness, per the **benchmark-checklist** skill, with strobe when the repository has a `strobe.json`. Sketch the expected cost on network, storage, memory and compute per code-best-practices, then profile and name the limiter before you plan a fix, per the **forensics** skill. Try fixes in this order, cheapest first, and stop at the first that meets the target: don't do the work, don't do it again, do less of it, do it later, do it when nobody is waiting, do it concurrently, do it cheaper.
3. **Shape.** Name the data shape first, per the **code-best-practices** skill: its limits, its error kinds, and the fault model of each dependency it touches. For a refactor, also name the target shape: the module layout, types and call graph you would build today, per the **principle-redesign-from-first-principles** skill. When the change crosses a function boundary, run the **architect** skill. Delete what the change makes dead before adding, per the **principle-subtract-before-you-add** skill.
4. **Implement in units**, per the **principle-sequence-verifiable-units** skill. Each unit ends with its check green before the next starts.
   - A bug's failing repro commits before its fix when it earns a place as a permanent test: it guards a regression a realistic change would cause, and no existing check catches it. A repro that doesn't earn a place stays out of every commit.
   - A refactor commits the subtraction, then the reshape. The reshape deletes branches or invalid states rather than adding indirection. Move every caller of a changed API and delete the old one in the same change, with no compatibility shim and no parallel old and new path. Check each rename against the files, since a rename misses uses in strings, prose and back-references.
   - Every line traces to evidence. Revert what a refuted hypothesis motivated. A guard that "might help" doesn't ship, per the **principle-fix-root-causes** skill.

   Write a unit yourself when it is about one file, or a few lines once a bug's cause is known. Delegate the rest once step 3 has fixed the shape. Spawn one subagent per unit with the `subagent` tool, agent `general`, and the `implementer` model from `~/.agents/skills/mippmap/models.md`, or the `mechanical edits` model for a rename or move with no decisions in it. Spawn each into its own worktree made with `--carry`, per `~/.agents/skills/mippmap/worktrees.md`. Units that touch disjoint files can run at once. Its prompt is the unit, the shape from step 3, the files it may touch, the unit's check, the worktree path as the repository, and this brief:

   > Implement this unit in the files listed, to the shape given. Don't change the shape. When it doesn't fit, stop and say why. Load the **code-best-practices** and **principle-fix-root-causes** skills, then each `<stack>-best-practices` skill whose language or library these files use, such as **typescript-best-practices** or **rust-best-practices**, from mippmap or the repository. Run the unit's check, and report the diff summary and the check's output. Don't commit.

   Review each unit's patch, apply it, and rerun its check yourself before the next unit starts. Commit it when it passes, then remove the unit's worktree. When a unit fails review twice, write it yourself.
5. **Prove it**, per the **principle-prove-it-works** skill. Run the done check on the real artifact. Drive behavior a user can see through the verify skill. A bug's original repro must now pass. A perf change needs a measured verdict against the baseline, vetted per the **benchmark-checklist** skill: with strobe, `strobe bench <file> --base <base> --head .` saying `faster` or `less`, or `--noworse 2%` saying `no worse` for a refactor or dependency bump. A refactor needs its pin green and less reader load somewhere, per the **principle-minimize-reader-load** skill, or it gets reverted. An inconclusive result or the wrong surface is not a pass.
6. **Clean up.** Delete each repro step 4 didn't keep, once step 5 has passed it, and keep its failing and passing output as the proof. Run the repository's fixers, type checker and tests. Run the **no-comments** skill on your diff.
7. **Hand off** to the **code-review** skill against the base branch.

## Keep going

When the user says to keep working while they're away, loop steps 4 and 5 until the done check holds. Keep a decision log with the **show-me-your-work** skill from the start, and read it before each pass.

Each pass tests one hypothesis that names a mechanism ("defer X off the boot path because it blocks first paint"), measures it, and keeps it only if the check moved and the tests stay green. Otherwise revert it in full. Commit each kept change on its own. Log every pass, kept or reverted, with the hypothesis, the before and after, and the verdict.

When several hypotheses are open and touch different files, try them in parallel. Give each one a worktree on the current tip and a `general` subagent on the `implementer` model, per `~/.agents/skills/mippmap/worktrees.md`, with the step 4 brief and the hypothesis as its unit. Then measure them yourself one at a time in their worktrees against the same tip, since two benches at once share the machine's CPUs. Keep the best one that moves the check: apply its patch to the tip, and remeasure the next against the new tip before keeping it too. Revert the rest, log every one, and remove the worktrees.

For a perf target, freeze the measurement (the bench case and its command) before the first pass, and change it only to fix a defect `benchmark-checklist` found. Only a strobe verdict of `faster` or `less` moves the check. `same`, `unclear` and `slower` revert. `underpowered` means rerun with more pairs, not revert. Set the stop as a target and a minimum number of passes, so one lucky early win can't end the run.

A plateau is not a stop. Change approach instead. When two or more reverted passes share one premise, run the **principle-attack-the-premise** skill before the next pass. Keep a simplification that holds the number. Never loosen the check to declare it met. Fix reversible problems you find on the way, each in its own commit. Stop only for an irreversible action, a product call no experiment can settle, or a real dead end.

When the done check holds, run the review round and log both reviews. Then finish the log per the show-me-your-work skill, which ends the reply with its Attention section, and hand back with what is still open. Leave the PR to the user, or to the skill that ran build.

## Review round

Run the **code-review** skill against the base, in this session, since its reviewers are subagents and a subagent can't start more. When its step 5 report is in, fix its verified Correctness findings, its Spec findings and its hard Standards findings once through steps 4 and 5, as plain units rather than keep-going passes. Hold the fixes to the scope creep limit: record the insertions plus deletions that `git diff --shortstat <base>...HEAD` reports before the first fix and after each one, and when the fixes have grown that count by more than 25%, stop and ask the user before the next fix. Then run code-review again. Report judgement calls, and findings about work the spec leaves out, as open for the user to choose. Report what is still open after that run instead of looping.

## Reply

The goal and the done check, its final state, what changed and why you chose it, the evidence (for a bug, the failing output and then the passing output, and for a perf change, the baseline, the final verdict and the limiter), what you reverted, the code-review result, open decisions, and in keep-going mode the decision log's path and the Attention section.
