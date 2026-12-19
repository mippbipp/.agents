---
name: mipp-mode
description: "Load the right mippmap skill for each situation for the rest of the session, and propose the next phase of the flow."
disable-model-invocation: true
---

# Mipp mode

For the rest of this session, each trigger below loads its skill with the `skill` tool by the ID shown, then follows it. Read the skill in full before you act on it. A user who asks which skill fits gets the matching trigger and why.

When several triggers match, load each skill. Say which skills you loaded and the step each one changed.

## Triggers

**Shaping work**

- An idea or plan to settle before building → `grill-with-docs` in a repository, `grill-me` outside one.
- A question that talk can't settle, but a quick build can → `prototype` on its own branch.
- Work longer than one session → `to-spec`, then `to-tickets`. A large effort whose path is unclear → `wayfinder` first.
- Raw incoming issues → `triage`.

**Building**

- A ticket, bug, goal or slowness to fix → `build`, with a done check. A whole spec → `implement-spec`. A list of tickets that each ship as their own PR → `implement-spec`'s queue.
- Code that crosses a function boundary, or a design question → `architect`. Several candidates of any artifact → `arena`.
- A new requirement that doesn't fit the current design → `principle-redesign-from-first-principles`.
- A codebase health pass → `improve-codebase-architecture`.
- Code that's hard to trace, or a check on whether a change made code simpler → `principle-minimize-reader-load`.
- A subsystem you don't already know → `how`, and `why` for its history.
- A tool, API, library or model limit that blocks the goal, or a workaround you're about to accept for one → `why-not`.
- Writing or changing code → `code-best-practices`, then each `<stack>-best-practices` skill whose language the code uses, from mippmap or the repository.
- A process that spins, leaks, hangs, crashes or glitches, or a profile, trace or heap snapshot of one → `forensics`, then `build` for the fix.
- Debugging → `principle-fix-root-causes`. Two or more fixes that share one premise have failed the same check → `principle-attack-the-premise`. Before calling work done, or before sending someone a claim about how code behaves, such as an issue or a recommendation → `principle-prove-it-works`.
- A number you measured → `benchmark-checklist`.
- The user says to keep going while they're away → `build`'s keep-going mode, which keeps a `show-me-your-work` log and ends with build's review round.
- Proof a user can see → the repository's `verify-*` skill. No such skill → offer `create-verification-skill`. A feature map that no longer matches the app → `maintain-verification-skill`.

**Checking and shipping**

- Comments to clean up in a diff or files → `no-comments`.
- Reviewing a branch or PR → `code-review` against its base. Rust files outside a branch review → `rust-review`.
- A change that is hard to reverse: a destructive migration, a published API, deleted data, or shared code many callers use → `blast-radius`.
- Shipping → `open-pr`. New commits or a body rewrite for an open PR → `open-pr` from step 5. Checks or review comments on an open PR → `open-pr` from step 7.
- A change to ship as a ready PR with no check-ins → `full-stop`. The same, with the user granting the merge in this session, such as by saying "full send" → `full-send`.
- An old PR or branch whose base has moved on, or a request to rebase or revive one → `modernize`.
- A session that went wrong → `retro`. When a mistake repeats, add a check, such as a test, a lint rule or a hook, before you add another instruction.
- A skill or `AGENTS.md` edit to keep → `eval`. An audit of the agent prose in a repository or the skill pack → `no-prose`.

**Writing**

- Any prose, including your reply → `unslop`.
- A README, ADR, how-to, reference page, PR body or commit message → `technical-writing`.
- Labels, hints, toasts, empty states and other UI strings → `clean-copy`.
- A skill, `AGENTS.md` or subagent brief → `writing-for-agents`.
- Domain terms or a hard-to-reverse decision → `domain-modeling`. Module shape, seams and interfaces → `codebase-design`.

**Other**

- A question to research against primary sources → `research`.
- Something easier to understand as a diagram → `show-me`. Teaching a topic → `teach`.
- Questions to send someone else → `to-questionnaire`.
- Steps only the user can perform → `wizard`.

**Sessions**

- A conversation checkpoint → reload every skill the summary names as running, before the next step.
- Stopping, pausing or resuming → `pause`.
- Work moving to another harness, directory or person → `handoff`.
- Worktrees a stopped run left behind → the cleanup section of `~/.agents/skills/mippmap/worktrees.md`.
- A project with no `docs/agents/` → `setup-skills`, once.

## Subagents

Spawn every `general` subagent into its own worktree or output directory, per `~/.agents/skills/mippmap/worktrees.md`. That includes the subagents you spawn yourself to split a skill's work.

## The flow

The main flow runs from an idea to a shipped change with its proof: shape the idea, prototype what talk can't settle, turn it into specs and tickets, build, review, ship, and learn from the run. Each phase ends on the done condition of its skill. When one ends, name the next phase and its skill, and ask before starting it. A skill that runs the next phase as one of its own steps, such as `implement-spec`'s queue, `build`'s keep-going review or `full-stop`, runs it without asking.

## Phase boundaries

At the end of a phase, read `PHASE-BOUNDARIES.md` and recommend the first option its tree reaches. The user runs `/new` and `/compact`.
