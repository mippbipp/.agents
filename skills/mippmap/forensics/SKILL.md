---
name: forensics
description: "Diagnose a process that spins, leaks, hangs, crashes or glitches, from a profile, trace or heap snapshot of it, and cite the source line that causes it."
disable-model-invocation: true
---

# Forensics

Find the cause of a runtime fault from captured evidence, and cite it. The input is either a **live** process that misbehaves now, or an **artifact** someone already captured, such as a user's heap snapshot, a CI trace or a core dump. The output is a **diagnosis**: the mechanism, the source line, and the evidence for both.

Read every artifact through queries: strobe's when the repository has a `strobe.json`, otherwise `scripts/artifact.ts` and SQL on its database. A raw profile or snapshot runs to megabytes and would fill the context, while a query returns the few rows that matter.

1. **Get the artifact.**
   - **Live.** Capture from the running process, per [Capture](#capture). Capture the fault itself: a profile while it spins, two heap snapshots a few minutes apart while it leaks, a stack while it hangs.
   - **Artifact.** Identify the format from its content. Treat it as fixed evidence: diagnose it as captured, since it can't be rerun.

   Done when you hold a file that recorded the fault, not a quiet moment before or after it.
2. **Load it.** When the repository has a `strobe.json`, import each `.cpuprofile` and `.heapsnapshot` with `bunx strobe record file:<file>`, which prints a handle such as `rec_2e6ca6`, and follow the repository's strobe skill. Load every other artifact, such as an `agent-browser` trace, with `artifact.ts`: make a work directory, `.scratch/` when the repository ignores it, otherwise `/tmp/opencode/forensics-<slug>/`. Run `bun ~/.agents/skills/mippmap/forensics/scripts/artifact.ts load <file> <work-dir>/forensics.db` for each artifact. The script's header lists the tables and views. Load a before and an after capture into the same database, so one query compares them. For a core dump, use `coredumpctl info <pid>` and `coredumpctl debug` instead, and for a `strace` log, read its `-c` summary.
3. **Narrow to the cause.**
   - **Spin or slowness:** query `self_time` for where samples land and `total_time` for the call path that leads there, or run `bunx strobe query <rec> hotspots`. A trace's `slices` hold the long tasks, layouts and paints on each thread.
   - **Leak:** compare `heap_classes` across the two snapshots, and pick the class whose count grows. Run `artifact.ts retainers <db> <object id>` on one of its objects for the reference chain that keeps it alive. With strobe, `bunx strobe query <before>..<after> heap` ranks the classes by growth, and `bunx strobe query <after> heap` prints a retainer path under each class.
   - **Hang:** read the stack it is stuck in, and what that frame waits on.

   Done when one mechanism explains the evidence, such as "every request adds a `Session` to the module-level `sessions` map, and nothing deletes it".
4. **Map it to source.** Name the file, the function and the line that allocates, loops or blocks. A frame with no file or line is not yet a diagnosis. Resolve it through the source map or the build's symbols, or say the artifact doesn't carry them.
5. **Confirm it.**
   - **Live.** Test the mechanism on the process before you believe it. Read the state it predicts, through the stack's `forensics.md` or a debugger, such as the map's size climbing between two reads. Then change one input, capture again, and check that the finding moves with it.
   - **Artifact.** With a before and after capture, show that the cause appears in one and not the other. Otherwise call it the strongest hypothesis the artifact supports.
6. **Reply** with the artifact paths and format, the queries and the rows that decided it, the mechanism, the source location, and whether step 5 confirmed it or left it a hypothesis. Hand the fix to the **build** skill as a bug or a perf change, with this diagnosis as its starting point.

## Capture

For a process in a language, read `~/.agents/skills/mippmap/stacks/<stack>-best-practices/forensics.md`, such as `typescript-best-practices/forensics.md` for Node, Bun and web pages. Without one for the stack, use the commands below, then write that file with what worked, so the next run starts from it.

- **In a repository with a `strobe.json`:** `bunx strobe record <url> --probes attribution` records a web page with its JavaScript stacks and a heap snapshot. For an Electron or native app, follow the repository's strobe skill.
- **Any process:** launch it under `strace -f -c -o <file>`, or attach with `strace -c -p <pid>`, for where its time goes in system calls. `gdb -p <pid> -batch -ex 'thread apply all bt'` prints every thread's native stack. `nix shell nixpkgs#perf` gives `perf record -g -p <pid>` for native call stacks.
- **A crash:** `coredumpctl list` shows the dumps systemd kept.
