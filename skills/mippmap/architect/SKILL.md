---
name: architect
description: "Sketch types, signatures, and module structure before code, then stay in the loop while implementation fills in. Use for /architect, 'architect this', 'design this', or non-trivial work where jumping to code would lock in the wrong shape."
disable-model-invocation: true
---

# Architect

Produce a design before writing code. Judge every shape with the **codebase-design** skill: its vocabulary, its principles, and the dependency categories in its `DEEPENING.md`.

1. **Trace.** Read every system the change touches, `GLOSSARY.md`, and the ADRs in the area. Run the **how** skill on a subsystem you don't already know. An ADR is a constraint, not a candidate to undo.
2. **Frame.**
   - List the real use cases, including the failure and timeout cases. Split each one into what (the pure rule), who (the product or role), when and where (timing, concurrency and storage), and how (the mechanism). The seams belong where these parts separate.
   - Write the constraints any shape must meet, and classify each dependency by `DEEPENING.md`'s categories. Name the source of each constraint that comes from outside our code. When the source is an assumption, folklore or an agent's claim, check it with the **why-not** skill before it enters the framing.
   - Per the **code-best-practices** skill, add the limits the shape must hold, each dependency's fault model, and a cost sketch on network, storage, memory and compute at the expected sizes.

   A rough code sketch can ground the constraints. It is not a proposal.
3. **Sketch.** Draw at least two structurally different shapes. For each, write the call sites for the step 2 use cases with real data first, then the types, signatures and module boundaries behind them. Pick the one that is deepest by codebase-design's principles. When workarounds repeat, redesign instead of patching, per the **principle-redesign-from-first-principles** skill.
4. **Arena it** when the design is large, contested, or about a module's interface. Run the **arena** skill with the `architect runners` line, the framing from step 2 as shared grounding, and codebase-design's principles as the rubric. Give each runner one of these constraints, so the candidates differ in shape, not just in model:
   - Minimize the interface: one to three entry points, the most leverage per entry point.
   - Maximize flexibility: many use cases and extension.
   - Make the most common caller's case trivial.
   - Put a port and adapters at each seam a dependency crosses.

   Each candidate returns its interface (types, invariants, ordering, error modes), a usage example, what hides behind the seam, its dependency strategy, and where its leverage is high or thin.
5. **Present.** In an interactive session, show the user the framing while the runners work, then each candidate, a comparison by depth, locality and seam placement, and your recommendation. Propose a hybrid when parts combine well. In an unattended run, take the recommendation and say why.

Then implement against the chosen shape.
