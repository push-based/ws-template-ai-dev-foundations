import { describe, expect, it } from 'vitest';
import { Session } from './models';
import { findOverlaps } from './schedule-conflicts';

const session = (overrides: Partial<Session> = {}): Session => ({
  id: 't1',
  title: 'Session',
  abstract: '',
  track: 'core',
  room: 'Chopin Hall',
  startTime: '2026-09-24T09:00:00+02:00',
  durationMin: 30,
  level: 'beginner',
  speakerId: 's1',
  tags: [],
  status: 'confirmed',
  ...overrides,
});

describe('findOverlaps', () => {
  it('flags two sessions whose time ranges overlap', () => {
    const a = session({ id: 't1', title: 'A', startTime: '2026-09-24T09:00:00+02:00', durationMin: 30 });
    const b = session({ id: 't2', title: 'B', startTime: '2026-09-24T09:15:00+02:00', durationMin: 30 });

    const result = findOverlaps([a, b]);

    expect(result.get('t1')).toEqual([b]);
    expect(result.get('t2')).toEqual([a]);
  });

  it('does not flag two back-to-back sessions where one starts exactly when the other ends', () => {
    const a = session({ id: 't1', startTime: '2026-09-24T09:00:00+02:00', durationMin: 30 });
    const b = session({ id: 't2', startTime: '2026-09-24T09:30:00+02:00', durationMin: 30 });

    const result = findOverlaps([a, b]);

    expect(result.size).toBe(0);
  });

  it('does not flag two sessions on different days even at the same clock time', () => {
    const a = session({ id: 't1', startTime: '2026-09-24T09:00:00+02:00', durationMin: 60 });
    const b = session({ id: 't2', startTime: '2026-09-25T09:00:00+02:00', durationMin: 60 });

    const result = findOverlaps([a, b]);

    expect(result.size).toBe(0);
  });

  it('returns no conflicts for a single session', () => {
    const a = session({ id: 't1' });

    const result = findOverlaps([a]);

    expect(result.size).toBe(0);
  });
});
