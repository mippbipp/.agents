# Upstream

Each skill in `skills/mippmap/` (including `stacks/`), and each skill marked (global), started as a copy of an upstream skill or a fork of one. This table records where each came from and the upstream commit it last synced to. `git log` on a skill's folder records what we changed and why.

`skills.kitlangton.com` has no repository, so its rows record the first 7 characters of the file's `sha256` from `https://skills.kitlangton.com/.well-known/skills.json` in place of a commit.

| Skill | Upstream | Commit | Kind |
| --- | --- | --- | --- |
| `mipp-mode` | `mattpocock/skills` `skills/engineering/ask-matt/`, and `cursor/plugins` `pstack/skills/poteto-mode/SKILL.md` | `4ae2317`, `4d5593e` | fork |
| `build` | `cursor/plugins` `pstack/skills/poteto-mode/playbooks/feature.md`, `bug-fix.md`, `refactoring.md`, `perf-issue.md`, `hillclimb.md` and `autonomous-run.md`, and `t3dotgg/tstack` `skills/sol-loop/SKILL.md` | `4d5593e`, `b4260d8` | fork |
| `no-comments` | `cursor/plugins` `pstack/skills/no-comments/SKILL.md` and `pstack/agents/comment-sicko.md` | `4d5593e` | fork |
| `code-review` | `mattpocock/skills` `skills/engineering/code-review/SKILL.md`, and `cursor/plugins` `pstack/skills/interrogate/SKILL.md` | `4ae2317`, `4d5593e` | fork |
| `domain-modeling` | `mattpocock/skills` `skills/engineering/domain-modeling/` | `4ae2317` | fork |
| `writing-for-agents` (global) | `mattpocock/skills` `skills/productivity/writing-for-agents/` | `4ae2317` | fork |
| `grilling` (global) | `mattpocock/skills` `skills/productivity/grilling/SKILL.md` | `4ae2317` | copy |
| `grill-me` (global) | `mattpocock/skills` `skills/productivity/grill-me/SKILL.md` | `4ae2317` | copy |
| `research` (global) | `mattpocock/skills` `skills/engineering/research/SKILL.md` | `4ae2317` | copy |
| `prototype` (global) | `mattpocock/skills` `skills/engineering/prototype/` | `4ae2317` | copy |
| `handoff` (global) | `mattpocock/skills` `skills/productivity/handoff/` | `4ae2317` | copy |
| `retro` (global) | `mattpocock/skills` `skills/engineering/retro/` | `4ae2317` | fork |
| `wizard` (global) | `mattpocock/skills` `skills/engineering/wizard/` | `4ae2317` | copy |
| `clean-copy` (global) | `petekp/claude-code-setup` `skills/clean-copy/SKILL.md`, which adapts `https://paste.rachel.systems/ukogokijaz.md` | `12491a2` | fork |
| `unslop` (global) | `cursor/plugins` `pstack/skills/unslop/SKILL.md` | `1ba91fc` | fork |
| `ketchup` (global) | `cursor/plugins` `pstack/skills/ketchup/SKILL.md`, `skills.kitlangton.com` `skills/catch-up/SKILL.md` and `skills/pr-brief/SKILL.md`, and `t3dotgg/tstack` `skills/catch-up/SKILL.md` | `ecaecf2`, `00c3199`, `866eb70`, `b4260d8` | fork |
| `decisions` (global) | `skills.kitlangton.com` `skills/decisions/SKILL.md` | `9779ad8` | fork |
| `open-pr` | `cursor/plugins` `pstack/skills/poteto-mode/playbooks/opening-a-pr.md`, plus `pstack/src/opencode.md`'s PR bodies section, `skills.kitlangton.com` `skills/pr-brief/SKILL.md`, and `t3dotgg/tstack` `skills/file-pr/SKILL.md`, `skills/babysit-pr/` and `skills/leaving-pr-comments/SKILL.md` | `4d5593e`, `866eb70`, `b4260d8` | fork |
| `pause` | `cursor/plugins` `pstack/skills/poteto-mode/playbooks/pause-safely.md` and `session-pickup.md` | `4d5593e` | fork |
| `modernize` | `t3dotgg/tstack` `skills/modernize/SKILL.md` and `skills/catch-up/SKILL.md` | `b4260d8` | fork |
| `full-stop` | `t3dotgg/tstack` `skills/full-stop/SKILL.md` and `skills/full-send/SKILL.md` | `b4260d8` | fork |
| `full-send` | `t3dotgg/tstack` `skills/full-send/SKILL.md` | `b4260d8` | fork |
| `show-me-your-work` | `cursor/plugins` `pstack/skills/show-me-your-work/` | `4d5593e` | fork |
| `setup-skills` | `mattpocock/skills` `skills/engineering/setup-matt-pocock-skills/` | `4ae2317` | fork |
| `create-verification-skill` | `cursor/plugins` `pstack/skills/create-verification-skill/` | `4d5593e` | fork |
| `maintain-verification-skill` | `cursor/plugins` `pstack/skills/maintain-verification-skill/SKILL.md` | `4d5593e` | fork |
| `implement-spec` | `mattpocock/skills` `skills/engineering/implement-spec/SKILL.md` | `4ae2317` | fork |
| `to-spec` | `mattpocock/skills` `skills/engineering/to-spec/SKILL.md` | `4ae2317` | fork |
| `to-tickets` | `mattpocock/skills` `skills/engineering/to-tickets/SKILL.md` | `255351f` | fork |
| `wayfinder` | `mattpocock/skills` `skills/engineering/wayfinder/SKILL.md` | `4ae2317` | fork |
| `triage` | `mattpocock/skills` `skills/engineering/triage/` | `4ae2317` | fork |
| `grill-with-docs` | `mattpocock/skills` `skills/engineering/grill-with-docs/SKILL.md` | `4ae2317` | copy |
| `codebase-design` | `mattpocock/skills` `skills/engineering/codebase-design/`, and `skills.kitlangton.com` `skills/api-design/SKILL.md` | `4ae2317`, `f494766` | fork |
| `improve-codebase-architecture` | `mattpocock/skills` `skills/engineering/improve-codebase-architecture/`, and `skills.kitlangton.com` `skills/api-design/SKILL.md` and `skills/simplify/SKILL.md` | `4ae2317`, `f494766`, `61c4d63` | fork |
| `architect` | `cursor/plugins` `pstack/skills/architect/SKILL.md`, `mattpocock/skills` `skills/engineering/codebase-design/DESIGN-IT-TWICE.md`, and `skills.kitlangton.com` `skills/api-design/SKILL.md` | `4d5593e`, `4ae2317`, `f494766` | fork |
| `eval` | `cursor/plugins` `pstack/skills/poteto-mode/playbooks/eval.md` | `b5e70a6` | fork |
| `forensics` | `cursor/plugins` `pstack/skills/poteto-mode/playbooks/runtime-forensics.md` and `trace-forensics.md` | `e8c120c` | fork |
| `no-prose` | `cursor/plugins` `pstack/skills/no-prose/SKILL.md` | `b5e70a6` | fork |
| `arena` | `cursor/plugins` `pstack/skills/arena/SKILL.md` | `4d5593e` | fork |
| `how` | `cursor/plugins` `pstack/skills/how/SKILL.md` | `4d5593e` | fork |
| `benchmark-checklist` | `cursor/plugins` `pstack/skills/benchmark-checklist/SKILL.md` | `4d5593e` | fork |
| `principle-explain-the-number` | `cursor/plugins` `pstack/skills/principle-explain-the-number/SKILL.md` | `4d5593e` | copy |
| `blast-radius` | `cursor/plugins` `pstack/skills/blast-radius/SKILL.md` | `4d5593e` | fork |
| `technical-writing` | `cursor/plugins` `pstack/skills/technical-writing/SKILL.md` | `4d5593e` | fork |
| `why` | `cursor/plugins` `pstack/skills/why/SKILL.md` | `4d5593e` | copy |
| `principle-fix-root-causes` | `cursor/plugins` `pstack/skills/principle-fix-root-causes/SKILL.md` | `4d5593e` | fork |
| `principle-attack-the-premise` | `cursor/plugins` `pstack/skills/principle-attack-the-premise/SKILL.md` | `ecaecf2` | copy |
| `why-not` | `skills.kitlangton.com` `skills/first-principles/SKILL.md` | `70e93d1` | fork |
| `principle-prove-it-works` | `cursor/plugins` `pstack/skills/principle-prove-it-works/SKILL.md` | `4d5593e` | copy |
| `principle-redesign-from-first-principles` | `cursor/plugins` `pstack/skills/principle-redesign-from-first-principles/SKILL.md` | `4d5593e` | copy |
| `principle-separate-before-serializing-shared-state` | `cursor/plugins` `pstack/skills/principle-separate-before-serializing-shared-state/SKILL.md` | `4d5593e` | copy |
| `principle-sequence-verifiable-units` | `cursor/plugins` `pstack/skills/principle-sequence-verifiable-units/SKILL.md` | `4d5593e` | copy |
| `principle-subtract-before-you-add` | `cursor/plugins` `pstack/skills/principle-subtract-before-you-add/SKILL.md`, and `skills.kitlangton.com` `skills/simplify/SKILL.md` | `4d5593e`, `61c4d63` | fork |
| `principle-minimize-reader-load` | `cursor/plugins` `pstack/skills/principle-minimize-reader-load/SKILL.md`, and `skills.kitlangton.com` `skills/simplify/SKILL.md` | `ecaecf2`, `61c4d63` | fork |
| `code-best-practices` | `tigerbeetle/tigerbeetle` `docs/TIGER_STYLE.md`, and `skills.kitlangton.com` `skills/api-design/SKILL.md` | `ba8d4b3`, `f494766` | fork |
| `rust-review` | `morganlinton/BeautifulRust` `skills/rust-review/` | `0e3c222` | fork |
| `typescript-best-practices` | `cursor/plugins` `pstack/skills/typescript-best-practices/` | `4d5593e` | fork |
| `rust-best-practices` | `morganlinton/BeautifulRust` `skills/rust-best-practices/` | `0e3c222` | fork |

`models.md`, `worktrees.md` and `scripts/worktree.sh` have no upstream. `github.md` adapts `t3dotgg/tstack` `skills/leaving-pr-comments/SKILL.md` and the merge gate in `skills/full-send/SKILL.md` at `b4260d8`. `open-pr/scripts/pr-wait` is a copy of `t3dotgg/tstack` `skills/babysit-pr/scripts/pr-wait` at `b4260d8`, unchanged, so a sync replaces the file.

## Reviewing upstream

For each row:

1. List the upstream changes since the recorded commit:

	```sh
	gh api repos/<owner>/<repo>/compare/<commit>...main \
		-q '.files[] | select(.filename | startswith("<upstream path>")) | .patch'
	```

	For a `skills.kitlangton.com` row, compare the recorded hash with the file's `sha256` in `skills.json`. When they differ, fetch the file and read it in full, since the site keeps no history to diff against.

2. For a fork, diff the upstream path at the recorded commit against our skill, and read `git log` on our skill for the reasons behind each difference.
3. Take each upstream change that doesn't undo one of ours. A copy takes every change.
4. Set the row's commit to the upstream commit you synced to. When we first edit a copy, change its kind to fork.
