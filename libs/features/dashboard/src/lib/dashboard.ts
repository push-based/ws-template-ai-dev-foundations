import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Card } from '@devconf/design-system';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, Card],
  template: `
    <section class="space-y-6">
      <div>
        <h1 class="text-3xl font-semibold tracking-tight">DevConf 22</h1>
        <p class="mt-2 max-w-2xl text-slate-600">
          Browse the conference sessions and speakers, or submit a talk proposal.
        </p>
      </div>

      <div class="grid gap-4 sm:grid-cols-3">
        <a routerLink="/sessions" dsCard interactive>
          <h2 class="font-medium">Sessions</h2>
          <p class="mt-1 text-sm text-slate-500">Browse sessions and filter by track or level.</p>
        </a>
        <a routerLink="/speakers" dsCard interactive>
          <h2 class="font-medium">Speakers</h2>
          <p class="mt-1 text-sm text-slate-500">Meet the people speaking this year.</p>
        </a>
        <a routerLink="/submit" dsCard interactive>
          <h2 class="font-medium">Submit a talk</h2>
          <p class="mt-1 text-sm text-slate-500">Propose a talk for the conference.</p>
        </a>
      </div>
    </section>
  `,
})
export class Dashboard {}
