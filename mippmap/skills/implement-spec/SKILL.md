---
name: implement-spec
description: "Implement the result of /to-spec and /to-tickets in code."
disable-model-invocation: true
---

# Implement spec

Implement a spec and its tickets on one **integration branch**, with every ticket resolved the way the issue tracker closes work.

The issue tracker should have been provided to you. If not, tell the user to run `/setup-skills`.

The tickets are not a list of steps. They are a **task graph** with blocking relationships between them, so there is always a **frontier**: the tickets whose blockers are all done.

This session owns the judgment for every ticket: framing, shape, review and proof. Implementer subagents only write code to a fixed shape, because a subagent can't start subagents of its own. Pass context as pointers to the spec, tickets, notes and commits rather than copying it.

## Steps

1. Read the spec and tickets, and map the task graph.
2. Optionally, spawn one exploration subagent with the `subagent` tool and agent `general` to read the code and docs the tickets need. It saves its notes as Markdown in `.scratch/<spec-slug>/notes/` when the repository ignores `.scratch/`, otherwise in `/tmp/opencode/<spec-slug>/notes/`.
3. Create the integration branch from the base. Keep it local until the work is implemented and reviewed.
4. For each ticket on the frontier:
   1. Give it its own branch and worktree based on the integration branch tip, from Code Mode `tools.opencode.worktree_create`, or `git worktree add <repo>.worktrees/<ticket> -b <ticket> <integration-branch>` when that fails.
   2. Run steps 1 to 5 of the **build** skill on the ticket in that worktree. Its acceptance criteria are the done check. Its implementer subagents work in that worktree, so units of different tickets can run at once.
   3. When the ticket is proven, merge the integration branch tip into the ticket branch, rerun the done check, then merge the ticket branch into the integration branch. Resolve conflicts yourself.
   4. Start the tickets this unblocks.
5. When every ticket is merged, run the repository's fixers, type checker and tests on the integration branch, then the **no-comments** skill on its diff from the base.
6. Run the **code-review** skill on the integration branch against the base. Fix its findings with the **build** skill, with "every verified finding's repro passes, and no standard or spec finding remains" as the done check. Run code-review once more. Report what is still open after that run instead of looping.
7. Resolve each ticket the way the issue tracker closes work, and report the integration branch. When the user wants a PR, run the **open-pr** skill on it.
8. Remove every ticket worktree and branch you created.

## Reply

The integration branch, each ticket with its done check and evidence, the code-review result, and what is still open.
