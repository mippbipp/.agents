---
name: no-comments
description: "Delete every comment the comment rule doesn't keep, then fix the code each deleted comment excused."
disable-model-invocation: true
---

# No comments

A reviewer applies [`rule.md`](rule.md) and reports. This session acts on the report.

The scope is the caller's files or diff, otherwise the diff against `main` including the working tree.

1. Note a `git stash create` hash so the run can be undone.
2. Spawn the reviewer with the `subagent` tool, agent `general`, and the `judgment and prose` model from `~/.agents/mippmap/models.md`. Its prompt is the scope, the repository path, and "Apply `<path>/rule.md` to the scope.", with `<path>` the absolute path of this skill's folder. Nothing else. A gap in its work is a gap in `rule.md`.
3. Audit the report against the diff, then check the scope for comments the report missed. Restore a deletion only for a keep whose proof you checked. Delete a keep whose proof fails or that you can't check. Revert any other edit. If the report fails, fix `rule.md`, revert, and rerun once. A second failure fails the run.
4. Act on each deletion by kind:
   - **stale**: report the claim.
   - **dead config**: delete the override.
   - **MUST KILL**: fix it at the root cause, per **principle-fix-root-causes**, and remove every workaround the comments excused. When a fix needs a new shape, run **architect** once for all of them, then implement it. Stay in scope and report the rest.
   - **decision**: apply the ADR test in **domain-modeling**. Write an ADR in its format when the decision passes, otherwise put the reason in the commit message.
   - **constraint**: name the check that enforces it, or offer one and wait for approval. An unattended run encodes only with the caller's prior approval. Without approval, delete the comment and report the constraint open.
   - **tool-read**: run the tool's fixer and prove the rewrite changes no behavior.
   - **test intent**: move it into the test name or assertion message.
5. Run the repository's fixers, type checker and tests.
6. Commit deletions and fixes separately.
7. Report the deletions by kind, keeps with proof, restores, the design chosen, fixes, ADRs, constraints, and open work.
