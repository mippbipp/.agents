# .agents

My `~/.agents` directory. [`mippbipp/conf.nix`](https://github.com/mippbipp/conf.nix) pulls this repo in as a submodule at `modules/llm/.agents` and links it to `~/.agents`.

- `skills/`: global skills. OpenCode and other agents find `~/.agents/skills` on their own, in every directory.
- `global.md`: instructions for every agent session. OpenCode loads it through the `instructions` setting in `conf.nix`'s `modules/llm/opencode/app.nix`. It is not named `AGENTS.md` because OpenCode would then also load it as folder instructions whenever an agent reads files in this repo.
- `skills/mippmap/`: my own skill pack, inspired by Matt Pocock's skills and pstack. See [mippmap](#mippmap).
- [`UPSTREAM.md`](UPSTREAM.md) records the upstream path and commit for every skill copied or forked from an upstream pack, and what a fork changed. It covers the mippmap skills and the global skills `clean-copy`, `decisions`, `grilling`, `grill-me`, `handoff`, `ketchup`, `prototype`, `research`, `retro`, `unslop`, `wizard` and `writing-for-agents`. Upstream repos aren't kept locally. A review compares the recorded commit with upstream head.

## mippmap

mippmap joins [Matt Pocock's skills](https://github.com/mattpocock/skills), [poteto's pstack](https://github.com/cursor/plugins/tree/main/pstack), [Kit's skills](https://skills.kitlangton.com) and [Theo's tstack](https://github.com/t3dotgg/tstack) into one pack.

- Each folder in `skills/mippmap/` is one skill, written for OpenCode. `skills/mippmap/stacks/` holds the `<stack>-best-practices` skills and their reviewers, one per language, after `code-best-practices`. A stack's optional `forensics.md` lists its capture commands, and only the `forensics` skill reads it. A skill holds every instruction its run needs, including the full brief for each subagent it spawns. The caller only passes the scope.
- `skills/mippmap/models.md` sets the model for each subagent role. A skill names its role's line, such as `arena runners`, and reads it from this file.
- `skills/mippmap/worktrees.md` says how a skill gives each subagent that can write its own git worktree with `skills/mippmap/scripts/worktree.sh`, moves the subagent's session into it, and collects its patch. Its last section cleans up worktrees a crashed run left behind, with `worktree.sh list`.
- `skills/mippmap/github.md` holds the rules for posting on GitHub under the user's name and the merge gate, for `open-pr`, `modernize`, `full-stop`, `full-send` and `implement-spec`'s queue.

Every mippmap skill sets `disable-model-invocation: true`, so the model never sees it in its skill list. Load one yourself with `@<skill-id>`. Type `@mipp-mode` at the start of a session. The agent then loads the right skill for each situation as it comes up, and you can ask it which skill fits. [`skills/mippmap/guide.md`](skills/mippmap/guide.md) draws the flow from an idea to a merged change, with each skill's trigger, exit and the calls it leaves to you.

Run `@setup-skills` once in a new project before the first engineering flow.

### Maintenance

Once in a while:

1. Turn complaints about agent output into skill edits, and test each edit with `@eval` before you commit it. Audit the pack with `@no-prose`.
2. Use `maintain-verification-skill` in projects on the generated `verify-*` skills.
3. Compare each row of `UPSTREAM.md` with upstream, take the changes worth keeping, and update the row's commit. To bring in a skill that isn't in mippmap yet, copy it from the upstream repo at a recorded commit, set `disable-model-invocation: true`, and add its row.
4. Run `bun scripts/usage.ts` to see which skills sessions used in the last 30 days. A skill that none used is a candidate to drop.

### Checks

`bun scripts/check.ts` checks the rules above: every skill's frontmatter, every relative link and anchor, every skill a skill names, every `models.md` role a mippmap skill names, one `UPSTREAM.md` row per mippmap skill, a `worktrees.md` pointer in every mippmap skill that spawns a subagent that can write, and the unslop rules a script can check. Add `--sizes` for bytes per skill, or `--dupes` for sentences repeated across files. The pre-commit hook in `.githooks/` runs it after `git config core.hooksPath .githooks`. `bun test scripts/` proves each check fails on a real violation, tests `worktree.sh` on a throwaway repository, and tests the `forensics` scripts on real Node profiles and heap snapshots.

## Private skills

- Emil Kowalski's course [Animations on the Web](https://animations.dev/) has animation skills, combined with dialkit skill.

## Licenses

Upstream licenses for the copied or forked skills are in [`licenses/`](licenses/).
