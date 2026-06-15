import { Component } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <nav style="padding: 1rem 2rem; background: #f1f5f9; display: flex; gap: 1.5rem; align-items: center; border-bottom: 1px solid #e2e8f0;">
      <strong style="margin-right: 1rem;">Angular Shell</strong>
      <a routerLink="/"          routerLinkActive="active" [routerLinkActiveOptions]="{exact:true}">Home</a>
      <a routerLink="/header"    routerLinkActive="active">Header MFE</a>
      <a routerLink="/dashboard" routerLinkActive="active">Dashboard MFE</a>
      <button (click)="emitLogin()" style="margin-left: auto; padding: 0.4rem 1rem; cursor: pointer;">
        Emit user:login event
      </button>
    </nav>
    <router-outlet />
  `,
  styles: [`
    a { color: #2563eb; text-decoration: none; }
    a.active { font-weight: bold; text-decoration: underline; }
  `],
})
export class App {
  emitLogin() {
    window.dispatchEvent(
      new CustomEvent('mfe:user:login', {
        detail: { id: 42, name: 'Alice' },
        bubbles: true,
      })
    );
  }
}
