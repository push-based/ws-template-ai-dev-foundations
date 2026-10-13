import { Injectable, signal } from '@angular/core';

const STORAGE_KEY = 'devconf.myScheduleIds';

function loadFromLocalStorage(): Set<string> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const ids = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(ids) ? ids.filter((id) => typeof id === 'string') : []);
  } catch {
    return new Set();
  }
}

@Injectable({ providedIn: 'root' })
export class MyScheduleService {
  private readonly starredIds$$ = signal<Set<string>>(loadFromLocalStorage());
  readonly starredIds = this.starredIds$$.asReadonly();

  isStarred(id: string): boolean {
    return this.starredIds$$().has(id);
  }

  toggle(id: string): void {
    const next = new Set(this.starredIds$$());
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    this.starredIds$$.set(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...next]));
  }
}
