---
name: ketchup
description: "Catch the user up on what changed since their last message, and lay out every call waiting on them."
disable-model-invocation: true
---

# Ketchup

Catch the user up on what changed since the last message they wrote, and help them understand each change, not only where it stands. Then lay out every call waiting on them, so they can make it from your reply alone. Notifications, background results and subagent reports are not their messages. Assume the user remembers their last message and nothing after it.

## Gather

Keep this turn read-only: change no code, start no app or job, and post nothing. Collect your own work since that message, the subagent and background reports, and messages from anyone else in the chat. Check the current state of each PR, CI run, agent and automation the chat touched. For each PR, list its commits with `git log --oneline $(git merge-base <base> <head>)..<head>` and check that each one belongs to it. A stray commit, such as unreviewed work riding along or a commit the base already shipped, blocks the merge, so make it that PR's action item. Check each number you will show against its source, and say so when you correct one.

Check each PR and branch the chat touched for stale work. It is stale when it merged or closed, or when `git log --oneline <merge-base>..<remote>/<base> -- <its files>`, after a fetch, lists commits on its base that touch its files. For a merged or closed one, the action item is the cleanup in step 5 of the **modernize** skill: the branch, worktrees and processes the work left behind. For an open one, run modernize's steps 1 to 3 without the bug reproduction, and make its pick of MODERNIZE, REWORK or CLOSE the action item. When the user approves, run modernize from step 4 for MODERNIZE, or from step 5 for CLOSE and cleanup.

An action item is a call or step only the user can take: a product choice, an approval, an irreversible action, or access you lack. Include every one still waiting, even one raised before their last message. Work you can still do yourself is not an action item. A step the work doesn't need is not one either, unless it is irreversible and waiting on the user. For each item, collect its link, what it changes for users, the evidence behind your pick, its risk, and your pick. Write "unknown" for a fact the call needs that you don't have.

Done when you know the state of everything the chat touched, whether each PR and branch is stale, and every call waiting on the user.

## Voice

Write the way one person catches up another, out loud. Say what changed for the user, not how you did it: "the tests pass", not "CI is green". Call each PR, branch or agent by a name the user knows, not one you made up. In a repository with a `GLOSSARY.md`, use its terms for the domain. When a `GLOSSARY-MAP.md` exists, it names the glossary for each area.

Keep internal detail out: worker and machine names, branch and ticket codes, commit hashes, model labels, `file:line` paths, symbol names, commands, build numbers and test counts. Include one only when the user needs it to act. Use at most one inline code token per bullet. When a fact needs context to make sense, give the context or leave the fact out.

## Write the reply

1. **Headline.** One bold line that names the main news or what waits on the user, then the window in italics, joined by `·`. When nothing happened and nothing waits, say so in this line and stop.
2. **Pictures.** Embed the screenshots and videos the work produced, then any diagram that explains a change, per Visuals.
3. **What happened.** One bullet per thing the user asked for: what came of it, and whether it is done, still running, failed or unchecked. Write each bullet as a sentence you'd say out loud: "Search was slow from a missing index", not "Search: done". Name each bug found and fixed on the way.
   - Each bullet stays true when read alone. Never mark done what still waits on the user, and leave out what the action items say.
   - When four or more PRs, agents or lanes ran, group them into two or three plain themes with counts, such as "Speed (3)".
   - Collapse what didn't change into one italic line, such as *4 other items unchanged*.
4. **What changed for the user.** At most three short lines on what changes what the user knows or must do, such as a new step before deploying.
5. **Next.** One line naming the work left that you'll do yourself.
6. **What I need from you.** The action items, per the next section.

Keep steps 3 and 4 under 100 words, not counting pictures, and shorter when less happened. Leave out work that changed nothing for the user.

## Action items

End with a `**What I need from you**` section, numbered, with the quickest or most blocking call first. When nothing waits on the user, write "Nothing needed from you right now" in its place.

Each item asks the call the user owns, such as merge, approve or pick, and gives your pick. Your pick includes any step you'd take first, anything that must happen first, and anything that can't be undone. Give the number or link of each PR, issue or agent the call is about. Give each item about 30 words. Never cut items or shrink them to stay short, and never put a count or a link in place of an item. A link can add depth, but the reply alone must be enough to decide.

Fit the item to the call:

- **One item.** The call, your pick, what it changes for users, the evidence behind your pick, and its risk. Give the risk even when it is low: "Low risk: only the colors change."
- **Several items that share one call**, such as a set of PRs to merge. Give the call and your pick once, then one sub-bullet per item, riskiest first: its link and name, what it changes for users, the evidence and its risk. Name an item's pick only where it differs from the call's.
- **A choice between options.** Give every option the work weighed, each with what it gets the user, what it costs, and its current state when it has one. The costs are the risk, so add no separate risk line. When a screenshot shows the options, put each option's gain and cost under its screenshot.

Say what waiting costs only when it is more than a delay, such as a deadline or lost data.

When three or more calls wait, add one line after the list offering `/decisions`, which walks them one per message.

An item about a PR to merge or review adds two lines, outside its 30 words:

- **Size.** The lines added and removed in app code, tests and docs, such as "app +58 -35 · tests +316 -95 · docs +27".
- **Confidence.** High, medium or low, and the one reason that sets it, such as how deep the review went or a check on the running app. "The tests pass" is not a reason.

## Visuals

A visual is a picture: a screenshot, a video, a Mermaid diagram or a chart. Draw one when a picture is easier to grasp than sentences: how a system works, a PR stack or dependency chain with each PR's state, a before and after of a fix, or options side by side. Give a status list and the action items as text. Give each fact once, across the text and the visuals.

- Keep each diagram to six boxes or fewer, with eight words or fewer in each. Label boxes in plain words a person would say, not tags like "Tests: pass".
- Embed screenshots and videos of visible changes inline. When a visible change has none, mark its bullet "No screenshot yet" and say what changed on screen.
- Draw only from facts you have. Never invent a number, and never draw or generate a screen you didn't capture. Link only artifacts that exist.
- A compact table of two or three columns with short cells suits numbers, such as before and after timings. A table is not a visual.

When the full detail runs well past the reply, such as an audit, a breakdown of many PRs, or a PR to review that touches more than one area, keep the reply this short and link one page made with the **show-me** skill. That page is the one file this skill writes. For each PR on it, give a table of the areas it touches, with the files, the lines and what changed in each. Add one Mermaid `flowchart LR` of 12 nodes or fewer: areas as subgraphs, changed files as nodes, and arrows for the call path the change adds or fixes. File names belong on this page, not in the reply.

## Markdown

The user may read the reply on a phone.

- Use bold labels in place of headings, and blank lines in place of `---` rules.
- Use `>` blockquotes only for a verbatim quote from a person.
- Write `PR #123`. A line that starts with `#123` renders as a heading in some clients.
- Put each label and value on its own `- ` bullet. A bare line break renders as a space in some clients.

## Example

````markdown
**Search fix is ready to merge** · *since 9:10*

- Search was slow because a database index was missing. With the index, a typical search takes 0.3 s instead of 4 s on the running app.
- I found and fixed a crash when the search box is empty.
- The export button is still running its tests, with about 10 minutes left.

Next, I'll finish the export button once its tests pass.

**What I need from you**

1. Merge the search fix in PR #412. My pick: merge. I measured the same three searches before and after. Low risk: it only adds one index, and one migration removes it.
   - Size: app +12 -0 · tests +48 -0
   - Confidence: high. I ran the three searches on the running app before and after the index.
````
