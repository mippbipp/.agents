---
name: mipp-mode
description: "Work in mipp mode: load the right mippmap skill for each situation as it comes up, and propose the next phase of the flow. Use for /mipp-mode, or to ask which skill fits."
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

- A ticket, bug, goal or slowness to fix → `build`, with a done check. A whole spec → `implement-spec`.
- Code that crosses a function boundary, or a design question → `architect`. Several candidates of any artifact → `arena`.
- A codebase health pass → `improve-codebase-architecture`.
- A subsystem you don't already know → `how`, and `why` for its history.
- Writing or changing code → `code-best-practices`, then each `<stack>-best-practices` skill whose language the code uses, from mippmap or the repository.
- Debugging → `principle-fix-root-causes`. Before calling work done → `principle-prove-it-works`.
- A number you measured → `benchmark-checklist`.
- The user says to keep going while they're away → `build`'s keep-going mode, which keeps a `show-me-your-work` log.
- Proof a user can see → the repository's `verify-*` skill. No such skill → offer `create-verification-skill`. A feature map that no longer matches the app → `maintain-verification-skill`.

**Checking and shipping**

- Comments in a diff or files → `no-comments`.
- Reviewing a branch or PR → `code-review` against its base. Rust files outside a branch review → `rust-review`.
- A change that is hard to reverse: a destructive migration, a published API, deleted data, or shared code many callers use → `blast-radius`.
- Shipping → `open-pr`.
- A session that went sideways → `retro`. A mistake that repeats becomes a check before it becomes another instruction.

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

- Stopping, pausing or resuming → `pause`.
- Work moving to another harness, directory or person → `handoff`.
- A project with no `docs/agents/` → `setup-skills`, once.

## The flow

The main flow runs idea to shipped proof: shape the idea, prototype what talk can't settle, turn it into specs and tickets, build, review, ship, and learn from the run. Each phase ends on the done condition of its skill. When one ends, name the next phase and its skill, and ask before starting it.

## Phase boundaries

At the end of a phase, choose in this order:

1. Continue when the next phase needs the current reasoning.
2. `/new` when the current context is irrelevant.
3. `handoff` when work moves to another harness, directory, person or side task.
4. A subagent when the task is independent and can run without steering.
5. `/compact` when the context still matters but needs room.

Read `PHASE-BOUNDARIES.md` for the reasoning behind each choice.
