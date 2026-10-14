# Tasks: Take my schedule with me

Each task touches 1 or 2 files and ends with the command that checks it. Tasks are
ordered so each one's check passes on its own once every earlier task is done. Run
commands from the repository root.

- [ ] 1. **Add `encodeScheduleIds`/`decodeScheduleIds`.**
   Create `libs/core/src/lib/share-link.ts` with `encodeScheduleIds(ids: string[]):
   string` (joins unique, non-empty IDs with a comma) and `decodeScheduleIds(raw: string
   | null): string[]` (splits on comma, trims, drops empty entries; `null` or `''`
   returns `[]`). Create `libs/core/src/lib/share-link.spec.ts` with a round-trip test
   and a `null`/`''` test.
   Covers AC 7 (the encode/decode round trip the share link is built on).
   Check: `pnpm test`

- [ ] 2. **Export the share-link functions.**
   In `libs/core/src/index.ts`, add
   `export { encodeScheduleIds, decodeScheduleIds } from './lib/share-link';`.
   Covers: wiring, makes task 1's functions importable as `@devconf/core`.
   Check: `pnpm build`

- [ ] 3. **Add `toIcsCalendar`.**
   Create `libs/core/src/lib/ics.ts` with `toIcsCalendar(sessions: Session[]): string`,
   building one `VCALENDAR` with one `VEVENT` per session (`UID`, `DTSTAMP`, `DTSTART`,
   `DTEND` in UTC `Z` form derived from `Date.parse(session.startTime)`, `SUMMARY` from
   `title`, `LOCATION` from `room`). Create `libs/core/src/lib/ics.spec.ts` with a
   two-session fixture asserting two `BEGIN:VEVENT` blocks and that a session at
   `2026-09-24T09:00:00+02:00` produces `DTSTART:20260924T070000Z`.
   Covers AC 2, AC 3, AC 4.
   Check: `pnpm test`

- [ ] 4. **Export `toIcsCalendar`.**
   In `libs/core/src/index.ts`, add `export { toIcsCalendar } from './lib/ics';`.
   Covers: wiring, makes task 3's function importable.
   Check: `pnpm build`

- [ ] 5. **Wire up "Add to calendar" on `/my-schedule`.**
   In `libs/features/schedule/src/lib/my-schedule.ts`, import `toIcsCalendar` and add
   `protected onAddToCalendar(): void`, which builds the `.ics` text from
   `this.starred()`, wraps it in a `Blob` of type `text/calendar`, and downloads it as
   `my-schedule.ics` through a temporary `<a>` element. In
   `libs/features/schedule/src/lib/my-schedule.html`, inside `ds-page-header`'s
   projected content, add `@if (starred().length > 0) { <button dsButton (click)="onAddToCalendar()">Add to calendar</button> }`.
   Covers: wiring for AC 1, AC 2, AC 5.
   Check: `pnpm build`

- [ ] 6. **Wire up "Share" on `/my-schedule`.**
   In `libs/features/schedule/src/lib/my-schedule.ts`, import `encodeScheduleIds` and
   add `protected readonly shareMessage = signal('')` and `protected onShare(): void`,
   which builds `${location.origin}/my-schedule/shared?ids=${encodeScheduleIds(...)}`
   from `this.starred()`'s IDs, writes it with `navigator.clipboard.writeText`, and sets
   `shareMessage` to `'Link copied.'`. In `my-schedule.html`, next to the **Add to
   calendar** button, add a **Share** button calling `onShare()`, and
   `@if (shareMessage()) { <p dsAlert tone="success">{{ shareMessage() }}</p> }`.
   Covers: wiring for AC 6, AC 7.
   Check: `pnpm build`

- [ ] 7. **Test the "Add to calendar" and "Share" buttons on `/my-schedule`.**
   Create `libs/features/schedule/src/lib/my-schedule.spec.ts`. Render `MySchedule` with
   a stub `SessionsService` (one session, loaded) and a real `MyScheduleService`. With
   nothing starred, assert neither button is in the DOM. After calling
   `scheduler.toggle(id)` for that session, assert both buttons are in the DOM, and that
   clicking **Share** (with `navigator.clipboard.writeText` stubbed to resolve) makes the
   confirmation message appear.
   Covers AC 1, AC 5, AC 6, AC 7.
   Check: `pnpm test`

- [ ] 8. **Build the `SharedSchedule` component and template.**
   Create `libs/features/schedule/src/lib/shared-schedule.ts`: injects `ActivatedRoute`
   and `SessionsService`, reads the `ids` query parameter through
   `route.queryParamMap`, decodes it with `decodeScheduleIds`, filters the loaded
   sessions down to that ID set and sorts by `startTime`, and computes clashes with
   `findOverlaps`. Calls `sessions.load()` in `ngOnInit`. Create
   `libs/features/schedule/src/lib/shared-schedule.html`, matching `my-schedule.html`'s
   card grid (badges, title link, room/time/duration line, clash warning) with no star
   button, and an empty-state message when nothing matches. Creating the component and
   its template together keeps this task buildable on its own, ahead of being exported
   or routed.
   Covers: wiring for AC 8, AC 9, AC 10, AC 12.
   Check: `pnpm build`

- [ ] 9. **Export `SharedSchedule`.**
   In `libs/features/schedule/src/index.ts`, add
   `export { SharedSchedule } from './lib/shared-schedule';`.
   Covers: wiring, makes task 8's component importable.
   Check: `pnpm build`

- [ ] 10. **Register the shared-schedule route.**
    In `apps/devconf/src/app/app.routes.ts`, add, before the `'**'` catch-all:
    `{ path: 'my-schedule/shared', loadComponent: () =>
    import('@devconf/feature-schedule').then((m) => m.SharedSchedule), title: 'Shared
    schedule' }`.
    Covers: routing for AC 8.
    Check: `pnpm build`

- [ ] 11. **Test the shared page's content and read-only state.**
    Create `libs/features/schedule/src/lib/shared-schedule.spec.ts` with a stub
    `SessionsService` returning two sessions, one of them overlapping in time. Render
    `SharedSchedule` with a route query param of `ids=t1,unknown-id` (where `t1` is one
    of the stubbed sessions) and assert: the session for `t1` renders and `unknown-id` is
    silently omitted; no star button is in the DOM; the clash warning reflects only the
    sessions in this list; and with a query param of `ids=unknown-id` alone, the
    empty-state message renders instead.
    Covers AC 9, AC 10, AC 11, AC 12.
    Check: `pnpm test`
