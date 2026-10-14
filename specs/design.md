# Design: Take my schedule with me

## Files to add or change

### `libs/core/src/lib/share-link.ts` (new)

Pure functions, no suffix, per the naming rule in `libs/core/AGENTS.md`.

```ts
export function encodeScheduleIds(ids: string[]): string; // 'ids=t1,t5,t9'-style value, not yet URL-escaped
export function decodeScheduleIds(raw: string | null): string[]; // '' or null -> []
```

- Reads: nothing. Writes: nothing.
- `encodeScheduleIds` joins the unique, non-empty IDs with a comma.
- `decodeScheduleIds` splits on comma, trims, and drops empty entries. It does not check
  the IDs against any session list; the caller filters unknown IDs out when it renders.

### `libs/core/src/lib/share-link.spec.ts` (new)

Round-trip test (`decodeScheduleIds(encodeScheduleIds(ids))` returns the original IDs),
plus `decodeScheduleIds(null)` and `decodeScheduleIds('')` both return `[]`.

### `libs/core/src/lib/ics.ts` (new)

```ts
export function toIcsCalendar(sessions: Session[]): string;
```

- Reads: `Session.id`, `title`, `room`, `startTime`, `durationMin`.
- Writes: nothing; returns the file's text content. The caller in `my-schedule.ts` owns
  the `Blob` and the download.
- Builds one `VCALENDAR` with one `VEVENT` per session. `DTSTART`/`DTEND` are written in
  UTC (`...Z` form), computed as `new Date(Date.parse(s.startTime)).toISOString()`
  reformatted to the basic `YYYYMMDDTHHMMSSZ` form, then trimmed of the `-`/`:`/`.sssZ`
  parts. `SUMMARY` and `LOCATION` get the minimal RFC 5545 TEXT escaping (`\`, `,`, `;`,
  newline). `UID` is `${session.id}@devconf`. `DTSTAMP` is the current time.
- Line folding at 75 octets (RFC 5545 §3.1) is not implemented; session titles in
  `public/api/` are short enough that this doesn't produce a line over that length today.

### `libs/core/src/lib/ics.spec.ts` (new)

One test builds a calendar from a two-session fixture and checks: the file contains two
`BEGIN:VEVENT` blocks, and a session with `startTime: '2026-09-24T09:00:00+02:00'`
produces `DTSTART:20260924T070000Z` (09:00 at `+02:00` is 07:00 UTC) — proving the offset
conversion, not just string pass-through.

### `libs/core/src/index.ts` (change)

Add two export lines for `encodeScheduleIds`/`decodeScheduleIds` and one for
`toIcsCalendar`, next to the existing `findOverlaps` export.

### `libs/features/schedule/src/lib/my-schedule.ts` (change)

- Add `protected onAddToCalendar(): void`: calls `toIcsCalendar(this.starred())`, wraps it
  in a `Blob` (`type: 'text/calendar'`), and triggers a download named `my-schedule.ics`
  through a temporary `<a>` element, then revokes the object URL.
- Add `protected readonly shareMessage = signal('')` and
  `protected onShare(): void`: builds
  `${location.origin}/my-schedule/shared?ids=${encodeScheduleIds(this.starred().map((s) => s.id))}`,
  writes it with `navigator.clipboard.writeText(...)`, and sets `shareMessage` to `'Link
  copied.'` on success.
- Reads: `this.starred()` (already computed). Writes: triggers a browser download and a
  clipboard write; no local storage or HTTP write.

### `libs/features/schedule/src/lib/my-schedule.html` (change)

Inside `ds-page-header`'s projected content, add, only `@if (starred().length > 0)`:
a `dsButton` labeled **Add to calendar** calling `onAddToCalendar()`, a `dsButton`
labeled **Share** calling `onShare()`, and, `@if (shareMessage())`, a `dsAlert
tone="success"` showing it.

### `libs/features/schedule/src/lib/shared-schedule.ts` (new)

```ts
@Component({
  selector: 'app-shared-schedule',
  imports: [AsyncPipe, RouterLink, Alert, Badge, Card, PageHeader],
  templateUrl: './shared-schedule.html',
})
export class SharedSchedule implements OnInit {
  private readonly route = inject(ActivatedRoute);
  protected readonly sessions = inject(SessionsService);
  private readonly allSessions = toSignal(this.sessions.sessions$, { initialValue: [] as Session[] });
  private readonly ids = toSignal(
    this.route.queryParamMap.pipe(map((params) => decodeScheduleIds(params.get('ids')))),
    { initialValue: [] as string[] },
  );
  protected readonly shared = computed(() => {
    const idSet = new Set(this.ids());
    return [...this.allSessions()]
      .filter((s) => idSet.has(s.id))
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  });
  protected readonly conflicts = computed(() => findOverlaps(this.shared()));
  ngOnInit(): void {
    this.sessions.load();
  }
}
```

- Reads: the `ids` query parameter, and `/api/sessions.json` through the existing
  `SessionsService` (no new HTTP endpoint; no `getByIds` added, because the mock API has
  no batch endpoint and the full list is already fetched elsewhere at this size).
- Writes: nothing. No star control, so it never touches `devconf.myScheduleIds`.
- An ID in the query parameter with no matching session is dropped by the `idSet.has(s.id)`
  filter; this is the same "skip silently" behavior the root `AGENTS.md` already
  specifies for `/my-schedule`, reused rather than reimplemented.

### `libs/features/schedule/src/lib/shared-schedule.html` (new)

Same structure as `my-schedule.html`'s card grid (badges, title link, room/time/duration
line, clash warning), minus the star button and minus the "browse sessions" empty-state
link (replaced with a plain "This link has no sessions to show." message, since there's
nothing for an account-less viewer to browse into).

