import { Component, input } from '@angular/core';

/** Page title with an optional subtitle. Projected content renders as the actions slot. */
@Component({
  selector: 'ds-page-header',
  host: { class: 'flex flex-wrap items-end justify-between gap-4' },
  template: `
    <div>
      <h1 class="text-2xl font-semibold tracking-tight">{{ heading() }}</h1>
      @if (subtitle()) {
        <p class="text-sm text-slate-500">{{ subtitle() }}</p>
      }
    </div>
    <ng-content />
  `,
})
export class PageHeader {
  readonly heading = input.required<string>();
  readonly subtitle = input<string>();
}
