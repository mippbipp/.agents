# Subagent worktrees

Spawn every `general` subagent into its own worktree, so a mistake in one subagent can't touch another agent's files or yours. A subagent whose work is a file outside the repository, such as an arena candidate, gets its own output directory instead. Read-only `explore` subagents share the checkout.

## Make the worktree

`~/.agents/skills/mippmap/scripts/worktree.sh create <name>` prints the path of a new worktree, `<main checkout>.worktrees/<name>`. Name it `<skill>-<slug>-<n>`, so names don't collide within a run.

- `--repo <checkout>` starts it from that checkout's `HEAD` instead of the current directory's. Pass it when the work happens in another worktree, such as a ticket's.
- `--base <ref>` starts it at another commit.
- `--branch <branch>` checks out a new branch, for a subagent that commits or pushes. Without it the worktree is detached.
- `--carry` copies the checkout's uncommitted and untracked files, for a subagent whose work builds on them.

The worktree gets a reflinked copy of every `node_modules` directory, so tools run without a reinstall. Submodules are empty in it. `~/.agents` still resolves to the main checkout's copy, so skills load.

## Spawn the subagent into it

Call `mippmap_spawn` with the worktree path as `directory`, the agent and model the skill names, a short `description`, and the skill's prompt, which names the worktree path as the repository. The subagent starts in the worktree, and its completion arrives like any subagent's. Send follow-ups with the `subagent` tool and its `sessionID`. For a fan-out, call it once per subagent in one message. Call `mippmap_status` with the `sessionID` before you tell the user a subagent is still running, and when its report seems overdue. An idle subagent's last report comes back with it.

When `mippmap_spawn` isn't in your tool list, use three steps instead:

1. Spawn the subagent with the `subagent` tool, the agent and model the skill names, and the prompt `Reply "ready". Run no tools.`
2. When its ready arrives, call `tools.opencode.session.move({ sessionID, directory })` in Code Mode with its session ID and the worktree path. A move fails while the subagent is still running.
3. Send the skill's prompt by calling `subagent` again with that `sessionID`.

When a move fails after the ready, say so, and start that prompt with `Work only in <path>, and use absolute paths under it.`

## Collect the work

- `worktree.sh patch <path>` prints everything the subagent changed since `create`, new files included. It leaves out carried files and gitignored files such as caches. Read the patch, then apply the hunks the skill accepts with `git -C <checkout> apply`.
- For a subagent that committed on a branch, merge or cherry-pick the branch instead.
- `worktree.sh remove <path>` deletes the worktree, and refuses while it has changes. Add `--force` once you have applied, merged or discarded the work. It also refuses, even with `--force`, while a process has its working directory in the worktree (wait, stop it, or run from outside) and while `.scratch/` or `backups/` hold files (copy them to the main checkout, or add `--discard-scratch`). Remove every worktree the run made before you reply. Name any worktree you keep, and say why.

## Clean up leftovers

A run that crashed or was stopped can leave worktrees behind. When the user asks to clean them up, or `git worktree list` shows ones no current run made:

1. Run `worktree.sh list` in each checkout. It prints each worktree under `<main checkout>.worktrees/` with its age in days, its count of changed files, its branch, and whether the main checkout's `HEAD` holds the branch.
2. Run `opencode api get /api/session/active` for the sessions running now. For each worktree, run `opencode api get "/api/session?directory=<path>"` for the sessions that worked in it, subagents included. A worktree whose session is active is in use, so leave it.
3. Remove each worktree that is not in use and has 0 changed files, and whose branch is merged or which is detached. A worktree made from a branch keeps that branch, so its commits stay reachable.
4. For a worktree with changed files or an unmerged branch, show the user its `git -C <path> status --short`, its `git -C <path> log --oneline <main HEAD>..`, and the session that made it. Remove it only when the user says so, since uncommitted work can't be recovered.
5. Run `git worktree prune` for each row `list` marks missing.

Reply with each worktree removed, and each one kept with its reason.
