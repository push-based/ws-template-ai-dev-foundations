# Spec: Take my schedule with me

Paths opened while researching this spec: `AGENTS.md`, `libs/core/AGENTS.md`,
`libs/design-system/AGENTS.md`, `docs/architecture.md`,
`libs/core/src/lib/my-schedule.service.ts`, `libs/core/src/lib/models.ts`,
`libs/core/src/lib/schedule-conflicts.ts`, `libs/core/src/lib/api/sessions.service.ts`,
`libs/core/src/index.ts`, `libs/features/schedule/src/lib/my-schedule.ts`,
`libs/features/schedule/src/lib/my-schedule.html`, `libs/features/schedule/src/index.ts`,
`libs/features/schedule/project.json`, `libs/design-system/src/lib/page-header.ts`,
`apps/devconf/src/app/app.routes.ts`, `apps/devconf/project.json`, `public/api/sessions.json`,
`package.json`, `nx.json`.

## What this increment does

On `/my-schedule`, an attendee with at least one starred session can download a calendar
file for every session they've starred, and can copy a link that shows those same
sessions to a colleague who doesn't have an account.

## Acceptance criteria

1. On `/my-schedule`, when the attendee has starred at least one session, an **Add to
   calendar** button is visible in the page header.
2. Clicking **Add to calendar** downloads one `.ics` file that contains one event per
   starred session, titled `my-schedule.ics`.
3. Each event in the downloaded file carries the session's title as its summary and the
   session's room as its location.
4. Each event's start and end time, read back from the file, resolve to the same instant
   as the session's `startTime` plus its `durationMin`, regardless of the time zone of
   the calendar application that opens the file. This is the condition a test checks by
   parsing the file's `DTSTART`/`DTEND` values and comparing them to the session data,
   not by trusting a displayed local time.
5. When no session is starred, neither **Add to calendar** nor **Share** is shown.
6. When the attendee has at least one starred session, a **Share** button is visible next
   to **Add to calendar**.
7. Clicking **Share** copies a URL to the clipboard and shows a confirmation message next
   to the button.
8. Opening the copied URL, with no picks of its own and no account, shows a read-only page
   that lists the same sessions, in the same time order, with the same visual style as
   `/my-schedule` (track and level badges, room, time, duration, clash warning).
9. The read-only page has no star control and doesn't write to the viewer's
   `devconf.myScheduleIds` local storage.
10. Opening the shared URL with a session ID that no longer exists in `public/api/` skips
    that ID silently; the rest of the shared sessions still render, and no error appears.
11. Opening the shared URL with no recognized session IDs at all shows an empty-state
    message, the same way `/my-schedule` does when nothing is starred.
12. The shared page's clash warning is computed only across the sessions in that shared
    link, the same way `/my-schedule`'s clash warning is computed only across the
    attendee's own starred sessions.

## Out of scope

- Provider-specific "Add to Google Calendar" or "Add to Outlook" buttons. One `.ics`
  download covers both, plus every other calendar application.
- Any account, login, or server-side storage of a share link. The link encodes the
  session IDs itself; nothing is saved on a server.
- Letting the colleague star sessions from the shared page into their own schedule, or
  any other merge between the two people's picks.
- Expiring, revoking, editing, or regenerating a previously shared link. A share link
  never expires, and the recipient always sees the current session data, not a snapshot
  of what the attendee saw at share time.
- Adding a time zone label to the times shown on screen anywhere in the app. The
  calendar file is what fixes the arrival-time problem; the on-screen display is
  unchanged.
- Multi-day schedules and day headings, consistent with the existing `/my-schedule`
  product rule.
- A new design-system toast or modal component. The existing `dsAlert` covers the
  confirmation message.
- Single-session "Add to calendar" buttons on the sessions list or detail pages. Only
  the one combined download on `/my-schedule` is in scope.
- Any limit on how many sessions a shared link or an `.ics` file can carry.
