---
name: pause
description: "Stop cleanly so a fresh session can resume, or resume from a paused or earlier session. Use when the user asks to stop, pause or pick up prior work."
disable-model-invocation: true
---

# Pause

## Stop

Only on an explicit stop. "Going to bed, keep going" or "don't stop" means keep working.

1. Finish the current atomic step or back out of it. Start nothing new, and stop any subagents you started.
2. Take no irreversible action: no push and no PR unless one already exists.
3. Commit every uncommitted edit as one `wip:` commit on the current branch. If the tree is broken, say so in one line of the commit body.
4. Write the resume note to `.scratch/<slug>-resume.md` when the repository ignores `.scratch/`, otherwise to `/tmp/opencode/<slug>-resume.md`. It holds the goal, what you were doing, what is done and verified, the current state, the next steps, the key files, and the gotchas. When the run keeps a show-me-your-work decision log, point to it rather than repeating it.
5. Reply with the note's path, the commit, whether the tree is clean, and the first action on resume.

## Resume

1. Find the trail: a resume note, otherwise the prior session. A show-me-your-work decision log, when one exists, shows the run's decisions. Continue it with a `start` row. `opencode session list --format json` lists this project's sessions, newest first, and `opencode session export <id>` prints one. Read only this project's sessions. Read a long export in a subagent and keep its summary.
2. Rebuild the state: the branch, what landed (`git log` and `git diff` against the base), the open steps, and the decisions made. The trail is authoritative, so don't redo finished work.
3. Check the trail's claims against the real artifact before relying on them, per the **principle-prove-it-works** skill.
4. Name the resume point, then continue with the skill the work belongs to.
