# mippmap guide

This guide shows how the mippmap skills fit together, from an idea to a merged change. Each table row is one skill: what it's for, what starts it, what it ends on, and where it waits for you.

## Start a session

- Run `@setup-skills` once per repository. It writes `docs/agents/` (issue tracker, triage labels, domain docs) and asks whether to generate a verify skill.
- Type `@mipp-mode` at the start of a session. The agent then loads the skill each situation needs, says which one it loaded, and asks before it starts the next phase. You can ask it which skill fits at any point.
- Without mipp-mode, type `@<skill>`. mippmap skills never load on their own. Global skills marked *auto* below can.

## The flow

```text
 idea, bug, issue or goal
   │
   ▼
 SHAPE    triage            issue labelled, brief attached           [you] pick the label
          grill-with-docs   no open questions, glossary updated      [you] answer, confirm
          prototype         question answered on a throwaway branch  [you] judge it
          wayfinder         map with no tickets left                 [you] one ticket per session
   │ ◆
   ▼
 PLAN     to-spec           spec on the tracker                      [you] confirm the test seams
          to-tickets        tickets with blocking edges              [you] approve the breakdown
   │ ◆    (skip PLAN for work that fits one session)
   ▼
 BUILD    build             done check passes on the real artifact
          implement-spec    every ticket on one integration branch
   │ ◆
   ▼
 REVIEW   code-review       three reports, fixes nothing
          review round      verified findings fixed once, reviewed again
                                                                     [you] judgement calls,
                                                                     fixes past +25% of the diff
   │ ◆
   ▼
 SHIP     open-pr           checks green, every thread answered      [you] merge
   │ ◆
   ▼
 LEARN    retro             ranked fixes to skills, checks, docs     [you] pick the edits
          eval              keep, trim or drop the edit
```

- `[you]` marks a call only you make.
- `◆` marks a phase boundary. The agent recommends continuing, `/new`, `handoff`, a subagent or `/compact`, per [`PHASE-BOUNDARIES.md`](mipp-mode/PHASE-BOUNDARIES.md). You type `/new` and `/compact` yourself.

## Shape

| Skill | What it does | Starts when | Ends when | Your call |
| --- | --- | --- | --- | --- |
| `triage` | Moves issues and external PRs through the triage labels, reproduces the claim, and writes agent briefs. | Raw issues come in. | Each issue has one category and one state label, and a `ready-for-agent` issue has a brief. | It recommends a label and waits for you. |
| `grill-with-docs` | Interviews you a round at a time and updates `GLOSSARY.md` and ADRs as terms settle. Outside a repository, `grill-me` (global) does the interview alone. | A plan to settle before building. | Every branch of the decision tree has an answer. | You answer each round and confirm the shared understanding. |
| `prototype` (global, auto) | Builds throwaway code that answers one question: an HTML state-machine demo for logic, or switchable variations for UI. | A question that talk can't settle. | The answer is in the real code or the issue, and the prototype is on a throwaway branch. | You judge the prototype. |
| `wayfinder` | Charts work bigger than one session as a map issue of decision tickets, then resolves one ticket per session. | A large effort whose path is unclear. | No tickets left, so the way to the destination is clear. | You answer the grilling and prototype tickets. |

## Plan

| Skill | What it does | Starts when | Ends when | Your call |
| --- | --- | --- | --- | --- |
| `to-spec` | Writes the conversation up as a spec, without interviewing you, and publishes it as `ready-for-agent`. | Work longer than one session. | The spec is on the tracker. | You confirm the seams it will test at. |
| `to-tickets` | Splits a spec or plan into vertical-slice tickets, each naming the tickets that block it. | After `to-spec`. | The tickets are on the tracker. | You approve the breakdown. |

## Build

| Skill | What it does | Starts when | Ends when | Your call |
| --- | --- | --- | --- | --- |
| `build` | Builds one feature, fix, refactor or perf change in proven units, starting from a done check it can run. | A ticket, bug, goal or slowness. | The done check passes on the real artifact. It hands off to `code-review`. | Only when it can't reproduce the bug. |
| `implement-spec` | Builds a spec's tickets on one integration branch, frontier first, each ticket through `build`. | A whole spec. | Every ticket is merged into the integration branch and reviewed. | Whether to open a PR. |
| `implement-spec` queue | Takes each ticket from the base to its own PR. | Tickets that each ship alone, such as a `ready-for-agent` backlog. | Each ticket has a PR with green checks. | Each merge, and any ticket that needs your call. |

## Review and ship

| Skill | What it does | Starts when | Ends when | Your call |
| --- | --- | --- | --- | --- |
| `code-review` | Reviews a diff on correctness, standards and spec, and reports each separately. A correctness finding survives only when a rerun reproduces it. It fixes nothing. | Reviewing a branch or PR. | Three reports are in. | The commit to diff against, when you didn't name one. |
| `build`'s review round | Fixes `code-review`'s verified findings once, then reviews again and reports what's left. | `build` step 7, or the end of keep-going. | The second review is reported. | Judgement calls, and any fix that would grow the diff by more than 25%. |
| `blast-radius` | Finds what a change breaks outside the diff, and proves the one fact the change is safe because of. | A change that is hard to reverse. `open-pr` runs it for one-way doors. | The safety fact is proven or marked unproven. | |
| `open-pr` | Shapes the commits, writes the title and body, opens the PR, waits with `pr-wait`, and answers review comments. | Shipping. Start at step 5 for new commits on an open PR, or step 7 for checks and comments. | Checks are green at the head and every thread has an answer. | The merge. On repositories you don't own, you post the replies it writes. |
| `modernize` | Decides whether an old PR or branch still belongs, then rebases it. | A PR or branch whose base has moved on. | MODERNIZE is pushed with its checks, or a REWORK or CLOSE recommendation is written. | Closing, and starting a rework. |

