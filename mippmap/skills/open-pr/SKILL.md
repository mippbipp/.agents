---
name: open-pr
description: "Open a pull request for finished, reviewed work: shape the commits, write the title and body, and open it ready for review. Use when the user asks to open a PR."
disable-model-invocation: true
---

# Open a PR

The branch holds one change that `code-review` has passed. Unrelated work goes on its own branch first.

1. **Commits.** Rebase into small commits that each build and pass on their own, in the order that proves the change: a failing repro before its fix, a subtraction before a reshape. Follow the repository's commit message style from `git log`.
2. **Follow-ups.** Stack each dependent change on its own branch with this branch as its base.
3. **Blast radius.** When the change is a one-way door (a destructive migration, a published API or contract, deleted data, or shared code many callers rely on), run the **blast-radius** skill and fix what it confirms with the **build** skill before going on.
4. **Title.** Use `type(scope): subject`, naming the real symbol when one carries the change. A repository rule wins over this format.
5. **Body.** Use the repository's PR template when it has one. Otherwise write at most 40 lines per the **technical-writing** skill, under these headings in order, and drop the empty ones:
   - `## Why`: the user's goal and the problem it solves.
   - `## What changed`: open with the smallest visual that makes the change clear, such as a call tree, file tree, diff sketch or Mermaid diagram. Skip the visual when one sentence carries it.
   - `## Scope`: what this PR leaves out.
   - `## Tradeoffs`: only alternatives a reviewer would ask about.
   - `## Blast Radius`: what the change can break, from the blast-radius report when step 3 ran. End with `Door: one-way` for a change that is hard to reverse, such as a destructive migration, a published API or deleted data, otherwise `Door: two-way`.
   - `## Verification`: the commands and the evidence, before and after. Link long logs and the code-review report instead of pasting them. For a performance claim, use strobe's report block (`strobe report experiment <exp> --format pr --update-pr <n>`) when the repository has strobe, unedited, and never a hand-typed table.

   Link the issue the PR closes.
6. **Open it** ready for review: push the branch, then `gh pr create` without `--draft`, or `glab mr create` on GitLab.
7. **Reply** with the PR link and whether its checks are green at the current head. When a check fails on this change, fix it with the **build** skill and push.
