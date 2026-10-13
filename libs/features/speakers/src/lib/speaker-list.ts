import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { Observable } from 'rxjs';
import { SpeakersService, SpeakerSummary } from '@devconf/core';
import { Alert, Avatar, Card, PageHeader } from '@devconf/design-system';

@Component({
  selector: 'app-speaker-list',
  imports: [AsyncPipe, Alert, Avatar, Card, PageHeader],
  template: `
    <section class="space-y-5">
      <ds-page-header heading="Speakers" />
      @if (speakers$ | async; as speakers) {
        <ul class="grid gap-3 sm:grid-cols-2">
          @for (sp of speakers; track sp.id) {
            <li dsCard class="flex items-center gap-4">
              <img [src]="sp.avatarUrl" [alt]="sp.name" dsAvatar />
              <div>
                <h2 class="font-medium">{{ sp.name }}</h2>
                <p class="text-sm text-slate-500">{{ sp.company }} · {{ sp.sessionIds.length }} talk(s)</p>
              </div>
            </li>
          }
        </ul>
      } @else {
        <p dsAlert>Loading speakers…</p>
      }
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.Default,
})
export class SpeakerList {
  private readonly speakers = inject(SpeakersService);
  protected readonly speakers$: Observable<SpeakerSummary[]> = this.speakers.getAll();
}
