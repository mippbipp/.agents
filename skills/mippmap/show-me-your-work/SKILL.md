---
name: show-me-your-work
description: "Keep a decision log for long or unattended work, check it against what happened, and have another model family review it. Use for unattended runs, keep-going loops, and work the user will review later."
disable-model-invocation: true
---

# Show me your work

Keep one log of the decisions a run makes, so the user can trust work they didn't watch.

## The log

One TSV file, one row per decision, with the columns `ts`, `phase`, `decision`, `why`, `evidence` and `result`. Cells stay on one line.

- **decision**: what was chosen or done, in one line.
- **why**: the reason, in plain words.
- **evidence**: a pointer that proves it, such as a commit, a PR, a `file:line`, or a path to output, a trace or a screenshot. Never a paragraph.
- **result**: the outcome, such as `tests green`, `kept`, `reverted`, `INCONCLUSIVE` or `open`.

Append rows with `scripts/log.sh <logfile> <phase> <decision> <why> <evidence> <result>`, from this skill's folder. It stamps `ts`, writes the header on first use, flattens tabs and newlines, and quotes a cell that a spreadsheet would run as a formula.

Log decision points, not every action: a fork chosen, a unit finished with its check result, a pivot or revert and what triggered it, a blocker. A loop logs one row per pass. Write rows the way you would tell a teammate, per the **unslop** skill.

The log lives at `.scratch/<slug>.tsv` when the repository ignores `.scratch/`, otherwise `/tmp/opencode/<slug>.tsv`. Commit it only when a reviewer needs the trail to trust the result.

## Rules

- **Append only.** A wrong row gets a new row that supersedes it. Never edit or delete a row.
- **Mark each run.** A new session, a pickup or a subagent that adds to an existing log first reads its last rows, then writes a row with phase `start`, naming the session id and the `ts` range of the rows before it that it didn't write.

## Before you hand back

1. **Audit the log against the session.** Export it with `opencode session export <id>`, and read it in a subagent when it is long. Check that each of this run's rows maps to something that happened, that its evidence resolves and shows what the row claims, and that every fork, pivot or abandoned approach that shaped the work has a row. Fix gaps and false rows by appending rows that supersede them.
2. **Get a review from the other model family.** Spawn a subagent with the `subagent` tool, agent `explore`, and the first entry on the `arena cross-judge pool` line of `~/.agents/skills/mippmap/models.md` whose family differs from yours. Its prompt is the log path, the session id, and this brief:

   > Read the decision log and the session it records (`opencode session export <id>`). Flag what the user should look at: decisions with weak or missing evidence, checks skipped or claimed without proof in the session, choices that look risky in hindsight (premature, scope-creeping, or hiding a symptom), and anything a quick skim would miss. Point each flag at a row or a moment in the session. Don't redo the work. "No flags" is a valid answer.

3. **End the reply with an Attention section.** Its first line is `reviewed by <model>`, then each flag with its row or moment, or "No flags".
