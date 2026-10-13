import { Component } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly nav = [
    { path: '/', label: 'Home', exact: true },
    { path: '/sessions', label: 'Sessions', exact: false },
    { path: '/speakers', label: 'Speakers', exact: false },
    { path: '/my-schedule', label: 'My schedule', exact: false },
    { path: '/submit', label: 'Submit a talk', exact: false },
  ];
}
