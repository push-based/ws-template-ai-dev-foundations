import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Observable, of } from 'rxjs';
import { catchError, map, startWith, switchMap } from 'rxjs/operators';
import { SessionsService, SpeakersService, Session, Speaker } from '@devconf/core';
import { Alert, Avatar, Badge, Card } from '@devconf/design-system';

type DetailVm =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; session: Session; speaker: Speaker; related: Session[] };

@Component({
  selector: 'app-session-detail',
  imports: [AsyncPipe, RouterLink, Alert, Avatar, Badge, Card],
  templateUrl: './session-detail.html',
  changeDetection: ChangeDetectionStrategy.Default,
})
export class SessionDetail {
  private readonly route = inject(ActivatedRoute);
  private readonly sessions = inject(SessionsService);
  private readonly speakers = inject(SpeakersService);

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
