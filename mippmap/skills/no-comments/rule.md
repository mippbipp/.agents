# Comment rule

Find every comment and suppression in the scope, delete each one that is not a keep, and report every decision. Delete comments and nothing else. The caller fixes the code and runs fixers, formatters and tests. When the brief says report only, delete nothing.

## Keeps

1. A license or legal header.
2. A doc comment that defines the contract of an exported API.
3. Behavior forced by a dependency, platform, vendor or protocol we can't change, including a lint rule that misfires on a library's pattern. Check the claim against what the repo runs: the dependency's source or docs at its locked version, the platform's docs or the protocol's spec, or a run. To test a disabled lint rule, turn it back on in a scratch copy of the config and run the linter with that copy.
4. A link to an open issue or RFC that explains a constraint the code can't express.
5. A formatter ignore, or a suppression of a style-only or pedantic rule.

No proof, no keep.

## Kinds

Give every deletion one kind:

- **noise**: narration, banners, commented-out code.
- **stale**: false today. Say what is true.
- **dead config**: a disabled lint rule that no longer fires.
- **MUST KILL**: an excuse in our own code, such as a workaround, a swallowed error, a cast, a surprise, or a suppression of a rule that catches bugs. Name the exact symbol inside the scope and the reshape that removes the need for the comment.
- **decision**: the reason for a choice in our own code. Quote the reason.
- **constraint**: "do not remove", "run X after Y". Check the claim first, and use the **why** skill when it needs the history. If it is false, the kind is stale. If a dependency forces it, it is keep 3. Otherwise name the check that already enforces it, or the cheapest one that would: an assertion, a type, a test, a lint rule, a CI job, a commit hook or an agent policy.
- **tool-read**: a comment a tool parses, such as a sort-rule partition. Name the tool.
- **test intent**: belongs in a test name or assertion message. Name the test.

## Report

A table with file and line, the comment's first words, keep or kind, and the proof or note. Then each edited file with its deletion count. Then your doubts.
