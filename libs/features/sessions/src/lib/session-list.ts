import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { SessionsService, Track, Level } from '@devconf/core';
import { Alert, Badge, Button, Card, FormInput, PageHeader } from '@devconf/design-system';

@Component({
  selector: 'app-session-list',
  imports: [AsyncPipe, RouterLink, Alert, Badge, Button, Card, FormInput, PageHeader],
  templateUrl: './session-list.html',
  changeDetection: ChangeDetectionStrategy.Default,
})
export class SessionList implements OnInit {
  protected readonly sessions = inject(SessionsService);
  private readonly http = inject(HttpClient);

  protected readonly tracks$: Observable<Track[]> = this.http.get<Track[]>('/api/tracks.json');

  protected readonly levels: Level[] = ['beginner', 'intermediate', 'advanced'];

  ngOnInit(): void {
    this.sessions.load();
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
