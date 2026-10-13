import { beforeEach, describe, expect, it } from 'vitest';
import { MyScheduleService } from './my-schedule.service';

const STORAGE_KEY = 'devconf.myScheduleIds';

describe('MyScheduleService', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('has nothing starred when localStorage is empty', () => {
    const service = new MyScheduleService();

    expect(service.isStarred('t1')).toBe(false);
  });

  it('toggle stars a session and persists the id to localStorage', () => {
    const service = new MyScheduleService();

    service.toggle('t1');

    expect(service.isStarred('t1')).toBe(true);
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')).toEqual(['t1']);
  });

  it('toggle unstars an already-starred session and updates localStorage', () => {
    const service = new MyScheduleService();
    service.toggle('t1');

    service.toggle('t1');

    expect(service.isStarred('t1')).toBe(false);
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')).toEqual([]);
  });

  it('restores starred ids from localStorage on construction', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(['t1', 't2']));

    const service = new MyScheduleService();

    expect(service.isStarred('t1')).toBe(true);
    expect(service.isStarred('t2')).toBe(true);
    expect(service.isStarred('t3')).toBe(false);
  });
});
