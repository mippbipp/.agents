---
name: no-comments
description: "Delete every comment the comment rule doesn't keep, then fix the code each deleted comment excused."
disable-model-invocation: true
---

# No comments

A reviewer applies [`rule.md`](rule.md) and reports. This session acts on the report.

The scope is the caller's files or diff, otherwise the diff against the default branch, including the working tree.

1. Spawn the reviewer into its own worktree made with `--carry`, per `~/.agents/skills/mippmap/worktrees.md`, with agent `general` and the `judgment and prose` model from `~/.agents/skills/mippmap/models.md`. Its prompt is the scope, the worktree path as the repository, and "Apply `<path>/rule.md` to the scope.", with `<path>` the absolute path of this skill's folder. Nothing else. A gap in its work is a gap in `rule.md`. To split a large scope, give each slice its own reviewer and worktree.
2. Audit the report against the worktree's patch, then check the scope for comments the report missed. Restore a deletion only for a keep whose proof you checked. Delete a keep whose proof fails or that you can't check. Drop any hunk that changes something besides comments, or a file outside the scope. The report fails when it misses a comment in the scope, keeps one without proof, or edits anything besides comments. When it fails, fix `rule.md`, discard the worktree, and rerun once. A second failure fails the run. Apply the accepted hunks to the checkout, then remove the worktree.
3. Act on each report row by kind:
   - **stale**: report the claim.
   - **dead config**: delete the override.
   - **MUST KILL**: fix it at the root cause, per **principle-fix-root-causes**, and remove every workaround the comment excused. When a fix needs a new shape, run **architect** once for all of them, and shape each fix per **principle-redesign-from-first-principles**, then implement it. When the comment blames a limit in a dependency, check the limit with **why-not** before you keep the workaround. Stay in scope and report the rest. A fix adds no cast or suppression. When a fix can't do without one, report the item open.
   - **decision**: apply the ADR test in **domain-modeling**. Write an ADR in its format when the decision passes, otherwise put the reason in the commit message.
   - **constraint**: name the check that already enforces it. Otherwise propose the cheapest check that would, and add it only with the caller's approval, which an unattended run needs in advance. Without approval, delete the comment and report the constraint open.
   - **tool-read**: run the tool's fixer and prove the rewrite changes no behavior.
   - **test intent**: move it into the test name or assertion message.
   - **reason missing**: write the reason after `--` on the suppression.
   - **noise** and keeps: nothing more.
4. Run the repository's fixers, type checker and tests.
5. Commit deletions and fixes separately. The deletion commit's message quotes, by file, every decision reason that has no ADR.
6. Report the deletions by kind, keeps with proof, restores, the design chosen, fixes, ADRs, constraints, edits to `rule.md`, and open work.
