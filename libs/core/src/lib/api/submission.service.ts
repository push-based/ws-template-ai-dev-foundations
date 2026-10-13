import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { delay, map } from 'rxjs/operators';
import { Session, Submission } from '../models';

/**
 * Simulates write-side endpoints the static mock can't serve:
 *  - checkTitleUnique: async uniqueness check against existing session titles
 *  - submit: pretend POST
 */
@Injectable({ providedIn: 'root' })
export class SubmissionService {
  private readonly http = inject(HttpClient);

  /** Returns true when the proposed title is still available. */
  checkTitleUnique(title: string): Observable<boolean> {
    const normalized = title.trim().toLowerCase();
    return this.http.get<Session[]>('/api/sessions.json').pipe(
      delay(600), // simulate a slow server-side check
      map((sessions) => !sessions.some((s) => s.title.toLowerCase() === normalized)),
    );
  }

  submit(submission: Submission): Observable<{ id: string }> {
    // Pretend the server accepted it and assigned an id.
    return of({ id: 'draft-' + submission.title.length }).pipe(delay(700));
  }
}
