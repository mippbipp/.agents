---
name: arena
description: "Spawn N parallel candidates at the same task, pick a base, graft the strongest parts of the losers into it. Use for /arena, 'arena this', 'throw it in the arena', or when one attempt at a non-trivial artifact would lock in the wrong shape."
disable-model-invocation: true
---

# Arena

Open a todo list with one entry per phase (Frame, Fan out, Cross-judge, Pick, Graft, Verify) before launching anything.

## Phase A: Frame

Every candidate gets the same task, so the task is the contract. A caller may give each runner a different constraint so the candidates differ in shape. The rubric stays the same for all of them.

1. State the artifact each candidate is producing.
2. Derive the rubric, 3-6 concrete gradeable criteria for what success looks like on *this* task. It is the picker's tool in Phase D. Candidates only see the task.
3. Pick the runners from the `arena runners` line in `~/.agents/skills/mippmap/models.md`, or the line the calling skill names. Pass each entry as the subagent `model`, variant included. An `auto` or `inherit-parent` entry is the parent model, so omit `model`. If the subagent tool rejects a model, use the nearest valid model of the same family from its error or drop the seat, keep at least two runners, and say so. The families are `kiro/claude-*` and `kiro/gpt-*`. Spawn more runners for multiple design directions, and repeat one model when the work is generation-bound, not judgment-sensitive.
4. Give each candidate its own output location, per `~/.agents/skills/mippmap/worktrees.md`: a worktree for code, otherwise `/tmp/opencode/arena-<slug>/candidate-<n>/`.

## Phase B: Fan out

Spawn all N subagents in one message with the `subagent` tool and agent `general`, each code candidate into its own worktree, per `~/.agents/skills/mippmap/worktrees.md`. Each prompt is the task, the path to the shared grounding, its own output path, and instructions to produce the artifact and a short rationale naming the alternatives it considered and what it rejected. Subagents run in the background and you are notified as each finishes. Don't poll them.

If a candidate produces no output, proceed with N-1 and note the dropout.

## Phase C: Cross-judge

After all Phase B candidates complete, spawn one judge with agent `explore`, which cannot edit. Take its model from the `arena cross-judge pool` line in the same file, using the first entry from a family other than the parent's. An `auto` or `inherit-parent` entry is the parent model, so it never judges. If you do not know the parent's model, use the first entry and say that the family check did not run. If the subagent tool rejects a model, use the nearest valid model of the same family, then the next such entry, or skip the judge, and say so. While you read in Phase D, the judge scores each candidate, by path label, on each rubric criterion and recommends a base.

## Phase D: Pick a base

Read every candidate end to end before picking. Score each against the rubric criterion by criterion, not on holistic feel, and compare with the cross-judge when Phase C ran one. Agreement on the base confirms the pick. Disagreement means one of you is biased or the rubric was ambiguous. Read both rationales before deciding.

Pick the base a future maintainer can extend most easily without breaking invariants. When two feel tied, prefer the cleaner boundary or smaller API.

## Phase E: Graft

Walk each losing candidate once more for what is worth porting into the base, usually one or two things per candidate, not most of it. Fold each graft in by hand, per the **principle-redesign-from-first-principles** skill, so the result stays coherent under one mental model. Don't paste mechanically.

If the candidates converge on one shape, that is strong agreement. Note it and ship the consensus shape. No graft is needed. If they wildly diverge, Phase A was under-specified. Reframe and re-run rather than averaging the divergence.

## Phase F: Verify

Verify the synthesized artifact like any other output, per the **principle-prove-it-works** skill. If verification finds a problem the arena missed, either Phase A was wrong (re-frame and re-run) or a candidate caught it and you missed the graft (go back to Phase E). Don't paper over it. Once it passes, discard and remove the candidates' worktrees.

## Outputs

One synthesized artifact, with a short synthesis note alongside naming the base and why, the cross-judge's verdict or that Phase C skipped the judge, each graft with its source candidate, what was rejected and why, any convergence or dropouts, and the verification result.
