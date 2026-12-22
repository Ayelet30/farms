import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Auth } from '@angular/fire/auth';
import { CurrentUserService } from '../../core/auth/current-user.service';
import { HomeComponent } from './home.component';

describe('HomeComponent', () => {
  it('displays the login form directly on the home page', () => {
    TestBed.configureTestingModule({
      imports: [HomeComponent],
      providers: [
        provideRouter([]),
        { provide: Auth, useValue: {} },
        { provide: CurrentUserService, useValue: {} },
      ],
    });
    const fixture = TestBed.createComponent(HomeComponent);
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;
    expect(host.querySelector('input[autocomplete="username"]')).toBeTruthy();
    expect(host.querySelector('input[autocomplete="current-password"]')).toBeTruthy();
    expect(host.querySelectorAll('button[type="submit"]').length).toBe(1);
  });
});
