<!-- docs/architecture.md -->

# Architecture

`devconf` is an Nx workspace with one application and eight libraries. Each project has a
`project.json` file and an `@devconf/*` import alias in `tsconfig.base.json`, except the
app itself, which isn't imported by anything.

## Projects

| Project | Path | Tag | Contents |
|---|---|---|---|
| `devconf` | `apps/devconf/` | `type:app` | App shell: `main.ts`, `app.config.ts`, lazy routes, global styles. |
| `core` | `libs/core/` | `type:data-access` | `models.ts` and the HTTP services, exposed as `@devconf/core`. |
| `design-system` | `libs/design-system/` | `type:ui` | UI primitives such as `Button` and `Card`, exposed as `@devconf/design-system`. |
| `shared` | `libs/shared/` | `type:ui` | The custom `ControlValueAccessor` date-picker, exposed as `@devconf/shared`. |
| `feature-dashboard` | `libs/features/dashboard/` | `type:feature` | The `/` dashboard page. |
| `feature-sessions` | `libs/features/sessions/` | `type:feature` | The `/sessions` list and `/sessions/:id` detail pages. |
| `feature-speakers` | `libs/features/speakers/` | `type:feature` | The `/speakers` list page. |
| `feature-schedule` | `libs/features/schedule/` | `type:feature` | The `/my-schedule` personal schedule page. |
| `feature-submit` | `libs/features/submit/` | `type:feature` | The `/submit` multi-step talk-submission form. |

The mock API stays at the repository root in `public/api/`. The `devconf` build copies it
into the output, and the app fetches it over real HTTP.

## Dependencies

- `devconf` depends on all five `feature-*` libraries, plus `@angular/router` and
  `@angular/common`.
- `feature-dashboard` depends on `design-system`.
- `feature-sessions`, `feature-speakers`, and `feature-schedule` each depend on `core` and
  `design-system`.
- `feature-submit` depends on `core`, `shared`, and `design-system`.
- `design-system` and `shared` depend on no other workspace project.
- `core` depends on no other workspace project.

So the dependency order is: `core` and `design-system` (and `shared`, for `feature-submit`)
sit at the bottom, each `feature-*` library sits above them, and `devconf` sits on top,
lazy-loading every feature through `loadComponent()` in
`apps/devconf/src/app/app.routes.ts`.

## App shell

`apps/devconf/src/main.ts` calls `bootstrapApplication(App, appConfig)`; there's no
`NgModule` anywhere in the app. `apps/devconf/src/app/app.config.ts` provides
`provideBrowserGlobalErrorListeners()`, `provideHttpClient()`, and `provideRouter(routes)`.
