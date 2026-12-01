import { provideRouter } from '@angular/router';
import { TestBed } from '@angular/core/testing';
import { AuthService } from '../../../features/auth/auth.service';
import { DashboardComponent } from './dashboard.component';

describe('DashboardComponent', () => {
  let isLoggedIn: jasmine.Spy;

  beforeEach(async () => {
    isLoggedIn = jasmine.createSpy('isLoggedIn').and.returnValue(false);

    await TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { isLoggedIn } }
      ]
    }).compileComponents();
  });

  it('prompts unauthenticated visitors and lets them close the prompt', () => {
    const fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();

    const catalogLink = fixture.nativeElement.querySelector('.catalog-button') as HTMLAnchorElement;
    catalogLink.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="dialog"]')).toBeTruthy();

    const closeButton = fixture.nativeElement.querySelector('.login-prompt-close') as HTMLButtonElement;
    closeButton.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="dialog"]')).toBeNull();
  });

  it('keeps both catalog shortcuts pointed at the catalog for authenticated users', () => {
    isLoggedIn.and.returnValue(true);
    const fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();

    const links = fixture.nativeElement.querySelectorAll(
      '.catalog-button, .catalog-card'
    ) as NodeListOf<HTMLAnchorElement>;

    expect(Array.from(links).map(link => link.getAttribute('href'))).toEqual([
      '/students/catalog',
      '/students/catalog'
    ]);
    expect(fixture.nativeElement.querySelector('[role="dialog"]')).toBeNull();
  });
});
