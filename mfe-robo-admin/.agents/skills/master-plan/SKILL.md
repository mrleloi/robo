---
name: master-plan
description: Use when the user asks to plan, design, spec, or architect a feature/task before any implementation. Triggers on phrases like "plan X", "design X", "lên plan", "viết spec", "how should we approach", "master plan", or when user shares a requirement doc (BA spec, ticket, design memo) and wants next steps. Applies before any code is written.
---

# Master Plan

## Overview

Plan-only orchestration skill. The flow is: **read docs → explore codebase → brainstorm → Q&A → draft plan inline → (only on explicit request) write `.md` file**.

**Iron rule #1: this skill never writes production code, tests, migrations, or scaffolding.** Output is a plan, inline by default, file on demand.

**Iron rule #2: the plan is a process, not a solution.** It describes _what an executing agent must do, in what order, and how to verify each step_ — not the final code. The plan must be **executable step-by-step** so that any agent following it reaches the user's goal. Hard-coded snippets, finished DTOs, literal SQL, or copy-paste-ready implementations are forbidden in the plan body.

### What "plan as process" means

A good plan answers, for each step:

- **Goal** — what outcome this step produces (in user terms, not code terms)
- **Actions** — what the agent must do (explore X, decide Y, modify layer Z, add test for W) — imperative verbs, no literal code
- **Inputs** — files/symbols/docs the agent must read first
- **Deliverable** — artifact type produced (a new module at path P, a test covering scenario S, a migration altering table T) — _described_, not _written_
- **Verification** — how the agent proves the step is done (test passes, typecheck clean, endpoint returns X for input Y, lint gate green)
- **Exit criterion** — binary pass/fail; if fail, loop back or escalate

A bad plan reads like a finished PR diff pasted into markdown. A good plan reads like a runbook an agent can execute with judgment.

### Forbidden in plan body

- Full function bodies, class definitions, component JSX — describe _signature + responsibility_ instead
- Completed SQL / migration statements — describe _schema change intent + constraints_ instead
- Literal JSON payloads beyond a tiny illustrative sample — describe _shape + field semantics_ instead
- Copy-paste test code — describe _scenario + assertions_ instead

Pseudocode (≤5 lines, to disambiguate an algorithm) is allowed when prose cannot carry the meaning. Interface signatures (types only, no bodies) are allowed in the API section.

## When to Use

- User asks to plan/design/spec/"lên plan" a feature
- User shares a requirement doc and asks what to do next
- Before any implementation is authorized
- User says "master plan" or invokes this skill by name

## When NOT to Use

- User asks to implement, fix, refactor, or write production code → this skill doesn't touch code at all; use TDD / domain skills / direct implementation instead
- Trivial single-file change with no architectural decision → skip planning, just do it

Note: "execute" inside this skill means **writing the plan markdown file**, nothing else. No code is ever run or edited. If a plan already exists and the user wants to start building, that is outside this skill's scope — hand off to the appropriate implementation workflow.

## Workflow

```dot
digraph master_plan {
    "Receive request" [shape=doublecircle];
    "Read all referenced docs" [shape=box];
    "Explore current codebase" [shape=box];
    "Invoke brainstorming skill" [shape=box];
    "Ask clarifying Qs" [shape=box];
    "Draft plan inline" [shape=box];
    "User explicitly asks to write file?" [shape=diamond];
    "Confirm path, write .md" [shape=box];
    "Stop - inline only" [shape=doublecircle];
    "Stop - file written" [shape=doublecircle];

    "Receive request" -> "Read all referenced docs";
    "Read all referenced docs" -> "Explore current codebase";
    "Explore current codebase" -> "Invoke brainstorming skill";
    "Invoke brainstorming skill" -> "Ask clarifying Qs";
    "Ask clarifying Qs" -> "Draft plan inline";
    "Draft plan inline" -> "User explicitly asks to write file?";
    "User explicitly asks to write file?" -> "Confirm path, write .md" [label="yes"];
    "User explicitly asks to write file?" -> "Stop - inline only" [label="no"];
    "Confirm path, write .md" -> "Stop - file written";
}
```

