---
name: rust-review
description: "Review Rust code for safety, error handling, API design and idiom, and report prioritized findings that each cite a rule and show the fix. Use when asked to review, audit or check Rust files, a module, a crate or a diff."
disable-model-invocation: true
---

# Rust review

Review Rust against the **code-best-practices** and **rust-best-practices** skills, and report what to change. Leave the code untouched unless the user asks for a rewrite. For a branch or PR against a fixed point, run the **code-review** skill instead, which applies these rules on its Standards axis.

1. **Scope.** Review what the user pointed at: a file, a module, a crate or a diff. For a diff, review the changed lines and what they break. Decide whether it is library or application code from `lib.rs`, `pub` items other crates use, or a published `Cargo.toml`, and say which at the top. Read the edition and MSRV from `Cargo.toml`, so no fix needs a feature the project can't use.
2. **Run the tools** from the crate root: `cargo fmt --check`, `cargo clippy --all-targets --all-features -- -W clippy::pedantic`, and `cargo test`. Group repeated warnings into one finding, and drop pedantic lints that don't matter here. When there is no toolchain, say so and review by reading.
3. **Look for findings in this order.** The first two groups are where bugs live.
   - **Correctness and soundness**: `unsafe` without `// SAFETY:`, `transmute` on enums or lifetimes, `unsafe impl Send` or `Sync` to quiet the compiler, a safe function that can cause undefined behavior; panics that input can reach through `unwrap`, `expect`, indexing, a truncating `as` or overflow; unbounded loops, channels, retries or fan-out, and external calls without a timeout; missing assertions on invariants; a hand-written `Ord` beside a derived `PartialEq`, or `Hash` that disagrees with `Eq`; a `MutexGuard` held across `.await` or returned, a user closure called under a lock, a poisoned lock recovered with `into_inner`; a destructor that panics, blocks or fails.
   - **Error handling**: `()`, `String` or `Box<dyn Error>` as a library's error type, an error without `Display` and `Error`, `anyhow` in a public API, `map_err(|_| ...)` or a missing `source()` that loses the cause, a message without the failing path or value, a panic for an expected failure, `catch_unwind` as control flow.
   - **API design**, strict for libraries: `&String`, `&Vec<T>` or `&Box<T>` parameters, a `bool` parameter, ownership taken and then cloned, public fields that should be private, `Rc`, `RefCell` or `Arc` in a signature, leaked third-party types, missing `Debug`, `Display`, `Default` or `FromStr`, `get_` getters, `as_`, `to_` or `into_` that don't match their cost, `Manager`-style names, public enums that need `#[non_exhaustive]`, traits that should be sealed.
   - **Idiom and clarity**: borrow-checker clones, check-then-unwrap, a `match` that a combinator says better or the reverse, string building with `+`, `HashMap` order in output or tests, `#![deny(warnings)]`, `#[allow]` without a reason, glob imports of external crates, names without units, functions over the clippy line limit.
   - **Docs and tests**: public items without docs or with docs that restate the name, missing `# Errors`, `# Panics` or `# Safety`, doc examples with `unwrap()`, logic without tests, tests that restate constants or skip invalid input.
4. **Write the report** in this shape:

   ~~~markdown
   # Rust review: <what was reviewed>

   <What the code does, library or application, the verdict, the most important fix, and whether clippy and tests ran.>

   ## Must fix
   ### 1. <Title> (`src/file.rs:42`)
   **Rule:** <the rule and its source>
   **Problem:** <what is wrong and what it causes>
   **Fix:**
   ```rust
   <the smallest change>
   ```

   ## Should fix
   ## Consider
   ## What's already good
   ~~~

   - **Must fix** is a bug, a soundness hole, a reachable panic, a missing limit, or an API mistake that becomes a breaking change once published. **Should fix** works but has a real cost, such as worse errors, harder testing or a confusing API. **Consider** is naming and polish.
   - Give every finding a `file:line`, or `whole file` when it has no single place.
   - Cite a rule the reader can look up: a row of either skill, an API Guidelines code such as `C-GETTER` or a Microsoft code such as `M-PANIC-ON-BUG` from the digests in the rust-best-practices `references/` folder, an Effective Rust item, or a clippy lint name.
   - Show each fix as the lines that change.
   - Group repeats into one finding that lists the lines.
   - Put a deliberate, documented quirk under Consider with its trade-off.
   - Keep it in proportion: five to ten findings for a short file, with real bugs never buried under nits.
   - "What's already good" names two to four specific things.
5. **Offer the lints.** When `Cargo.toml` has no `[workspace.lints]` or `[lints]` table, end by proposing the lint config row of rust-best-practices, and name two or three findings it would have caught.
