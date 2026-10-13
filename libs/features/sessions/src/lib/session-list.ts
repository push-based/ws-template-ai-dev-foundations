import { ChangeDetectionStrategy, Component, OnInit, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { AsyncPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { MyScheduleService, Session, SessionsService, Track, Level, findOverlaps } from '@devconf/core';
import { Alert, Badge, Button, Card, FormInput, PageHeader, Star } from '@devconf/design-system';

@Component({
  selector: 'app-session-list',
  imports: [AsyncPipe, RouterLink, Alert, Badge, Button, Card, FormInput, PageHeader, Star],
  templateUrl: './session-list.html',
  changeDetection: ChangeDetectionStrategy.Default,
})
export class SessionList implements OnInit {
  protected readonly sessions = inject(SessionsService);
  protected readonly scheduler = inject(MyScheduleService);
  private readonly http = inject(HttpClient);

  protected readonly tracks$: Observable<Track[]> = this.http.get<Track[]>('/api/tracks.json');

  protected readonly levels: Level[] = ['beginner', 'intermediate', 'advanced'];

  private readonly allSessions = toSignal(this.sessions.sessions$, { initialValue: [] as Session[] });

  protected readonly conflicts = computed(() =>
    findOverlaps(this.allSessions().filter((s) => this.scheduler.isStarred(s.id))),
  );

  ngOnInit(): void {
    this.sessions.load();
  }

  protected onStar(event: Event, id: string): void {
    event.preventDefault();
    event.stopPropagation();
    this.scheduler.toggle(id);
  }

  protected onSearch(event: Event): void {
    this.sessions.setSearch((event.target as HTMLInputElement).value);
  }

  protected onTrack(event: Event): void {
    this.sessions.setTrack((event.target as HTMLSelectElement).value);
  }

  protected onLevel(event: Event): void {
    this.sessions.setLevel((event.target as HTMLSelectElement).value as Level | '');
  }
}
