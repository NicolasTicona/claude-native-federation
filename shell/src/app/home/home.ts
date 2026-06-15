import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div style="padding: 2rem; font-family: sans-serif;">
      <h2>Angular Shell — Home</h2>
      <p>This is the Angular host application. Use the nav links to load React MFEs.</p>
      <ul>
        <li><a routerLink="/header">Header MFE</a> — React component exposed via Native Federation</li>
        <li><a routerLink="/dashboard">Dashboard MFE</a> — React component with EventBus demo</li>
      </ul>
    </div>
  `,
})
export class Home {}