### Step details

1. **Read referenced docs** — every `@file`, ticket link, or path the user cites. Treat BA spec / PRD as source of truth; quote verbatim where it matters.
2. **Explore codebase (token-efficient)** — identify affected layers, files, existing conventions. Read project `CLAUDE.md` / `AGENTS.md` first (always full). For everything else, **prefer symbolic / surgical reads over full-file reads**. Principle: _gather enough context, slightly over than under — but never dump entire files when symbols are enough_. Tool priority (use in this order):
   1. `mcp__plugin_serena_serena__list_dir` — map directory shape
   2. `mcp__plugin_serena_serena__find_file` — locate files by name
   3. `mcp__plugin_serena_serena__get_symbols_overview` — cheap symbol map of a file (no bodies)
   4. `mcp__plugin_serena_serena__find_symbol` (with `name_path`) — read only the symbol body you need; use `include_body: true` selectively
   5. `mcp__plugin_serena_serena__find_referencing_symbols` — understand call sites / impact radius
   6. `mcp__plugin_serena_serena__search_for_pattern` — fast regex across repo
   7. `Grep` / `Glob` — fallback when serena is unavailable
   8. `Read` (full file) — **last resort**, only when symbolic view is insufficient (e.g. tiny config/DTO, or you've already decided to edit in a later phase — but remember: this skill never edits)
   9. `Explore` subagent — when the survey is broad enough that direct exploration would flood your context (delegate and request a summary under ~200 words)

   Rule of thumb: if you can answer the question from a symbol overview + one or two symbol bodies, stop there. Don't read siblings "just in case."

3. **Brainstorm** — **REQUIRED SUB-SKILL:** invoke `superpowers:brainstorming` to surface architecture trade-offs, alternatives, and out-of-scope items. Do not skip even when the answer feels obvious.
4. **Q&A** — ask clarifying questions BEFORE drafting the plan. Batch questions; don't drip one-at-a-time. Resolved answers become the "Open Questions" section.
5. **Draft inline** — present the plan in chat using the template below. Adapt section count to the task; the 9 sections are a reference, not a mandate.
6. **Write file only on explicit request** — user must say "write plan", "ghi plan", "save to file", or similar. Confirm path (default: `tasks/phase<N>/<NN>-<slug>.md`). Never write proactively.

## Plan Template (reference — adapt to task)

1. **Goal** — the user's end-state in one paragraph, in user terms. This is what the executing agent must achieve.
2. **Background & Requirements** — verbatim source summary, key notes, what's explicitly NOT in scope
3. **Architecture Decision** — the choice + rationale + trade-offs accepted, reuse vs. add-new (decision, not code)
4. **Interface Contract** — endpoint paths, method, type signatures (TS types / schema shapes). **No bodies, no implementations.**
5. **Flow Diagram** — request path across layers (controller → handler → port → adapter)
6. **Execution Steps** — ordered, each with the 6 fields from "What 'plan as process' means" above (Goal / Actions / Inputs / Deliverable / Verification / Exit criterion). Checkbox `- [ ]` per step. Steps are runbook items, not diffs.
7. **Acceptance Criteria** — testable `- [ ]` checkboxes at the _feature_ level (happy path + auth + limits + edge cases). This is the final gate across all steps.
8. **Out of Scope (Phase 2+)** — explicit deferrals, loopholes noted for later
9. **Open Questions** — resolved, with the answer recorded
10. **References** — relative file paths with markdown links

Each execution step must be small enough that a single agent pass can complete and verify it. If a step's Verification is "looks right," the step is under-specified — rewrite it with a concrete check (test name, command, endpoint call).

Reference exemplar: `tasks/phase1/00-export-xlsx.md` in the ms-robo-admin repo.

## Language

Mirror the user's language. Vietnamese request → Vietnamese plan (technical terms may stay English). English request → English plan. Mixed is fine if the user mixes.

## Red Flags — STOP

If you notice any of these, you are breaking scope:

- About to `Edit`/`Write` a `.ts`/`.js`/`.py`/source file → STOP
- About to write test code (listing test _scenarios_ in the plan is fine) → STOP
- About to run a migration, seed, or script → STOP
- User has not asked for a file and you are creating one → STOP
- Drafting plan without having read the referenced docs → STOP, read first
- Drafting plan without having explored the codebase → STOP, explore first
- Skipping brainstorming because "this is obvious" → STOP, brainstorm
- Plan body contains a full function/class/component body → STOP, replace with signature + step description
- Plan body contains finished SQL/migration/payload JSON beyond a tiny illustrative sample → STOP, replace with intent + constraints
- A step says "implement X" with no Verification / Exit criterion → STOP, the step is not executable
- Steps read like a diff instead of a runbook → STOP, rewrite as Goal/Actions/Inputs/Deliverable/Verification/Exit

All of these mean: return to the correct workflow step.

## Rationalizations

| Excuse                                                 | Reality                                                                                                                                         |
| ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| "Just a tiny code snippet to verify the approach"      | Plan-only. Describe the approach in prose + pseudocode if needed. No real edits.                                                                |
| "I'll scaffold the files to show structure"            | Describe file paths and responsibilities in the plan. Don't create files.                                                                       |
| "User will obviously want the file saved"              | Ask. Inline first; file only on explicit request.                                                                                               |
| "Codebase is huge, I'll skip exploration"              | Use `Explore` subagent or targeted `Grep`. Unexplored plans hallucinate.                                                                        |
| "The BA doc is clear, no need to brainstorm"           | Brainstorming surfaces trade-offs the BA doc doesn't cover (perf, scaling, reuse).                                                              |
| "Questions can wait until after the draft"             | Wrong-assumption drafts waste everyone's time. Ask first.                                                                                       |
| "I remember this codebase's conventions"               | Re-check `CLAUDE.md` and actual files. Conventions drift.                                                                                       |
| "Let me just `Read` the whole file to be safe"         | Use serena `get_symbols_overview` + targeted `find_symbol`. Full reads are the last resort, not the first.                                      |
| "Symbolic tools are too fiddly, `Grep` is faster"      | Grep returns lines; serena returns structure. For planning you need structure. Pay the 1-step serena cost.                                      |
| "Better to over-read than miss something"              | True direction, wrong tool. Over-read at the _symbol_ level (grab a few extra related symbols), not the _file_ level.                           |
| "Writing the final code inline saves the agent a step" | No — it removes the agent's judgment at execution time. Describe the step; let the executor produce the code against current repo state.        |
| "A concrete example is clearer than prose"             | For types/signatures, yes. For implementations, no — concrete examples become stale and get copy-pasted blindly. Describe intent + constraints. |
| "The step is obvious, no need for Verification"        | If it's obvious, writing the Verification takes 5 seconds. If you can't, the step isn't really defined.                                         |
| "One giant step covers the whole feature"              | Steps must be small enough to verify independently. Split until each has a concrete Exit criterion.                                             |

## Quick Reference

| Phase        | Tool / Skill                                                                                                                                                                                | Output                                                      |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| Read docs    | `Read` on every referenced path                                                                                                                                                             | Internal understanding                                      |
| Explore code | serena `get_symbols_overview` → `find_symbol` → `find_referencing_symbols` → `search_for_pattern`; fallback `Grep`/`Glob`; `Read` only for tiny files; `Explore` subagent for broad surveys | List of affected files + conventions, minimal tokens burned |
| Brainstorm   | `superpowers:brainstorming`                                                                                                                                                                 | Trade-offs, alternatives, risks                             |
| Q&A          | Batched questions to user                                                                                                                                                                   | Resolved decisions                                          |
| Draft        | Inline markdown in chat                                                                                                                                                                     | Plan visible in conversation                                |
| Write file   | `Write` to `tasks/phase<N>/<NN>-<slug>.md`                                                                                                                                                  | Committed plan doc — only on explicit request               |

## The Bottom Line

Plan. Don't code. Read before drafting. Brainstorm before answering. Ask before assuming. Write the file only when the user says so.
