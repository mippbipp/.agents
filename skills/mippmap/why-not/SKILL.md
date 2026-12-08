---
name: why-not
description: "Check whether a tool, API, library or model limit is real, find the layer it lives in, and choose a way through from evidence."
disable-model-invocation: true
---

# Why not

A "can't" is a hypothesis. Before you accept a limit in a tool, API, library or model, find the layer where it lives. Then decide from evidence whether to work within it, go under it, or replace that layer.

Companion to `how` and `why`. `how` tells you what the code does. `why` tells you why it's shaped that way. `why-not` tells you whether the thing it can't do is really out of reach.

Example: "Parakeet has no custom vocabulary" looked final. NVIDIA's phrase-boosting paper and the decoder in transcribe.cpp showed that greedy decoding ends in a plain argmax on the host. Boosting the logits of the user's terms took a few hundred lines and no retraining.

## 1. State the limit

Write one line with the goal, what blocks it, and the source of the claim: the docs, an error message, an agent's assumption, or folklore.

Done when the line is a specific claim someone could check, such as "`parse` rejects input over 64 KB".

## 2. Find where it lives

When one file read settles the claim, read it and go to step 3. Otherwise spawn one subagent per angle in one message, with the `subagent` tool and agent `explore`:

- **Primary sources.** The dependency's source at the version the repository locks, its docs, the spec, papers and release notes.
- **Prior art.** How other projects removed or worked around the limit, and what users ask for in the upstream issues and PRs. Search the upstream tracker per the **checking-repos** skill.
- **Mechanism.** The data path from our call to the line that enforces the limit.

Each prompt is the one-line claim, the repository path, the angle, and this brief:

> Find where this limit is enforced, or show that nothing enforces it. Use primary sources: source code at the locked version, specs, papers and official docs, not write-ups of them. Cite each claim with a `file:line`, a URL with a section, or a command and its output. Report contradictions first. Keep the report under 300 words.

Check each claim the decision depends on against its cited source yourself before you rely on it.

Done when you can cite the `file:line`, spec clause or paper section that enforces the limit, or show that nothing enforces it.

## 3. Find the way through

Ask these questions in order:

1. Does the limit live in the dependency, or only in the wrapper, binding or API we call it through?
2. Is there a lower layer we control, such as a decoder loop, raw buffers, the protocol or a build step, where the goal is easy?
3. Would a small purpose-built implementation beat the general one? Name what ours would do differently and the size of a first version.

Done when you have two or three candidate approaches, and at least one goes under the blocking layer or replaces it.

## 4. Plan the spike

Pick the riskiest assumption behind the best candidate. Plan a short spike that proves or kills it. Write its gate: the test, eval or benchmark whose result decides go or no-go. A gate that is a number follows the **benchmark-checklist** skill.

Done when the plan names the spike, the gate, and the evidence behind the recommendation.

## 5. Hand off

Route the result by where the limit lives:

- **A layer we own.** Redesign that layer per the **principle-redesign-from-first-principles** skill, through the **architect** skill.
- **A layer we don't own, with a way through.** Run the spike as a unit of the **build** skill, with the gate as its done check.
- **A real limit.** Record it as a constraint, citing the line or clause that enforces it. When it shapes a decision that is hard to reverse, record an ADR per the **domain-modeling** skill.

Run the spike yourself when it stays inside the repository. Ask the user first when the way through reaches outside it, such as an upstream PR, a fork of the dependency, or a paid service.

When another skill ran this one, return to that skill's step with the result.

## Reply

The limit as stated, where it really lives with its citation, the candidates, the recommended approach and the evidence for it, the spike and its gate, and the handoff. Mark each claim you couldn't trace to a source as unverified.
