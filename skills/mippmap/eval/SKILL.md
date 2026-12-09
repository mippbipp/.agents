---
name: eval
description: "Test a change to a skill, AGENTS.md or other agent prose against an unchanged control, with blinded candidates in sandboxes, before you keep it."
disable-model-invocation: true
---

# Eval

A skill edit changes every future session, so test it as an experiment before you keep it. Scale the design to the change. A mechanical fix such as a typo or a broken link needs only `scripts/check.ts` in the skills repo. Add a control only when it could change the keep decision.

## Blinding

A candidate that can tell it is being measured behaves differently, so keep the measurement out of everything it sees.

- Name paths, files and prompts the way a real task would. Words like eval, test, judge, rubric, score, candidate, arena and benchmark appear only in skill text that a real run would also load. `scripts/arm.sh` drops every `evals/` folder, this skill and the lint scripts from an arm.
- Use the real prompt from the session that prompted the edit, or one a user would type. State the goal.
- Grade what a candidate read from its transcript and what it did from its output. Its prompt asks only for the work.
- Give each candidate only its own task.
- Show the judge each output under a neutral label, such as `A` or `B`.
- To compare two arms, have one judge score both in one pass on one scale. For pairwise judging, swap A and B across two passes, count an order flip as a tie, and check whether the winner is simply longer.

## Steps

1. **Frame and preregister.** Make a work directory, `.scratch/eval-<slug>/` when the repository ignores `.scratch/`, otherwise `/tmp/opencode/eval-<slug>/`. Before any run, write the case file, `case.yaml` in it: the change, the arms, the tasks, the model, the replicates, the deterministic checks, the exclusion rule and the keep threshold. Pair the variant with an unchanged control on the same task and model, launched in the same batch. Add a negative-control task when the edit could fire on unrelated work. For an edit with several parts, add a leave-one-out arm so a dead clause doesn't ride along. Write deterministic checks first. Write a rubric of 3 to 6 criteria only for what a judge must score. Keep the checks and the rubric out of the arms.
2. **Build the arms.** Run `scripts/arm.sh <skills-repo> <ref> <out> [patch]` once per arm, so the arms differ only in the text under test. Diff the arms and confirm that.
3. **Build the task.** Start each candidate from a fixed commit of the real repository, with no later history it could read the answer from. Script the setup in the work directory, so every replicate starts the same. Pilot the control once to rule out a floor or a ceiling. A check that every arm passes or every arm fails can't decide anything.
4. **Run in sandboxes.** `scripts/sandbox.sh <run-dir> <repo> <arm> <model> <prompt>...` runs one replicate. Its header says what the sandbox hides. Each prompt is one session, and all of them run at once in the same checkout. Take the model from the role that runs the skill in real use, per `~/.agents/skills/mippmap/models.md`. Run at least 2 replicates per arm, launched together so time and credit state hit both arms alike. Report the spread, and call a gap inside it inconclusive.
5. **Check for environment defects** before you read any result. Search each session's `events.jsonl` for an `error` event. A headless run cancels any prompt for input, such as the web search provider prompt. When every arm shares an error, fix the sandbox, void the round, and record why in the case file.
6. **Grade deterministically, then judge.** Run the case's graders on every replicate. Spawn one judge only for the rubric, with agent `explore` and the first model on the `arena cross-judge pool` line in `models.md` from a family other than the candidates'. Skip the judge when the checks decide the outcome.
7. **Audit the transcripts.** Each replicate's `export.json` holds the full session. Confirm from it, not from the candidate's report, that the treatment read the changed file and that no arm read the other arm, git history past the fixed commit or another run. Count every assigned replicate, including dropouts, before you slice by adherence.
8. **Read every output yourself** and compare it with the graders and the judge. A disagreement means a grader is wrong or the rubric is ambiguous, so fix that first. When you change a grader after reading results, record the change in the case file as an amendment, and report the verdict under both the frozen and the amended grader. When the variant won as the best of several, or its gap sits near the spread, rerun it and the control on fresh replicates before you keep it.
9. **Record the verdict** in the commit message of the edit you keep, or of the commit that drops it: the keep rule, the numbers that decided it, the credits, and any round you voided. Then delete the work directory.

## Cost

Each replicate is a full session per prompt, on the model the skill runs on. Estimate the credits from the session that prompted the edit before you launch. The sandbox writes the Kiro plugin's credit counters to `credits.txt` in each run directory. The first eval, on a `no-comments` `rule.md` edit, spent 1,127 credits over 3 rounds of 6 Opus sessions, and the slowest session in a round took about 95 minutes.

## Reply

The variant under test, the preregistered checks and threshold, a scorecard by arm with each replicate's numbers and the spread, credits spent, the audit result, the judge's verdict when one ran, blinded pairs when quality is a matter of judgment, and a recommendation to keep, trim or drop the edit under the preregistered rule.
