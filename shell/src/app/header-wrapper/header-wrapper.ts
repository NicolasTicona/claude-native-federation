import { Component, Input, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';

@Component({
  selector: 'app-header-wrapper',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <react-header
      [attr.username]="username"
      [attr.theme]="theme">
    </react-header>
  `,
})
export class HeaderWrapper {
  @Input() username = 'Angular User';
  @Input() theme: 'light' | 'dark' = 'light';
}
