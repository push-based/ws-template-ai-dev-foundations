import { Session } from './models';

const day = (s: Session) => s.startTime.slice(0, 10);
const startMs = (s: Session) => Date.parse(s.startTime);
const endMs = (s: Session) => startMs(s) + s.durationMin * 60_000;

const overlaps = (a: Session, b: Session) =>
  day(a) === day(b) && startMs(a) < endMs(b) && startMs(b) < endMs(a);

/**
 * Maps each session in `sessions` to the other sessions in the same list whose time
 * range genuinely overlaps it (strict overlap — back-to-back is not a clash). Only
 * sessions with at least one clash appear as keys.
 */
export function findOverlaps(sessions: Session[]): Map<string, Session[]> {
  const result = new Map<string, Session[]>();
  for (let i = 0; i < sessions.length; i++) {
    for (let j = i + 1; j < sessions.length; j++) {
      const [a, b] = [sessions[i], sessions[j]];
      if (!overlaps(a, b)) continue;
      result.set(a.id, [...(result.get(a.id) ?? []), b]);
      result.set(b.id, [...(result.get(b.id) ?? []), a]);
    }
  }
  return result;
}
