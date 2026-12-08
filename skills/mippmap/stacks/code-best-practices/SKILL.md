---
name: code-best-practices
description: "Rules for writing, changing or reviewing code in any language: limits, error kinds, assertions, boundaries, types, fault models, performance sketches, names and tests."
disable-model-invocation: true
---

# Code best practices

The goals, in order, are safety, performance and experience. When two rules pull apart, the earlier goal wins. Each `<stack>-best-practices` skill gives one language's forms, such as **typescript-best-practices** and **rust-best-practices**, and this skill wins where they disagree. The repository's lint config and `CODING_STANDARDS.md` set the numbers, such as the function line limit, and its rules win over both.

## Safety

### Limits

- Walk input-shaped data with a bounded loop, not recursion.
- Put a limit on everything: every loop, queue, batch, retry, concurrency level, timeout, query result, and string or array from outside. Name each limit as a constant with its unit, such as `retryCountMax` or `requestBytesMax`. A loop meant to run forever, like an event loop, asserts that it does.
- Know each resource's physics. For memory, connections, handles, rows and rate limits, know the maximum the code can reach and what happens there. Size buffers and pools up front from the limits and reuse them. At the limit, apply back pressure or refuse the work.
- Run at your own pace. Queue external events and process them in batches on your own schedule, so the work per period stays bounded.

### Two kinds of error

- **Operating errors** are expected: a request fails, a file is missing, input is invalid, a dependency times out. Handle every one at the level that can decide what to do. A routine failure never crashes the program.
- **Programmer errors** are bugs: a broken invariant or an impossible state. Stop on them with an assertion. The only correct way to handle code that is wrong is to crash, which turns a correctness bug into a visible outage.

### Assertions

- Types check structure, and assertions check logic and state. Assert preconditions on arguments, postconditions on results, and invariants on state.
- Assert the positive space you expect and the negative space you don't. Bugs gather where data crosses from valid to invalid.
- Pair assertions across a boundary: check data before you write it and again after you read it back.
- Write one condition per assertion, and put the values in its message.
- Assert relationships between constants at compile time or at startup.
- Keep assertions on in production. An invariant becomes an assertion rather than a comment, because an assertion stays true or the program stops.

### Boundaries and types

- Data from outside is untyped until parsed: requests, CLI arguments, config, environment variables, files, database rows and other services' responses. Parse it once where it crosses in, into a domain type that carries its limits. Inside, trust the types.
- Keep transport and framework types at the edge. Business logic is pure functions, and the shell around them is thin and does the IO.
- Make illegal states unrepresentable. Use a tagged union in place of flags and optional fields, a state machine in place of booleans that must agree, and a branded type or newtype per meaning (ids, units, money) in place of a bare primitive. Handle every variant exhaustively, so a new variant fails the build.
- Derive types from the schema that owns the shape.
- Model the domain in data: a map, registry or union in place of an `if` chain spread across files. Keep plain code when the shape is local and stable. You skipped this when a feature adds one more branch to a chain, or a second boolean has to stay in sync with the first.

### Fault models

- For each dependency (disk, network, database, a third-party API, another service), write down what it can do wrong: fail, time out, return stale or partial data, repeat, reorder, or lie. Design so each fault leaves the guarantees intact. Safety belongs to the whole system, not to its parts.
- Make each write safe to repeat. When one owner holds the whole state, write the whole value, such as `layout.set(dashboard, [header, chart, table])` in place of an insert and a remove. A retry or a crash between steps then leaves no half-applied change. When several writers each contribute, such as to a counter or a log, send events with an id the receiver deduplicates. A whole-value write there would erase another writer's change.
- Put time, randomness, network and the filesystem behind interfaces that a test can drive deterministically.
- Code that copies a dependency's behavior drifts from it, such as a validator for the keys a decoder delivers, or a ranking that copies a library's sort. Pin the two with a differential test that runs both over the whole input space or a generated sample and asserts they agree.

### Shape

- Keep functions within the repository's line limit. To split one, keep the control flow (`if`, `switch`, `match`) in the parent and move straight-line work into helpers: push `if`s up and `for`s down. The parent holds the state in locals, and the helpers compute what should change and stay pure.
- Declare each variable in the smallest scope, next to its use, and check a value close to where you use it.
- Give each piece of state one owner, with no copies or aliases. To choose between storing a value and computing it, ask whether it should change when its inputs change. If it should, compute it from the inputs. If it shouldn't, it is a historical fact, such as the price on a past receipt, so store it. A private cache that can be rebuilt is fine.
- Make each decision in one place and pass the result.
- Return the simplest type that works, because every extra case branches at each call site. Nothing beats a boolean, a boolean beats a value, a value beats an optional value, and an optional value beats a fallible one.
- Split compound conditions into nested branches, and state them positively: `index < count`.
- Pass options to library calls explicitly at the call site, so a changed default can't change your behavior.
- Turn on the strictest compiler and linter settings, and fix each warning at its cause.
- Do it right the first time. Fix the unbounded loop, the swallowed error or the latency spike while the code is in front of you.

## Performance

- Solve performance in the design, where the large wins are cheap. Before you choose a shape, sketch its cost on network, storage, memory and compute, for both bandwidth and latency, at the expected sizes and rates. Roughly right is the goal.
- Work on the slowest resource first, weighted by how often it is used: network, then storage, then memory, then compute.
- Separate the control plane from the data plane. Decide once per batch, then run the per-item work without branching. Batch to spread fixed costs: round trips, queries, renders and system calls.
- In the data plane, take the direct path: no needless copies, and no serializing between your own components.
- Before you claim a result, measure it per the **principle-explain-the-number** skill.

## Experience

### Names

- Use the nouns and verbs of the domain, from `GLOSSARY.md` when it exists. A noun beats an adjective (`pipeline`, not `preparing`). Each name has one meaning.
- Spell names out. Single letters are for loop indexes and math, and scripts use long flags such as `--force`.
- Put units and qualifiers last, most significant word first: `latencyMsMax` sits beside `latencyMsMin`.
- Give related names the same length where you can, such as `source` and `target`, so related lines align.
- Name a helper or callback after its caller, such as `readSector` and `readSectorCallback`. Callbacks go last in a parameter list.
- Order a file by importance, with the entry point first.

### Dependencies and tools

- A new dependency needs a stated reason in the change that adds it.
- A script longer than a few lines is written in the repository's main language.

### Why

Say why in commit messages, ADRs and PR bodies. The commit message is what `git blame` shows. Comments follow the **no-comments** rule.

## Tests

- A test is a claim about what the code's users can observe through its interface: return values, errors, state they can read back, and effects on outside systems. Private helpers, internal call order and intermediate data are implementation.
- Judge each test against two imagined edits. If you break the behavior and the test still passes, it proves nothing: the usual causes are a loose assertion, an expected value computed by the code under test, or an assertion on data the test built. If you change only the internals and the test fails, it is pinned to the implementation. Keep tests that catch the first edit and survive the second.
- Derive the expected value from the requirement, and drive the code through its public interface with concrete input. Assert the error type callers branch on, not its message.
- Test the negative space: valid input, invalid input, and input at each limit as it turns invalid. Test the error paths, since a mishandled signaled error causes most catastrophic failures.
- Run real code instead of mocks where it runs locally. Inject time, randomness and IO, so a failing run replays.
- Wait for every effect the action under test causes before asserting, such as both writes when a save also updates an index. Order concurrent steps with a signal the code gives at the point that matters, such as a deferred it resolves between its read and its write.
- Hold a timing limit to the work itself, such as a task's CPU time, so a loaded machine can't fail it.
