# Upstream

Each skill in `skills/mippmap/` (including `stacks/`), and each skill marked (global), started as a copy of an upstream skill or a fork of one. This table records where each came from and the upstream commit it last synced to. `git log` on a skill's folder records what we changed and why.

| Skill | Upstream | Commit | Kind |
| --- | --- | --- | --- |
| `mipp-mode` | `mattpocock/skills` `skills/engineering/ask-matt/`, and `cursor/plugins` `pstack/skills/poteto-mode/SKILL.md` | `4ae2317`, `4d5593e` | fork |
| `build` | `cursor/plugins` `pstack/skills/poteto-mode/playbooks/feature.md`, `bug-fix.md`, `refactoring.md`, `perf-issue.md`, `hillclimb.md` and `autonomous-run.md` | `4d5593e` | fork |
| `no-comments` | `cursor/plugins` `pstack/skills/no-comments/SKILL.md` and `pstack/agents/comment-sicko.md` | `4d5593e` | fork |
| `code-review` | `mattpocock/skills` `skills/engineering/code-review/SKILL.md`, and `cursor/plugins` `pstack/skills/interrogate/SKILL.md` | `4ae2317`, `4d5593e` | fork |
| `domain-modeling` | `mattpocock/skills` `skills/engineering/domain-modeling/` | `4ae2317` | fork |
| `writing-for-agents` (global) | `mattpocock/skills` `skills/productivity/writing-for-agents/` | `4ae2317` | copy |
| `grilling` (global) | `mattpocock/skills` `skills/productivity/grilling/SKILL.md` | `4ae2317` | copy |
| `grill-me` (global) | `mattpocock/skills` `skills/productivity/grill-me/SKILL.md` | `4ae2317` | copy |
| `research` (global) | `mattpocock/skills` `skills/engineering/research/SKILL.md` | `4ae2317` | copy |
| `prototype` (global) | `mattpocock/skills` `skills/engineering/prototype/` | `4ae2317` | copy |
| `handoff` (global) | `mattpocock/skills` `skills/productivity/handoff/` | `4ae2317` | copy |
| `retro` (global) | `mattpocock/skills` `skills/engineering/retro/` | `4ae2317` | fork |
| `wizard` (global) | `mattpocock/skills` `skills/engineering/wizard/` | `4ae2317` | copy |
| `clean-copy` (global) | `petekp/claude-code-setup` `skills/clean-copy/SKILL.md`, which adapts `https://paste.rachel.systems/ukogokijaz.md` | `12491a2` | fork |
| `unslop` (global) | `cursor/plugins` `pstack/skills/unslop/SKILL.md` | `1ba91fc` | fork |
| `open-pr` | `cursor/plugins` `pstack/skills/poteto-mode/playbooks/opening-a-pr.md`, plus `pstack/src/opencode.md`'s PR bodies section | `4d5593e` | fork |
| `pause` | `cursor/plugins` `pstack/skills/poteto-mode/playbooks/pause-safely.md` and `session-pickup.md` | `4d5593e` | fork |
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
| `codebase-design` | `mattpocock/skills` `skills/engineering/codebase-design/` | `4ae2317` | fork |
| `improve-codebase-architecture` | `mattpocock/skills` `skills/engineering/improve-codebase-architecture/` | `4ae2317` | fork |
| `architect` | `cursor/plugins` `pstack/skills/architect/SKILL.md`, and `mattpocock/skills` `skills/engineering/codebase-design/DESIGN-IT-TWICE.md` | `4d5593e`, `4ae2317` | fork |
| `arena` | `cursor/plugins` `pstack/skills/arena/SKILL.md` | `4d5593e` | fork |
| `how` | `cursor/plugins` `pstack/skills/how/SKILL.md` | `4d5593e` | fork |
| `benchmark-checklist` | `cursor/plugins` `pstack/skills/benchmark-checklist/SKILL.md` | `4d5593e` | fork |
| `principle-explain-the-number` | `cursor/plugins` `pstack/skills/principle-explain-the-number/SKILL.md` | `4d5593e` | copy |
| `blast-radius` | `cursor/plugins` `pstack/skills/blast-radius/SKILL.md` | `4d5593e` | fork |
| `technical-writing` | `cursor/plugins` `pstack/skills/technical-writing/SKILL.md` | `4d5593e` | fork |
| `why` | `cursor/plugins` `pstack/skills/why/SKILL.md` | `4d5593e` | copy |
| `principle-fix-root-causes` | `cursor/plugins` `pstack/skills/principle-fix-root-causes/SKILL.md` | `4d5593e` | copy |
| `principle-prove-it-works` | `cursor/plugins` `pstack/skills/principle-prove-it-works/SKILL.md` | `4d5593e` | copy |
| `principle-redesign-from-first-principles` | `cursor/plugins` `pstack/skills/principle-redesign-from-first-principles/SKILL.md` | `4d5593e` | copy |
| `principle-separate-before-serializing-shared-state` | `cursor/plugins` `pstack/skills/principle-separate-before-serializing-shared-state/SKILL.md` | `4d5593e` | copy |
| `principle-sequence-verifiable-units` | `cursor/plugins` `pstack/skills/principle-sequence-verifiable-units/SKILL.md` | `4d5593e` | copy |
| `principle-subtract-before-you-add` | `cursor/plugins` `pstack/skills/principle-subtract-before-you-add/SKILL.md` | `4d5593e` | fork |
| `code-best-practices` | `tigerbeetle/tigerbeetle` `docs/TIGER_STYLE.md` | `ba8d4b3` | fork |
| `rust-review` | `morganlinton/BeautifulRust` `skills/rust-review/` | `0e3c222` | fork |
| `typescript-best-practices` | `cursor/plugins` `pstack/skills/typescript-best-practices/` | `4d5593e` | fork |
| `rust-best-practices` | `morganlinton/BeautifulRust` `skills/rust-best-practices/` | `0e3c222` | fork |

`models.md` has no upstream.

## Reviewing upstream

For each row:

1. List the upstream changes since the recorded commit:

	```sh
	gh api repos/<owner>/<repo>/compare/<commit>...main \
		-q '.files[] | select(.filename | startswith("<upstream path>")) | .patch'
	```

2. For a fork, diff the upstream path at the recorded commit against our skill, and read `git log` on our skill for the reasons behind each difference.
3. Take each upstream change that doesn't undo one of ours. A copy takes every change.
4. Set the row's commit to the upstream commit you synced to. When we first edit a copy, change its kind to fork.
