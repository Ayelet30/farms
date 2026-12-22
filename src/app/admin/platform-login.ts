import { Component, OnDestroy, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { PlatformAccess } from './platform-access';

@Component({
  standalone:true,
  imports:[FormsModule,RouterLink],
  template: `
    <main dir="rtl">
      <form (ngSubmit)="enter()">
        <h1>ניהול הפלטפורמה</h1>
        <p>כניסה נפרדת לניהול תשלומי החוות. ההרשאה נבדקת בכל פעולה והחיבור מסתיים לאחר 15 דקות.</p>
        <label>דוא״ל <input type="email" dir="ltr" name="email" [(ngModel)]="email" required autocomplete="username"></label>
        <label>סיסמה <input type="password" dir="ltr" name="password" [(ngModel)]="password" required autocomplete="current-password"></label>
        <p role="alert">{{error()}}</p>
        <button [disabled]="busy() || !email || !password">{{ busy() ? 'מאמתים הרשאה…' : 'כניסה לניהול התשלומים' }}</button>
        <a routerLink="/home">חזרה לאתר החווה</a>
      </form>
    </main>`,
  styles:[`main{min-height:100dvh;background:#f3f6ef;display:grid;place-items:center;color:#263e35}
    form{background:white;border:1px solid #dae4d9;border-radius:20px;padding:2rem;width:min(24rem,80vw)}
    label,input,button,a{display:block;font:inherit}input,button{box-sizing:border-box;width:100%;border:1px solid #bccbbc;border-radius:9px;padding:.7rem;margin:.4rem 0 1rem}
    button{background:var(--color-primary);color:white;cursor:pointer}button:hover:not(:disabled){background:var(--color-primary-hover)}button:disabled{opacity:.55}a{color:var(--color-primary)}p{line-height:1.55}p[role]{color:#9c2e2e}`]
})
export class PlatformLogin implements OnDestroy {
  private access = inject(PlatformAccess);
  private router = inject(Router);
  busy = signal(false);
  error = signal('');
  email = '';
  password = '';
  private leavingForConsole = false;

  async enter() {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      await this.access.enter(this.email.trim(),this.password);
      this.leavingForConsole = true;
      if (!await this.router.navigateByUrl('/platform/billing',{replaceUrl:true})) {
        this.leavingForConsole = false;
        await this.access.close();
      }
    } catch (e: any) { this.error.set(e.message); }
    finally { this.password = ''; this.busy.set(false); }
  }

  ngOnDestroy() {
    if (!this.leavingForConsole) void this.access.close();
  }
}
