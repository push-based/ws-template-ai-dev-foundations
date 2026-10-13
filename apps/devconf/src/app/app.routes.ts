import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('@devconf/feature-dashboard').then((m) => m.Dashboard),
    title: 'DevConf — Home',
  },
  {
    path: 'sessions',
    loadComponent: () => import('@devconf/feature-sessions').then((m) => m.SessionList),
    title: 'Sessions',
  },
  {
    path: 'sessions/:id',
    loadComponent: () => import('@devconf/feature-sessions').then((m) => m.SessionDetail),
    title: 'Session',
  },
  {
    path: 'speakers',
    loadComponent: () => import('@devconf/feature-speakers').then((m) => m.SpeakerList),
    title: 'Speakers',
  },
  {
    path: 'my-schedule',
    loadComponent: () => import('@devconf/feature-schedule').then((m) => m.MySchedule),
    title: 'My schedule',
  },
  {
    path: 'submit',
    loadComponent: () => import('@devconf/feature-submit').then((m) => m.SubmitForm),
    title: 'Submit a talk',
  },
  { path: '**', redirectTo: '' },
];
