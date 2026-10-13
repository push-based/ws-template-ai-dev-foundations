---
name: migrate-subject-to-signal
description: >-
  Migrates one method of one BehaviorSubject-backed field in a libs/core/src/lib/api/
  service to an Angular signal, while every existing consumer of its observable keeps
  working. Use when asked to migrate, move or convert a BehaviorSubject (for example the
  loading flag in SessionsService) to a signal, or to modernize one piece of legacy RxJS
  state in libs/core without touching the rest of its service. NOT for writing a new service, NOT for component or
  form state, and NOT for migrating a whole service or more than one subject in one run.
---

# Migrate one subject to a signal

**Intent:** The root `AGENTS.md` marks `SessionsService` (`libs/core/src/lib/api/sessions.service.ts`) as legacy RxJS `BehaviorSubject` state that "stays as it is until someone chooses to migrate it." This skill is that choice, made one subject and one method at a time, so a migration never turns into an unplanned rewrite of the whole service or a breaking change for the components and templates that still read its observable.
**Required outcome:** The chosen subject's read method returns a value backed by a signal, not a `BehaviorSubject`. Every file that read its observable (directly or through `| async`) still compiles and renders the same result. No other subject in the service changed. `pnpm build` and `pnpm test` both exit 0.

## Constraints and known traps
- **One subject, one service, one run.** Touch exactly the subject the person named, in the one service file it lives in. Leave every other subject in that file, and every other service, exactly as it was.
- **Ask which subject before reading further.** `sessions.service.ts` holds six candidates (`sessions$$`, `loading$$`, `error$$`, `search$$`, `track$$`, `level$$`). `search$$`, `track$$`, and `level$$` feed `combineLatest` in `filters$`, so one of them can't move alone. Don't infer the target from context; wait for the person's answer.
- **A subject feeding `combineLatest` needs a decision, not a default.** If the chosen subject is read inside a `combineLatest([...])` (as `filters$` and `filteredSessions$` do in `sessions.service.ts`), stop and ask the person whether to migrate the whole `combineLatest` chain in the same run or pick a different, unentangled subject instead. `combineLatest` cannot mix a signal and a `BehaviorSubject` as inputs without a `toObservable()` bridge.
- **Match the house signal pattern.** `libs/core/src/lib/my-schedule.service.ts` is the standard to copy: a private signal named `<field>$$`, exposed publicly through `.asReadonly()` with no `$` suffix on the public name. Don't invent a different naming or exposure pattern.
- **Known trap — changing the service but not its readers:** swapping `loading$$` for a signal in `sessions.service.ts` only. It looks done, because the service file has no errors. Two templates still read `sessions.loading$ | async`, `session-list.html` and `my-schedule.html`, so the build fails there. Find every reader with the step 3 grep, and change them all in the same run.
- **Known trap — a plain field instead of a signal:** keeping the loaded value in a normal property such as `loading = false`. It looks simpler, and the value is right when you log it. The app runs without zone.js, so a template updates only when a signal it reads changes, and the page keeps the old value. Hold every value a template reads in a signal.

## Steps
1. **Ask which subject**, if it isn't already named. List the candidates you find with `grep -n "BehaviorSubject" libs/core/src/lib/api/*.service.ts` and wait for the person's answer before reading further.
2. **Check whether anything reads the subject itself** (`this.X$$` inside `combineLatest`, `switchMap` and so on) rather than the public observable. If it feeds a `combineLatest`, apply the constraint above before continuing.
3. **Find every consumer** with `grep -rn "\.X\$" libs apps` (replace `X` with the subject's base name, for example `loading`) across both `.ts` files (`.subscribe(...)`, direct property reads) and `.html` templates (`<service>.X$ | async`).
4. **Edit the service file:**
   - Replace `private readonly X$$ = new BehaviorSubject<T>(initial)` with `private readonly X$$ = signal<T>(initial)`.
   - Replace the public `readonly X$ = this.X$$.asObservable()` with `readonly X = this.X$$.asReadonly()`.
   - Replace every `this.X$$.next(value)` with `this.X$$.set(value)`.
   - Add `signal` to the `@angular/core` import. Remove `BehaviorSubject` from the RxJS import only if no other subject in the file still uses it; leave every other field untouched.
5. **Update every consumer found in step 3:**
   - In a template, replace `<service>.X$ | async` with `<service>.X()`, and drop an `; as` alias if the surrounding `@if`/`@else if` structure no longer needs it.
   - In a TypeScript file, replace a `.subscribe(...)` on the observable with a direct signal read, or a `computed()`/`effect()` if the surrounding code derives from it.
6. **Run the gate:** `pnpm build` then `pnpm test`. Fix any type or template error these surface before moving on.
7. **Confirm scope** with `git diff --stat`: only the service file and the step-3 consumer files should appear, and a `git diff` of the service file should show only the one subject's lines changed.

## Verification
| Claim | Proved by | Limits |
| --- | --- | --- |
| The method reads from a signal | The service file shows `X$$ = signal<T>(...)` and a public `readonly X = this.X$$.asReadonly()` | Confirms shape, not runtime behavior |
| Every consumer still works | `pnpm build` exits 0 | Compiles and type-checks templates; doesn't exercise them at runtime |
| Nothing else regressed | `pnpm test` exits 0 | Only as strong as the existing suite; it may not cover this subject at all |
| The change stayed scoped to one subject | `git diff --stat` lists only the service file and the step-3 consumer files, and the service file's diff touches only the chosen subject's lines | Doesn't catch a consumer file missed by the step-3 grep |

## Completion
- [ ] The chosen subject's private field is a `signal`, not a `BehaviorSubject`, and its public accessor is `.asReadonly()`
- [ ] Every file the step-3 grep found reads the new accessor and no longer references the old observable
- [ ] `pnpm build` exits 0
- [ ] `pnpm test` exits 0
- [ ] `git diff --stat` shows only the service file and the step-3 consumer files, with no other subject in the service touched
