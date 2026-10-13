import { ChangeDetectionStrategy, Component, OnInit, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { AsyncPipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Observable, of } from 'rxjs';
import { catchError, map, startWith, switchMap } from 'rxjs/operators';
import { MyScheduleService, SessionsService, SpeakersService, Session, Speaker, findOverlaps } from '@devconf/core';
import { Alert, Avatar, Badge, Card, Star } from '@devconf/design-system';

type DetailVm =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; session: Session; speaker: Speaker; related: Session[] };

@Component({
  selector: 'app-session-detail',
  imports: [AsyncPipe, RouterLink, Alert, Avatar, Badge, Card, Star],
  templateUrl: './session-detail.html',
  changeDetection: ChangeDetectionStrategy.Default,
})
export class SessionDetail implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly sessions = inject(SessionsService);
  private readonly speakers = inject(SpeakersService);
  protected readonly scheduler = inject(MyScheduleService);

  private readonly allSessions = toSignal(this.sessions.sessions$, { initialValue: [] as Session[] });

  protected readonly conflicts = computed(() =>
    findOverlaps(this.allSessions().filter((s) => this.scheduler.isStarred(s.id))),
  );

  ngOnInit(): void {
    // Populates the sessions cache this page's conflict check reads, independent of
    // the detail fetch below (which calls getById directly, not the cache).
    this.sessions.load();
  }

  protected onStar(id: string): void {
    this.scheduler.toggle(id);
  }

  protected readonly vm$: Observable<DetailVm> = this.route.paramMap.pipe(
    map((params) => params.get('id') ?? ''),
    switchMap((id) =>
      this.sessions.getById(id).pipe(
        switchMap((session) =>
          this.speakers.getById(session.speakerId).pipe(
            switchMap((speaker) =>
              this.sessions.getBySpeaker(speaker.id).pipe(
                map(
                  (related): DetailVm => ({
                    status: 'ready',
                    session,
                    speaker,
                    related: related.filter((r) => r.id !== session.id),
                  }),
                ),
              ),
            ),
          ),
        ),
        startWith({ status: 'loading' } as DetailVm),
        catchError(() => of({ status: 'error' } as DetailVm)),
      ),
    ),
  );
}
