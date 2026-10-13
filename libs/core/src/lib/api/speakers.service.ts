import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { delay, retry } from 'rxjs/operators';
import { Speaker, SpeakerSummary } from '../models';

@Injectable({ providedIn: 'root' })
export class SpeakersService {
  private readonly http = inject(HttpClient);

  getAll(): Observable<SpeakerSummary[]> {
    return this.http.get<SpeakerSummary[]>('/api/speakers.json').pipe(delay(500), retry(1));
  }

  getById(id: string): Observable<Speaker> {
    return this.http.get<Speaker>(`/api/speakers/${id}.json`).pipe(delay(400), retry(1));
  }
}
