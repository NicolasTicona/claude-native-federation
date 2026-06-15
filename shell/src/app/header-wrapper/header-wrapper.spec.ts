import { ComponentFixture, TestBed } from '@angular/core/testing';

import { HeaderWrapper } from './header-wrapper';

describe('HeaderWrapper', () => {
  let component: HeaderWrapper;
  let fixture: ComponentFixture<HeaderWrapper>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HeaderWrapper]
    })
    .compileComponents();

    fixture = TestBed.createComponent(HeaderWrapper);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
