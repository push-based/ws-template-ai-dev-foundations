# AI-Assisted Development Foundations — Workshop practice app (DevConf 22)

**Repository:** [push-based/ws-template-ai-dev-foundations](https://github.com/push-based/ws-template-ai-dev-foundations)

A small but realistic **conference/event manager** used to practice building features with
an AI agent on a real codebase. `main` is the **starting state**: an Angular 22 app that mixes
legacy and modern patterns on purpose, with **no** AI configuration. Over 4 modules you give
the agent its rules, build a feature from a product owner's ticket with and without a plan,
gather the project context and build a skill, and check the agent's work with a verifier
sub-agent and a spec.

Built and verified against **Angular 22.1.1** (zoneless, standalone, Tailwind v4,
Vitest, pnpm, TypeScript 6) in an **Nx 23** workspace.

## Start here

The step-by-step exercises live in a separate repository,
[ws-template-ai-dev-foundations-exercises](https://github.com/push-based/ws-template-ai-dev-foundations-exercises).
Do them in order, starting with 00a Set up your agent. Each exercise starts from the state the previous one left. The exercises cover Claude Code, Codex, Gemini,
GitHub Copilot, and Cursor.

> **AI tooling:** the repo intentionally ships with **no** `AGENTS.md` and no MCP config.
> Exercise 00b writes `AGENTS.md`, and
> exercise 04a connects the Nx MCP server. The only
> shipped agent file is the `context-gatherer` skill in `.agents/skills/`, which exercise 04a
> runs to write the context files.

## Run it

```bash
pnpm install
pnpm start     # http://localhost:4200
pnpm build     # production build (the gate most exercises run)
pnpm test      # unit tests
pnpm check:api # checks public/api/ against the program committee's schedule rules
pnpm nx graph  # project graph in the browser
```

## Workspace layout

The app is one Nx application plus libraries. Each library has a `project.json` file and
an `@devconf/*` import alias in `tsconfig.base.json`.

| Path | Project | Contents |
|---|---|---|
| `apps/devconf/` | `devconf` | App shell: `main.ts`, `app.config.ts`, lazy routes, global styles |
| `libs/core/` | `core` | `models.ts` and the HTTP services (`@devconf/core`) |
| `libs/design-system/` | `design-system` | UI primitives such as `Button` and `Card` (`@devconf/design-system`) |
| `libs/shared/` | `shared` | The custom CVA date-picker (`@devconf/shared`) |
| `libs/features/<name>/` | `feature-<name>` | Lazy-loaded pages: dashboard, sessions, speakers, and submit |

The mock API stays at the repository root in `public/api/`, and the `devconf` build copies
it into the output.

> **pnpm note:** `pnpm-workspace.yaml` pins `nodeLinker: hoisted`. This collapses
> `@angular/core` to a single instance — **Signal Forms require it** (pnpm's default
> isolated layout produces duplicate cores that break `form()`'s signal identity).
> It also approves the native build scripts (esbuild etc.). Keep it.

## Git refs

The repository ships with `main` and 2 catch-up branches, and no tags. The exercises create
these refs on your own branch, so you can compare runs and give the verifier a fixed
starting point:

| Ref | Created in | What it marks |
|---|---|---|
| `schedule-start` (tag) | 02a | The clean tree before the personal schedule; Module 4 reads the schedule's changes from it |
| `no-plan` (branch) | 02b | The run **without a plan**, kept to compare with the plan-first build in 03b |
| `spec-done` (tag) | 07a | The reviewed spec in `specs/`; the verifier checks every change after it |

> **Behind on time?** Switch to a catch-up branch: `m2-schedule` holds the finished personal
> schedule, and `m4-spec` holds Modules 1 to 3, the verifier, and a reviewed spec. The
> branches carry no tags, so set them after you switch. `-f` replaces a tag you already
> created.
>
> ```bash
> git switch m2-schedule
> git tag -f schedule-start HEAD~1
> ```
>
> ```bash
> git switch m4-spec
> git tag -f schedule-start HEAD~5
> git tag -f spec-done
> ```
>
> The catch-up branches hold the Claude Code setup. On Gemini, bring your settings along:
> `git checkout workshop/NAME -- .gemini/settings.json`.

## The app

- `/` — dashboard with links to the other pages
- `/sessions` — filterable list (client-side filtering over the loaded data)
- `/sessions/:id` — detail with a dependent request (session → speaker → related)
- `/speakers` — speaker list
- `/submit` — multi-step talk-submission form with async title-uniqueness validation

The legacy parts are deliberate: RxJS `BehaviorSubject` services, `combineLatest` filters, a
dependent-request waterfall, a multi-step **Reactive Form**, and a custom `ControlValueAccessor`
date-picker sit next to signal-based components. Exercise 04a
asks you which patterns are the standard and which are legacy.

Data is served as static JSON from `public/api/` over real HTTP.
