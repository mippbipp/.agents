---
name: implement-spec
description: "Implement a spec's tickets on one integration branch, or a queue of tickets that each ship as their own PR."
disable-model-invocation: true
---

# Implement spec

Implement a spec and its tickets on one **integration branch**, with every ticket resolved the way the issue tracker closes work. For tickets that each ship as their own PR, follow the Queue section instead of the Steps.

The issue tracker should have been provided to you. If not, tell the user to run `/setup-skills`.

The tickets are not a list of steps. They are a **task graph** with blocking relationships between them, so there is always a **frontier**: the tickets whose blockers are all done.

This session owns the judgment for every ticket: framing, shape, review and proof. Implementer subagents only write code to a fixed shape, because a subagent can't start subagents of its own. Pass context as pointers to the spec, tickets, notes and commits rather than copying it.

## Steps

1. Read the spec and tickets, and map the task graph.
2. Optionally, spawn one exploration subagent with the `subagent` tool and agent `explore` to read the code and docs the tickets need. It returns its notes in its report. Save them as Markdown in `.scratch/<spec-slug>/notes/` when the repository ignores `.scratch/`, otherwise in `/tmp/opencode/<spec-slug>/notes/`.
3. Create the integration branch from the base. Keep it local until the work is implemented and reviewed.
4. For each ticket on the frontier:
   1. Give it a worktree on a new `<ticket>` branch from the integration branch tip, per `~/.agents/skills/mippmap/worktrees.md`.
   2. Run steps 1 to 5 of the **build** skill on the ticket in that worktree. Its acceptance criteria are the done check. Its implementer subagents' worktrees start from the ticket's worktree, so units of different tickets can run at once.
   3. When the ticket is proven, merge the integration branch tip into the ticket branch, rerun the done check, then merge the ticket branch into the integration branch. Resolve conflicts yourself.
   4. Start the tickets this unblocks.
5. When every ticket is merged, run the repository's fixers, type checker and tests on the integration branch, then the **no-comments** skill on its diff from the base.
6. Run the **build** skill's review round on the integration branch, with "every verified finding's repro passes, and no standard or spec finding remains" as the done check for its fixes.
7. Resolve each ticket the way the issue tracker closes work, and report the integration branch. When the user wants a PR, run the **open-pr** skill on it.
8. Remove every ticket worktree, and delete each ticket branch once the integration branch holds its commits.

## Queue

Use the queue for tickets that ship as separate PRs, such as a `ready-for-agent` backlog. The tickets have no integration branch: each one starts from the base and ends in its own PR.

1. List the tickets and their blocking edges. The frontier is the tickets whose blockers have merged.
2. Start the whole frontier at once. Give each frontier ticket a branch and worktree from the base tip, the same way step 4.1 does. Spawn one `explore` subagent per ticket in one message, each reading the code and docs its ticket needs, so no ticket waits for another's reading. Then shape each ticket from its report. Hold a ticket only when it edits a file another running ticket edits, and name that file. The step is done when every frontier ticket is running or held with its file named. A long turn or a heavy context never holds a ticket.
3. Run steps 1 to 6 of the **build** skill on each running ticket, in keep-going mode when the user said to keep going. Its acceptance criteria are the done check.
4. Run build's review round on the ticket branch. Skip this step when build ran in keep-going mode, since its last step is this review.
5. Run the **open-pr** skill. The PR body links the ticket it closes.
6. A ticket that needs the user's call waits, with its question in the reply. The other tickets carry on.
7. Merge a PR only when the user said to in this session, and only when the merge gate in `~/.agents/skills/mippmap/github.md` holds at its head. After a merge, remove that ticket's worktree and branches. Then merge the new base into every open ticket branch, rerun its done check, and push the branches that have a PR. Recompute the frontier, and start every ticket the merge freed, as step 2 does.

Review and the PR are steps of each ticket here, so they run without asking.

## Reply

The integration branch, each ticket with its done check and evidence, the code-review result, and what is still open. For a queue: the tickets running now, each held ticket with its overlap, each ticket with its PR link, its checks at the current head, its code-review result, and what waits on the user.