## Unattended runs

```text
 "keep going"   build keep-going ──► review round ──► stops; you open the PR
 @full-stop     build keep-going ──► rebase ──► open-pr ──► merge gate ──► stops  [you] merge
 @full-send     full-stop ───────────────────────────────► merge gate ──► merges
 queue          per ticket: build ──► review round ──► open-pr ──► merges only if you said so
```

- Each run except the queue keeps a decision log with `show-me-your-work`, and ends with an Attention section that another model family wrote. The queue keeps one when you also say to keep going.
- Each run stops and asks when it can't prove the change, the goal reads two ways, the PR turns out obsolete, or the next step is irreversible and outside the task.
- `full-stop` turns auto-merge off, and turns the PR back into a `WIP:` draft when you push back on it.
- The merge gate and the rules for posting under your name are in [`github.md`](github.md).

## Side trips

These run from any phase and hand back to the skill that called them.

| When | Skill | Returns |
| --- | --- | --- |
| You don't know a subsystem. | `how` | An explanation from a read-only subagent. |
| You need to know why code is shaped the way it is. | `why` | The history from commits and PRs, with guesses marked as guesses. |
| A tool, API or library limit blocks the goal. | `why-not` | Where the limit lives, a way through, and a spike with a go or no-go gate. It asks you before it reaches outside the repository. |
| Code crosses a function boundary, or there's a design question. | `architect` | A chosen shape. In a live session you pick from the candidates. |
| One attempt would lock in the wrong shape. | `arena` | One artifact grafted from several candidates. |
| A new requirement doesn't fit the design. | `principle-redesign-from-first-principles` | The design you would build today, with the requirement in it. |
| You want a codebase health pass. | `improve-codebase-architecture` | An HTML report. You pick a candidate, then it grills you on it. |
| A process spins, leaks, hangs or crashes. | `forensics` | The cited source line. `build` writes the fix. |
| You measured a number. | `benchmark-checklist` | Faster, slower, same or inconclusive, with the limiter. |
| You need proof a user can see. | The repository's `verify-*` skill | Evidence from the running app. With no verify skill, the agent offers `create-verification-skill`, and you approve it. When the feature map is out of date, `maintain-verification-skill` returns clean, one PR of fixes, or blocked. |
| A diff has comments to clean up. | `no-comments` | The diff with only the comments the rule keeps. |
| A question needs primary sources. | `research` (global, auto) | A Markdown findings file. |
| Something is easier to see. | `show-me` (global, auto) | A diagram or a small HTML page. |
| You want to learn a topic. | `teach` (global) | Lessons in a teaching workspace. |
| A decision needs someone else's answers. | `to-questionnaire` (global) | A questionnaire file to send. |
| Steps only you can perform. | `wizard` (global, auto) | A bash script that walks you through them. |

## Principles

Other skills cite these, and mipp-mode loads them when their situation comes up.

| Principle | Applies when |
| --- | --- |
| `principle-fix-root-causes` | Debugging. |
| `principle-attack-the-premise` | Two or more fixes that share one premise have failed the same check. |
| `principle-prove-it-works` | Before calling work done, or sending someone a claim about code. |
| `principle-explain-the-number` | Before you measure, and before you trust a number. |
| `principle-subtract-before-you-add` | Ordering an addition, refactor or rewrite. |
| `principle-sequence-verifiable-units` | Multi-step work, and stacking commits and PRs. |
| `principle-minimize-reader-load` | Code that's hard to trace, or a check that a refactor made code simpler. |
| `principle-redesign-from-first-principles` | Fitting a new requirement into a design. |
| `principle-separate-before-serializing-shared-state` | Several agents or processes might write the same file, branch or key. |

The agent writes code to `code-best-practices` and each `<stack>-best-practices` skill in `stacks/`. It writes prose to `technical-writing` and `unslop`, UI strings to `clean-copy`, and skills to `writing-for-agents`. It names modules with `codebase-design`'s vocabulary and domain terms with `domain-modeling`'s.

## Sessions

```text
 stopping ──────────────► pause: wip commit and a resume note
 resuming ──────────────► pause: rebuilds the state, then continues the skill the work belongs to
 back in an old thread ─► ketchup: what changed, and "What I need from you"          [you]
                           ├─ three or more calls ──► decisions: one call per message [you]
                           └─ stale PR or branch ───► modernize, once you approve
 work moves to another
 harness, directory
 or person ────────────► handoff: a portable Markdown file
 leftover worktrees ───► the cleanup section of worktrees.md
```

`ketchup`, `decisions` and `handoff` are global skills. Type them by name.

## Files the skills share

- [`models.md`](models.md) sets the model for each subagent role.
- [`worktrees.md`](worktrees.md) gives each subagent that can write its own git worktree, through `scripts/worktree.sh`.
- [`github.md`](github.md) holds the rules for posting under your name and the merge gate.
- `open-pr/scripts/pr-wait` waits on a PR's checks and prints one line per new event.
