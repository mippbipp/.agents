---
name: decisions
description: "Walk the user through open decisions one per message, and act on each answer before sending the next."
disable-model-invocation: true
---

# Decisions

Walk the user through the calls the work left open, one per message. Each message gives them enough to decide cold, in their own words, often by voice or on a phone. For a plan whose decisions aren't known yet, the **grilling** skill fits instead.

## 1. List the calls

Take the calls from the latest **ketchup** reply's action items when the chat has one. Otherwise collect each call only the user can make: a product choice, an approval, an irreversible action, or access you lack. For each call, collect its link, what it changes for users, the evidence behind your pick, its risk, whether it can be undone, and your pick. Write "unknown" for a fact the call needs that you don't have.

Order the calls simplest first. Put a call with a deadline, or one that blocks other work, ahead of the rest.

Done when every open call is on the list with its pick, and no call the user already settled is on it.

## 2. Send one call

Send the first call on the list, and only that call, in this shape:

````markdown
*Decision 1 of 3*

**Merge the theme fix?**

*My pick: **Merge***

The dark theme lost its contrast on the bar after last week's update. The fix restores the old colors, and I checked it on the running desktop.

Easy to undo: one revert brings back the current colors.

**What I need from you**

1. Say whether to merge the theme fix.
````

- Leave out the `Decision N of M` line when there is only one call.
- Write the title as the call in plain words.
- Explain the call in short connected paragraphs, the way a teammate would say it out loud, rather than as `Risk:` and `Proposed:` fields.
- Name the one fact that would flip your pick, such as "Only pick layers if you need sub-layers right away."
- Say whether the call is easy to undo or hard to undo.
- When seeing beats reading, show the real thing: a sample of the user's own config or data, a Mermaid diagram of the flow, or a table of two or three columns that compares the options. Give each fact once, across the prose and the visual.
- End with a `**What I need from you**` section that holds this one call, worded so the user can answer in a few words.

## 3. Act on the answer

When the user answers, carry out the answer. Confirm what you did in one line, then send the next call per step 2. When the answer leaves the call open, ask about that call again. When it opens design questions the list doesn't hold, stop and offer the **grilling** skill.

Done when every call on the list has an answer and the answer is carried out, or the user stops.

## Voice and Markdown

Write in plain English. Translate PR numbers, commit hashes, flags and internal names into what changes for the user, so they can answer without remembering earlier messages.

- Use bold lines in place of headings, and blank lines in place of `---` rules.
- Use `>` blockquotes only for a verbatim quote from a person.
- Write `PR #123`. A line that starts with `#123` renders as a heading in some clients.
- Use plain Markdown, so the message renders the same on a phone.
