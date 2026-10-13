import { ChangeDetectionStrategy, Component, OnInit, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { AsyncPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MyScheduleService, Session, SessionsService, findOverlaps } from '@devconf/core';
import { Alert, Badge, Button, Card, PageHeader, Star } from '@devconf/design-system';

@Component({
  selector: 'app-my-schedule',
  imports: [AsyncPipe, RouterLink, Alert, Badge, Button, Card, PageHeader, Star],
  templateUrl: './my-schedule.html',
  changeDetection: ChangeDetectionStrategy.Default,
})
export class MySchedule implements OnInit {
  protected readonly sessions = inject(SessionsService);
  protected readonly scheduler = inject(MyScheduleService);

  private readonly allSessions = toSignal(this.sessions.sessions$, { initialValue: [] as Session[] });

  protected readonly starred = computed(() =>
    [...this.allSessions()]
      .filter((s) => this.scheduler.isStarred(s.id))
      .sort((a, b) => a.startTime.localeCompare(b.startTime)),
  );

  protected readonly conflicts = computed(() => findOverlaps(this.starred()));

  ngOnInit(): void {
    this.sessions.load();
  }

  protected onStar(id: string): void {
    this.scheduler.toggle(id);
  }
}
