---
name: rust-best-practices
description: Rust best practices. Use when reading or editing any .rs file or Cargo.toml.
paths: ["**/*.rs", "**/Cargo.toml"]
disable-model-invocation: true
---

# Rust best practices

Apply the **code-best-practices** skill first. This file gives its Rust forms and the rules only Rust has. Library code, meaning anything with users outside its crate, follows the API rows strictly. Application code favors concrete types, `anyhow` errors and no speculative generality.

## Tools

| Rule | Summary |
|------|---------|
| Lint config | Configure lints once in `[workspace.lints]`: `clippy::pedantic` at warn, `unsafe_op_in_unsafe_fn`, `missing_debug_implementations`, `clippy::undocumented_unsafe_blocks` and `clippy::allow_attributes_without_reason`. The function length limit is `too-many-lines-threshold` in `clippy.toml`. |
| Warnings fail in CI | Run `cargo clippy --all-targets --all-features -- -D warnings` in CI. Keep `#![deny(warnings)]` out of source, because a new toolchain's warnings would break the build. |
| Narrow suppressions | Fix the lint. When it is wrong for one item, put `#[expect(clippy::name, reason = "...")]` on that item. `expect` warns once the lint stops firing. `#[allow]` is for generated code. |
| Before handing back | `cargo fmt`, the clippy command above, `cargo test`, and `cargo doc --no-deps` for a library, all clean. |

## Safety

| Rule | Summary |
|------|---------|
| Sized integers | `u32` or `u64` for counts, ids, sizes and anything stored or sent. `usize` only for indexes and lengths of in-memory collections, converted with `try_from` where it meets a sized value. This settles the API Guidelines' `usize` against TigerStyle's sized types. |
| Checked arithmetic | `checked_*` or `saturating_*` wherever input reaches the value. `From` and `TryFrom` in place of an `as` that can truncate or wrap. Show the rounding you mean with `div_ceil`, `div_euclid` or `checked_div`. |
| Errors by contract | `Option` for normal absence, `Result` for operating errors, and `assert!`, `expect("why")` or `panic!` for programmer errors. Input never causes a panic. |
| Assertions stay on | `assert!`, with `debug_assert!` only where a benchmark shows the cost on a hot path. One condition per assertion, with the values in its message. Assert relationships between constants with `const _: () = assert!(...)`. |
| No check-then-unwrap | `if let` or `let ... else`. `expect("reason")` in place of `unwrap()` outside tests. |
| Bounded concurrency | `tokio::sync::mpsc::channel(n)`, never `unbounded_channel`. A `Semaphore` caps fan-out, `tokio::time::timeout` wraps every external call, and every retry loop has a maximum. |
| Preallocate | `Vec::with_capacity` and `HashMap::with_capacity` sized from the limit. Hot APIs reuse a caller's buffer: `fn read_into(&mut self, buf: &mut Vec<u8>)`. |
| Locks | Data with linked invariants sits under one lock. Keep the scope to a few lines, with no user closure and no `.await` while it is held, and never return a `MutexGuard`. A poisoned lock is fatal: `.lock().expect("lock poisoned")`. |
| Destructors | `Drop` never fails, panics or blocks. Offer `close(self) -> Result<()>` for teardown that can fail. |
| Unsafe | Only for an abstraction safe code can't express, a benchmarked need, or FFI. A `// SAFETY:` comment on each block, a `# Safety` section on each `unsafe fn`, the smallest module that can uphold the invariant, and a safe wrapper. A safe function that can cause undefined behavior is unsound and never ships. No `transmute` for enums or lifetimes, and no `unsafe impl Send` to silence the compiler. Run Miri over it. |
| FFI | `#[repr(C)]` and sized integers on shared structs, `CString` and `CStr` for strings, allocation and free on the same side, an RAII wrapper around each foreign pointer, null checks that return `Result`, and `catch_unwind` at the boundary. Bindings go in a `foo-sys` crate. |

## Types and ownership

| Rule | Summary |
|------|---------|
| Newtypes | One per meaning (`Miles`, `AccountId`), with `#[repr(transparent)]` when layout matters. A newtype that carries an invariant has a validating constructor (`TryFrom`, `FromStr` or `try_new`) and no infallible `From` from the raw type. |
| Enums over flags | Data-carrying enums in place of "field X matters only when Y is set". A two-variant enum or two methods in place of a `bool` parameter in a shared signature. `Option` in place of sentinels like `-1`. `bitflags` for independent flags. |
| Strongest std type | `PathBuf` and `&Path` for paths, `Duration` for spans, and `NonZeroU32` inside the crate. |
| Borrow the general type | `&str`, `&[T]`, `&T` and `Option<&T>` in parameters. `impl AsRef<Path>` on parameters, never on fields. |
| Own what you store | Take `T` when the function stores or consumes it, `&T` when it reads. Return a tuple or struct, not out-parameters, except to reuse a buffer. |
| No borrow-checker clones | Before cloning to end a borrow, try a named `let`, a block, `mem::take`, `mem::replace` or `Option::take`, then splitting the struct. Clone small immutable data on purpose. Indices into an owning `Vec` are the last resort. |
| Owned struct fields | Prefer `String` and `Vec<u8>` over borrowed fields. A lifetime on a type gets a descriptive name, like `'src`. |
| Freeze after setup | Build with `let mut`, then rebind with `let data = data;`. |
| Private smart pointers | No `Rc`, `Arc`, `Box` or `RefCell` in public signatures. A shared service wraps its state in `Arc<Inner>` behind a cheap `Clone`. |

## API design

