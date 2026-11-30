# .agents

My `~/.agents` directory. [`mippbipp/conf.nix`](https://github.com/mippbipp/conf.nix) pulls this repo in as a submodule at `modules/llm/.agents` and links it to `~/.agents`.

- `skills/`: global skills. OpenCode and other agents find `~/.agents/skills` on their own, in every directory.
- `mippmap/`: my own skill pack, inspired by Matt Pocock's skills and pstack. See [mippmap](#mippmap).

## mippmap

mippmap joins [Matt Pocock's skills](https://github.com/mattpocock/skills) and [poteto's pstack](https://github.com/cursor/plugins/tree/main/pstack) into one pack, so each topic has one rule. The two packs overlap and sometimes disagree.

- `mippmap/skills/` holds the skills. Each one is written for OpenCode. `mippmap/skills/stacks/` holds the `<stack>-best-practices` skills and their reviewers, one per language, after `code-best-practices`. A skill holds every instruction its run needs, including the full brief for each subagent it spawns. The caller only passes the scope.
- `mippmap/models.md` sets the model for each subagent role. A skill names its role's line, such as `arena runners`, and reads it from this file.
- [`mippmap/UPSTREAM.md`](mippmap/UPSTREAM.md) records the upstream path and commit for every mippmap skill, and what a fork changed. It also tracks the global skills taken from upstream packs: `clean-copy`, `grilling`, `grill-me`, `handoff`, `prototype`, `research`, `retro`, `unslop`, `wizard` and `writing-for-agents`. Upstream repos aren't kept locally. A review compares the recorded commit with upstream head.

Type `@mipp-mode` at the start of a session. The agent then loads the right skill for each situation as it comes up, and you can ask it which skill fits.

mippmap is not global. A project switches it on in its `opencode.jsonc`:

```jsonc
{
  "skills": ["~/.agents/mippmap/skills"],
}
```

A project without this line gets no mippmap skills. Run `@setup-skills` once in a new project before the first engineering flow.

### Maintenance

Once in a while:

1. Turn complaints about agent output into skill edits.
2. Use `maintain-verification-skill` in projects on the generated `verify-*` skills.
3. Compare each row of `UPSTREAM.md` with upstream, take the changes worth keeping, and update the row's commit. To bring in a skill that isn't in mippmap yet, copy it from the upstream repo at a recorded commit and add its row.

## Private skills

- Emil Kowalski's course [Animations on the Web](https://animations.dev/) has animation skills, combined with dialkit skill.

## Licenses

Upstream licenses for the skills mippmap copies or forks are in [`mippmap/licenses/`](mippmap/licenses/).
