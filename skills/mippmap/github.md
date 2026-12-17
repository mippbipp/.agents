# GitHub

Rules for every mippmap skill that posts on GitHub or merges a pull request.

## Posting

A title, body, commit message, comment or review reply goes out under the user's name. Before each post:

- Read it in full, quotes and attachments included, for secrets, tokens, private hostnames, tailnet addresses and personal details, and remove them.
- Post as the user. Add model or tool attribution only where the repository's rules ask for it.
- Compare the owner of the repository, from the PR's URL, with `gh api user --jq .login`. When they differ, read the repository's `CONTRIBUTING.md`, `.github/CONTRIBUTING.md` and `AI_POLICY.md` before the first post, and follow any rule they set on AI disclosure, such as naming the tool or adding an `Assisted-by:` trailer.
- In a repository the user doesn't own, write each comment and review reply to a file under `/tmp/opencode/`, and give the user its path and the URL to post it at. Some projects, such as Tauri, ban agent-written replies.

## Merge gate

The gate holds when every line holds at the PR's current head:

- The PR is open, isn't a draft, and its title has no `WIP:` prefix. Auto-merge is off.
- `~/.agents/skills/mippmap/open-pr/scripts/pr-wait <pr-url> --until green` exits 0.
- Every review thread has an answer, or a reply file waiting for the user per Posting. Each review bot that reviewed an earlier head, from `gh pr view <pr-url> --json reviews`, has reviewed the current one.
- `gh pr view <pr-url> --json reviewDecision` isn't `CHANGES_REQUESTED`.
- With the PR's branch checked out and its base fetched, `git merge-base --is-ancestor <remote>/<base> HEAD` succeeds, where `<remote>` holds the base. `mergeStateStatus` isn't `DIRTY`.
- The PR body's Verification section has proof for every change in the diff.

A `BLOCKED` merge state while every line holds means the PR waits on a human approval.