| Rule | Summary |
|------|---------|
| Naming | `UpperCamelCase` types and variants (`Uuid`, `HttpClient`), `snake_case` functions and modules, and `SCREAMING_SNAKE_CASE` constants. No `get_` prefix. `as_` is free, `to_` is expensive, and `into_` consumes. Constructors are `new`, `with_*`, `try_new` and `from_*`. Errors read verb-object-error (`ParseBoolError`). No `Manager`, `Service`, `Factory` or `Util`, and no module stutter (`foo::Id`, not `foo::FooId`). `is_empty` comes with `len`. |
| Std traits, derived eagerly | `Debug` on every public type, hand-written to redact secrets. `Clone`, `PartialEq`, `Eq`, `PartialOrd`, `Ord`, `Hash` and `Default` when every field supports them, and `Copy` only on small types. `Display` on anything meant to be read. `#[must_use]` on pure functions and on values whose discard is a bug. A hand-written `Ord` needs hand-written `PartialEq`, `PartialOrd` and `Hash` that agree with it. Bounds go on `impl` blocks, not struct definitions. |
| Conversions | Implement `From` and `TryFrom`, never `Into` directly. Implement `FromStr`, `FromIterator`, `Extend`, and `IntoIterator` for owned and borrowed forms. `Deref` is for smart pointers only. Operators only for their mathematical meaning. |
| Constructors and builders | `new()` agrees with `Default`. Up to two optional parameters get inherent constructors. Beyond that, a builder whose `build()` returns `Result` and does every check. Group four or more loose arguments into types. |
| Visibility | Private by default, and `pub(crate)` before `pub`. `#[non_exhaustive]` on public enums and structs that cross crates. Seal traits that downstream code shouldn't implement. Return `impl Iterator`. One path per public item, no foreign re-exports, and `serde` behind a `serde` feature. |
| Traits and generics | A trait for generic code or as an extension trait, never only to organize code. Concrete types, then generics, then `dyn Trait`. Decide object safety early. Keep required methods minimal, with defaults for the rest. A function with a receiver is a method. A closure parameter goes last, one per function. Reach for a macro last, and for `macro_rules!` before a proc macro. |
| Library errors | Implement `std::error::Error`, be `Send + Sync + 'static`, and implement `source()`. `Display` is lowercase with no trailing punctuation. `From<Upstream>` so `?` converts. One enum per cause or a struct with a private kind, never one crate-wide enum, and no `anyhow` in a public API. Return a consumed argument inside the error. |
| Application errors | `anyhow` or `eyre`, with `.context(...)` naming the path or value that failed. One error type for the app. |
| Async | Public types and their futures are `Send`, pinned with a compile-time check. `async fn` over `fn -> impl Future`. CPU-bound work yields or moves to `spawn_blocking`. A library takes an executor instead of assuming a runtime. |

## Idioms

| Rule | Summary |
|------|---------|
| Iterators | A short pipeline reads top-down: `filter`, `map`, `collect` into `Result<Vec<_>, E>`. A long or multi-job body is a `for` loop, written `for x in it` rather than `.for_each`. |
| Combinators or match | Whichever reads more clearly. |
| Formatting | `format!("{name}: {count}")`, and `write!` into an existing buffer on hot paths. |
| Explicit types | Annotate `.into()`, `.parse()` and `.collect()` results with `let x: T`. |
| Drop guards | Bind them with `let _guard`, because `let _` drops at once. |
| Imports | One `use` per module path. Types unqualified, and free functions qualified by module (`mem::take`). No globs except `use super::*` in tests and `use Enum::*` inside a function that matches on it. |
| Constants | A named `const` with its unit last, and a doc comment on where the value comes from. |
| Logging | `tracing` events with fields, not `println!` or `dbg!`, except a CLI's own output. |

## Crates and docs

| Rule | Summary |
|------|---------|
| Workspace | Small single-purpose crates in a flat `crates/`, sharing `[workspace.dependencies]` and `[workspace.lints]`. |
| Modules | A leaf module is named after its main item. A non-leaf module holds only `mod` lines and re-exports. Group by use case, not by kind. No prelude, and re-exports one by one. |
| Dependencies | Ranges like `"1.4"`, never `"*"`. Commit `Cargo.lock` for binaries. Audit with `cargo deny`, `cargo audit` and `cargo tree --duplicates`. |
| Features and semver | Features are additive and bare-named (`std`, `serde`). Never gate fields or trait methods. Deprecate in a minor release before removing in a major one. New crates use the latest edition and a deliberate MSRV. No code before `main`. |
| Docs | `///` on every public item, with a one-line summary of about fifteen words, then `# Examples`, `# Errors`, `# Panics` and `# Safety` as they apply. Examples use `?`. Document what the signature can't say. Link with ``[`Type`]``. |

## Tests

| Rule | Summary |
|------|---------|
| Placement | Unit tests in `#[cfg(test)] mod tests` for internals, and integration tests in `tests/` for the public API. Doc examples are tests. |
| Deterministic IO | Time, randomness, IO and network sit behind traits, with fakes behind a `test-util` feature. |
| Fuzz and Miri | `cargo fuzz` on parsers of untrusted input, Miri over `unsafe`, and `criterion` or `divan` with `black_box` for benchmarks. |
| Assertion context | `assert_eq!(got, want, "input {input:?}")`. |

## Someone else's code

Fix every smell the request is about. Keep public behavior identical unless changing it is the point, and show a changed signature before and after. Flag a quirk you don't understand instead of fixing it. Pin untested behavior with tests before you touch it.

Examples: `references/patterns.md`. The reasoning behind a row is in the source digests in `references/`: `rust-api-guidelines.md`, `effective-rust.md`, `rust-design-patterns.md`, `microsoft-rust-guidelines.md` and `google-rust-style-guide.md`.
