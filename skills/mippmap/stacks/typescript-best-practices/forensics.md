# TypeScript and JavaScript capture

How to capture from the JavaScript runtimes, for the **forensics** skill. Every file these commands write loads with `artifact.ts`.

- **A running Node process:** `bun ~/.agents/skills/mippmap/stacks/typescript-best-practices/scripts/live.ts profile|heap|stack|eval <pid> ...` attaches without a restart. It opens Node's inspector with SIGUSR1, and closes it again afterward. It refuses any process whose executable isn't `node`, because SIGUSR1 kills a process that doesn't handle it.
- **A Node process you can restart:** run it with `--cpu-prof --cpu-prof-dir=<dir>` to profile from startup, or call `require("v8").writeHeapSnapshot()` at the moment you want.
- **A Bun process:** run it with `--cpu-prof --cpu-prof-dir=<dir>` or `--heap-prof --heap-prof-dir=<dir>`, since `live.ts` can't attach to Bun. The file appears only when the process calls `process.exit()` or reaches its end, so stop it from a signal handler that calls `process.exit()`. A bare signal leaves no file. Bun's heap snapshots leave out `Map` entries, so `retainers` can't follow a chain through a `Map`.
- **The OpenCode server and its plugins:** `opencode debug heap-dump --directory <dir>`.
- **A web page:** `agent-browser profiler start`, then `profiler stop <file>` once the fault has run, or `trace start` and `trace stop <file>` for layout, paint and frame timing. Reach the page through the repository's `verify-*` skill when it has one.

`artifact.ts` reports line and column 1-based. A bundled file's frames point into the bundle, so map them back through its source map before you name a line.
