---
name: modernize
description: "Bring an old PR or branch up to date with its base, after deciding whether it should still exist."
disable-model-invocation: true
---

# Modernize

A clean rebase proves the diff still applies. It doesn't prove the change still belongs. Decide that first, then rebase.

Running this skill lets you rebase the PR's branch and push it with `--force-with-lease` against the head it had before the rebase. Closing, merging, retargeting and commenting each need the user's word in this session. Every post follows the Posting section of `~/.agents/skills/mippmap/github.md`.

## 1. Read the work

1. Work in a clone of the repository that holds the branch. For a PR on someone else's project, that is the user's fork. Add the project as a remote when the clone lacks it, and call the remote that holds the base `<remote>`.
2. For a PR, record its head SHA as `<old-head>` from `gh pr view <pr-url> --json headRefOid`, and fetch with `git fetch <remote> <base> pull/<n>/head`. For a branch with no PR, `<old-head>` is the branch tip, and the fetch is `git fetch <remote> <base>`.
3. Record the fork point from `git merge-base <old-head> <remote>/<base>`.
4. Read the PR's description, its linked issue, its review threads, and its full diff from the fork point. For a branch with no PR, read its commits and the session that made it, per the **pause** skill's Resume section.
5. State the goal in one sentence.

## 2. Check for drift

List what landed on the base since the fork point with `git log --oneline <fork-point>..<remote>/<base>`, and again with `-- <files>` for the files the change touches. List the open PRs that touch those files from `gh pr list -R <owner>/<repo> --state open --limit 200 --json number,title,files`. Answer each question with a commit, a PR or a `file:line`:

- Does the problem still exist on the base? For a bug fix, reproduce the bug there.
- Did someone else solve it, in a merged PR or in an open PR that is further along?
- Did the APIs, types, schemas or module boundaries the change uses change?
- Was the code it touches deleted, moved or simplified on purpose?
- Would landing it bring back behavior the base removed, or add a second way to do one thing?

Done when every question has an answer with evidence, or "unknown" with what you tried.

## 3. Pick one outcome

- **MODERNIZE.** The goal and the shape still fit. Go to step 4.
- **REWORK.** The goal holds, but a rebase would keep a design the base moved away from. Describe the smallest rewrite and stop. Run it through the **build** skill only when the user asks.
- **CLOSE.** The base or another PR made it obsolete, or it costs more than it's worth. Cite the evidence and stop.

Pick CLOSE only on clear evidence. A borderline case is MODERNIZE or REWORK.

## 4. Rebase

1. Make a worktree at the old head with `~/.agents/skills/mippmap/scripts/worktree.sh create modernize-<slug> --base <old-head>`, and work there.
2. Rebase onto `<remote>/<base>`. Resolve each conflict to keep both the change's intent and the base's newer invariants. A conflict that shows the two designs clash sends you back to step 3 with REWORK.
3. Compare with `git range-diff <fork-point>..<old-head> <remote>/<base>..HEAD`, and read the final diff from the base. Each commit still does what it did, changed only where the base forced it.
4. Run the checks for the touched area, and the repository's verify skill when the change has behavior a user can see.
5. Push with `git push --force-with-lease=<branch>:<old-head> <head-remote> HEAD:<branch>`, where `<head-remote>` holds the branch, from `gh pr view <pr-url> --json headRepositoryOwner,headRefName`. For a branch with no PR, push only when it already tracks a remote branch.
6. Remove the worktree with `worktree.sh remove <path> --force` once the push succeeds, since the rebase counts as changes.
7. For a PR, run the **open-pr** skill from step 7.

Done when the push succeeded and open-pr's step 7 has reported the checks.

## 5. Close, once the user says so

When the PR is still open, close it with a one-line reason that links the commit or PR that replaced it. When another open PR replaced it, leave the shared issue open for that PR to close, and comment on that PR that this one closed in its favor. Delete the branch only when the user says so.

Stop the processes and remove the worktrees the original work started. Take each handle from its resume note, decision log or session: a PID whose command line you checked, a worktree path, or a branch name. Match by that handle only, never by port or process name.

## Reply

Lead with `MODERNIZE`, `REWORK` or `CLOSE` and the reason in one sentence. Then:

- **What this is.** The problem, and why it still matters.
- **What changed on the base.** The commits and PRs that bear on the change, each with what it changed.
- **Where it is.** The PR link, the rebase and push result with the new head, and the checks.
- **What's left.** The open decision or the rewrite, and what stays unverified.
