# Comment rule

Find every comment and suppression in the scope, skipping generated and vendored files. Delete each one that is not a keep, and report the outcome for each one. Delete comments and nothing else. The caller fixes the code and runs fixers, formatters and tests. When the brief says report only, delete nothing.

## Keeps

1. A license or legal header.
2. A doc comment on an exported API that states its contract beyond the signature: what callers may pass, or what it returns or fails with. An exported API is what a package's entry point exports, or what another package imports. Test helpers are not one.
3. Behavior forced by a dependency, platform, vendor or protocol we can't change. Check the claim against what the repo runs: the dependency's source or docs at its locked version, the platform's docs or the protocol's spec, or a run.
4. A link to an open issue or RFC that explains a constraint the code can't express.
5. A formatter ignore, or a suppression of a style-only or pedantic rule.
6. A comment a tool reads, when deleting it changes what the tool does and no fixer restores it, such as the `# v4` tag Renovate reads after a pinned action SHA. Name the tool and what it reads.
7. In a repository the user doesn't own, a comment that follows a convention its existing code uses, such as a section header its sibling files share. Name a file that shows the convention.

No proof, no keep.

## Lint suppressions

When the repository has a lint config, it decides which lint rules run. A reason for a rule the config turns off is a decision, even when the rule misfires.

An inline suppression keeps under keep 3 or keep 5 with its reason on the same line, after `--`. For keep 3, the reason names the dependency and the pattern the rule misfires on, and the proof is a lint run on a scratch copy of the file without the suppression that shows the rule fire on that pattern. When the reason is our own design instead, keep 3 fails and the suppression is MUST KILL. Report a suppression that passes a keep but has no reason as **reason missing**, and leave it in place. A rule that only prefers a library's API over a built-in that behaves the same, such as a rule from the `@effect/tsgo` effect-native preset, is pedantic.

## Kinds

Every comment that is not a keep is deleted, whatever its kind. Give every deletion one kind:

- **noise**: narration, banners, commented-out code.
- **stale**: false today. Say what is true.
- **dead config**: a lint rule the config turns off that reports nothing when turned back on in a scratch copy of the config.
- **MUST KILL**: an excuse in our own code, such as a workaround, a swallowed error, a cast, a note that the code does something unexpected, or a suppression of a rule that catches bugs. Name the exact symbol inside the scope and the reshape that removes the need for the comment.
- **decision**: the reason for a choice in our own code. Quote the reason.
- **constraint**: "do not remove", "run X after Y". Check the claim first, and use the **why** skill when it needs the history. If it is false, the kind is stale. If a dependency forces it, it is keep 3. Otherwise name the check that already enforces it, or the cheapest one that would: an assertion, a type, a test, a lint rule, a CI job, a commit hook or an agent policy.
- **tool-read**: a comment a tool parses and its fixer can rewrite, such as a sort-rule partition. Name the tool and its fixer.
- **test intent**: belongs in a test name or assertion message. Name the test.

## Report

A table with file and line, the comment's first words, the outcome (a keep, a kind or **reason missing**), and the proof or note. Then each edited file with its deletion count. Then your doubts.
