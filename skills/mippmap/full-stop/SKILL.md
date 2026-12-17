---
name: full-stop
description: "Take a change to an open PR that is ready to merge, unattended, and stop before the merge."
disable-model-invocation: true
---

# Full stop

Take the change from where it is now to a PR the user can merge, with nobody watching. The phases run without asking between them, and the run ends at the merge gate in `~/.agents/skills/mippmap/github.md`.

## Permissions

Running this skill grants these, for this task's branch only:

- Commit, push, rebase, and push with `--force-with-lease` after a rebase.
- Run the proof the change needs without asking first, such as the verify skill's launch and drive steps. A repository rule that says to ask before a step still holds, such as switching a host other than the current one.

The PR stays unmerged, and the default branch gets no direct push. Before each push, run `gh pr merge <pr-url> --disable-auto` when `gh pr view <pr-url> --json autoMergeRequest` shows auto-merge on, as it is on the Flake updater's PR in conf.nix.

## Steps

1. **Branch.** On the default branch, create a branch for the change.
2. **Build and review.** Run the **build** skill in keep-going mode with the goal and its done check. When the branch already holds the change, start at build's step 5 to prove it. Keep-going ends with build's review round.
3. **Rebase.** Fetch the base, rebase onto it, and rerun the done check.
4. **Ship.** Run the **open-pr** skill from step 1.
5. **Check the gate.** Check each line of the merge gate on GitHub. When a line fails, fix it through open-pr from step 7. When the branch is behind its base, rebase per step 3, then continue with open-pr from step 6.

Done when every line of the merge gate holds at the current head.

## When the user pushes back

When the user disagrees with the open PR, asks for changes or questions the diff, mark it work in progress before you investigate or edit:

1. Run `gh pr ready <pr-url> --undo`, and prefix the title with `WIP:` through `gh pr edit`.
2. Confirm auto-merge is off. When the PR has already merged or closed, stop and report that.
3. Keep the draft and the prefix while you work. Once the fix is pushed, remove the prefix and run `gh pr ready <pr-url>`, so the checks and review bots run. Then go back to step 5.

## Asking the user

Stop and ask when you can't prove the change, the goal reads two ways, the PR turns out obsolete, or the next step is irreversible and outside this task, such as touching production or deleting data. Kill the `pr-wait` you started, then ask with the PR link, the blocker, and the options with your pick first. Decide everything else yourself and list those calls in the reply.

## Reply

The PR link, its head SHA, and its state: ready, ready and waiting on approval, or blocked. Then the proof, the review result, the risks, and the calls you made. Confirm the PR is open and unmerged, and whether it is a draft. End with the Attention section from build's keep-going mode.
