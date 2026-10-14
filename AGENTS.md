<!-- AGENTS.md -->

# Workshop rules

- Don't change `pnpm-workspace.yaml`.
- Don't switch, create, or merge git branches unless asked.

# Project

`devconf` is an Nx 23 / Angular 22 (zoneless, standalone) conference app, built with
Tailwind v4, tested with Vitest, and managed with pnpm. For the project graph and what each
project is for, see [`docs/architecture.md`](docs/architecture.md).

## Commands

- `pnpm start` — serve `devconf` at `http://localhost:4200`.
- `pnpm build` — production build. This is the gate most exercises run.
- `pnpm test` — unit tests (Vitest).
- `pnpm check:api` — checks `public/api/` against the program committee's schedule rules.
- `pnpm api:week` — expands `public/api/` into a multi-day "DevConf Week" dataset.
- `pnpm nx graph` — view the project graph in the browser.

## Standard and legacy patterns

This codebase mixes legacy and modern Angular patterns on purpose, so new code must follow
the standard column, not whatever a neighboring file does.

| Area | Legacy (existing code, don't migrate unprompted) | Standard (for new or extended code) |
|---|---|---|
| Service state | RxJS `BehaviorSubject`-based stores, for example `SessionsService` in `libs/core/src/lib/api/sessions.service.ts` | Angular signals, for example `MyScheduleService` in `libs/core/src/lib/my-schedule.service.ts` |
| Forms | Reactive Forms (`FormBuilder`, `FormGroup`, `FormArray`), for example the submission form in `libs/features/submit/src/lib/submit-form.ts` | Signal Forms |

A service that already uses `BehaviorSubject` or a form that already uses Reactive Forms
stays as it is until someone chooses to migrate it. A new service holds its state in
signals. A new form uses Signal Forms. The `DatePicker` in `libs/shared/` (a
`ControlValueAccessor`) stays as it is too, and a new Signal Form binds it directly.

Before you add or change a UI component, read
[`libs/design-system/AGENTS.md`](libs/design-system/AGENTS.md).

## Product rules: the personal schedule

- Picks are stored only in the browser's `localStorage`, under the key
  `devconf.myScheduleIds`, as a JSON array of session IDs. There is no server-side
  persistence.
- A clash is a strict time-range overlap between two picked sessions. Back-to-back
  sessions are not a clash. Room, speaker, and travel time play no part in the check.
  The 15-minute room-changeover rule doesn't apply to the personal schedule.
- The clash warning shows at pick time next to the star on the sessions list and detail
  pages, and on `/my-schedule`.
- An unknown or removed session ID is skipped silently; it doesn't raise an error.
- Multi-day schedules are out of scope, so `/my-schedule` has no day headings.
- All session and speaker data is static JSON in `public/api/`, served over real HTTP.

## Not decided

The following patterns exist in the code with more than one variant, but the team hasn't
settled which is standard.

- Whether a dependent-request waterfall (chaining HTTP calls by hand, as the session
  detail page does to load a session's speaker) is legacy, or still fine for new code that
  needs sequential or dependent data.
- Whether a new custom form control should use the `ControlValueAccessor` pattern like the
  existing `DatePicker`, or bind directly as a signal instead.
- Whether `libs/shared/` components should take the `ds-` selector prefix used by
  `libs/design-system/`, or a different prefix of their own.