### `libs/features/schedule/src/index.ts` (change)

Add `export { SharedSchedule } from './lib/shared-schedule';`.

### `apps/devconf/src/app/app.routes.ts` (change)

Add, before the `'**'` catch-all:

```ts
{ path: 'my-schedule/shared', loadComponent: () => import('@devconf/feature-schedule').then((m) => m.SharedSchedule), title: 'Shared schedule' },
```

## Decisions

- **Share mechanism: encode session IDs in the URL's query string, not a server-minted
  short link.** Rejected a server-generated share ID, because the app has no write
  endpoint anywhere (`submission.service.ts`'s `POST` is faked client-side) and the
  product rules already commit `/my-schedule` to local-storage-only persistence; a share
  link needs to carry its own state.
- **IDs go in the link as a plain comma-separated list, not base64 or JSON.** Rejected
  encoding, because the IDs (`t1`, `t5`, …) are already public and fetchable without
  authentication; a plain list keeps the link shorter and debuggable, with no benefit
  lost by skipping encoding.
- **One `.ics` file, not per-provider deep links.** Rejected building a "Add to Google
  Calendar" URL (Google's web template adds one event per link) and an Outlook
  equivalent, because the attendee's request is for every picked talk, not one at a time,
  and two provider-specific buttons would still miss Apple Calendar and desktop Outlook.
  A single `.ics` file opens in all of them.
- **Hand-rolled `.ics` text, no new dependency.** Rejected adding an `ics` or
  `ical-generator` package, because the file this feature needs is a handful of `VEVENT`
  blocks with no recurrence, attendees, or timezone database lookups, which a small pure
  function covers; the codebase has no date or calendar library today.
- **`DTSTART`/`DTEND` written in UTC (`Z` form), not a `VTIMEZONE` block.** Rejected
  embedding the conference's offset as a named timezone, because `Session.startTime`
  already carries an explicit UTC offset that `Date.parse` resolves correctly; emitting
  the resulting UTC instant lets every calendar client convert it to the viewer's own
  local time, which is what actually prevents the "showed up an hour late" problem across
  time zones.
- **The shared page re-fetches `/api/sessions.json` through the existing
  `SessionsService` and filters client-side**, instead of adding a `getByIds()` method.
  Rejected the new method, because there's no batch endpoint in `public/api/` to back it,
  and the full list is small enough that `/sessions` and `/my-schedule` already fetch it
  whole.
- **The share confirmation message has no auto-hide timer.** It stays until the attendee
  shares again or leaves the page. Rejected a `setTimeout`-based auto-hide, because it
  adds timer-related test flakiness for a cosmetic difference.
- **The shared page has no star control and can't pull sessions into the viewer's own
  schedule.** Rejected adding one, because "decide together who goes to what" doesn't
  specify what a merge should do when both people have already starred different, maybe
  overlapping, sessions, and the colleague doesn't need an account to view the schedule
  either way.
- **A shared link never expires and always reflects current session data.** Rejected
  snapshotting the sessions at share time, because that would mean storing a copy of the
  shared data somewhere (the app has no server to store it on), and a live link that
  stays correct if a room or time changes is simpler to reason about than a stale one.
- **No single-session "Add to calendar" button on the sessions list or detail pages.**
  Rejected adding one there too, because the attendee's request is for the schedule they
  built on `/my-schedule`, and one combined download already covers every picked
  session.
- **No limit on how many sessions a shared link or an `.ics` file can carry.** Rejected
  adding a cap, because nothing about today's conference size makes an unbounded query
  string or file a real problem.
