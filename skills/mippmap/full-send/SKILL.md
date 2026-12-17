---
name: full-send
description: "Take a change to a merged PR, unattended."
disable-model-invocation: true
---

# Full send

Loading this skill means the user granted the merge. Every other permission and limit in the **full-stop** skill still holds.

1. Run full-stop until its done condition holds.
2. Merge with the method from `gh repo view --json viewerDefaultMergeMethod`, such as `gh pr merge <pr-url> --squash`, without `--admin`, which skips the gate's required checks.
3. Read the merge commit from `gh pr view <pr-url> --json mergeCommit`.
4. List the steps the merge leaves undone, from the repository's verify skill and `AGENTS.md`, such as switching the other hosts in a NixOS fleet. Run each one only when those files say you may.

## Reply

The PR link, the merge commit, the proof, the review result, the calls you made, and the steps the merge left undone. End as full-stop's Reply ends.
