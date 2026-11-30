---
name: benchmark-checklist
description: "Vet a performance number before you report or act on it: the claim, the limiter, tuning, limits, errors, repeatability, relevance, and whether the work happened. Use when you run a benchmark or report a speedup or regression."
disable-model-invocation: true
---

# Benchmark checklist

Use this for a performance number: a PR's before and after, a regression claim, a perf done check, or a library or config choice. Answer each question with evidence from a run, not a guess about the code.

When the repository has strobe (a `strobe.json`), measure with it and follow its skill. Its paired runs, refusals and verdicts answer questions 2, 4 and 5 for you, and its attribution answers question 1, so check those through it. Questions 3, 6 and 7 stay yours, because strobe times what the case runs without knowing whether that is the real work or whether it matters.

For a quick ballpark the user asked for, one run is enough. Still check questions 4 and 7, and say that it is one run. A choice between options is never a ballpark.

## Before you run anything

- Write the claim you expect to make, in the words you would ship ("export is 30% faster at p50 on the 60k-row dataset"). The questions test that sentence.
- Read the measurement script or bench case. Note what it times, counts and ignores.
- Without strobe, check the load with `uptime` and the cores with `nproc`. On a busy machine, interleave the sides so both see the same noise, and say so.

## The questions

1. **Why not double?** Name the limiter from a profile, not from reading code. With strobe: `--why always`, `query <rec> hotspots` and `query <exp> insights`. Without: CPU per process, a runtime profiler (`node --cpu-prof`, `py-spy`, `perf`), I/O wait and syscall counts, in a run you don't report. If the load generator saturates first, you measured the load generator. If a change didn't move the number, the limiter says why.
2. **Was it tuned?** Run every side the way production runs it: release builds, production flags and env, the same versions and data, caches as warm or cold as production. A limiter that is a setting (a debug build, a commit per row, a missing index) means that side is untuned. Tune it before you pick a winner. strobe builds both sides from `strobe.json` and refuses sides that differ (`VariantMismatch`).
3. **Did it break limits?** Do the arithmetic against disk and network bandwidth, cores, and the time the changed piece took. Removing a piece that takes 10% of a run makes it at most about 11% faster. A result past a limit measured a cache, a no-op or a bug.
4. **Did it error?** Count failures and non-success responses, and check that outputs are correct, not just present. strobe fails or refuses a run that throws or times out (`RunIncomplete`). Without strobe, add the error count to the script.
5. **Does it reproduce?** strobe pairs the runs, gives no verdict under six pairs, and says `unclear` or `underpowered` when the gap is inside the noise. `--aa` checks the method on this machine. Without strobe, run each side at least 5 times alternating, and report the median and range.
6. **Does it matter?** Next to a micro result, measure the end-to-end path a user waits on, with realistic data and concurrency, and report the micro result as its share of the whole.
7. **Did it even happen?** Confirm the work ran inside the timed region: the request reached the server, the rows were written, the code used the result. Lazy code, unawaited promises, results the JIT discards, and timeouts all produce numbers for work that never ran. A bench case can count its work with `ctx.count`.

## Report

- Lead with the verdict: faster, slower, no measurable difference, or inconclusive. With strobe, its verdict is the verdict, and `strobe report experiment <exp> --format pr` writes the block. Never retype its numbers.
- Without strobe, give the number with its unit, the run count, the range and the limiter.
- Call it inconclusive when you can't name the limiter, a side ran untuned, or you couldn't check questions 4 and 7. Name the gap.
