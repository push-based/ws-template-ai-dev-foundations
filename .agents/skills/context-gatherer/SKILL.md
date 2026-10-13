---
name: context-gatherer
description: >-
  Reads a codebase, asks the person which patterns are the standard and which are legacy, then writes the root AGENTS.md, docs/architecture.md, and a nested AGENTS.md wherever an area's standards differ from the rest, and ends with up to 3 skill candidates. Use when someone asks to gather project context, set up or fill AGENTS.md, write down the project's conventions, or run the context-gatherer. NOT for changing or modernizing source code, and NOT for answering a one-off question about the code.
---

# Context gatherer

**Intent:** An agent that starts a session knows nothing about which patterns this project wants. The person does. This skill turns the person's answers into context that every later session reads.
**Required outcome:** The root `AGENTS.md` and `docs/architecture.md` exist, and each area whose standards differ from the rest has its own `AGENTS.md`, which the root file points to. Every rule traces to the code and to an answer the person gave. Every line that was in the root `AGENTS.md` before the run is still there, no source file changed, and the run ends with up to 3 skill candidates.

## Constraints and known traps

- **Write only context files.** The root `AGENTS.md`, `docs/architecture.md`, and the nested `AGENTS.md` files you decide on. Source code and configuration stay as they are. Legacy code stays legacy: describe it, don't fix it.
- **Put each rule where it applies.** A rule for the whole codebase goes into the root `AGENTS.md`. A rule that holds only in one area, or that differs there from the rest, goes into an `AGENTS.md` in that area's folder. You decide which areas need one from the code and the answers.
- **Add to an existing file, never overwrite it.** Keep every line that is already in the root `AGENTS.md` word for word and add below. Those lines come from an earlier module.
- **Ask before you write.** Each rule you write rests on something you saw in the code and on an answer you got. Ask one question per message and wait for the answer before you send the next. Keep the interview to 10 questions, so the person can answer them all in about 10 minutes.
- **Known trap — filling a gap yourself:** a pattern appears, the answers don't settle it, and a rule from general best practice comes to mind. It looks right because it's widely true. Ask the question instead. If the person has no answer, leave the rule out and name it in the summary.
- **Known trap — a rule inferred from consistent code:** every file in an area does the same thing, so you write "always do it" or "don't do anything else". It looks right because the code agrees with itself. Describe what the code does today, and write an instruction only for what the person said in an answer. A convention you noticed but didn't ask about belongs in the "Not decided" list.
- **Known trap — a nested file for every folder:** the project list shows a project in every folder, so you write a nested file for each. It looks thorough, because every area gets covered. Each file is one more thing an agent reads and a person keeps current. Write a nested file only where the area's rules differ from the root's, and leave an area with no rules of its own to the root.
- **Known trap — sending every question at once:** a list of 10 questions looks efficient, because the person answers in one reply. The person skims, skips some, and answers the rest briefly. Send one question, wait, then send the next.
- **Known trap — a code comment standing in for the answer:** a file says "legacy", or names the exercise that replaces it. That's evidence to quote in your question, not the person's answer. Ask anyway.
- **Known trap — a workspace tool that hides its tools:** the Nx MCP server exposes only its docs tool unless it runs with `--no-minimal`. If no tool that lists projects and their dependencies is available, tell the person and read the project configuration instead. Use the project-list tool (`nx_workspace`) for the project graph. The per-project details tool failed in this workspace in October 2026, so don't depend on it.

## Steps

1. **Check what exists.** Read the root `AGENTS.md` if there is one and note its lines. Read the package manifest for the commands.
2. **Get the projects.** If the Nx MCP server is connected, call its project-list tool: it returns each project with its dependencies. Otherwise use the fallback from the traps.
3. **Read the code by concern, not by path.** From the project list, find where each concern lives: data and state services, forms, the design system and shared UI, routing and app setup. Read enough of each to see its patterns. List each pattern you found with one file as evidence. Write nothing yet.
4. **Ask.** Ask only about a pattern that has a legacy marker or more than one variant in the code. Skip a pattern that is used one way everywhere. Merge related patterns into one question. Reactive state stores, such as services that hold a subject, are the main case: ask about them even if a comment already calls them legacy. Plan at most 10 questions, ordered in 4 groups: services, forms, design system, everything else (change detection, DI style, selectors, styling). For each question ask: standard or legacy, and what should new code do? Add one last question about the product rules an agent must know, such as where data is stored or what is hidden from users. Send the questions one at a time: each message holds exactly one question, numbered like "Question 3 of 10", and you wait for the answer before you send the next. Never batch questions into one message. If an answer is missing or unclear, ask the follow-up before you move on.
5. **Write the files.** Keep each file short. Put an instruction ("use", "don't", "always") only where an answer says so. Describe everything else as fact: what the code does, the commands, the project graph. End the root file with a "Not decided" list of the patterns the answers left open.
   - **Root `AGENTS.md`:** what the project is, the commands, the standard patterns and the legacy ones that hold everywhere (with what new code does for each), and the product rules from the answers. For each nested file, add one line with its path and when to read it, such as "Before you change a file in `libs/design-system/`, read `libs/design-system/AGENTS.md`."
   - **A nested `AGENTS.md`:** only the rules for its area, and no copy of the root's rules.
   - **`docs/architecture.md`:** the projects, what each is for, and which project depends on which.
6. **List the rules.** Print every rule you wrote next to the answer it came from. Mark any rule that has no answer, then remove it from the file.
7. **Suggest skills.** List up to 3 skills the person could build next, each with a one-line reason. One of them is likely migrating one subject-based service to signals.

## Verification

| Claim | Proved by | Limits |
| --- | --- | --- |
| The files exist | List the root `AGENTS.md`, `docs/architecture.md`, and each nested `AGENTS.md` the run wrote | Shows presence, not quality |
| The root points to each nested file | Search the root `AGENTS.md` for each nested file's path | Doesn't show that a tool follows the pointer |
| The earlier rules survived | Search the root file for each line it had before the run | Only for lines that existed before the run |
| Every rule was asked about | The rule-to-answer list from step 6 | Self-reported by the agent: the person reads it |
| No source file changed | `git status --short` lists only `AGENTS.md` files and `docs/architecture.md` | Doesn't cover files git ignores |
| The project list is current | `docs/architecture.md` matches the project-list tool's output | With the fallback, it's only as good as the files read |

## Completion

- [ ] The files exist and the earlier lines in the root `AGENTS.md` are unchanged
- [ ] The root `AGENTS.md` points to each nested `AGENTS.md` and says when to read it
- [ ] The step 6 list shows an answer behind every rule
- [ ] `git status --short` shows no changed source file
- [ ] Up to 3 skill candidates were listed, each with a reason
