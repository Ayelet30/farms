import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Auth } from '@angular/fire/auth';
import { MatDialog } from '@angular/material/dialog';
import { of } from 'rxjs';
import { CurrentUserService } from '../../core/auth/current-user.service';
import { LoginComponent } from './login.component';

describe('LoginComponent', () => {
  let fixture: ComponentFixture<LoginComponent>;
  let host: HTMLElement;
  let email: HTMLInputElement;
  let password: HTMLInputElement;
  let open: jasmine.Spy;

  beforeEach(async () => {
    open = jasmine.createSpy().and.returnValue({ afterClosed: () => of(false) });
    TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        provideRouter([]),
        { provide: Auth, useValue: {} },
        { provide: CurrentUserService, useValue: {} },
        { provide: MatDialog, useValue: { open } },
      ],
    });
    fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    host = fixture.nativeElement;
    email = host.querySelector('#email')!;
    password = host.querySelector('#password')!;
  });

  function fillEmail(value: string) {
    email.value = value;
    email.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }

  it('focuses the invalid field and clears the error on input', () => {
    fillEmail('invalid');
    host.querySelector<HTMLButtonElement>('button[type=submit]')!.click();
    fixture.detectChanges();
    expect(document.activeElement).toBe(email);
    expect(email.getAttribute('aria-describedby')).toBe('login-error');
    fillEmail('user@example.com');
    expect(host.querySelector('[role=alert]')).toBeNull();
    host.querySelector<HTMLButtonElement>('button[type=submit]')!.click();
    fixture.detectChanges();
    expect(document.activeElement).toBe(password);
    expect(password.getAttribute('aria-invalid')).toBe('true');
  });

  it('reveals and hides the password without submitting', () => {
    const login = spyOn(fixture.componentInstance, 'login');
    const toggle = host.querySelector<HTMLButtonElement>('[aria-controls=password]')!;
    for (const type of ['text', 'password']) {
      toggle.click();
      fixture.detectChanges();
      expect(password.type).toBe(type);
    }
    expect(login).not.toHaveBeenCalled();
  });

  it('requires an email for a reset and allows cancelling before sending', async () => {
    const page = fixture.componentInstance;
    await page.forgotPassword();
    expect(open).not.toHaveBeenCalled();
    fillEmail('user@example.com');
    await page.forgotPassword();
    expect(open.calls.mostRecent().args[1].data.email).toBe('user@example.com');
    expect(page.isLoading).toBeFalse();
    expect(page.successMessage).toBe('');
  });
});
