import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, combineLatest, of } from 'rxjs';
import {
  catchError,
  delay,
  map,
  retry,
  shareReplay,
  tap,
} from 'rxjs/operators';
import { Session, SessionFilters, Level } from '../models';

@Injectable({ providedIn: 'root' })
export class SessionsService {
  private readonly http = inject(HttpClient);

  // --- server state, cached in a subject ---
  private readonly sessions$$ = new BehaviorSubject<Session[]>([]);
  private readonly loading$$ = new BehaviorSubject<boolean>(false);
  private readonly error$$ = new BehaviorSubject<string | null>(null);

  readonly sessions$ = this.sessions$$.asObservable();
  readonly loading$ = this.loading$$.asObservable();
  readonly error$ = this.error$$.asObservable();

  // --- filter state ---
  private readonly search$$ = new BehaviorSubject<string>('');
  private readonly track$$ = new BehaviorSubject<string>('');
  private readonly level$$ = new BehaviorSubject<Level | ''>('');

  readonly search$ = this.search$$.asObservable();
  readonly track$ = this.track$$.asObservable();
  readonly level$ = this.level$$.asObservable();

  readonly filters$: Observable<SessionFilters> = combineLatest([
    this.search$$,
    this.track$$,
    this.level$$,
  ]).pipe(map(([search, track, level]) => ({ search, track, level })));

  /** The filtered list the list component actually renders. */
  readonly filteredSessions$: Observable<Session[]> = combineLatest([
    this.sessions$$,
    this.filters$,
  ]).pipe(
    map(([sessions, filters]) => this.applyFilters(sessions, filters)),
    shareReplay({ bufferSize: 1, refCount: true }),
  );

  load(): void {
    this.loading$$.next(true);
    this.error$$.next(null);
    this.http
      .get<Session[]>('/api/sessions.json')
      .pipe(
        delay(500), // simulate network latency
        retry(1),
        tap({
          next: (sessions) => {
            this.sessions$$.next(sessions);
            this.loading$$.next(false);
          },
          error: () => {
            this.error$$.next('Failed to load sessions. Please retry.');
            this.loading$$.next(false);
          },
        }),
        catchError(() => of([] as Session[])),
      )
      .subscribe();
  }

  getById(id: string): Observable<Session> {
    return this.http.get<Session>(`/api/sessions/${id}.json`).pipe(delay(400), retry(1));
  }

  getBySpeaker(speakerId: string): Observable<Session[]> {
    // Re-fetches the whole list to find a speaker's other sessions.
    return this.http
      .get<Session[]>('/api/sessions.json')
      .pipe(
        delay(400),
        map((all) => all.filter((s) => s.speakerId === speakerId)),
      );
  }

  setSearch(value: string): void {
    this.search$$.next(value);
  }
  setTrack(value: string): void {
    this.track$$.next(value);
  }
  setLevel(value: Level | ''): void {
    this.level$$.next(value);
  }

  private applyFilters(sessions: Session[], f: SessionFilters): Session[] {
    const term = f.search.trim().toLowerCase();
    return sessions.filter((s) => {
      const matchesTerm =
        !term ||
        s.title.toLowerCase().includes(term) ||
        s.tags.some((t) => t.toLowerCase().includes(term));
      const matchesTrack = !f.track || s.track === f.track;
      const matchesLevel = !f.level || s.level === f.level;
      return matchesTerm && matchesTrack && matchesLevel;
    });
  }
}
